import { execFile } from 'node:child_process'
import { lstat, readdir, realpath, rmdir, stat, unlink } from 'node:fs/promises'
import { basename, isAbsolute, join, parse, relative, resolve } from 'node:path'
import { getGameProfile, type GameId } from '../../shared/games'
import type { DiagnosticItem, DiagnosticReport, GameEnvironment } from '../../shared/types'

// 缓存白名单不包含 Mod、游戏规则和存档。
const commonCaches = [
  ['shadercache', 'directory'], ['cache', 'directory'],
] as const
const hoi4Caches = [
  ...commonCaches,
  ['naval_dist.cache', 'file'], ['naval_dist_checksum.cache', 'file'],
] as const

async function inspectCaches(docsPath: string, clean: boolean, gameId: GameId) {
  const cacheTargets = gameId === 'vic3' ? commonCaches : hoi4Caches
  const root = resolve(docsPath)
  if (!isAbsolute(docsPath) || root === parse(root).root || !(await lstat(root)).isDirectory()
      || relative(root, await realpath(root)) !== '') {
    throw new Error('请选择真实的游戏文档目录，不能使用磁盘根目录或链接。')
  }
  let bytes = 0
  let skipped = false

  // 统计和清理走同一条路径。逐层检查，不用递归 rm，以免穿过目录联接或误删同名目录。
  async function visit(path: string, expected?: 'directory' | 'file'): Promise<void> {
    const info = await lstat(path).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
    })
    if (!info) return
    if (info.isSymbolicLink() || (expected === 'file' && !info.isFile())
        || (expected === 'directory' && !info.isDirectory()) || relative(path, await realpath(path)) !== '') {
      skipped = true
      return
    }
    if (info.isFile()) {
      if (clean) await unlink(path)
      bytes += info.size
    } else if (info.isDirectory()) {
      for (const name of await readdir(path)) await visit(join(path, name))
      // 留下含链接或清理期间新生成文件的目录，绝不强删。
      if (clean && !(await readdir(path)).length && relative(path, await realpath(path)) === '') await rmdir(path)
    }
  }
  for (const [name, kind] of cacheTargets) await visit(join(root, name), kind)
  return { bytes, skipped }
}

export async function safeCacheBytes(docsPath: string, gameId: GameId = 'hoi4'): Promise<number> {
  return (await inspectCaches(docsPath, false, gameId)).bytes
}

export async function cleanSafeCaches(docsPath: string, gameId: GameId = 'hoi4'): Promise<void> {
  await inspectCaches(docsPath, true, gameId)
}

// 只运行固定的只读查询。超时、权限不足等只影响相应的检查，不把命令输出或异常交给界面。
function queryWindows(tool: string, args: string[], program?: string): Promise<string | undefined> {
  if (process.platform !== 'win32') return Promise.resolve(undefined)
  const exe = join(process.env.SystemRoot || 'C:\\Windows', 'System32', tool)
  return new Promise<string | undefined>(resolveQuery => {
    execFile(exe, args, {
      windowsHide: true, timeout: 8000, encoding: 'utf8',
      env: program ? { ...process.env, HOI4_CHECK_EXE: program } : process.env,
    }, (error, stdout) => resolveQuery(error ? undefined : stdout))
  }).catch(() => undefined)
}

async function proxyCheck(): Promise<DiagnosticItem> {
  const item = { id: 'proxy', label: '系统代理' }
  const variable = ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy'].some(key => process.env[key]?.trim())
  const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'
  const output = await queryWindows('reg.exe', ['query', key, '/v', 'ProxyEnable'])
  const value = output?.match(/\bProxyEnable\s+REG_DWORD\s+(0x[\da-f]+|\d+)/i)?.[1]
  if (variable || Number(value) > 0) return { ...item, level: 'warning', detail: '检测到代理，连接异常时请检查直连设置。' }
  if (!value) return { ...item, level: 'warning', detail: '无法读取 Windows 代理设置。' }
  return { ...item, level: 'ok', detail: '未检测到已启用的系统或环境变量代理。' }
}

async function firewallCheck(program: string): Promise<DiagnosticItem> {
  const item = { id: 'firewall', label: 'Windows 防火墙' }
  if (!program) return { ...item, level: 'warning', detail: '请先选择游戏安装目录。' }
  // 通过环境变量传递路径，不把用户输入拼进执行脚本；只检查当前生效策略中的已启用规则。
  const query = `Get-NetFirewallApplicationFilter -PolicyStore ActiveStore -Program $env:HOI4_CHECK_EXE |
    Get-NetFirewallRule | Where-Object { $_.Enabled -eq 'True' } |
    ForEach-Object { '{0}:{1}' -f $_.Direction, $_.Action }`
  const output = await queryWindows('WindowsPowerShell\\v1.0\\powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', query], program)
  if (output === undefined) return { ...item, level: 'warning', detail: '无法读取防火墙规则，请手动检查。' }
  const rules = output.trim().split(/\r?\n/)
  if (rules.some(rule => rule.endsWith(':Block'))) return { ...item, level: 'warning', detail: `检测到针对 ${basename(program)} 的阻止规则，请手动检查。` }
  if (rules.includes('Inbound:Allow') && rules.includes('Outbound:Allow')) {
    return { ...item, level: 'ok', detail: `已找到 ${basename(program)} 入站和出站放行规则。` }
  }
  return { ...item, level: 'warning', detail: '未找到完整的双向放行规则，可复制命令在管理员 PowerShell 中执行。' }
}

export async function runDiagnostics(env: GameEnvironment): Promise<DiagnosticReport> {
  const profile = getGameProfile(env.gameId ?? 'hoi4')
  const exe = join(env.installPath, profile.executable)
  const game = env.gameFound && isAbsolute(env.installPath) && await stat(exe).then(info => info.isFile(), () => false)
  const docs = env.docsFound && isAbsolute(env.docsPath) && await stat(env.docsPath).then(info => info.isDirectory(), () => false)
  const [proxy, firewall, cache] = await Promise.all([
    proxyCheck(), firewallCheck(game ? exe : ''), docs ? inspectCaches(env.docsPath, false, profile.id).catch(() => undefined) : undefined,
  ])
  const { vanillaChecksum, runtimeChecksum } = env
  const match = vanillaChecksum && runtimeChecksum && vanillaChecksum.toLowerCase() === runtimeChecksum.toLowerCase()
  const checksum = `原版 ${vanillaChecksum || '未知'} · 游戏日志 ${runtimeChecksum || '未知'}`
  const items: DiagnosticItem[] = [
    { id: 'game', label: '游戏目录', level: game ? 'ok' : 'error', detail: game ? env.installPath : `未找到 ${profile.executable}。` },
    { id: 'version', label: '游戏版本', level: env.version ? 'ok' : 'warning', detail: env.version || '未找到游戏版本。' },
    { id: 'docs', label: '游戏文档', level: docs ? 'ok' : 'error', detail: docs ? env.docsPath : '未找到游戏文档目录。' },
    { id: 'checksum', label: '校验码', level: match ? 'ok' : 'warning', detail: !vanillaChecksum || !runtimeChecksum
      ? `${checksum}，请检查游戏版本或运行一次游戏。` : `${checksum}，${match ? '一致。' : '有差异，启用 Mod 时可能正常。'}` },
    proxy, firewall,
    { id: 'cache', label: '安全缓存', level: cache && !cache.skipped ? 'ok' : 'warning', detail: cache
      ? `可清理 ${(cache.bytes / 1024 / 1024).toFixed(2)} MB${cache.skipped ? '，已跳过链接或异常类型。' : ''}` : '无法安全读取游戏缓存。' },
  ]
  // 以下命令仅供复制，不自动修改系统。PowerShell 也把弯单引号当作字符串定界符。
  const literal = exe.replace(/['\u2018-\u201b]/g, "'$&")
  const firewallCommand = game && !/[\r\n]/.test(exe) ? ['Inbound', 'Outbound'].map(direction =>
    `New-NetFirewallRule -DisplayName '${profile.roomCodePrefix} ${direction}' -Direction ${direction} -Program '${literal}' -Action Allow`,
  ).join('\r\n') : ''
  return { items, firewallCommand, cacheBytes: cache?.bytes ?? 0 }
}

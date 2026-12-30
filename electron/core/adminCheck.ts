import { execFile } from 'node:child_process'
import { join } from 'node:path'

export const ADMIN_REQUIRED_MESSAGE = '需要以管理员身份启动以获得完整联机功能，请点击「以管理员身份重启」后再使用。'

let cachedAdmin: boolean | undefined

function runCommand(file: string, args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise(resolve => {
    execFile(file, args, { windowsHide: true, timeout: 3000, encoding: 'utf8' }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: String(stdout ?? ''), stderr: String(stderr ?? '') })
    })
  })
}

export function isHighIntegrityWhoamiOutput(output: string): boolean {
  return /\bS-1-16-(?:12288|16384)\b/i.test(output)
}

export async function checkWindowsAdmin(): Promise<boolean> {
  if (process.platform !== 'win32') return true
  if (cachedAdmin !== undefined) return cachedAdmin

  const system32 = join(process.env.SystemRoot || 'C:\\Windows', 'System32')
  const netResult = await runCommand(join(system32, 'net.exe'), ['session'])
  if (netResult.ok) {
    cachedAdmin = true
    return true
  }
  // 当 Windows Server (LanmanServer) 服务被禁用时，`net session` 即使在管理员权限下也可能失败，
  // 此时用 `whoami /groups` 检查高/系统完整性级别 SID 作为回退。
  const whoamiResult = await runCommand(join(system32, 'whoami.exe'), ['/groups'])
  cachedAdmin = whoamiResult.ok && isHighIntegrityWhoamiOutput(whoamiResult.stdout)
  return cachedAdmin
}

export function assertAdminForConnection(isAdmin: boolean): void {
  if (!isAdmin) throw new Error(ADMIN_REQUIRED_MESSAGE)
}

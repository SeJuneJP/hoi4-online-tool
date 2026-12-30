import { useEffect, useState } from 'react'
import { Database, FolderCog, FolderOpen, Moon, Palette, RefreshCw, Trash2 } from 'lucide-react'
import { getGameProfile } from '../../shared/games'
import { api, bytes, Heading, Pill, playerMessage, useApp } from '../ui'

export function SettingsView() {
  const { dark, toggleTheme, env, busy, setEnv, run, refresh } = useApp()
  const [size, setSize] = useState<number | null>()
  const gameName = env.gameName || getGameProfile(env.gameId ?? 'hoi4').name

  useEffect(() => {
    let active = true
    setSize(undefined)
    if (env.docsFound) {
      void api.cacheBytes().then(value => { if (active) setSize(value) }, () => { if (active) setSize(null) })
    }
    return () => { active = false }
  }, [env])

  function clean() {
    if (!confirm(`请先关闭《${gameName}》。确定清理这款游戏的缓存吗？`)) return
    void run('清理游戏缓存', async () => setEnv(await api.clean()), '游戏缓存已清理')
  }

  return <div className="settings-view stack">
    <Heading title="设置"><Pill>{gameName}</Pill></Heading>
    <section className="card pad stack">
      <div className="row wrap">
        <h3><Database />安全缓存管理</h3>
        <Pill>{!env.docsFound ? '未检测到文档目录' : size === null ? '无法读取缓存' : size === undefined ? '正在统计缓存…' : '可清理 ' + bytes(size)}</Pill>
      </div>
      <div className="settings-actions">
        <button className="btn" disabled={!!busy} onClick={refresh}><RefreshCw />刷新游戏环境</button>
        <button className="btn" disabled={!!busy || !env.docsFound || !size} onClick={clean}><Trash2 />清理安全缓存</button>
        <button className="btn" disabled={!!busy || !env.docsFound} onClick={() => run('打开目录', api.openDocuments)}><FolderOpen />打开游戏文档目录</button>
      </div>
    </section>
    <section className="card pad stack">
      <div className="row"><h3><FolderCog />游戏目录设置</h3></div>
      {(['installPath', 'docsPath'] as const).map(key => <div className="path" key={key}>
        <b>{key === 'installPath' ? '游戏安装目录' : '游戏文档目录'}</b>
        <span className="muted select-text" title={playerMessage(env[key], '')}>{playerMessage(env[key], '已隐藏') || '未检测到'}</span>
        <button className="btn" disabled={!!busy} onClick={() => run('选择目录', async () => setEnv(await api.browse(key)))}>浏览…</button>
      </div>)}
    </section>
    <section className="card pad row">
      <h3><Palette />外观设置</h3>
      <button className="row ml-auto" role="switch" aria-checked={dark} onClick={toggleTheme}>
        <Moon size={16} />深色模式<span className="switch" />
      </button>
    </section>
  </div>
}

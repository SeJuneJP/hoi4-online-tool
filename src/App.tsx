import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, CircleAlert, Home, LoaderCircle, Moon, RefreshCw, Settings, Stethoscope, Sun, X } from 'lucide-react'
import { APP_BRAND_NAME, APP_BRAND_SUBTITLE, APP_RELEASE_LABEL } from '../shared/games'
import type { GameEnvironment } from '../shared/types'
import { ADMIN_REQUIRED_TITLE, Context, GithubButton, Pill, api, isTabLocked, playerMessage, type AppState, type Tab } from './ui'
import { AdminRequiredModal } from './components/AdminRequiredModal'
import { BrandLogo } from './components/BrandLogo'
import { DiagnosticsView } from './components/DiagnosticsView'
import { GameSwitcher } from './components/GameSwitcher'
import { HomeView } from './components/HomeView'
import { SettingsView } from './components/SettingsView'

const pages = [
  { id: 'home', title: '主页', icon: Home },
  { id: 'diagnostics', title: '联机体检', icon: Stethoscope },
  { id: 'settings', title: '设置', icon: Settings },
] as const

export function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [dark, setDark] = useState(localStorage.getItem('theme') === 'dark')
  const [env, setEnv] = useState<GameEnvironment>()
  const [isAdmin, setIsAdmin] = useState(true)
  const [showAdminModal, setShowAdminModal] = useState(false)
  const adminPrompted = useRef(false)
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState<{ text: string; error?: boolean }>()
  const pending = useRef(false)

  const navigate = useCallback((next: Tab) => {
    setTab(current => isTabLocked(next, isAdmin) ? current : next)
  }, [isAdmin])

  const run: AppState['run'] = useCallback(async (label, task, success) => {
    if (pending.current) return
    pending.current = true
    setBusy(label)
    try {
      await task()
      if (success) setToast({ text: success })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setToast({ text: message, error: true })
    } finally {
      pending.current = false
      setBusy('')
    }
  }, [])

  const refresh = () => run('检测环境', async () => {
    try { setEnv(await api.environment()) }
    catch (error) {
      setEnv(previous => previous ?? {
        installPath: '', docsPath: '', gameFound: false, docsFound: false, version: '',
      })
      setTab('settings')
      throw error
    }
  }, env ? '环境已刷新' : undefined)

  useEffect(() => {
    void refresh()
    void api.adminStatus().then(admin => {
      setIsAdmin(admin)
      if (!admin && !adminPrompted.current) {
        adminPrompted.current = true
        setShowAdminModal(true)
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (isTabLocked(tab, isAdmin)) setTab('home')
  }, [tab, isAdmin])

  useEffect(() => {
    if (!toast || (!isAdmin && showAdminModal)) return
    const timer = setTimeout(() => setToast(undefined), toast.error ? 6500 : 2600)
    return () => clearTimeout(timer)
  }, [toast, isAdmin, showAdminModal])

  function toggleTheme() {
    localStorage.setItem('theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }

  const feedback = (busy || toast) && (
    <div role="status" className={'toast' + (!busy && toast?.error ? ' failed' : '')}>
      {busy ? <LoaderCircle className="spin" size={18} /> : toast?.error ? <CircleAlert size={18} /> : <CheckCircle2 size={18} />}
      {busy ? busy + '…' : toast && playerMessage(toast.text, '暂时无法完成操作，请稍后重试。')}
      {!busy && <button title="关闭" onClick={() => setToast(undefined)}><X size={15} /></button>}
    </div>
  )

  return (
    <div className={'shell' + (dark ? ' dark' : '')}>
      <aside>
        <button className="brand" onClick={() => navigate('home')} title="返回主页">
          <BrandLogo />
          <span><strong>{APP_BRAND_NAME}</strong><small>{APP_BRAND_SUBTITLE}</small></span>
        </button>
        <nav>
          {pages.map(({ id, title, icon: Icon }) => {
            const locked = isTabLocked(id, isAdmin)
            return <button key={id} data-tab={id} aria-current={id === tab ? 'page' : undefined} onClick={() => navigate(id)}
              disabled={locked} title={locked ? ADMIN_REQUIRED_TITLE : undefined}>
              <Icon size={19} /><span className="nav-label">{title}</span>
              <span className="nav-fill" aria-hidden="true" />
            </button>
          })}
        </nav>
        <div className="sidebar-foot">
          <GithubButton run={run} sidebar />
          <button className="theme" role="switch" aria-checked={dark} onClick={toggleTheme}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}深色模式<span className="switch" />
          </button>
          <div className="build">
            <small>{APP_RELEASE_LABEL}</small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <GameSwitcher env={env} locked={false} busy={!!busy}
            onSelect={id => run('切换游戏', async () => {
              setToast(undefined)
              setEnv(await api.selectGame(id))
            })} />
          <div className="checksum" title="优先使用游戏日志中的联机码，未找到时显示原版校验码">
            当前联机码 <Pill tone="blue">{playerMessage(env?.runtimeChecksum || env?.vanillaChecksum || '—', '—')}</Pill>
          </div>
          <button className="icon-btn" title="刷新检测" aria-label="刷新检测" disabled={!!busy} onClick={refresh}>
            <RefreshCw className={busy === '检测环境' ? 'spin' : ''} size={17} />
          </button>
        </header>
        <main key={tab + ':' + env?.gameId}>
          {env ? (
            <Context.Provider value={{
              dark, toggleTheme, refresh, feedback, env, busy, isAdmin,
              openAdminModal: () => setShowAdminModal(true), run, navigate, setEnv,
            }}>
              {tab === 'home' && <HomeView />}
              {tab === 'diagnostics' && <DiagnosticsView />}
              {tab === 'settings' && <SettingsView />}
            </Context.Provider>
          ) : (
            <div className="empty">
              {busy ? '正在读取游戏环境…' : <button className="btn" onClick={refresh}>重新检测</button>}
            </div>
          )}
        </main>
      </div>
      {feedback}
      {!isAdmin && showAdminModal && (
        <AdminRequiredModal
          busy={!!busy}
          onRelaunch={() => void run('以管理员身份重启', api.relaunchAdmin)}
          onClose={() => setShowAdminModal(false)}
        />
      )}
    </div>
  )
}

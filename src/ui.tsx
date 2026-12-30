import { createContext, useContext, type ReactNode } from 'react'
import { Check, Copy, Info, TriangleAlert } from 'lucide-react'
import type { GameEnvironment } from '../shared/types'

export const api = window.hoi4mp
export type Tab = 'home' | 'diagnostics' | 'settings'
export const ADMIN_REQUIRED_TITLE = '需要以管理员身份启动以获得完整功能'

export function isTabLocked(tab: Tab, isAdmin: boolean) {
  return !isAdmin && tab === 'diagnostics'
}

export interface AppState {
  dark: boolean
  toggleTheme: () => void
  refresh: () => Promise<void>
  feedback: ReactNode
  env: GameEnvironment
  busy: string
  isAdmin: boolean
  openAdminModal: () => void
  run: (label: string, task: () => Promise<unknown>, success?: string) => Promise<void>
  navigate: (tab: Tab) => void
  setEnv: (env: GameEnvironment) => void
}

export const Context = createContext<AppState | null>(null)
export const useApp = () => useContext(Context)!

export function playerMessage(message: string, fallback: string) {
  const privateAddress = /:\/\/|www\.|(?:\d{1,3}\.){3}\d{1,3}|(?:[\da-f]{0,4}:){2,}[\da-f:]+/i
  return privateAddress.test(message) ? fallback : message
}

export function bytes(value: number) {
  if (value < 1024) return value + ' B'
  if (value < 1024 ** 2) return (value / 1024).toFixed(1) + ' KB'
  if (value < 1024 ** 3) return (value / 1024 ** 2).toFixed(1) + ' MB'
  return (value / 1024 ** 3).toFixed(2) + ' GB'
}

export function Pill({ tone = '', children }: { tone?: string; children: ReactNode }) {
  return <span className={'pill ' + tone}>{children}</span>
}

export function Notice({ tone = 'blue', children }: { tone?: string; children: ReactNode }) {
  const Icon = tone === 'ok' ? Check : tone === 'warning' || tone === 'error' ? TriangleAlert : Info
  return <div className={'notice ' + tone}><Icon size={16} /><div>{children}</div></div>
}

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const { run } = useApp()
  return (
    <button
      type="button"
      className={label ? 'btn' : 'icon-btn'}
      title="复制"
      onClick={() => run('复制', () => api.copy(value), '已复制到剪贴板')}
    >
      <Copy size={15} />
      {label}
    </button>
  )
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="heading"><h1>{title}</h1>{children}</div>
}

function GithubIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.38.81 1.11.81 2.24v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .3Z"/>
  </svg>
}

export function GithubButton({ run, sidebar }: { run: AppState['run']; sidebar?: boolean }) {
  return <button type="button" className={sidebar ? 'github-link' : 'btn github-btn'} title="前往 GitHub 开源仓库"
    onClick={() => run('打开 GitHub 仓库', api.openGithub)}>
    <GithubIcon/>前往 GitHub
  </button>
}

import { ArrowRight, Settings, ShieldAlert, Stethoscope } from 'lucide-react'
import { shortcuts } from '../content/homeContent'
import { ADMIN_REQUIRED_TITLE, Pill, api, isTabLocked, useApp } from '../ui'

const icons = { diagnostics: Stethoscope, settings: Settings }

export function HomeView() {
  const { navigate, isAdmin, openAdminModal, run, busy } = useApp()

  return <>
    {!isAdmin && (
      <section className="card pad stack admin-gate-card" role="alert">
        <div className="row wrap">
          <h3><ShieldAlert />需要以管理员身份启动以获得完整功能</h3>
          <Pill tone="warning">部分功能已禁用</Pill>
        </div>
        <p className="muted">当前未以管理员身份运行，联机相关入口已灰化禁用；可以点击下方按钮一键以管理员身份重启。</p>
        <div className="row wrap">
          <button type="button" className="btn primary" disabled={!!busy} onClick={() => run('以管理员身份重启', api.relaunchAdmin)}>
            <ShieldAlert size={16} />以管理员身份重启
          </button>
          <button type="button" className="btn" onClick={openAdminModal}>查看说明</button>
        </div>
      </section>
    )}
    <section className="home-grid" aria-label="功能快捷入口">
      {shortcuts.map(({ tab, title, summary }) => {
        const Icon = icons[tab]
        const locked = isTabLocked(tab, isAdmin)
        return <button key={tab} className={'card feature-card ' + tab + (locked ? ' locked' : '')} onClick={() => navigate(tab)}
          disabled={locked} title={locked ? ADMIN_REQUIRED_TITLE : undefined}>
          <span className="feature-head">
            <span className="feature-icon"><Icon size={20} /></span>
            <span className="feature-title">{title}</span>
            {locked ? <Pill tone="warning">请管理员启动</Pill> : <ArrowRight className="ml-auto" size={17} />}
          </span>
          <span className="feature-desc">{summary}</span>
        </button>
      })}
    </section>
  </>
}

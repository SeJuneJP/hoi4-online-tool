import { useState } from 'react'
import { Activity, CircleCheck, CircleHelp } from 'lucide-react'
import type { DiagnosticReport } from '../../shared/types'
import { getGameProfile } from '../../shared/games'
import { api, CopyButton, Heading, playerMessage, useApp } from '../ui'

export function DiagnosticsView() {
  const {run,busy,setEnv,navigate,env} = useApp()
  const [report,setReport] = useState<DiagnosticReport>()
  const check = () => run('检查联机环境',async()=>{
    setEnv(await api.environment())
    setReport(await api.diagnostics())
  })
  return <>
    <Heading title="联机体检"><span className="muted">{env.gameName || getGameProfile(env.gameId ?? 'hoi4').name}</span></Heading>
    <section className="card pad stack">
      <div className="row"><h3><Activity/>联机环境一键体检</h3><button className="btn primary ml-auto" disabled={!!busy} onClick={check}>{report?'重新体检':'开始体检'}</button></div>
      {report ? <div>{report.items.map(item=><div key={item.id} className="check-row">
        {item.level==='ok'?<CircleCheck size={16} className="good"/>:<CircleHelp size={16} className="warn"/>}
        <b>{playerMessage(item.label, '联机检查')}</b><span className="muted select-text">{playerMessage(item.detail, item.level === 'ok' ? '正常' : '请检查网络或游戏设置')}</span>
      </div>)}</div> : <p className="muted">检查游戏与文档目录、校验码、系统代理、Windows 防火墙和缓存占用。</p>}
      <div className="actions wrap">
        <button className="link" onClick={()=>navigate('settings')}>路径不对？前往设置修改 →</button>
        {report?.firewallCommand && <CopyButton value={report.firewallCommand} label="复制防火墙放行命令"/>}
      </div>
    </section>
  </>
}

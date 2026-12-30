import { useLayoutEffect, useRef } from 'react'
import { Info, ShieldAlert, TriangleAlert, X } from 'lucide-react'

interface AdminRequiredModalProps {
  busy?: boolean
  onRelaunch: () => void
  onClose: () => void
}

export function AdminRequiredModal({ busy, onRelaunch, onClose }: AdminRequiredModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="room-modal dll-guard-modal admin-required-modal"
      aria-labelledby="admin-required-title"
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
    >
      <button type="button" className="icon-btn dll-close" aria-label="关闭弹窗" onClick={onClose}>
        <X size={18} />
      </button>
      <div className="dll-emblem warning" aria-hidden="true">
        <ShieldAlert size={34} />
      </div>
      <h2 id="admin-required-title">需要以管理员身份启动以获得完整功能</h2>
      <p>当前未以管理员身份运行，为避免联机失败，已禁用创建房间、加入房间和启动游戏连接功能。</p>
      <div className="notice warning">
        <TriangleAlert size={16} />
        <div>
          <strong>为什么需要管理员权限？</strong>
          创建虚拟局域网网卡、保障稳定直连都需要管理员权限；未以管理员身份启动时，将无法使用联机连接功能。
        </div>
      </div>
      <div className="notice blue">
        <Info size={16} />
        <div>
          <strong>透明说明：</strong>
          为了做到开箱即用、傻瓜式一键联机，本工具的第三方连接模式确实会使用 DLL 替换/注入技术来接管联机通道。本工具仅用于方便大家联机，退出游戏后会自动恢复原版文件，不做任何额外操作。
        </div>
      </div>
      <div className="admin-modal-actions">
        <button type="button" className="btn primary large" disabled={busy} autoFocus onClick={onRelaunch}>
          <ShieldAlert size={17} />以管理员身份重启
        </button>
        <button type="button" className="btn large" disabled={busy} onClick={onClose}>
          先浏览其他页面（暂不使用联机）
        </button>
      </div>
    </dialog>
  )
}

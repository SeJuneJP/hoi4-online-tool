import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { GAME_IDS, getGameProfile, type GameId } from '../../shared/games'
import type { GameEnvironment } from '../../shared/types'
import { Pill, playerMessage } from '../ui'

interface Props {
  env?: GameEnvironment
  locked: boolean
  busy: boolean
  onSelect: (id: GameId) => void
}

export function GameSwitcher({ env, locked, busy, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const current = getGameProfile(env?.gameId ?? 'hoi4')
  const version = env?.version.match(/\bv\d+(?:\.\d+)+[\da-z]*/i)?.[0] || playerMessage(env?.version || '', '')
  const label = !env ? '检测中' : version || current.badge
  useEffect(() => {
    if (!open) return
    function closeOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  useEffect(() => { if (locked || busy) setOpen(false) }, [locked, busy])
  return <div ref={root} className="game-picker" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <button ref={trigger} className="game game-switcher" aria-expanded={open} disabled={locked || busy || !env}
      title={locked ? '请先退出当前房间，再切换游戏' : '切换游戏 · ' + (version || current.name)}
      onClick={() => setOpen(!open)}>
      <span className={'dot ' + (env?.gameFound ? 'green' : '')} />
      <span className="game-label" key={current.id}>{current.shortName} {label}</span><ChevronDown size={15} />
    </button>
    {open && <div className="game-menu" role="group" aria-label="切换游戏">
      {GAME_IDS.map(getGameProfile).map(game => <button key={game.id} data-game={game.id}
        aria-pressed={game.id === current.id} onClick={() => {
          setOpen(false)
          trigger.current?.focus()
          if (game.id !== current.id) onSelect(game.id)
        }}>
        <span><b>{game.name}</b><small>{game.englishName}</small></span>
        <Pill tone="ok">{game.badge}</Pill>
        {game.id === current.id && <Check size={17} />}
      </button>)}
    </div>}
  </div>
}

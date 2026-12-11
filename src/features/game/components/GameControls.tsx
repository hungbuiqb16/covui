import { Flag, Handshake, RefreshCw, RotateCcw, Undo2, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useGameStore } from '../store/useGameStore'

type Control = {
  label: string
  /** Tooltip (also the accessible name when the label is hidden on small screens). */
  title: string
  icon: LucideIcon
  onClick: () => void
  disabled?: boolean
}

export function GameControls() {
  const { undo, newGame, resign, offerDraw, flip } = useGameStore.getState()
  const hasMoves = useGameStore((s) => s.history.length > 0)
  const playing = useGameStore((s) => s.phase === 'playing')
  const idle = useGameStore((s) => s.phase === 'idle')
  // One draw offer per move.
  const drawOffered = useGameStore((s) => s.drawOfferPly === s.history.length)
  const myTurn = useGameStore((s) => s.turn === s.playerColor && !s.aiThinking)

  const controls: Control[] = [
    { label: 'Đi lại', title: 'Đi lại nước vừa rồi', icon: Undo2, onClick: undo, disabled: !playing || !hasMoves },
    { label: 'Ván mới', title: 'Bắt đầu ván mới', icon: RotateCcw, onClick: newGame, disabled: idle },
    { label: 'Đầu hàng', title: 'Đầu hàng', icon: Flag, onClick: resign, disabled: !playing },
    {
      label: 'Cầu hòa',
      title: 'Đề nghị hòa',
      icon: Handshake,
      onClick: offerDraw,
      disabled: !playing || !hasMoves || drawOffered || !myTurn,
    },
    { label: 'Lật bàn', title: 'Lật bàn cờ', icon: RefreshCw, onClick: flip },
  ]

  return (
    <div className="grid grid-cols-5 gap-1.5">
      {controls.map(({ label, title, icon: Icon, onClick, disabled }) => (
        <Button
          key={label}
          variant="outline"
          onClick={onClick}
          disabled={disabled}
          title={title}
          aria-label={title}
          // Disabled buttons fade further than the default, so they never look clickable.
          // Phones: taller touch target with the label under the icon (tooltips don't show on touch).
          className="h-12 flex-col gap-0.5 rounded-md bg-card px-1 text-[11px] disabled:opacity-35 sm:h-8 sm:flex-row sm:gap-1.5 sm:px-2 sm:text-xs [&_svg]:size-4! sm:[&_svg]:size-3.5!"
        >
          <Icon />
          <span className="truncate">{label}</span>
        </Button>
      ))}
    </div>
  )
}

import { useRef } from 'react'
import { useGameStore } from '../store/useGameStore'
import type { Color, PromotionPiece } from '../types'
import { PieceIcon } from './PieceIcon'

const CHOICES: { piece: PromotionPiece; label: string }[] = [
  { piece: 'q', label: 'Hậu' },
  { piece: 'r', label: 'Xe' },
  { piece: 'b', label: 'Tượng' },
  { piece: 'n', label: 'Mã' },
]

type PromotionChooserProps = {
  color: Color
  onPick: (piece: PromotionPiece) => void
  onCancel: () => void
}

/** Promotion piece choice drawn over the board; tapping outside cancels the move. */
export function PromotionChooser({ color, onPick, onCancel }: PromotionChooserProps) {
  // Only a press that starts on the backdrop cancels. On touch screens the tap that moved the pawn
  // ends with a click that lands on this freshly shown backdrop, which would close it at once.
  const pressedBackdrop = useRef(false)

  return (
    <div
      className="absolute inset-0 z-20 grid place-items-center bg-black/45"
      onPointerDown={(e) => (pressedBackdrop.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (pressedBackdrop.current && e.target === e.currentTarget) onCancel()
        pressedBackdrop.current = false
      }}
    >
      <div
        role="dialog"
        aria-label="Chọn quân phong cấp"
        className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-sm font-semibold">Phong cấp thành</div>
        <div className="flex gap-2">
          {CHOICES.map(({ piece, label }) => (
            <button
              key={piece}
              type="button"
              title={label}
              onClick={() => onPick(piece)}
              className="grid size-[11cqw] place-items-center rounded-lg bg-panel-2 transition-colors hover:bg-gold/25 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
            >
              <PieceIcon type={piece} color={color} className="size-[85%]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Promotion picker for the player's move in the current game. */
export function PromotionPicker() {
  const pending = useGameStore((s) => s.pendingPromotion)
  const color = useGameStore((s) => s.playerColor)
  const promote = useGameStore((s) => s.promote)
  const cancel = useGameStore((s) => s.cancelPromotion)

  if (!pending) return null
  return <PromotionChooser color={color} onPick={promote} onCancel={cancel} />
}

import type { MouseEvent } from 'react'
import { CLASS_META, winPct, type MoveClass, type PositionEval } from '../classify'

type EvalGraphProps = {
  evals: (PositionEval | undefined)[]
  classes: (MoveClass | undefined)[]
  /** Number of moves in the game. */
  total: number
  /** Ply currently shown, or null to hide the marker. */
  ply: number | null
  onSelect: (ply: number) => void
}

/** Evaluation over the whole game (white area = White's winning chances). Click to jump to a move. */
export function EvalGraph({ evals, classes, total, ply, onSelect }: EvalGraphProps) {
  const n = Math.max(total, 1)
  const ys = evals.map((e) => (e ? 100 - winPct(e.cp) : 50))
  const area = ys.length ? `M0,100 ${ys.map((y, i) => `L${i},${y}`).join(' ')} L${ys.length - 1},100 Z` : ''

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    onSelect(Math.round(((e.clientX - rect.left) / rect.width) * n))
  }

  return (
    <div
      onClick={onClick}
      className="relative h-16 cursor-pointer overflow-hidden rounded-md bg-[#403d39]"
      role="img"
      aria-label="Biểu đồ đánh giá"
    >
      <svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path d={area} fill="#f0f0f0" />
        <line x1={0} y1={50} x2={n} y2={50} stroke="#8a8a8a" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Current move */}
      {ply !== null && <div className="absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${(ply / n) * 100}%` }} />}
      {/* Notable moves */}
      {classes.map((cls, i) =>
        cls && CLASS_META[cls].notable ? (
          <span
            key={i}
            className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/40"
            style={{ left: `${((i + 1) / n) * 100}%`, top: `${ys[i + 1]}%`, backgroundColor: CLASS_META[cls].color }}
          />
        ) : null,
      )}
    </div>
  )
}

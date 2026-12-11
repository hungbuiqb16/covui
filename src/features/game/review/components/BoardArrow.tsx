import type { Square } from '../../types'

type BoardArrowProps = {
  from: Square
  to: Square
  /** Files / ranks in display order (already flipped for the orientation). */
  files: readonly string[]
  ranks: readonly string[]
}

/** Translucent arrow drawn over the board (8×8 coordinate space). */
export function BoardArrow({ from, to, files, ranks }: BoardArrowProps) {
  const center = (sq: Square) => ({ x: files.indexOf(sq[0]) + 0.5, y: ranks.indexOf(sq[1]) + 0.5 })
  const a = center(from)
  const b = center(to)
  // Stop short of the target centre so the head sits on the square.
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const end = { x: b.x - ((b.x - a.x) / len) * 0.25, y: b.y - ((b.y - a.y) / len) * 0.25 }

  return (
    <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden>
      <defs>
        <marker id="best-arrow-head" viewBox="0 0 10 10" refX="3" refY="5" markerWidth="3" markerHeight="3" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill="rgb(22 163 74 / 0.85)" />
        </marker>
      </defs>
      <line
        x1={a.x}
        y1={a.y}
        x2={end.x}
        y2={end.y}
        stroke="rgb(22 163 74 / 0.85)"
        strokeWidth={0.2}
        strokeLinecap="round"
        markerEnd="url(#best-arrow-head)"
      />
    </svg>
  )
}

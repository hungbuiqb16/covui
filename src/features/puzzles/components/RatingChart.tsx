import { useMemo, useRef, useState, type PointerEvent } from 'react'

type Point = { at: number; rating: number }

/** Plot area in viewBox units; the SVG stretches to the container, labels are HTML. */
const W = 600
const H = 200
const PAD_Y = 12

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' })

/** Rating after each rated puzzle, with a crosshair + tooltip on hover. Single series: the title names it. */
export function RatingChart({ points }: { points: Point[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)

  const { min, max, ticks, path } = useMemo(() => {
    const values = points.map((p) => p.rating)
    // Round the range to 50s so the grid lines land on readable values.
    const lo = Math.floor((Math.min(...values) - 10) / 50) * 50
    const hi = Math.ceil((Math.max(...values) + 10) / 50) * 50
    const step = Math.max(50, Math.ceil((hi - lo) / 4 / 50) * 50)
    const tickValues: number[] = []
    for (let v = lo; v <= hi; v += step) tickValues.push(v)
    const x = (i: number) => (points.length === 1 ? W / 2 : (i / (points.length - 1)) * W)
    const y = (v: number) => PAD_Y + (1 - (v - lo) / (hi - lo)) * (H - 2 * PAD_Y)
    return {
      min: lo,
      max: hi,
      ticks: tickValues.map((v) => ({ v, y: y(v) })),
      path: points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.rating).toFixed(1)}`).join(''),
    }
  }, [points])

  const xPct = (i: number) => (points.length === 1 ? 50 : (i / (points.length - 1)) * 100)
  const yPct = (v: number) => ((PAD_Y + (1 - (v - min) / (max - min)) * (H - 2 * PAD_Y)) / H) * 100

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current!.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    setHover(Math.round(ratio * (points.length - 1)))
  }

  const current = hover === null ? null : points[hover]

  return (
    <div className="flex gap-2 text-gold-dark dark:text-gold">
      {/* Y axis labels */}
      <div className="relative h-48 w-10 shrink-0 text-right text-[11px] text-muted-foreground tabular-nums">
        {ticks.map((t) => (
          <span key={t.v} className="absolute right-0 -translate-y-1/2" style={{ top: `${(t.y / H) * 100}%` }}>
            {t.v}
          </span>
        ))}
      </div>

      <div
        ref={ref}
        className="relative h-48 flex-1 touch-none"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`Biểu đồ điểm qua ${points.length} câu đố tính điểm, từ ${points[0].rating} đến ${points.at(-1)!.rating}`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          {ticks.map((t) => (
            <line key={t.v} x1={0} x2={W} y1={t.y} y2={t.y} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Last value, labelled directly at the end of the line. */}
        {hover === null && (
          <span
            className="absolute size-2.5 -translate-1/2 rounded-full bg-current ring-2 ring-card"
            style={{ left: '100%', top: `${yPct(points.at(-1)!.rating)}%` }}
          />
        )}

        {current && (
          <>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-muted-foreground/50" style={{ left: `${xPct(hover!)}%` }} />
            <span
              className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-current ring-2 ring-card"
              style={{ left: `${xPct(hover!)}%`, top: `${yPct(current.rating)}%` }}
            />
            <div
              className="pointer-events-none absolute top-0 z-10 rounded-md border bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-md"
              style={{
                left: `${xPct(hover!)}%`,
                transform: `translateX(${xPct(hover!) > 70 ? 'calc(-100% - 8px)' : '8px'})`,
              }}
            >
              <p className="font-semibold tabular-nums">{current.rating}</p>
              <p className="text-muted-foreground">
                Câu thứ {hover! + 1} · {dateFormat.format(current.at)}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

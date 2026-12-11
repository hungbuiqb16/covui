import { BarChart3, Loader2, RefreshCw, SkipBack, SkipForward } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SectionCard } from '@/components/common/SectionCard'
import { Button } from '@/components/ui/button'
import { CLASS_META, CLASS_ORDER, EvalGraph, MoveBadge, type Color, type MoveClass } from '@/features/game'
import { cn } from '@/utils/cn'
import { useReviewedPlies } from '../hooks/useReviewedPlies'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'
import { mainline } from '../tree'

function useMainline() {
  const tree = useAnalysisBoard((s) => s.tree)
  return useMemo(() => mainline(tree), [tree])
}

function Summary() {
  const headers = useAnalysisBoard((s) => s.headers)
  const { classes, accuracy, positions } = useBoardReview()
  const sides: { color: Color; name: string }[] = [
    { color: 'w', name: headers.White ?? 'Trắng' },
    { color: 'b', name: headers.Black ?? 'Đen' },
  ]
  // Move i was played by the side to move in position i.
  const count = (color: Color, cls: string) => classes.filter((c, i) => c === cls && positions[i]?.turn === color).length

  return (
    <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1 text-sm">
      <span />
      {sides.map((s) => (
        <span key={s.color} className="w-16 truncate text-center text-xs text-muted-foreground" title={s.name}>
          {s.name}
        </span>
      ))}

      <span className="font-medium">Độ chính xác</span>
      {sides.map((s) => (
        <span key={s.color} className="rounded bg-foreground py-0.5 text-center text-sm font-bold text-background tabular-nums">
          {accuracy[s.color]?.toFixed(1) ?? '–'}
        </span>
      ))}

      {CLASS_ORDER.map((cls) => (
        <div key={cls} className="contents">
          <span className="flex items-center gap-2 text-xs">
            <MoveBadge cls={cls} className="size-3.5" /> {CLASS_META[cls].label}
          </span>
          {sides.map((s) => (
            <span key={s.color} className="text-center text-xs font-semibold tabular-nums" style={{ color: CLASS_META[cls].color }}>
              {count(s.color, cls)}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/** Node ids of the reviewed line, index = ply. */
function useReviewedIds() {
  const plies = useReviewedPlies()
  return useMemo(() => [...plies.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id), [plies])
}

/** Ply of the current node on the reviewed line, or of its closest ancestor on it (inside a variation). */
function useCurrentReviewedPly(): number {
  const plies = useReviewedPlies()
  return useAnalysisBoard((s) => {
    for (let node = s.tree.nodes[s.currentId]; node; node = s.tree.nodes[node.parentId ?? '']) {
      const ply = plies.get(node.id)
      if (ply !== undefined) return ply
    }
    return 0
  })
}

function ReviewGraph() {
  const { evals, classes, moves } = useBoardReview()
  const currentId = useAnalysisBoard((s) => s.currentId)
  const goTo = useAnalysisBoard((s) => s.goTo)
  const plies = useReviewedPlies()
  const ids = useReviewedIds()

  return (
    <EvalGraph
      evals={evals}
      classes={classes}
      total={moves.length}
      ply={plies.get(currentId) ?? null}
      onSelect={(ply) => ids[ply] && goTo(ids[ply])}
    />
  )
}

const ERRORS = new Set<MoveClass>(['inaccuracy', 'mistake', 'miss', 'blunder'])
type SideFilter = Color | 'all'

/** Jump between the errors (inaccuracies and worse) of one or both sides. */
function MistakeNav() {
  const headers = useAnalysisBoard((s) => s.headers)
  const goTo = useAnalysisBoard((s) => s.goTo)
  const { classes, positions } = useBoardReview()
  const ids = useReviewedIds()
  const current = useCurrentReviewedPly()
  const [side, setSide] = useState<SideFilter>('all')

  // Plies (1-based) of the errors on the board's line; positions[ply - 1].turn is the side that moved.
  const errors = classes.flatMap((cls, i) =>
    cls && ERRORS.has(cls) && ids[i + 1] && (side === 'all' || positions[i]?.turn === side) ? [i + 1] : [],
  )
  const prev = errors.findLast((p) => p < current)
  const next = errors.find((p) => p > current)
  const index = errors.indexOf(current)

  const filters: { value: SideFilter; label: string }[] = [
    { value: 'all', label: 'Cả hai' },
    { value: 'w', label: headers.White ?? 'Trắng' },
    { value: 'b', label: headers.Black ?? 'Đen' },
  ]

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-3 rounded-md border p-0.5" role="group" aria-label="Lọc theo bên">
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setSide(f.value)}
            className={cn(
              'truncate rounded px-1.5 py-0.5 text-xs text-muted-foreground',
              side === f.value && 'bg-gold/20 font-medium text-foreground',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
        <Button
          variant="outline"
          onClick={() => prev && goTo(ids[prev])}
          disabled={!prev}
          className="h-8 gap-1.5 rounded-md bg-card text-xs [&_svg]:size-3.5!"
        >
          <SkipBack /> Lỗi trước
        </Button>
        <span className="min-w-12 text-center text-xs text-muted-foreground tabular-nums">
          {errors.length === 0 ? 'Không có lỗi' : `${index >= 0 ? index + 1 : '–'}/${errors.length}`}
        </span>
        <Button
          variant="outline"
          onClick={() => next && goTo(ids[next])}
          disabled={!next}
          className="h-8 gap-1.5 rounded-md bg-card text-xs [&_svg]:size-3.5!"
        >
          Lỗi tiếp <SkipForward />
        </Button>
      </div>
    </div>
  )
}

export function ReviewCard() {
  const line = useMainline()
  const startFen = useAnalysisBoard((s) => s.startFen)
  const { status, error, moves, evals, positions, analyze } = useBoardReview()

  const stale = status !== 'idle' && line.map((n) => n.move!.lan).join(' ') !== moves.join(' ')
  const done = evals.filter(Boolean).length
  const progress = (done / Math.max(positions.length, 1)) * 100
  const start = () => analyze(line.map((n) => n.move!), startFen)

  return (
    <SectionCard title="Phân tích toàn ván" icon={BarChart3} size="sm" className="p-3">
      {status === 'idle' ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Stockfish đánh giá từng nước của nhánh chính: độ chính xác của mỗi bên, các nước hay, sai lầm và biểu đồ
            lợi thế.
          </p>
          <Button onClick={start} disabled={line.length === 0} className="h-8 w-full rounded-md text-xs font-semibold">
            <BarChart3 /> Phân tích {line.length > 0 ? `${line.length} nước` : ''}
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {status === 'running' && (
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" /> Đang phân tích ({done}/{positions.length})…
              </p>
              <div className="h-1 overflow-hidden rounded-full bg-track">
                <div className="h-full bg-gold transition-[width]" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
          {status === 'error' && (
            <div className="flex items-center gap-2 text-xs text-destructive">
              <span className="flex-1">Lỗi phân tích: {error}</span>
              {!stale && (
                <Button size="xs" variant="outline" onClick={start} disabled={line.length === 0}>
                  <RefreshCw /> Thử lại
                </Button>
              )}
            </div>
          )}
          {stale && (
            <div className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-2.5 py-1.5 text-xs">
              <span className="flex-1">Nhánh chính đã thay đổi so với lần phân tích.</span>
              <Button size="xs" variant="outline" onClick={start} disabled={line.length === 0}>
                <RefreshCw /> Phân tích lại
              </Button>
            </div>
          )}
          <ReviewGraph />
          <MistakeNav />
          <Summary />
        </div>
      )}
    </SectionCard>
  )
}

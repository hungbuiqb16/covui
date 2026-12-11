import { GitBranchPlus, GraduationCap, Star } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { CLASS_META, describeMove, formatEval, MoveBadge, MoveSan } from '@/features/game'
import { cn } from '@/utils/cn'
import { useReviewedPlies } from '../hooks/useReviewedPlies'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'
import { moveNumber } from '../tree'

/** Coach comment on the current move once the full review has classified it. */
export function MoveInsight() {
  const currentId = useAnalysisBoard((s) => s.currentId)
  const node = useAnalysisBoard((s) => s.tree.nodes[s.currentId])
  const headers = useAnalysisBoard((s) => s.headers)
  const ply = useReviewedPlies().get(currentId)
  const cls = useBoardReview((s) => (ply ? s.classes[ply - 1] : undefined))
  const before = useBoardReview((s) => (ply ? s.evals[ply - 1] : undefined))
  const after = useBoardReview((s) => (ply ? s.evals[ply] : undefined))
  const showBest = useBoardReview((s) => s.showBest)
  const { toggleBest, clearToggles } = useBoardReview.getState()

  // The best-move preview applies to one move only.
  useEffect(() => clearToggles(), [currentId, clearToggles])

  const move = node.move
  if (!move || !cls || !before || !after) return null

  const best = before.best
  const isBest = cls === 'best' || cls === 'great'
  const side = move.color === 'w' ? (headers.White ?? 'Trắng') : (headers.Black ?? 'Đen')

  const tryBest = () => {
    if (!best || !node.parentId) return
    const board = useAnalysisBoard.getState()
    board.goTo(node.parentId)
    board.playMoves([best])
  }

  return (
    <div className="flex gap-2.5">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/20 text-gold">
        <GraduationCap className="size-5" />
      </div>
      <div className="relative min-w-0 flex-1 space-y-2 rounded-lg bg-panel-2 px-3 py-2 text-sm">
        {/* Speech-bubble tail */}
        <span className="absolute top-3 -left-1.5 size-3 rotate-45 bg-panel-2" />
        <div className="relative flex items-start gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] text-muted-foreground">
              Nước {moveNumber(move)} · {side}
            </p>
            <p className="flex flex-wrap items-center gap-1.5 font-semibold">
              <MoveBadge cls={cls} />
              <MoveSan move={move} />
              <span style={CLASS_META[cls].notable ? { color: CLASS_META[cls].color } : undefined}>{CLASS_META[cls].phrase}</span>
            </p>
            <p className="text-xs text-foreground/80">{describeMove(move)}</p>
            {best && !isBest && (
              <p className="text-xs leading-relaxed">
                Tốt hơn là <MoveSan move={best} className="font-semibold text-green-500" />: {describeMove(best)}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Đánh giá: {formatEval(before)} → {formatEval(after)}
            </p>
          </div>
          <span className="shrink-0 rounded bg-foreground px-1.5 py-0.5 text-xs font-bold text-background tabular-nums">
            {formatEval(after)}
          </span>
        </div>
        {best && !isBest && (
          <div className="relative grid grid-cols-2 gap-1.5">
            <Button
              variant="outline"
              onClick={toggleBest}
              className={cn('h-7 gap-1.5 rounded-md bg-card text-xs [&_svg]:size-3.5!', showBest && 'border-green-600/60 bg-green-600/10')}
            >
              <Star /> {showBest ? 'Ẩn nước tốt nhất' : 'Xem nước tốt nhất'}
            </Button>
            <Button
              variant="outline"
              onClick={tryBest}
              title="Đi nước tốt nhất thành một nhánh mới để phân tích tiếp"
              className="h-7 gap-1.5 rounded-md bg-card text-xs [&_svg]:size-3.5!"
            >
              <GitBranchPlus /> Đi thử nước này
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

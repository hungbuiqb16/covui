import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  GraduationCap,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  Star,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/utils/cn'
import { MoveSan } from '../../components/MoveSan'
import { OPTION_ACTIVE, OPTION_IDLE } from '../../components/option-styles'
import { useGameStore } from '../../store/useGameStore'
import type { Move } from '../../types'
import { describeMove } from '../../utils/describe-move'
import { CLASS_META } from '../classify'
import { formatEval } from '../format'
import { useReviewStore } from '../useReviewStore'
import { EvalGraph } from './EvalGraph'
import { MoveBadge } from './MoveBadge'

const AUTOPLAY_MS = 1400

function useReviewPosition() {
  const history = useGameStore((s) => s.history)
  const ply = useGameStore((s) => s.review?.ply ?? s.history.length)
  return { history, ply, move: history[ply - 1] as Move | undefined }
}

/** Coach-style comment on the current move. */
function CoachComment() {
  const { history, ply, move } = useReviewPosition()
  const playerColor = useGameStore((s) => s.playerColor)
  const { status, evals, classes, accuracy, explain, showBest } = useReviewStore()

  const cls = classes[ply - 1]
  const before = evals[ply - 1]
  const after = evals[ply]
  const analysed = evals.filter(Boolean).length

  let body
  if (!move) {
    body =
      status === 'running' ? (
        <p className="flex items-center gap-1.5">
          <Loader2 className="size-3.5 animate-spin" /> Stockfish đang phân tích ván đấu ({analysed}/{history.length + 1})…
        </p>
      ) : (
        <p>
          Độ chính xác của bạn: <b>{accuracy[playerColor]?.toFixed(1) ?? '–'}%</b>. Bấm <b>Tiếp theo</b> để xem nhận xét từng nước.
        </p>
      )
  } else if (!cls || !after) {
    body = (
      <p className="flex items-center gap-1.5 text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Đang phân tích nước này…
      </p>
    )
  } else {
    const best = before?.best
    const isBest = cls === 'best' || cls === 'great'
    body = (
      <div className="space-y-1.5">
        <p className="flex flex-wrap items-center gap-1.5 font-semibold">
          <MoveBadge cls={cls} />
          <MoveSan move={move} />
          <span>{CLASS_META[cls].phrase}</span>
        </p>
        {showBest && best && !isBest && (
          <p className="flex flex-wrap items-center gap-1 text-xs">
            <Star className="size-3.5 fill-green-600 text-green-600" /> Nước tốt nhất là <MoveSan move={best} className="font-semibold" />
          </p>
        )}
        {explain && (
          <div className="space-y-1 text-xs leading-relaxed text-foreground/85">
            <p>{describeMove(move)}</p>
            {best && !isBest && (
              <p>
                Tốt hơn là <MoveSan move={best} className="font-semibold" />: {describeMove(best)}
              </p>
            )}
            {before && (
              <p className="text-muted-foreground">
                Đánh giá: {formatEval(before)} → {formatEval(after)}
              </p>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex gap-2.5">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/20 text-gold">
        <GraduationCap className="size-5" />
      </div>
      <div className="relative min-w-0 flex-1 rounded-lg bg-panel-2 px-3 py-2 text-sm">
        {/* Speech-bubble tail */}
        <span className="absolute top-3 -left-1.5 size-3 rotate-45 bg-panel-2" />
        <div className="relative flex items-start gap-2">
          <div className="min-w-0 flex-1">
            {move && (
              <p className="mb-0.5 text-[11px] text-muted-foreground">
                Nước {Math.ceil(ply / 2)} · {move.color === playerColor ? 'Bạn' : 'Stockfish'}
              </p>
            )}
            {body}
          </div>
          {after && (
            <span className="shrink-0 rounded bg-foreground px-1.5 py-0.5 text-xs font-bold text-background tabular-nums">
              {formatEval(after)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function CoachActions() {
  const { history, ply } = useReviewPosition()
  const reviewPly = useGameStore((s) => s.reviewPly)
  const { classes, evals, explain, showBest, toggleExplain, toggleBest } = useReviewStore()
  const cls = classes[ply - 1]
  const best = evals[ply - 1]?.best
  const isBest = cls === 'best' || cls === 'great'

  return (
    <div className="grid grid-cols-3 gap-1.5">
      <Button
        variant="outline"
        onClick={toggleExplain}
        disabled={!cls}
        aria-pressed={explain}
        className={cn('h-8 gap-1.5 rounded-md text-xs [&_svg]:size-3.5!', explain ? OPTION_ACTIVE : OPTION_IDLE)}
      >
        <Lightbulb /> Giải thích
      </Button>
      <Button
        variant="outline"
        onClick={toggleBest}
        disabled={!cls || !best || isBest}
        title={isBest ? 'Đây đã là nước tốt nhất' : undefined}
        aria-pressed={showBest}
        className={cn('h-8 gap-1.5 rounded-md text-xs [&_svg]:size-3.5!', showBest ? OPTION_ACTIVE : OPTION_IDLE)}
      >
        <Star /> Tốt nhất
      </Button>
      <Button
        onClick={() => reviewPly(ply + 1)}
        disabled={ply >= history.length}
        className="h-8 gap-1.5 rounded-md bg-green-600 text-xs font-semibold text-white hover:bg-green-600/90 [&_svg]:size-3.5!"
      >
        <ArrowRight /> Tiếp theo
      </Button>
    </div>
  )
}

function ReviewMoveList() {
  const { history, ply } = useReviewPosition()
  const reviewPly = useGameStore((s) => s.reviewPly)
  const classes = useReviewStore((s) => s.classes)
  const listRef = useRef<HTMLDivElement>(null)

  // Keep the current move in view.
  useEffect(() => {
    const list = listRef.current
    const item = list?.querySelector<HTMLElement>(`[data-ply="${ply}"]`)
    if (list && item) list.scrollTop = item.offsetTop - list.clientHeight / 2
  }, [ply])

  const cell = (move: Move | undefined, index: number) => {
    if (!move) return <span />
    const cls = classes[index]
    const notable = cls && CLASS_META[cls].notable
    return (
      <button
        type="button"
        data-ply={index + 1}
        onClick={() => reviewPly(index + 1)}
        className={cn(
          'flex w-fit items-center gap-1 rounded px-1.5 py-0.5 font-medium hover:bg-gold/15',
          ply === index + 1 && 'bg-gold/25',
        )}
        style={notable ? { color: CLASS_META[cls].color } : undefined}
      >
        {notable && <MoveBadge cls={cls} className="size-3.5" />}
        <MoveSan move={move} />
      </button>
    )
  }

  return (
    <div ref={listRef} className="relative max-h-[200px] overflow-y-auto rounded-md bg-inset/40 pr-1 text-sm">
      {Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => (
        <div key={i} className="grid grid-cols-[2.25rem_1fr_1fr] items-center px-2 py-0.5 odd:bg-panel-2/60">
          <span className="text-xs text-muted-foreground">{i + 1}.</span>
          {cell(history[i * 2], i * 2)}
          {cell(history[i * 2 + 1], i * 2 + 1)}
        </div>
      ))}
    </div>
  )
}

function ReviewNav() {
  const { history, ply } = useReviewPosition()
  const reviewPly = useGameStore((s) => s.reviewPly)
  const [playing, setPlaying] = useState(false)

  // Autoplay: step forward until the end of the game.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const { review, history } = useGameStore.getState()
      const current = review?.ply ?? history.length
      if (current >= history.length) setPlaying(false)
      else reviewPly(current + 1)
    }, AUTOPLAY_MS)
    return () => clearInterval(id)
  }, [playing, reviewPly])

  const atEnd = ply >= history.length
  const buttons: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean }[] = [
    { icon: ChevronsLeft, label: 'Đầu ván', onClick: () => reviewPly(0), disabled: ply === 0 },
    { icon: ChevronLeft, label: 'Nước trước', onClick: () => reviewPly(ply - 1), disabled: ply === 0 },
    {
      icon: playing ? Pause : Play,
      label: playing ? 'Tạm dừng' : 'Tự động phát',
      onClick: () => {
        if (!playing && atEnd) reviewPly(0)
        setPlaying(!playing)
      },
    },
    { icon: ChevronRight, label: 'Nước sau', onClick: () => reviewPly(ply + 1), disabled: atEnd },
    { icon: ChevronsRight, label: 'Cuối ván', onClick: () => reviewPly(history.length), disabled: atEnd },
  ]

  return (
    <div className="grid grid-cols-5 gap-1.5">
      {buttons.map(({ icon: Icon, label, onClick, disabled }) => (
        <Button
          key={label}
          variant="outline"
          title={label}
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          className="h-8 rounded-md bg-card"
        >
          <Icon />
        </Button>
      ))}
    </div>
  )
}

function GameEvalGraph() {
  const evals = useReviewStore((s) => s.evals)
  const classes = useReviewStore((s) => s.classes)
  const { history, ply } = useReviewPosition()
  const reviewPly = useGameStore((s) => s.reviewPly)
  return <EvalGraph evals={evals} classes={classes} total={history.length} ply={ply} onSelect={reviewPly} />
}

/** Side panel shown while reviewing a finished game. */
export function ReviewPanel() {
  const exitReview = useGameStore((s) => s.exitReview)
  const ply = useGameStore((s) => s.review?.ply ?? s.history.length)
  const { status, error, clearToggles } = useReviewStore()
  const evals = useReviewStore((s) => s.evals.filter(Boolean).length)
  const total = useReviewStore((s) => s.positions.length)

  // Explanation / best-move toggles apply to one move only.
  useEffect(() => clearToggles(), [ply, clearToggles])

  return (
    <Card className="gap-3 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="size-7" title="Quay lại kết quả" onClick={exitReview}>
          <ArrowLeft />
        </Button>
        <h2 className="flex-1 text-sm font-semibold">Xem lại ván đấu</h2>
        {status === 'running' && (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Loader2 className="size-3 animate-spin" /> {Math.round((evals / Math.max(total, 1)) * 100)}%
          </span>
        )}
      </div>
      {status === 'running' && (
        <div className="h-1 overflow-hidden rounded-full bg-track">
          <div className="h-full bg-gold transition-[width]" style={{ width: `${(evals / Math.max(total, 1)) * 100}%` }} />
        </div>
      )}
      {status === 'error' && <p className="text-xs text-destructive">Lỗi phân tích: {error}</p>}

      <CoachComment />
      <CoachActions />
      <ReviewMoveList />
      <GameEvalGraph />
      <ReviewNav />
    </Card>
  )
}

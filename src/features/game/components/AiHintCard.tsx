import { Eye, Lightbulb, Loader2 } from 'lucide-react'
import { SectionCard } from '@/components/common/SectionCard'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import { MAX_HINTS, MIN_HINT_DEPTH } from '../constants'
import { useAnalysisStore } from '../store/useAnalysisStore'
import { useGameStore } from '../store/useGameStore'
import { describeMove, describeNudge } from '../utils/describe-move'
import { formatScore } from '../utils/engine'
import { MoveSan } from './MoveSan'
import { PieceIcon } from './PieceIcon'

function HintBody() {
  const phase = useGameStore((s) => s.phase)
  const isPlayerTurn = useGameStore((s) => s.turn === s.playerColor)
  const aiThinking = useGameStore((s) => s.aiThinking)
  const hint = useGameStore((s) => s.hint)
  const hintsUsed = useGameStore((s) => s.hintsUsed)
  const requestHint = useGameStore((s) => s.requestHint)
  const fen = useGameStore((s) => s.fen)
  const ready = useAnalysisStore((s) => s.fen === fen && s.lines.length > 0 && s.depth >= MIN_HINT_DEPTH)

  const left = MAX_HINTS - hintsUsed

  if (phase === 'idle') {
    return <p className="text-sm text-muted-foreground">Mỗi ván có {MAX_HINTS} lượt gợi ý. Bắt đầu ván đấu để sử dụng.</p>
  }
  if (phase === 'over') {
    return (
      <p className="text-sm text-muted-foreground">
        Ván đấu đã kết thúc. Bạn đã dùng {hintsUsed}/{MAX_HINTS} lượt gợi ý.
      </p>
    )
  }
  if (!isPlayerTurn || aiThinking) return <p className="text-sm text-muted-foreground">Đang chờ Stockfish đi…</p>

  // Level 2: the exact move
  if (hint?.level === 2) {
    const { move, score } = hint.line
    return (
      <div className="flex gap-2.5 rounded-lg border border-green-600/40 bg-green-900/25 p-2.5">
        <PieceIcon type={move.piece} color={move.color} className="size-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <MoveSan move={move} className="text-base font-bold text-green-400" />
            <span className="text-xs text-muted-foreground tabular-nums">{formatScore(score)}</span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-foreground/85">{describeMove(move)}</p>
        </div>
      </div>
    )
  }

  // Level 1: a nudge, with the option to reveal the move (free)
  if (hint?.level === 1) {
    const { move } = hint.line
    return (
      <div className="space-y-2">
        <div className="flex gap-2.5 rounded-lg border border-sky-500/40 bg-sky-900/25 p-2.5">
          <PieceIcon type={move.piece} color={move.color} className="size-8 shrink-0" />
          <p className="self-center text-xs leading-relaxed text-foreground/90">{describeNudge(move)}</p>
        </div>
        <Button
          variant="outline"
          onClick={requestHint}
          className="h-8 w-full gap-1.5 rounded-md bg-transparent text-xs dark:bg-transparent [&_svg]:size-3.5!"
        >
          <Eye /> Xem nước đi cụ thể
        </Button>
      </div>
    )
  }

  // No hint revealed for this position yet
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        {left > 0
          ? 'Gợi ý cho biết nên chú ý điều gì trước, bấm thêm lần nữa mới hiện nước đi cụ thể.'
          : 'Bạn đã dùng hết lượt gợi ý của ván này.'}
      </p>
      <Button
        onClick={requestHint}
        disabled={left <= 0 || !ready}
        className="h-8 w-full gap-1.5 rounded-md text-xs font-semibold [&_svg]:size-3.5!"
      >
        {left > 0 && !ready ? <Loader2 className="animate-spin" /> : <Lightbulb />}
        {left <= 0 ? 'Hết lượt gợi ý' : ready ? 'Xem gợi ý' : 'Đang phân tích…'}
      </Button>
    </div>
  )
}

function HintCounter() {
  const left = useGameStore((s) => MAX_HINTS - s.hintsUsed)
  return (
    <span
      title="Số lượt gợi ý còn lại"
      className={cn(
        'rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums',
        left > 0 ? 'border-gold/40 text-gold' : 'text-muted-foreground',
      )}
    >
      {left}/{MAX_HINTS}
    </span>
  )
}

export function AiHintCard() {
  return (
    <div className="relative">
      <SectionCard title="Gợi ý của AI" icon={Lightbulb} iconClassName="fill-gold/30" size="sm" className="p-3">
        <HintBody />
      </SectionCard>
      {/* Remaining-hints badge, aligned with the card title */}
      <div className="pointer-events-none absolute top-3 right-3">
        <HintCounter />
      </div>
    </div>
  )
}

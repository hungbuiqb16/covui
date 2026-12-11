import { Cpu, Loader2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { describeScore, formatEval, formatScore, MoveSan } from '@/features/game'
import { cn } from '@/utils/cn'
import { useCurrentEval } from '../hooks/useCurrentEval'
import { MULTI_PV_OPTIONS, useLiveEngine, type PvLine } from '../hooks/useLiveEngine'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { moveNumber } from '../tree'

/** One engine line; clicking a move plays the line up to it. */
function LineRow({ line }: { line: PvLine }) {
  const playMoves = useAnalysisBoard((s) => s.playMoves)

  return (
    <div className={cn('flex gap-2 rounded-md px-2 py-1.5 text-sm', line.rank === 1 ? 'bg-green-900/25' : 'bg-panel-2')}>
      <span
        className={cn(
          'h-fit w-14 shrink-0 rounded px-1 py-0.5 text-center text-xs font-bold tabular-nums',
          line.score.value >= 0 ? 'bg-[#f0f0f0] text-[#403d39]' : 'bg-[#403d39] text-[#f0f0f0]',
        )}
      >
        {formatScore(line.score)}
      </span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 leading-tight">
        {line.moves.map((move, i) => (
          <span key={i} className="inline-flex items-center">
            {(move.color === 'w' || i === 0) && (
              <span className="mr-0.5 text-xs text-muted-foreground">
                {moveNumber(move)}
                {move.color === 'w' ? '.' : '...'}
              </span>
            )}
            <button
              type="button"
              onClick={() => playMoves(line.moves.slice(0, i + 1))}
              className={cn('rounded px-0.5 hover:bg-gold/20', i === 0 && 'font-semibold')}
            >
              <MoveSan move={move} />
            </button>
          </span>
        ))}
      </div>
    </div>
  )
}

function EngineBody() {
  const fen = useAnalysisBoard((s) => s.fen)
  const { enabled, status, lines, depth, error, fen: analysedFen } = useLiveEngine()
  const evaluation = useCurrentEval()

  if (evaluation?.final) {
    return (
      <p className="py-3 text-center text-sm text-muted-foreground">
        Ván cờ đã kết thúc ở thế này ({formatEval(evaluation)}), không còn nước đi để phân tích.
      </p>
    )
  }
  if (!enabled) return <p className="py-3 text-center text-sm text-muted-foreground">Stockfish đang tắt.</p>
  if (status === 'error') return <p className="py-3 text-center text-sm text-destructive">Lỗi Stockfish: {error}</p>

  const current = analysedFen === fen ? lines : []
  if (!current.length) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {status === 'loading' ? 'Đang tải Stockfish…' : 'Đang phân tích…'}
        </div>
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="flex-1">{describeScore(current[0].score)}</span>
        <span className="flex items-center gap-1" title="Độ sâu tìm kiếm">
          {status === 'running' && <Loader2 className="size-3 animate-spin" />}
          độ sâu {depth}
        </span>
      </div>
      {current.map((line) => (
        <LineRow key={line.rank} line={line} />
      ))}
    </div>
  )
}

export function EnginePanel() {
  const { enabled, multiPv, toggle, setMultiPv } = useLiveEngine()

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Cpu className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Stockfish 19</h2>
        <div className="flex rounded-md border p-0.5" role="group" aria-label="Số phương án">
          {MULTI_PV_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setMultiPv(n)}
              title={`${n} phương án`}
              className={cn(
                'w-6 rounded text-xs font-medium text-muted-foreground',
                multiPv === n && 'bg-gold/20 text-foreground',
              )}
            >
              {n}
            </button>
          ))}
        </div>
        <Switch checked={enabled} onCheckedChange={toggle} aria-label="Bật/tắt Stockfish" />
      </div>
      <EngineBody />
    </Card>
  )
}

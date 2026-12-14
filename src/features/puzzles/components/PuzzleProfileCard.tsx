import { Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/utils/cn'
import { RATED_MODES } from '../constants'
import { usePuzzleProfile } from '../store/usePuzzleProfile'
import { PROVISIONAL_RD } from '../utils/glicko'
import { practiceAttempts, summarize } from '../utils/stats'

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-md bg-panel-2 px-2 py-1.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn('text-sm font-semibold tabular-nums', className)}>{value}</p>
    </div>
  )
}

/** Puzzle rating and a summary of the results so far. */
export function PuzzleProfileCard() {
  const rating = usePuzzleProfile((s) => s.rating)
  const attempts = usePuzzleProfile((s) => s.attempts)
  const streak = usePuzzleProfile((s) => s.streak)
  const bestStreak = usePuzzleProfile((s) => s.bestStreak)

  const stats = useMemo(() => {
    const last = attempts.at(-1)
    return { ...summarize(practiceAttempts(attempts)), lastDelta: last && RATED_MODES.has(last.mode) ? last.after - last.before : null }
  }, [attempts])

  const provisional = rating.rd > PROVISIONAL_RD

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Trophy className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Điểm câu đố</h2>
        <span
          className="text-xl font-bold tabular-nums"
          title={provisional ? 'Điểm tạm thời, sẽ chính xác hơn sau vài chục câu' : undefined}
        >
          {Math.round(rating.rating)}
        </span>
        {provisional && <span className="text-[11px] text-muted-foreground">tạm tính</span>}
        {stats.lastDelta !== null && stats.lastDelta !== 0 && (
          <span className={cn('text-xs font-semibold tabular-nums', stats.lastDelta > 0 ? 'text-green-400' : 'text-red-400')}>
            {stats.lastDelta > 0 ? '+' : ''}
            {stats.lastDelta}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <Stat label="Đúng / Sai" value={`${stats.solved} / ${stats.failed}`} />
        <Stat label="Độ chính xác" value={stats.accuracy === null ? '–' : `${stats.accuracy}%`} />
        <Stat label="TG giải TB" value={stats.avgSeconds === null ? '–' : `${stats.avgSeconds}s`} />
        <Stat label="Chuỗi đúng" value={String(streak)} className={streak >= 3 ? 'text-gold' : undefined} />
        <Stat label="Chuỗi dài nhất" value={String(bestStreak)} />
        <Stat label="Tổng số câu" value={String(stats.total)} />
      </div>
    </Card>
  )
}

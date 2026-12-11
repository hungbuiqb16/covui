import { Flag, HeartPulse, Play, RotateCcw, Timer, Trophy, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/utils/cn'
import { RUN_LIVES } from '../constants'
import { bestRun, usePuzzleProfile, type RunVariant } from '../store/usePuzzleProfile'
import { usePuzzleSession } from '../store/usePuzzleSession'

const RULES = {
  rush: 'Giải càng nhiều câu càng tốt trước khi hết giờ. Câu khó dần, sai 3 câu là dừng. Không có gợi ý.',
  survival: 'Không giới hạn thời gian, câu khó dần sau mỗi câu đúng. Chỉ cần sai 1 câu là kết thúc.',
}

/** Remaining time of a Rush, refreshed a few times per second. */
function useRemaining(endsAt: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (endsAt === null) return
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [endsAt])
  return endsAt === null ? null : Math.max(0, endsAt - now)
}

const formatClock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Start screen, live score and final result of a Rush / Survival run. */
export function RunPanel() {
  const run = usePuzzleSession((s) => s.run)
  const rushMinutes = usePuzzleSession((s) => s.rushMinutes)
  const feedback = usePuzzleSession((s) => s.feedback)
  const catalogReady = usePuzzleSession((s) => s.catalogStatus === 'ready')
  const { startRun, stopRun } = usePuzzleSession.getState()
  const runs = usePuzzleProfile((s) => s.runs)
  const remaining = useRemaining(run?.status === 'running' ? run.endsAt : null)

  if (!run) return null
  const variant: RunVariant = run.mode === 'rush' ? `rush${rushMinutes}` : 'survival'
  const title = run.mode === 'rush' ? `Đua giờ · ${rushMinutes} phút` : 'Sinh tồn'
  const Icon = run.mode === 'rush' ? Timer : HeartPulse
  const lives = RUN_LIVES[run.mode]

  return (
    <Card className="gap-3 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">{title}</h2>
        <span className="text-xs text-muted-foreground">Kỷ lục: {bestRun(runs, variant)}</span>
      </div>

      {run.status === 'ready' && (
        <>
          <p className="text-sm text-muted-foreground">{RULES[run.mode]}</p>
          <Button
            onClick={startRun}
            disabled={!catalogReady}
            className="h-10 gap-1.5 rounded-md bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-semibold"
          >
            <Play /> Bắt đầu
          </Button>
        </>
      )}

      {run.status === 'running' && (
        <>
          <div className="grid grid-cols-3 items-center gap-2 text-center">
            <div>
              <p className="text-[11px] text-muted-foreground">Điểm</p>
              <p className="text-3xl font-bold text-gold tabular-nums">
                {run.score}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">{remaining === null ? 'Câu' : 'Còn lại'}</p>
              <p
                className={cn(
                  'text-2xl font-bold tabular-nums',
                  remaining !== null && remaining < 15_000 && 'text-red-400',
                )}
              >
                {remaining === null ? run.seen.length : formatClock(remaining)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Lỗi</p>
              <div className="mt-1 flex justify-center gap-1" aria-label={`${run.mistakes}/${lives} lỗi`}>
                {Array.from({ length: lives }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      'grid size-5 place-items-center rounded-full border',
                      i < run.mistakes ? 'border-red-500 bg-red-500/80 text-white' : 'border-muted-foreground/50',
                    )}
                  >
                    {i < run.mistakes && <X className="size-3" strokeWidth={3} />}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <p
            className={cn(
              'text-center text-sm font-medium',
              feedback?.kind === 'correct' && 'text-green-400',
              feedback?.kind === 'wrong' && 'text-red-400',
            )}
          >
            {feedback?.kind === 'wrong' ? 'Sai rồi!' : feedback?.kind === 'correct' ? 'Chính xác!' : 'Tìm nước tốt nhất.'}
          </p>
          <Button variant="outline" onClick={stopRun} className="h-8 gap-1.5 bg-card text-xs">
            <Flag /> Kết thúc lượt chơi
          </Button>
        </>
      )}

      {run.status === 'over' && (
        <>
          <div className="space-y-1 rounded-lg bg-panel-2 py-4 text-center">
            {run.newBest && (
              <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-gold">
                <Trophy className="size-4" /> Kỷ lục mới!
              </p>
            )}
            <p className="text-5xl font-bold tabular-nums">
              {run.score}
            </p>
            <p className="text-xs text-muted-foreground">
              câu đúng · {run.mistakes} lỗi · {run.seen.length} câu đã gặp
            </p>
          </div>
          <Button
            onClick={startRun}
            className="h-10 gap-1.5 rounded-md bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-semibold"
          >
            <RotateCcw /> Chơi lại
          </Button>
        </>
      )}
    </Card>
  )
}

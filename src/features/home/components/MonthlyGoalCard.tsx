import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { MONTHLY_GOAL } from '../data/mock'

function TargetIcon() {
  return (
    <svg className="size-10 shrink-0" viewBox="0 0 48 48" aria-hidden>
      <circle cx="22" cy="26" r="18" fill="#e0a21a" />
      <circle cx="22" cy="26" r="12" fill="#1a1406" />
      <circle cx="22" cy="26" r="8" fill="#e0a21a" />
      <circle cx="22" cy="26" r="3.5" fill="#1a1406" />
      <path d="M22 26L40 8" stroke="#f5d27a" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 6l6 0-2 6z" fill="#f5d27a" />
    </svg>
  )
}

export function MonthlyGoalCard() {
  const { description, current, target } = MONTHLY_GOAL
  const percent = Math.min(100, Math.round((current / target) * 100))

  return (
    <Card className="flex-row items-center gap-4 rounded-xl px-4 py-3 shadow-none">
      <TargetIcon />
      <div className="flex-1">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">Mục tiêu tháng</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{description}</div>
          </div>
          <div className="text-sm font-semibold tabular-nums">
            {current} / {target}
          </div>
        </div>
        <Progress
          value={percent}
          className="mt-2 h-2 bg-track"
          indicatorClassName="rounded-full bg-gradient-to-r from-gold-dark to-gold"
        />
      </div>
    </Card>
  )
}

import { Check } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { usePuzzleActivity } from '@/features/puzzles'
import { WEEK_LABELS } from '../data/content'

export function StreakCard() {
  // Days with at least one puzzle played (the only practice tracked per day so far).
  const { streakDays, week } = usePuzzleActivity()

  return (
    <Card className="flex-row flex-wrap items-center gap-4 rounded-xl px-4 py-3 shadow-none">
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden>
          🔥
        </span>
        <div>
          <div className="text-sm font-semibold">Chuỗi luyện tập</div>
          <div className="text-sm">
            <span className="text-lg font-bold text-gold">{streakDays}</span> <span className="text-gold">ngày</span> liên
            tiếp
          </div>
        </div>
      </div>

      <ol className="flex gap-2 sm:ml-auto sm:gap-3">
        {WEEK_LABELS.map((day, i) => {
          const done = week[i]
          return (
            <li key={day} className="flex flex-col items-center gap-1">
              {done ? (
                <span className="grid size-7 place-items-center rounded-full bg-green-500">
                  <Check className="size-4 text-white" strokeWidth={3} />
                </span>
              ) : (
                <span className="size-7 rounded-full border-2 border-muted-foreground" />
              )}
              <span className="text-[11px] text-muted-foreground">{day}</span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

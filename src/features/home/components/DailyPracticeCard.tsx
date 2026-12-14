import { CalendarDays, Check, Gift } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/utils/cn'
import { SectionCard } from '@/components/common/SectionCard'
import { usePuzzleActivity } from '@/features/puzzles'
import { recordsToday, useGameRecords } from '@/features/game'

export function DailyPracticeCard() {
  const { solvedToday, goal } = usePuzzleActivity()
  const records = useGameRecords((s) => s.records)
  const today = recordsToday(records)
  const tasks = [
    { id: 'play', label: 'Chơi 1 ván cờ', done: Math.min(today.length, 1), total: 1 },
    { id: 'puzzle', label: `Giải ${goal} câu đố chiến thuật`, done: Math.min(solvedToday, goal), total: goal },
    { id: 'win', label: 'Thắng 1 ván cờ', done: Math.min(today.filter((r) => r.outcome === 'win').length, 1), total: 1 },
  ]
  const completed = tasks.filter((t) => t.done >= t.total).length
  const percent = Math.round((completed / tasks.length) * 100)

  return (
    <SectionCard title="Luyện tập hôm nay" icon={CalendarDays} size="sm">
      <ul className="divide-y overflow-hidden rounded-lg bg-inset text-sm">
        {tasks.map((task) => {
          const done = task.done >= task.total
          return (
            <li key={task.id} className="flex items-center gap-3 px-3 py-2">
              <span
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded-full',
                  done ? 'bg-green-500' : 'border-2 border-muted-foreground',
                )}
              >
                {done && <Check className="size-3.5 text-white" strokeWidth={3} />}
              </span>
              <span className="flex-1">{task.label}</span>
              <span className="tabular-nums">
                {task.done}/{task.total}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="flex items-end gap-3 px-2 pt-1">
        <div className="flex-1">
          <div className="mb-1.5 text-xs">Tiến độ: {percent}%</div>
          <Progress value={percent} className="h-2 bg-track" indicatorClassName="bg-gold rounded-full" />
        </div>
        <Gift className="size-6 text-gold" />
      </div>
    </SectionCard>
  )
}

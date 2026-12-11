import { BarChart3 } from 'lucide-react'
import { SectionCard } from '@/components/common/SectionCard'
import { useGameStore } from '../../store/useGameStore'
import type { Color } from '../../types'
import { CLASS_META, CLASS_ORDER } from '../classify'
import { useReviewStore } from '../useReviewStore'
import { MoveBadge } from './MoveBadge'

/** Accuracy and move-quality counts for both sides. */
export function ReviewSummary() {
  const history = useGameStore((s) => s.history)
  const playerColor = useGameStore((s) => s.playerColor)
  const classes = useReviewStore((s) => s.classes)
  const accuracy = useReviewStore((s) => s.accuracy)

  const aiColor: Color = playerColor === 'w' ? 'b' : 'w'
  const sides = [
    { color: playerColor, name: 'Bạn' },
    { color: aiColor, name: 'Stockfish' },
  ]
  const count = (color: Color, cls: string) => classes.filter((c, i) => c === cls && history[i]?.color === color).length

  return (
    <SectionCard title="Tổng kết" icon={BarChart3} size="sm" className="p-3">
      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1 text-sm">
        <span />
        {sides.map((s) => (
          <span key={s.color} className="w-16 text-center text-xs text-muted-foreground">
            {s.name}
          </span>
        ))}

        <span className="font-medium">Độ chính xác</span>
        {sides.map((s) => (
          <span
            key={s.color}
            className="rounded bg-foreground py-0.5 text-center text-sm font-bold text-background tabular-nums"
          >
            {accuracy[s.color]?.toFixed(1) ?? '–'}
          </span>
        ))}

        {CLASS_ORDER.map((cls) => (
          <div key={cls} className="contents">
            <span className="flex items-center gap-2 text-xs">
              <MoveBadge cls={cls} className="size-3.5" /> {CLASS_META[cls].label}
            </span>
            {sides.map((s) => (
              <span
                key={s.color}
                className="text-center text-xs font-semibold tabular-nums"
                style={{ color: CLASS_META[cls].color }}
              >
                {count(s.color, cls)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </SectionCard>
  )
}

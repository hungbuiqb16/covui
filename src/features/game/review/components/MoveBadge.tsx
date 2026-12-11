import { Check, Star, ThumbsUp, X } from 'lucide-react'
import { cn } from '@/utils/cn'
import { CLASS_META, type MoveClass } from '../classify'

const ICONS: Partial<Record<MoveClass, typeof Star>> = { best: Star, excellent: ThumbsUp, good: Check, miss: X }
const SYMBOLS: Partial<Record<MoveClass, string>> = { great: '!', inaccuracy: '?!', mistake: '?', blunder: '??' }

/** Round colored badge for a move classification. Size it with `className` (font scales with it). */
export function MoveBadge({ cls, className }: { cls: MoveClass; className?: string }) {
  const Icon = ICONS[cls]
  return (
    <span
      title={CLASS_META[cls].label}
      style={{ backgroundColor: CLASS_META[cls].color }}
      className={cn(
        'inline-grid size-4 shrink-0 place-items-center rounded-full leading-none font-black text-white shadow-sm',
        className,
      )}
    >
      {Icon ? (
        <Icon className="size-[62%]" strokeWidth={3} fill={cls === 'best' ? 'currentColor' : 'none'} />
      ) : (
        <span className="text-[0.55em] tracking-tighter">{SYMBOLS[cls]}</span>
      )}
    </span>
  )
}

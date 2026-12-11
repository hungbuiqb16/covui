import { cn } from '@/utils/cn'

/** 4-bar strength indicator; `level` bars are highlighted. */
export function SignalBars({ level, className }: { level: number; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 items-end gap-0.5', className)} aria-hidden>
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className={cn('w-1 rounded-sm', bar <= level ? 'bg-current' : 'bg-current opacity-25')}
          style={{ height: `${bar * 25}%` }}
        />
      ))}
    </span>
  )
}

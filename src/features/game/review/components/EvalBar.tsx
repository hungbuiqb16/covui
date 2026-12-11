import { cn } from '@/utils/cn'
import { winPct, type PositionEval } from '../classify'
import { formatEval } from '../format'

/** Vertical evaluation bar shown next to the board while reviewing. */
export function EvalBar({ evaluation, flipped, className }: { evaluation?: PositionEval; flipped: boolean; className?: string }) {
  const white = evaluation ? winPct(evaluation.cp) : 50
  const whiteAhead = (evaluation?.cp ?? 0) >= 0

  return (
    <div
      className={cn('relative overflow-hidden rounded-sm bg-[#403d39]', className)}
      aria-label="Thanh đánh giá"
      title={evaluation ? formatEval(evaluation) : undefined}
    >
      <div
        className={cn('absolute inset-x-0 bg-[#f0f0f0] transition-[height] duration-500', flipped ? 'top-0' : 'bottom-0')}
        style={{ height: `${white}%` }}
      />
      {evaluation && (
        <span
          className={cn(
            'absolute inset-x-0 text-center text-[9px] leading-none font-bold',
            whiteAhead ? 'text-[#403d39]' : 'text-[#f0f0f0]',
            whiteAhead !== flipped ? 'bottom-1' : 'top-1',
          )}
        >
          {formatEval(evaluation, true)}
        </span>
      )}
    </div>
  )
}

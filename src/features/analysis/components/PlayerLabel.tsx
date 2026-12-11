import type { Color } from '@/features/game'
import { cn } from '@/utils/cn'
import { useAnalysisBoard } from '../store/useAnalysisBoard'

/** Name of the side playing `color` (from the PGN tags), with a marker when it is to move. */
export function PlayerLabel({ color }: { color: Color }) {
  const name = useAnalysisBoard((s) => (color === 'w' ? s.headers.White : s.headers.Black))
  const toMove = useAnalysisBoard((s) => s.turn === color)

  return (
    <div className="flex h-7 items-center gap-2 px-1 text-sm">
      <span
        className={cn(
          'size-3.5 rounded-sm ring-1 ring-black/40',
          color === 'w' ? 'bg-[#f0f0f0]' : 'bg-[#403d39]',
          toMove && 'ring-2 ring-gold',
        )}
        title={toMove ? 'Đến lượt đi' : undefined}
      />
      <span className={cn('truncate font-medium', !toMove && 'text-muted-foreground')}>
        {name ?? (color === 'w' ? 'Trắng' : 'Đen')}
      </span>
    </div>
  )
}

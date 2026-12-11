import { cn } from '@/utils/cn'
import type { Move } from '../types'
import { PieceIcon } from './PieceIcon'

/** Renders a move in figurine notation, e.g. a knight icon + "f3" instead of "Nf3". */
export function MoveSan({ move, className }: { move: Move; className?: string }) {
  const isPieceMove = move.piece !== 'p' && !move.san.startsWith('O-O')

  return (
    <span className={cn('inline-flex items-center', className)}>
      {isPieceMove && <PieceIcon type={move.piece} color={move.color} className="mr-0.5 size-[1.3em]" />}
      {isPieceMove ? move.san.slice(1) : move.san}
    </span>
  )
}

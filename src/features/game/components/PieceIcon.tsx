import { cn } from '@/utils/cn'
import { pieceImage, type PieceSetId } from '../appearance/pieces'
import { useBoardAppearance } from '../appearance/useBoardAppearance'
import type { Color, PieceSymbol } from '../types'

type PieceIconProps = {
  type: PieceSymbol
  color: Color
  /** Defaults to the user's selected piece set. */
  set?: PieceSetId
  className?: string
}

export function PieceIcon({ type, color, set, className }: PieceIconProps) {
  const selectedSet = useBoardAppearance((s) => s.pieceSet)
  return (
    <img
      src={pieceImage(set ?? selectedSet, color, type)}
      alt=""
      aria-hidden
      draggable={false}
      className={cn('pointer-events-none select-none', className)}
    />
  )
}

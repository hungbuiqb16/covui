import { BOARD_THEME_MAP } from '../appearance/themes'
import { useBoardAppearance } from '../appearance/useBoardAppearance'
import type { Color, PieceSymbol } from '../types'
import { PieceIcon } from './PieceIcon'

export type MiniBoardSquare = { type: PieceSymbol; color: Color } | null

/** Small static board (8×8 from chess.js `board()`), in the player's board theme. */
export function MiniBoard({ board, flipped = false, className }: { board: MiniBoardSquare[][]; flipped?: boolean; className?: string }) {
  const theme = BOARD_THEME_MAP[useBoardAppearance((s) => s.boardTheme)]
  const rows = flipped ? [...board].reverse().map((r) => [...r].reverse()) : board
  return (
    <div className={className ?? 'grid aspect-square grid-cols-8 overflow-hidden rounded-lg'}>
      {rows.flatMap((row, r) =>
        row.map((sq, c) => (
          <div key={`${r}-${c}`} style={{ background: (r + c) % 2 ? theme.dark : theme.light }} className="relative">
            {sq && <PieceIcon type={sq.type} color={sq.color} className="absolute inset-0 size-full" />}
          </div>
        )),
      )}
    </div>
  )
}

import type { CSSProperties, ReactNode } from 'react'
import { BOARD_COLUMN_CLASS, BOARD_PAGE_CLASS, boardColumnStyle } from '@/components/layout/board-column'
import { useBoardAppearance } from '@/features/game'

/** Extra row of file labels when coordinates are drawn outside the board. */
const OUTSIDE_COORDS_HEIGHT = 28

/** Board as large as fits, with the step's panel under it (beside it from xl). No board: panel only. */
export function LessonLayout({ board, panel }: { board?: ReactNode; panel: ReactNode }) {
  const outsideCoords = useBoardAppearance((s) => s.coordinates === 'outside')
  const reserved = outsideCoords ? OUTSIDE_COORDS_HEIGHT : 0

  if (!board) return <div className="mx-auto w-full max-w-xl p-3">{panel}</div>

  return (
    <div className={BOARD_PAGE_CLASS}>
      <div className={BOARD_COLUMN_CLASS} style={boardColumnStyle(reserved)}>
        <div className="grid min-w-0 flex-1 place-items-center [container-type:size]">
          <div style={{ width: `min(100cqw, 100cqh - ${reserved}px)` } as CSSProperties}>{board}</div>
        </div>
      </div>
      <aside className="flex flex-col gap-3 p-3 pt-0 xl:max-h-svh xl:overflow-y-auto xl:border-l xl:pt-3">{panel}</aside>
    </div>
  )
}

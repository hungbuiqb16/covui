import { useEffect, type CSSProperties } from 'react'
import { useBoardAppearance } from '@/features/game'
import {
  CustomPuzzlesPanel,
  PuzzleBoard,
  PuzzleCelebration,
  PuzzleModePicker,
  PuzzleProfileCard,
  PuzzleStatus,
  useDailyRollover,
  RunPanel,
  usePuzzleQuery,
  usePuzzleSession,
  usePuzzleSounds,
} from '@/features/puzzles'
import { BOARD_COLUMN_CLASS, BOARD_PAGE_CLASS, boardColumnStyle } from '@/components/layout/board-column'

/** Extra row of file labels when coordinates are drawn outside the board. */
const OUTSIDE_COORDS_HEIGHT = 28

export default function PuzzlesPage() {
  usePuzzleQuery()
  usePuzzleSounds()
  useDailyRollover()
  useEffect(() => usePuzzleSession.getState().init(), [])

  const inRun = usePuzzleSession((s) => s.mode === 'rush' || s.mode === 'survival')
  const custom = usePuzzleSession((s) => s.mode === 'custom')
  const outsideCoords = useBoardAppearance((s) => s.coordinates === 'outside')
  const reserved = outsideCoords ? OUTSIDE_COORDS_HEIGHT : 0

  return (
    <div className={BOARD_PAGE_CLASS}>
      {/* Board column: the board is the largest square that fits (see board-column.ts). */}
      <div className={BOARD_COLUMN_CLASS} style={boardColumnStyle(reserved)}>
        <div className="grid min-w-0 flex-1 place-items-center [container-type:size]">
          <div style={{ width: `min(100cqw, 100cqh - ${reserved}px)` } as CSSProperties}>
            <PuzzleBoard />
          </div>
        </div>
      </div>

      {/* Side panel: scrolls on its own so the board never moves */}
      <aside className="flex flex-col gap-3 p-3 pt-0 xl:max-h-svh xl:pt-3 xl:overflow-y-auto xl:border-l [&>*]:shrink-0">
        {inRun ? <RunPanel /> : <PuzzleStatus />}
        <PuzzleProfileCard />
        <PuzzleModePicker />
        {custom && <CustomPuzzlesPanel />}
      </aside>

      <PuzzleCelebration />
    </div>
  )
}

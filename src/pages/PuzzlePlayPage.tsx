import { ArrowLeft } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { useBoardAppearance } from '@/features/game'
import {
  CustomPuzzlesPanel,
  PuzzleBoard,
  PuzzleCelebration,
  PuzzleProfileCard,
  PuzzleStatus,
  useDailyRollover,
  RunPanel,
  usePuzzleQuery,
  lobbyGroupName,
  usePuzzleSession,
  usePuzzleSounds,
} from '@/features/puzzles'
import { BOARD_COLUMN_CLASS, BOARD_PAGE_CLASS, boardColumnStyle } from '@/components/layout/board-column'

/** Extra row of file labels when coordinates are drawn outside the board. */
const OUTSIDE_COORDS_HEIGHT = 28

export default function PuzzlePlayPage() {
  usePuzzleQuery()
  usePuzzleSounds()
  useDailyRollover()
  useEffect(() => usePuzzleSession.getState().init(), [])

  const inRun = usePuzzleSession((s) => s.mode === 'rush' || s.mode === 'survival')
  const custom = usePuzzleSession((s) => s.mode === 'custom')
  // Named after the lobby tab the mode was picked from; going back reopens that tab.
  const group = usePuzzleSession((s) => lobbyGroupName(s.mode))
  const outsideCoords = useBoardAppearance((s) => s.coordinates === 'outside')
  const reserved = outsideCoords ? OUTSIDE_COORDS_HEIGHT : 0

  return (
    <>
      {/* Phones only: from md the board fills the screen height and the side panel has a back link. */}
      <div className="px-4 pt-3 md:hidden">
        <PageHeader title={group} fallback={ROUTES.PUZZLES} />
      </div>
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
          <Button asChild variant="outline" size="sm" className="hidden w-fit gap-1.5 bg-card md:inline-flex">
            <Link to={ROUTES.PUZZLES}>
              <ArrowLeft /> {group}
            </Link>
          </Button>
          {inRun ? <RunPanel /> : <PuzzleStatus />}
          <PuzzleProfileCard />
          {custom && <CustomPuzzlesPanel />}
        </aside>

        <PuzzleCelebration />
      </div>
    </>
  )
}

import type { CSSProperties } from 'react'
import {
  AnalysisBoard,
  AnalysisToolbar,
  EnginePanel,
  initAnalysisPersistence,
  MoveInsight,
  MoveTreePanel,
  PlayerLabel,
  ReviewCard,
  useAnalysisBoard,
  useAnalysisKeys,
  useLiveEngineAnalysis,
  useOpenFromQuery,
} from '@/features/analysis'
import { useBoardAppearance } from '@/features/game'
import { PageHeader } from '@/components/common/PageHeader'
import { BOARD_COLUMN_CLASS, BOARD_PAGE_CLASS, boardColumnStyle } from '@/components/layout/board-column'

// Restore the last board before the first render, then keep it saved.
initAnalysisPersistence()

/** Two name labels (28px each) + the gaps around the board. */
const LABELS_HEIGHT = 72
/** Extra row of file labels when coordinates are drawn outside the board. */
const OUTSIDE_COORDS_HEIGHT = 28
/** Room on each side for the evaluation bar left of the board (keeps it centred). */
const EVAL_BAR_SPACE = 22

export default function AnalysisPage() {
  useLiveEngineAnalysis()
  useAnalysisKeys()
  useOpenFromQuery()

  const orientation = useAnalysisBoard((s) => s.orientation)
  const outsideCoords = useBoardAppearance((s) => s.coordinates === 'outside')
  const reserved = LABELS_HEIGHT + (outsideCoords ? OUTSIDE_COORDS_HEIGHT : 0)
  const top = orientation === 'w' ? 'b' : 'w'

  return (
    <>
      {/* Phones only: from md the sidebar names the page and the board fills the screen height. */}
      <div className="px-4 pt-3 md:hidden">
        <PageHeader title="Phân tích" />
      </div>
      <div className={BOARD_PAGE_CLASS}>
        {/* Board column: the board is the largest square that fits (see board-column.ts). */}
        <div className={BOARD_COLUMN_CLASS} style={boardColumnStyle(reserved, EVAL_BAR_SPACE * 2)}>
          <div className="grid min-w-0 flex-1 place-items-center [container-type:size]">
            <div
              className="flex flex-col gap-1.5"
              style={{ width: `min(100cqw - ${EVAL_BAR_SPACE * 2}px, 100cqh - ${reserved}px)` } as CSSProperties}
            >
              <PlayerLabel color={top} />
              <AnalysisBoard />
              <PlayerLabel color={orientation} />
            </div>
          </div>
        </div>

        {/* Side panel: scrolls on its own so the board never moves */}
        <aside className="flex flex-col gap-3 p-3 pt-0 xl:max-h-svh xl:pt-3 xl:overflow-y-auto xl:border-l [&>*]:shrink-0">
          <AnalysisToolbar />
          <MoveInsight />
          <EnginePanel />
          <MoveTreePanel />
          <ReviewCard />
        </aside>
      </div>
    </>
  )
}

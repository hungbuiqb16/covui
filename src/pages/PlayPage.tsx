import { useEffect, type CSSProperties } from 'react'
import {
  AiHintCard,
  ChessBoard,
  DIFFICULTIES,
  GameControls,
  GamePanelTabs,
  GameSettingsCard,
  LeaveGameDialog,
  PLAYER_ELO,
  PlayerBar,
  ReviewPanel,
  ReviewSummary,
  useBoardAppearance,
  useEngineAnalysis,
  useGameClock,
  useGameReview,
  useMoveSounds,
  useReviewKeys,
  useGameStore,
  WinCelebration,
} from '@/features/game'
import { BOARD_COLUMN_CLASS, BOARD_PAGE_CLASS, boardColumnStyle } from '@/components/layout/board-column'

/** Two player bars (44px each) + the gaps around the board. */
const BARS_HEIGHT = 104
/** Extra row of file labels when coordinates are drawn outside the board. */
const OUTSIDE_COORDS_HEIGHT = 28
/** Room on each side for the evaluation bar shown left of the board while reviewing (keeps it centred). */
const EVAL_BAR_SPACE = 22

export default function PlayPage() {
  useGameClock()
  useEngineAnalysis()
  useMoveSounds()
  useGameReview()
  useReviewKeys()

  // A game restored from localStorage may be waiting for the AI to move.
  useEffect(() => useGameStore.getState().resume(), [])

  const playerColor = useGameStore((s) => s.playerColor)
  const turn = useGameStore((s) => s.turn)
  const clocks = useGameStore((s) => s.clocks)
  const aiThinking = useGameStore((s) => s.aiThinking)
  const notice = useGameStore((s) => s.notice)
  const playing = useGameStore((s) => s.phase === 'playing')
  const difficulty = useGameStore((s) => DIFFICULTIES[s.difficulty])
  const reviewing = useGameStore((s) => s.phase === 'over' && s.reviewing)
  const outsideCoords = useBoardAppearance((s) => s.coordinates === 'outside')

  const aiColor = playerColor === 'w' ? 'b' : 'w'
  const reserved = BARS_HEIGHT + (outsideCoords ? OUTSIDE_COORDS_HEIGHT : 0)
  const sideSpace = reviewing ? EVAL_BAR_SPACE * 2 : 0

  return (
    <div className={BOARD_PAGE_CLASS}>
      {/* Board column (see board-column.ts). The board is the largest square that fits both
          the column width and the height left after the player bars. */}
      <div className={BOARD_COLUMN_CLASS} style={boardColumnStyle(reserved, sideSpace)}>
        <div className="grid min-w-0 flex-1 place-items-center [container-type:size]">
          <div
            className="flex flex-col gap-1.5"
            style={{ width: `min(100cqw - ${sideSpace}px, 100cqh - ${reserved}px)` } as CSSProperties}
          >
            <PlayerBar
              name="Stockfish AI"
              elo={difficulty.elo}
              isAi
              badge={{ label: difficulty.label, className: difficulty.badgeClass }}
              thinking={aiThinking}
              clockMs={clocks[aiColor]}
              active={playing && turn === aiColor}
            />
            <ChessBoard />
            <PlayerBar
              name="Bạn"
              elo={PLAYER_ELO}
              online
              clockMs={clocks[playerColor]}
              active={playing && turn === playerColor}
            />
          </div>
        </div>
      </div>

      {/* Side panel: scrolls on its own so the board never moves */}
      <aside className="flex flex-col gap-3 p-3 pt-0 xl:max-h-svh xl:pt-3 xl:overflow-y-auto xl:border-l [&>*]:shrink-0">
        <GameControls />
        {notice && (
          <p role="status" className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-1.5 text-center text-xs">
            {notice}
          </p>
        )}
        {reviewing ? (
          <>
            <ReviewPanel />
            <ReviewSummary />
          </>
        ) : (
          <>
            <GameSettingsCard />
            <GamePanelTabs />
            <AiHintCard />
          </>
        )}
      </aside>

      <LeaveGameDialog />
      <WinCelebration />
    </div>
  )
}

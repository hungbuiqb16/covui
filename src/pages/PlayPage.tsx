import { Handshake } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import {
  AiHintCard,
  ChessBoard,
  DIFFICULTIES,
  GameControls,
  GamePanelTabs,
  GameSetup,
  LeaveGameDialog,
  usePlayerElo,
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
  WinCelebration, LINK_LABEL } from '@/features/game'
import { BOARD_COLUMN_CLASS, BOARD_PAGE_CLASS, boardColumnStyle } from '@/components/layout/board-column'
import { useProfile } from '@/features/profile'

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
  const idle = useGameStore((s) => s.phase === 'idle')
  const outsideCoords = useBoardAppearance((s) => s.coordinates === 'outside')
  const nickname = useProfile((s) => s.nickname)
  const vsFriend = useGameStore((s) => s.opponent === 'bluetooth')
  const link = useGameStore((s) => s.link)
  const playerElo = usePlayerElo()
  const opponentName = useGameStore((s) => s.opponentName)
  const connected = useGameStore((s) => s.remoteConnected)
  const drawOffered = useGameStore((s) => s.drawOfferIncoming)
  const answerDraw = useGameStore((s) => s.answerDraw)
  // Shown only once the player asks for a hint (the hint is cleared after each move).
  const showHint = useGameStore((s) => s.hint !== null)

  /** The opponent's side (Stockfish or the friend). */
  const aiColor = playerColor === 'w' ? 'b' : 'w'
  const reserved = BARS_HEIGHT + (outsideCoords ? OUTSIDE_COORDS_HEIGHT : 0)
  const sideSpace = reviewing ? EVAL_BAR_SPACE * 2 : 0

  // Before a game: pick the options first ("Ván mới" also comes back here).
  if (idle) return <GameSetup />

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
            {vsFriend ? (
              <PlayerBar
                name={opponentName || 'Bạn bè'}
                badge={{ label: LINK_LABEL[link], className: 'bg-sky-600' }}
                online={connected}
                clockMs={clocks[aiColor]}
                active={playing && turn === aiColor}
              />
            ) : (
              <PlayerBar
                name="Stockfish AI"
                elo={difficulty.elo}
                isAi
                badge={{ label: difficulty.label, className: difficulty.badgeClass }}
                thinking={aiThinking}
                clockMs={clocks[aiColor]}
                active={playing && turn === aiColor}
              />
            )}
            <ChessBoard />
            <PlayerBar
              name={nickname || 'Bạn'}
              elo={playerElo}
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
        {drawOffered && (
          <div role="alert" className="flex items-center gap-2.5 rounded-lg border border-sky-500/50 bg-sky-500/10 px-3 py-2 text-sm">
            <Handshake className="size-5 shrink-0 text-sky-400" />
            <span className="flex-1 font-medium">{opponentName || 'Đối thủ'} đề nghị hòa</span>
            <Button size="sm" variant="outline" onClick={() => answerDraw(false)}>
              Từ chối
            </Button>
            <Button size="sm" onClick={() => answerDraw(true)}>
              Đồng ý
            </Button>
          </div>
        )}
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
            {showHint && !vsFriend && <AiHintCard />}
            <GamePanelTabs />
          </>
        )}
      </aside>

      <LeaveGameDialog />
      <WinCelebration />
    </div>
  )
}

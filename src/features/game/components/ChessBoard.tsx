import { useGameStore } from '../store/useGameStore'
import type { Square } from '../types'
import { boardAxes } from '../utils/board'
import { playSoundIfOn } from '../utils/sound'
import { BoardView } from './BoardView'
import { GameOverOverlay } from './GameOverOverlay'
import { BoardArrow } from '../review/components/BoardArrow'
import { EvalBar } from '../review/components/EvalBar'
import { MoveBadge } from '../review/components/MoveBadge'
import { useReviewStore } from '../review/useReviewStore'
import { PromotionPicker } from './PromotionPicker'
import { StartOverlay } from './StartOverlay'

const getSelection = () => {
  const { selected, legalTargets } = useGameStore.getState()
  return { selected, legalTargets }
}

export function ChessBoard() {
  // While reviewing a finished game, show the reviewed position instead of the live one.
  const review = useGameStore((s) => s.review)
  const liveBoard = useGameStore((s) => s.board)
  const liveInCheck = useGameStore((s) => s.inCheck)
  const liveTurn = useGameStore((s) => s.turn)
  const shownLastMove = useGameStore((s) => (s.review ? s.history[s.review.ply - 1] : s.history.at(-1)))
  const orientation = useGameStore((s) => s.orientation)
  const selected = useGameStore((s) => s.selected)
  const legalTargets = useGameStore((s) => s.legalTargets)
  const selectSquare = useGameStore((s) => s.selectSquare)
  const hint = useGameStore((s) => s.hint)

  // Full game review: "Tốt nhất" shows the position before the move with the engine's best move.
  const reviewMode = useGameStore((s) => s.phase === 'over' && s.reviewing)
  const ply = useGameStore((s) => s.review?.ply ?? s.history.length)
  const showBest = useReviewStore((s) => s.showBest)
  const bestMove = useReviewStore((s) => (reviewMode && ply > 0 ? (s.evals[ply - 1]?.best ?? null) : null))
  const previewBest = reviewMode && showBest && bestMove !== null
  const prevPosition = useReviewStore((s) => s.positions[ply - 1])
  const prevMove = useGameStore((s) => s.history[ply - 2])
  const moveClass = useReviewStore((s) => (reviewMode && !previewBest ? s.classes[ply - 1] : undefined))
  const evaluation = useReviewStore((s) => s.evals[previewBest ? ply - 1 : ply])

  const shown = previewBest && prevPosition ? prevPosition : null
  const board = shown?.board ?? review?.board ?? liveBoard
  const inCheck = shown?.inCheck ?? review?.inCheck ?? liveInCheck
  const turn = shown?.turn ?? review?.turn ?? liveTurn
  const lastMove = shown ? prevMove : shownLastMove

  const { files, ranks } = boardAxes(orientation)

  // Hint level 1 marks the piece to move; level 2 also marks the destination.
  const hintUnderlay = (square: Square) => (
    <>
      {hint?.line.move.from === square && <span className="absolute inset-0 bg-sky-400/40 ring-[0.6cqw] ring-sky-400 ring-inset" />}
      {hint?.level === 2 && hint.line.move.to === square && (
        <span className="absolute inset-0 ring-[0.6cqw] ring-sky-400 ring-inset" />
      )}
    </>
  )

  const badge = (square: Square) =>
    moveClass && lastMove?.to === square ? (
      <MoveBadge cls={moveClass} className="absolute top-[3%] right-[3%] z-[1] size-[34%] text-[4.5cqw]" />
    ) : null

  // Evaluation bar to the left of the board while reviewing (PlayPage leaves room for it).
  const evalBar = reviewMode && (
    <EvalBar
      evaluation={evaluation}
      flipped={orientation === 'b'}
      className="absolute top-0 right-full mr-2 h-[calc(100%-var(--files-row,0px))] w-3.5"
    />
  )

  return (
    <BoardView
      board={board}
      orientation={orientation}
      turn={turn}
      inCheck={inCheck}
      lastMove={lastMove}
      selected={selected}
      legalTargets={review ? [] : legalTargets}
      onSelect={selectSquare}
      getSelection={getSelection}
      squareUnderlay={hintUnderlay}
      squareBadge={badge}
      side={evalBar}
      onIllegalMove={() => playSoundIfOn('illegal')}
    >
      {previewBest && bestMove && <BoardArrow from={bestMove.from} to={bestMove.to} files={files} ranks={ranks} />}

      <PromotionPicker />
      <StartOverlay />
      <GameOverOverlay />
    </BoardView>
  )
}

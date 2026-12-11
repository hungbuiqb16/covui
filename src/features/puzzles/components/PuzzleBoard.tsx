import { BoardArrow, BoardView, boardAxes, MoveBadge, playSoundIfOn, PromotionChooser, type Square } from '@/features/game'
import { usePuzzleSession } from '../store/usePuzzleSession'

const getSelection = () => {
  const { selected, legalTargets } = usePuzzleSession.getState()
  return { selected, legalTargets }
}

export function PuzzleBoard() {
  const { board, orientation, turn, inCheck, lastMove, selected, legalTargets, pendingPromotion, feedback, hintLevel } =
    usePuzzleSession()
  const { selectSquare, promote, cancelPromotion } = usePuzzleSession.getState()
  const expected = usePuzzleSession((s) => (s.phase === 'playing' && s.puzzle ? s.puzzle.moves[s.step] : null))
  const { files, ranks } = boardAxes(orientation)

  const hintFrom = hintLevel > 0 && expected ? (expected.slice(0, 2) as Square) : null
  const arrow = hintLevel === 2 && expected ? { from: expected.slice(0, 2) as Square, to: expected.slice(2, 4) as Square } : null

  const underlay = (square: Square) =>
    square === hintFrom ? <div className="absolute inset-0 bg-sky-400/45 ring-4 ring-sky-300/80 ring-inset" /> : null

  const badge = (square: Square) =>
    feedback?.square === square ? (
      <MoveBadge
        cls={feedback.kind === 'correct' ? 'best' : 'miss'}
        className="absolute top-[3%] right-[3%] z-[1] size-[34%] text-[4.5cqw]"
      />
    ) : null

  return (
    <BoardView
      board={board}
      orientation={orientation}
      turn={turn}
      inCheck={inCheck}
      lastMove={lastMove}
      selected={selected}
      legalTargets={legalTargets}
      onSelect={selectSquare}
      getSelection={getSelection}
      squareUnderlay={underlay}
      squareBadge={badge}
      onIllegalMove={() => playSoundIfOn('illegal')}
    >
      {arrow && <BoardArrow from={arrow.from} to={arrow.to} files={files} ranks={ranks} />}
      {pendingPromotion && <PromotionChooser color={orientation} onPick={promote} onCancel={cancelPromotion} />}
    </BoardView>
  )
}

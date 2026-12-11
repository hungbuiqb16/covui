import { Chess } from 'chess.js'
import { useMemo } from 'react'
import { BoardArrow, BoardView, boardAxes, EvalBar, MoveBadge, PromotionChooser, type Square } from '@/features/game'
import { useCurrentEval } from '../hooks/useCurrentEval'
import { useLiveEngine } from '../hooks/useLiveEngine'
import { useReviewedPlies } from '../hooks/useReviewedPlies'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'

const getSelection = () => {
  const { selected, legalTargets } = useAnalysisBoard.getState()
  return { selected, legalTargets }
}

const NO_SELECTION = { selected: null, legalTargets: [] }

export function AnalysisBoard() {
  const { board, orientation, turn, inCheck, selected, legalTargets, pendingPromotion, fen, currentId } = useAnalysisBoard()
  const { selectSquare, promote, cancelPromotion } = useAnalysisBoard.getState()
  const node = useAnalysisBoard((s) => s.tree.nodes[s.currentId])
  const parent = useAnalysisBoard((s) => (node.parentId ? s.tree.nodes[node.parentId] : undefined))
  const liveBest = useLiveEngine((s) => (s.enabled && s.fen === fen ? s.lines[0]?.moves[0] : undefined))
  const ply = useReviewedPlies().get(currentId)
  const moveClass = useBoardReview((s) => (ply ? s.classes[ply - 1] : undefined))
  const currentEval = useCurrentEval()

  // "Xem nước tốt nhất": show the position before the move with the move that should have been played.
  const reviewBest = useBoardReview((s) => (s.showBest && ply ? (s.evals[ply - 1]?.best ?? null) : null))
  const beforeEval = useBoardReview((s) => (ply ? s.evals[ply - 1] : undefined))
  const preview = reviewBest && parent ? parent : null
  const previewPos = useMemo(() => {
    if (!preview) return null
    const chess = new Chess(preview.fen)
    return { board: chess.board(), turn: chess.turn(), inCheck: chess.inCheck() }
  }, [preview])

  const { files, ranks } = boardAxes(orientation)
  const lastMove = preview ? preview.move : node.move
  const arrow = previewPos ? reviewBest : liveBest

  const badge = (square: Square) =>
    !preview && moveClass && lastMove?.to === square ? (
      <MoveBadge cls={moveClass} className="absolute top-[3%] right-[3%] z-[1] size-[34%] text-[4.5cqw]" />
    ) : null

  return (
    <BoardView
      board={previewPos?.board ?? board}
      orientation={orientation}
      turn={previewPos?.turn ?? turn}
      inCheck={previewPos?.inCheck ?? inCheck}
      lastMove={lastMove}
      selected={previewPos ? null : selected}
      legalTargets={previewPos ? [] : legalTargets}
      // Touching the board leaves the preview and returns to the current position.
      onSelect={previewPos ? () => useBoardReview.getState().clearToggles() : selectSquare}
      getSelection={previewPos ? () => NO_SELECTION : getSelection}
      squareBadge={badge}
      side={
        <EvalBar
          evaluation={previewPos ? beforeEval : currentEval}
          flipped={orientation === 'b'}
          className="absolute top-0 right-full mr-2 h-[calc(100%-var(--files-row,0px))] w-3.5"
        />
      }
    >
      {arrow && <BoardArrow from={arrow.from} to={arrow.to} files={files} ranks={ranks} />}
      {pendingPromotion && !previewPos && <PromotionChooser color={turn} onPick={promote} onCancel={cancelPromotion} />}
    </BoardView>
  )
}

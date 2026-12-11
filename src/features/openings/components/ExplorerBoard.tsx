import { BoardArrow, BoardView, boardAxes, PromotionChooser, type Square } from '@/features/game'
import { useExplorer } from '../store/useExplorer'

const getSelection = () => {
  const { selected, legalTargets } = useExplorer.getState()
  return { selected, legalTargets }
}

export function ExplorerBoard() {
  const { board, orientation, turn, inCheck, selected, legalTargets, pendingPromotion, hover } = useExplorer()
  const { selectSquare, promote, cancelPromotion } = useExplorer.getState()
  const lastMove = useExplorer((s) => (s.ply > 0 ? s.moves[s.ply - 1] : null))
  const { files, ranks } = boardAxes(orientation)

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
    >
      {hover && (
        <BoardArrow from={hover.slice(0, 2) as Square} to={hover.slice(2, 4) as Square} files={files} ranks={ranks} />
      )}
      {pendingPromotion && <PromotionChooser color={turn} onPick={promote} onCancel={cancelPromotion} />}
    </BoardView>
  )
}

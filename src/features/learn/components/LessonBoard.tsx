import { Chess } from 'chess.js'
import { useMemo } from 'react'
import { BoardArrow, BoardView, boardAxes, playSoundIfOn, PromotionChooser, type Color, type Square } from '@/features/game'
import type { useMoveTask } from '../hooks/useMoveTask'
import type { Arrow } from '../lessons/types'

type Marks = { arrows?: Arrow[]; highlights?: string[] }

const noop = () => {}
const noSelection = () => ({ selected: null, legalTargets: [] })

function MarkLayers({ arrows, orientation }: { arrows: Arrow[]; orientation: Color }) {
  const { files, ranks } = boardAxes(orientation)
  return arrows.map(([from, to]) => <BoardArrow key={from + to} from={from as Square} to={to as Square} files={files} ranks={ranks} />)
}

const highlightLayer = (highlights: string[] | undefined, extra?: Square | null) => (square: Square) =>
  square === extra ? (
    <div className="absolute inset-0 bg-sky-400/45 ring-4 ring-sky-300/80 ring-inset" />
  ) : highlights?.includes(square) ? (
    <div className="absolute inset-0 bg-yellow-300/45 ring-2 ring-yellow-200/70 ring-inset" />
  ) : null

/** Board of an explanation: shows the position, nothing to play. */
export function StaticBoard({ fen, orientation = 'w', arrows, highlights }: Marks & { fen: string; orientation?: Color }) {
  const position = useMemo(() => {
    const chess = new Chess(fen, { skipValidation: true })
    return { board: chess.board(), turn: chess.turn() }
  }, [fen])

  return (
    <BoardView
      board={position.board}
      orientation={orientation}
      turn={position.turn}
      inCheck={false}
      selected={null}
      legalTargets={[]}
      onSelect={noop}
      getSelection={noSelection}
      squareUnderlay={highlightLayer(highlights)}
    >
      <MarkLayers arrows={arrows ?? []} orientation={orientation} />
    </BoardView>
  )
}

/** Board of a task, driven by useMoveTask. Marks show until the first move. */
export function TaskBoard({ task, arrows, highlights }: Marks & { task: ReturnType<typeof useMoveTask> }) {
  const fresh = !task.progressed && task.status !== 'solved'
  const shown = fresh ? (arrows ?? []) : []
  return (
    <BoardView
      board={task.board}
      orientation={task.player}
      turn={task.turn}
      inCheck={task.inCheck}
      lastMove={task.lastMove}
      selected={task.selected}
      legalTargets={task.legalTargets}
      onSelect={task.onSelect}
      getSelection={task.getSelection}
      squareUnderlay={highlightLayer(fresh ? highlights : undefined, task.hintMove?.from)}
      onIllegalMove={() => playSoundIfOn('illegal')}
    >
      <MarkLayers arrows={task.hintMove ? [...shown, [task.hintMove.from, task.hintMove.to]] : shown} orientation={task.player} />
      {task.pendingPromotion && <PromotionChooser color={task.player} onPick={task.promote} onCancel={task.cancelPromotion} />}
    </BoardView>
  )
}

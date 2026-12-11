import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { Chess } from 'chess.js'
import { BOARD_THEME_MAP } from '../appearance/themes'
import { useBoardAppearance } from '../appearance/useBoardAppearance'
import { FILES } from '../constants'
import type { Color, Square } from '../types'
import { boardAxes } from '../utils/board'
import { PieceIcon } from './PieceIcon'

/** Pointer travel (px) before a press on a piece turns into a drag. */
const DRAG_THRESHOLD = 4

type DragState = { from: Square; startX: number; startY: number; wasSelected: boolean; moved: boolean }

export type BoardMatrix = ReturnType<Chess['board']>

export type BoardViewProps = {
  board: BoardMatrix
  orientation: Color
  /** Side to move (its king is highlighted when in check). */
  turn: Color
  inCheck: boolean
  lastMove?: { from: Square; to: Square } | null
  selected: Square | null
  /** Destinations shown for the selected piece (pass [] to hide them). */
  legalTargets: Square[]
  /** Click on a square (select a piece or move the selected one there). */
  onSelect: (square: Square) => void
  /** Selection right after `onSelect`, used to decide whether a press becomes a drag. */
  getSelection: () => { selected: Square | null; legalTargets: Square[] }
  /** Extra layers inside a square, below the check marker (e.g. hint highlights). */
  squareUnderlay?: (square: Square) => ReactNode
  /** Extra layers inside a square, above the coordinates (e.g. move-quality badge). */
  squareBadge?: (square: Square) => ReactNode
  /** Layers over the whole board (arrows, dialogs, overlays). */
  children?: ReactNode
  /** Positioned left of the board (evaluation bar); `--files-row` is the height of an outside file row. */
  side?: ReactNode
  /** A selected piece was dropped / clicked onto a square it cannot move to. */
  onIllegalMove?: () => void
}

/** Interactive chess board: rendering, click-to-move and drag-and-drop. State lives in the caller. */
export function BoardView({
  board,
  orientation,
  turn,
  inCheck,
  lastMove,
  selected,
  legalTargets,
  onSelect,
  getSelection,
  squareUnderlay,
  squareBadge,
  children,
  side,
  onIllegalMove,
}: BoardViewProps) {
  const { boardTheme, coordinates, showLegalMoves, highlightLastMove } = useBoardAppearance()
  const theme = BOARD_THEME_MAP[boardTheme]
  const { files, ranks } = boardAxes(orientation)

  const gridRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)
  const [dragFrom, setDragFrom] = useState<Square | null>(null)
  const draggedPiece = dragFrom ? board[8 - Number(dragFrom[1])][FILES.indexOf(dragFrom[0] as (typeof FILES)[number])] : null

  function squareAt(x: number, y: number): Square | null {
    const rect = gridRef.current!.getBoundingClientRect()
    const col = Math.floor(((x - rect.left) / rect.width) * 8)
    const row = Math.floor(((y - rect.top) / rect.height) * 8)
    if (col < 0 || col > 7 || row < 0 || row > 7) return null
    return `${files[col]}${ranks[row]}` as Square
  }

  function moveGhost(x: number, y: number) {
    const rect = gridRef.current!.getBoundingClientRect()
    if (ghostRef.current) {
      ghostRef.current.style.transform = `translate(${x - rect.left}px, ${y - rect.top}px) translate(-50%, -50%)`
    }
  }

  const pieceAt = (sq: Square) => board[8 - Number(sq[1])][FILES.indexOf(sq[0] as (typeof FILES)[number])]
  /** Clicking a piece of the same side selects it instead (not an illegal move). */
  const isOwnPiece = (from: Square, sq: Square) => pieceAt(sq)?.color === pieceAt(from)?.color

  // Click-to-move and drag-and-drop share the same action (onSelect).
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    const square = squareAt(e.clientX, e.clientY)
    if (!square) return
    const before = getSelection()
    const wasSelected = before.selected === square
    if (before.selected && !wasSelected && !before.legalTargets.includes(square) && !isOwnPiece(before.selected, square)) {
      onIllegalMove?.()
    }
    if (!wasSelected) onSelect(square)
    // A press on a movable piece (now selected) may become a drag.
    if (getSelection().selected === square) {
      drag.current = { from: square, startX: e.clientX, startY: e.clientY, wasSelected, moved: false }
      e.currentTarget.setPointerCapture(e.pointerId)
      moveGhost(e.clientX, e.clientY)
    }
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > DRAG_THRESHOLD) {
      d.moved = true
      setDragFrom(d.from)
    }
    if (d.moved) moveGhost(e.clientX, e.clientY)
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    drag.current = null
    setDragFrom(null)
    if (!d) return
    if (d.moved) {
      const target = squareAt(e.clientX, e.clientY)
      if (target && target !== d.from) {
        if (getSelection().legalTargets.includes(target)) onSelect(target)
        // Dropping on an own piece is not a move attempt (same as clicking it).
        else if (!isOwnPiece(d.from, target)) onIllegalMove?.()
      }
    } else if (d.wasSelected) {
      // Plain click on the already-selected piece: deselect it.
      onSelect(d.from)
    }
  }

  function onPointerCancel() {
    drag.current = null
    setDragFrom(null)
  }

  const boardEl = (
    <div className="@container relative aspect-square w-full overflow-hidden rounded-md shadow-xl shadow-black/40">
      <div
        ref={gridRef}
        className="grid size-full touch-none grid-cols-8 grid-rows-8"
        role="grid"
        aria-label="Bàn cờ"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        {ranks.map((rank, row) =>
          files.map((file, col) => {
            const square = `${file}${rank}` as Square
            const piece = board[8 - Number(rank)][FILES.indexOf(file)]
            const isDark = (FILES.indexOf(file) + Number(rank)) % 2 === 0
            const isTarget = showLegalMoves && legalTargets.includes(square)
            const isLast = highlightLastMove && (lastMove?.from === square || lastMove?.to === square)
            const isCheck = inCheck && piece?.type === 'k' && piece.color === turn
            // Coordinate text uses the opposite square color for contrast.
            const coordColor = isDark ? theme.light : theme.dark

            return (
              <button
                key={square}
                type="button"
                role="gridcell"
                aria-label={piece ? `${square} ${piece.color}${piece.type}` : square}
                // Mouse/touch go through the pointer handlers above; this keeps keyboard play working.
                onClick={(e) => e.detail === 0 && onSelect(square)}
                style={{ backgroundColor: isDark ? theme.dark : theme.light }}
                className="relative flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-inset"
              >
                {isLast && <span className="absolute inset-0 bg-yellow-300/40" />}
                {squareUnderlay?.(square)}
                {/* Above the underlay so selecting a hinted piece stays visible. */}
                {selected === square && <span className="absolute inset-0 bg-yellow-400/55" />}
                {isCheck && (
                  <span className="absolute inset-0 bg-[radial-gradient(circle,rgba(239,68,68,.95)_0%,rgba(239,68,68,.45)_45%,transparent_72%)]" />
                )}

                {coordinates === 'inside' && col === 0 && (
                  <span className="absolute top-[3%] left-[5%] text-[2.6cqw] leading-none font-bold" style={{ color: coordColor }}>
                    {rank}
                  </span>
                )}
                {coordinates === 'inside' && row === 7 && (
                  <span className="absolute right-[5%] bottom-[3%] text-[2.6cqw] leading-none font-bold" style={{ color: coordColor }}>
                    {file}
                  </span>
                )}

                {squareBadge?.(square)}

                {piece && (
                  <PieceIcon
                    type={piece.type}
                    color={piece.color}
                    className={`relative size-[92%] ${dragFrom === square ? 'opacity-30' : ''}`}
                  />
                )}

                {isTarget &&
                  (piece ? (
                    <span className="absolute inset-0 rounded-full border-[0.9cqw] border-black/20" />
                  ) : (
                    <span className="absolute size-[30%] rounded-full bg-black/20" />
                  ))}
              </button>
            )
          }),
        )}
      </div>

      {/* Piece following the pointer while dragging */}
      <div ref={ghostRef} className="pointer-events-none absolute top-0 left-0 z-10 size-[12.5%]">
        {draggedPiece && <PieceIcon type={draggedPiece.type} color={draggedPiece.color} className="size-full drop-shadow-lg" />}
      </div>

      {children}
    </div>
  )

  if (coordinates !== 'outside') {
    return (
      <div className="relative w-full">
        {side}
        {boardEl}
      </div>
    )
  }

  return (
    <div className="relative grid w-full grid-cols-[auto_1fr] gap-x-3 gap-y-1 [--files-row:1.5rem]">
      {side}
      <div className="grid grid-rows-8 text-muted-foreground">
        {ranks.map((r) => (
          <span key={r} className="flex items-center text-sm">
            {r}
          </span>
        ))}
      </div>
      {boardEl}
      <span />
      <div className="grid grid-cols-8 text-center text-sm text-muted-foreground">
        {files.map((f) => (
          <span key={f}>{f}</span>
        ))}
      </div>
    </div>
  )
}

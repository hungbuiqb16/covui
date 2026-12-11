import { Chess, DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import type { BoardMatrix, Color, Move, PromotionPiece, Square } from '@/features/game'

type MoveInput = string | { from: string; to: string; promotion?: string }

type ExplorerState = {
  /** The line on the board, from the starting position. */
  moves: Move[]
  /** Number of moves of `moves` currently played on the board. */
  ply: number
  orientation: Color
  /** Opening picked from the library (highlighted there). */
  openingId: number | null
  /** Book move hovered in the list, drawn as an arrow. */
  hover: string | null

  // Snapshot of the current position for rendering.
  fen: string
  board: BoardMatrix
  turn: Color
  inCheck: boolean
  selected: Square | null
  legalTargets: Square[]
  pendingPromotion: { from: Square; to: Square } | null

  selectSquare: (square: Square) => void
  promote: (piece: PromotionPiece) => void
  cancelPromotion: () => void
  /** Play a move (UCI or from/to) at the current ply; later moves are dropped unless it is the same move. */
  play: (move: MoveInput) => void
  /** Put the line of an opening on the board and show its last position. */
  loadLine: (uci: string[], openingId: number | null) => void
  goTo: (ply: number) => void
  back: () => void
  forward: () => void
  toStart: () => void
  toEnd: () => void
  flip: () => void
  reset: () => void
  setHover: (uci: string | null) => void
}

function positionOf(fen: string) {
  const chess = new Chess(fen)
  return {
    fen,
    board: chess.board(),
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    selected: null,
    legalTargets: [],
    pendingPromotion: null,
    hover: null,
  }
}

const fenAt = (moves: Move[], ply: number) => (ply === 0 ? DEFAULT_POSITION : moves[ply - 1].after)

/** Board of the opening explorer: a single line with a cursor (no variations). */
export const useExplorer = create<ExplorerState>()((set, get) => {
  const goTo = (ply: number) => {
    const { moves } = get()
    const target = Math.max(0, Math.min(ply, moves.length))
    set({ ply: target, ...positionOf(fenAt(moves, target)) })
  }

  return {
    moves: [],
    ply: 0,
    orientation: 'w',
    openingId: null,
    ...positionOf(DEFAULT_POSITION),

    selectSquare: (square) => {
      const { selected, legalTargets, fen } = get()
      const chess = new Chess(fen)

      if (selected && legalTargets.includes(square)) {
        const isPromotion = chess.moves({ square: selected, verbose: true }).some((m) => m.to === square && m.promotion)
        if (isPromotion) set({ pendingPromotion: { from: selected, to: square } })
        else get().play({ from: selected, to: square })
        return
      }

      const piece = chess.get(square)
      if (piece?.color === chess.turn() && square !== selected) {
        set({ selected: square, legalTargets: chess.moves({ square, verbose: true }).map((m) => m.to) })
      } else {
        set({ selected: null, legalTargets: [] })
      }
    },

    promote: (piece) => {
      const pending = get().pendingPromotion
      if (pending) get().play({ ...pending, promotion: piece })
    },

    cancelPromotion: () => set({ pendingPromotion: null, selected: null, legalTargets: [] }),

    play: (input) => {
      const { moves, ply, fen } = get()
      let move: Move
      try {
        move = new Chess(fen).move(input)
      } catch {
        return
      }
      // Same move as the one already next in the line: just step forward and keep the rest.
      const same = moves[ply]?.lan === move.lan
      const next = same ? moves : [...moves.slice(0, ply), move]
      // A new line no longer follows the opening picked in the library.
      set(same ? { moves: next } : { moves: next, openingId: null })
      goTo(ply + 1)
    },

    loadLine: (uci, openingId) => {
      const chess = new Chess()
      for (const move of uci) chess.move(move)
      const moves = chess.history({ verbose: true })
      set({ moves, openingId })
      goTo(moves.length)
    },

    goTo,
    back: () => goTo(get().ply - 1),
    forward: () => goTo(get().ply + 1),
    toStart: () => goTo(0),
    toEnd: () => goTo(get().moves.length),
    flip: () => set((s) => ({ orientation: s.orientation === 'w' ? 'b' : 'w' })),
    reset: () => set({ moves: [], ply: 0, openingId: null, ...positionOf(DEFAULT_POSITION) }),
    setHover: (hover) => set({ hover }),
  }
})

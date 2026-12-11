import { Chess, DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import { checkFen, DIFFICULTIES, useGameStore, type BoardMatrix, type Color, type Move, type PromotionPiece, type Square } from '@/features/game'
import { pgnTree, splitFirstGame } from '../pgn'
import { createTree, endOfLine, newNodeId, pathTo, type MoveTree } from '../tree'
import { useBoardReview } from './useBoardReview'

/** Where the game on the board came from. */
export type GameSource = 'empty' | 'pgn' | 'fen' | 'played'

type MoveInput = { from: string; to: string; promotion?: string }

/** The part of the board state that survives a reload. */
export type SavedBoard = Pick<AnalysisBoardState, 'tree' | 'startFen' | 'currentId' | 'source' | 'headers' | 'orientation'>

type AnalysisBoardState = {
  tree: MoveTree
  /** Position the tree starts from. */
  startFen: string
  currentId: string
  source: GameSource
  /** PGN tags of the imported game (unknown values removed). */
  headers: Record<string, string>
  orientation: Color

  // Snapshot of the current position for rendering.
  fen: string
  board: BoardMatrix
  turn: Color
  inCheck: boolean
  selected: Square | null
  legalTargets: Square[]
  pendingPromotion: { from: Square; to: Square } | null

  /** Replace the board with a game; returns an error message or null. */
  loadPgn: (pgn: string) => string | null
  loadFen: (fen: string) => string | null
  /** Load the last finished game from the Play page; false if there is none. */
  loadLastPlayed: () => boolean
  /** Load moves (UCI) from `startFen` and show the last one; false if the FEN or a move is invalid. */
  loadLine: (uci: string[], headers: Record<string, string>, orientation: Color, startFen?: string) => boolean
  /** Put back a saved board (see persistence.ts). */
  restoreGame: (saved: SavedBoard) => void
  /** Empty board at the starting position. */
  reset: () => void

  selectSquare: (square: Square) => void
  promote: (piece: PromotionPiece) => void
  cancelPromotion: () => void
  /** Play moves from the current position (existing branches are reused). Stops at the first illegal move. */
  playMoves: (moves: MoveInput[]) => void

  goTo: (id: string) => void
  back: () => void
  forward: () => void
  toStart: () => void
  toEnd: () => void

  /** Make the variation containing `id` the main continuation at its branching point. */
  promoteVariation: (id: string) => void
  /** Delete `id` and everything after it. */
  deleteFrom: (id: string) => void
  flip: () => void
}

/** Header values that carry no information. */
const EMPTY_TAG = /^(\?+|\?{4}\.\?{2}\.\?{2}|\*)?$/
const HIDDEN_TAGS = new Set(['FEN', 'SetUp'])

function cleanHeaders(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(headers).filter(([k, v]) => !HIDDEN_TAGS.has(k) && !EMPTY_TAG.test(v.trim())))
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
  }
}

/** Build a tree holding a single line of moves; returns it with the id of its last node. */
function lineTree(startFen: string, moves: Move[]): MoveTree {
  const tree = createTree(startFen)
  let parent = tree.nodes[tree.rootId]
  for (const move of moves) {
    const id = newNodeId()
    tree.nodes[id] = { id, parentId: parent.id, move, fen: move.after, children: [] }
    parent.children.push(id)
    parent = tree.nodes[id]
  }
  return tree
}

function freshGame(startFen: string, moves: Move[] | MoveTree, source: GameSource, headers: Record<string, string> = {}) {
  useBoardReview.getState().reset()
  const tree = Array.isArray(moves) ? lineTree(startFen, moves) : moves
  return { tree, startFen, currentId: tree.rootId, source, headers, ...positionOf(startFen) }
}

export const useAnalysisBoard = create<AnalysisBoardState>()((set, get) => {
  const goTo = (id: string) => {
    const node = get().tree.nodes[id]
    if (node) set({ currentId: id, ...positionOf(node.fen) })
  }

  return {
    ...freshGame(DEFAULT_POSITION, [], 'empty'),
    orientation: 'w',

    loadPgn: (input) => {
      // Several games (e.g. a Lichess export): open the first one.
      const { first: pgn } = splitFirstGame(input)
      const chess = new Chess()
      try {
        chess.loadPgn(pgn)
      } catch (err) {
        return `PGN không hợp lệ${err instanceof Error ? ` (${err.message})` : ''}.`
      }
      const headers = chess.getHeaders()
      const moves = chess.history({ verbose: true })
      // A PGN may only set up a position (FEN tag, no moves).
      if (moves.length === 0 && !headers.FEN) return 'PGN không có nước đi nào.'
      const check = checkFen(moves.length ? moves[0].before : chess.fen())
      if (!check.ok) return check.error
      // Corrected FEN (e.g. impossible castling rights dropped); the moves are replayed from it.
      const startFen = check.fen
      let tree: MoveTree | Move[]
      try {
        tree = pgnTree(pgn, startFen) // with variations
      } catch {
        // Main line only, replayed so every position carries the corrected FEN fields.
        const replay = new Chess(startFen)
        try {
          for (const move of moves) replay.move(move.san)
        } catch {
          return 'PGN không hợp lệ.'
        }
        tree = replay.history({ verbose: true })
      }
      set({ ...freshGame(startFen, tree, 'pgn', cleanHeaders(headers)), orientation: 'w' })
      return null
    },

    loadFen: (fen) => {
      const check = checkFen(fen)
      if (!check.ok) return check.error
      const turn = new Chess(check.fen).turn()
      set({ ...freshGame(check.fen, [], 'fen'), orientation: turn })
      return null
    },

    loadLastPlayed: () => {
      const { phase, history, playerColor, difficulty, result } = useGameStore.getState()
      if (phase !== 'over' || history.length === 0) return false
      const ai = `Stockfish (${DIFFICULTIES[difficulty].label})`
      const headers: Record<string, string> = playerColor === 'w' ? { White: 'Bạn', Black: ai } : { White: ai, Black: 'Bạn' }
      if (result) headers.Result = result.winner === null ? '½-½' : result.winner === 'w' ? '1-0' : '0-1'
      set({ ...freshGame(DEFAULT_POSITION, history, 'played', headers), orientation: playerColor })
      return true
    },

    loadLine: (uci, headers, orientation, fen = DEFAULT_POSITION) => {
      const check = checkFen(fen)
      if (!check.ok) return false
      const startFen = check.fen
      const chess = new Chess(startFen)
      try {
        for (const move of uci) chess.move(move)
      } catch {
        return false
      }
      const game = freshGame(startFen, chess.history({ verbose: true }), 'pgn', headers)
      const last = endOfLine(game.tree, game.tree.rootId)
      set({ ...game, currentId: last, ...positionOf(game.tree.nodes[last].fen), orientation })
      return true
    },

    restoreGame: (saved) => set({ ...saved, ...positionOf(saved.tree.nodes[saved.currentId].fen) }),

    reset: () => set({ ...freshGame(DEFAULT_POSITION, [], 'empty'), orientation: 'w' }),

    selectSquare: (square) => {
      const { selected, legalTargets, fen } = get()
      const chess = new Chess(fen)

      if (selected && legalTargets.includes(square)) {
        const isPromotion = chess.moves({ square: selected, verbose: true }).some((m) => m.to === square && m.promotion)
        if (isPromotion) set({ pendingPromotion: { from: selected, to: square } })
        else get().playMoves([{ from: selected, to: square }])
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
      if (pending) get().playMoves([{ ...pending, promotion: piece }])
    },

    cancelPromotion: () => set({ pendingPromotion: null, selected: null, legalTargets: [] }),

    playMoves: (inputs) => {
      const nodes = { ...get().tree.nodes }
      let current = nodes[get().currentId]
      for (const input of inputs) {
        let move: Move
        try {
          move = new Chess(current.fen).move(input)
        } catch {
          break
        }
        // Reuse the branch if this move was already explored.
        const existing = current.children.find((id) => nodes[id].move?.lan === move.lan)
        if (existing) {
          current = nodes[existing]
          continue
        }
        const id = newNodeId()
        nodes[id] = { id, parentId: current.id, move, fen: move.after, children: [] }
        nodes[current.id] = { ...current, children: [...current.children, id] }
        current = nodes[id]
      }
      set({ tree: { ...get().tree, nodes } })
      goTo(current.id)
    },

    goTo,
    back: () => {
      const parentId = get().tree.nodes[get().currentId].parentId
      if (parentId) goTo(parentId)
    },
    forward: () => {
      const next = get().tree.nodes[get().currentId].children[0]
      if (next) goTo(next)
    },
    toStart: () => goTo(get().tree.rootId),
    toEnd: () => goTo(endOfLine(get().tree, get().currentId)),

    promoteVariation: (id) => {
      const { tree } = get()
      // Closest ancestor (or the node itself) that is not the main continuation of its parent.
      const branch = pathTo(tree, id)
        .reverse()
        .find((node) => tree.nodes[node.parentId!].children[0] !== node.id)
      if (!branch) return
      const parent = tree.nodes[branch.parentId!]
      const children = [branch.id, ...parent.children.filter((c) => c !== branch.id)]
      set({ tree: { ...tree, nodes: { ...tree.nodes, [parent.id]: { ...parent, children } } } })
    },

    deleteFrom: (id) => {
      const { tree, currentId } = get()
      const node = tree.nodes[id]
      if (!node?.parentId) return
      const nodes = { ...tree.nodes }
      const removed = new Set<string>()
      const stack = [id]
      while (stack.length) {
        const nid = stack.pop()!
        removed.add(nid)
        stack.push(...nodes[nid].children)
        delete nodes[nid]
      }
      const parent = nodes[node.parentId]
      nodes[parent.id] = { ...parent, children: parent.children.filter((c) => c !== id) }
      set({ tree: { ...tree, nodes } })
      if (removed.has(currentId)) goTo(parent.id)
    },

    flip: () => set((s) => ({ orientation: s.orientation === 'w' ? 'b' : 'w' })),
  }
})

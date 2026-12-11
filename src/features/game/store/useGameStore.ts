import { Chess, DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getPlayEngine } from '@/services/stockfish'
import { INITIAL_TIME_MS, MAX_HINTS, MIN_HINT_DEPTH } from '../constants'
import { toGameRecord, useGameHistory } from '../history/useGameHistory'
import type { Color, ColorPreference, DifficultyId, GameResult, Move, PromotionPiece, Square } from '../types'
import { parseUciMove, requestAiMove, type AnalysisLine } from '../utils/engine'
import { throttledStorage } from './throttledStorage'
import { useAnalysisStore } from './useAnalysisStore'

// The Chess instance is the source of truth for the position; the store holds
// a serializable snapshot of it for React to render.
const chess = new Chess()
let aiAbort: AbortController | undefined

type BoardMatrix = ReturnType<Chess['board']>

/**
 * idle    – board set up, settings editable, waiting for the player to press Start
 * playing – game in progress, settings locked
 * over    – game finished (see `result`)
 */
export type GamePhase = 'idle' | 'playing' | 'over'

/**
 * A revealed hint for the current position. Level 1 = nudge (which piece / what to look for),
 * level 2 = the exact move. The move is frozen when first requested.
 */
export type Hint = { level: 1 | 2; line: AnalysisLine }

/** A past position shown while reviewing a finished game. */
export type ReviewPosition = {
  /** Number of moves played to reach it (0 = starting position). */
  ply: number
  fen: string
  board: BoardMatrix
  turn: Color
  inCheck: boolean
}

type GameState = {
  phase: GamePhase
  board: BoardMatrix
  fen: string
  history: Move[]
  turn: Color
  inCheck: boolean
  selected: Square | null
  legalTargets: Square[]
  /** Player's promotion move waiting for a piece choice. */
  pendingPromotion: { from: Square; to: Square } | null
  result: GameResult | null
  aiThinking: boolean
  /** Transient message shown to the player (engine errors, declined draw…). */
  notice: string | null
  clocks: Record<Color, number>
  hint: Hint | null
  hintsUsed: number
  /** Ply at which the player last offered a draw (one offer per move). */
  drawOfferPly: number | null
  /** True once the player dismissed the game-over overlay to review the game. */
  reviewing: boolean
  /** Past position on the board while reviewing; null = final position. */
  review: ReviewPosition | null

  playerColor: Color
  colorPreference: ColorPreference
  difficulty: DifficultyId
  orientation: Color

  start: () => void
  selectSquare: (square: Square) => void
  promote: (piece: PromotionPiece) => void
  cancelPromotion: () => void
  /** Back to the idle (pre-game) state with a fresh board. */
  newGame: () => void
  undo: () => void
  resign: () => void
  offerDraw: () => void
  flip: () => void
  setDifficulty: (difficulty: DifficultyId) => void
  setColorPreference: (pref: ColorPreference) => void
  tick: (elapsedMs: number) => void
  /** First call reveals a nudge (uses one hint), second call reveals the move (free). */
  requestHint: () => void
  /** Restart the AI after a reload if it is its turn. */
  resume: () => void
  /** Show the position after `ply` moves of the finished game. */
  reviewPly: (ply: number) => void
  /** Leave review mode and show the game-over overlay again. */
  exitReview: () => void
}

/** What survives a page reload. The position is stored as its move list and replayed. */
type PersistedGame = Pick<
  GameState,
  | 'phase'
  | 'clocks'
  | 'result'
  | 'hintsUsed'
  | 'drawOfferPly'
  | 'playerColor'
  | 'colorPreference'
  | 'difficulty'
  | 'orientation'
> & { moves: string[] }

const resolveColor = (pref: ColorPreference): Color =>
  pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref

/** Color shown before the game starts; "random" previews as white until Start resolves it. */
const previewColor = (pref: ColorPreference): Color => (pref === 'random' ? 'w' : pref)

const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w')

/** Moves played so far in UCI notation, e.g. ["e2e4", "e7e5"]. */
const uciMoves = (history: Move[]) => history.map((m) => m.lan)

function snapshot() {
  return {
    fen: chess.fen(),
    board: chess.board(),
    history: chess.history({ verbose: true }),
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    selected: null,
    legalTargets: [],
    pendingPromotion: null,
  }
}

function detectResult(): GameResult | null {
  if (chess.isCheckmate()) return { winner: opposite(chess.turn()), reason: 'checkmate' }
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' }
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient' }
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'threefold' }
  if (chess.isDraw()) return { winner: null, reason: 'fifty-move' }
  return null
}

/** Light / dark square (0 / 1). */
const shade = (square: string) => (square.charCodeAt(0) + Number(square[1])) % 2

/**
 * FIDE 6.9: when a flag falls, the opponent wins unless no sequence of legal moves (even with
 * the help of the other side) could let it mate.
 */
function canMate(color: Color): boolean {
  const pieces = chess
    .board()
    .flat()
    .filter((p): p is NonNullable<typeof p> => p !== null && p.type !== 'k')
  const own = pieces.filter((p) => p.color === color)
  if (own.length === 0) return false
  if (own.some((p) => p.type === 'p' || p.type === 'r' || p.type === 'q')) return true
  // Only minor pieces left.
  const bishopsOnly = pieces.every((p) => p.type === 'b')
  if (own.every((p) => p.type === 'b')) {
    // Every bishop on one colour and nothing else on the board: mate is impossible.
    return !bishopsOnly || new Set(pieces.map((p) => shade(p.square))).size > 1
  }
  // Two minor pieces can mate; a lone knight only with enemy pieces hemming the king in.
  return own.length > 1 || pieces.length > own.length
}

/** Replay saved UCI moves onto the shared Chess instance; false if the data is corrupt. */
function replay(moves: string[]): boolean {
  chess.reset()
  try {
    for (const uci of moves) chess.move(parseUciMove(uci))
    return true
  } catch {
    chess.reset()
    return false
  }
}

function cancelAi() {
  aiAbort?.abort()
  aiAbort = undefined
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => {
      const isPlaying = () => get().phase === 'playing'

      function finish(result: GameResult) {
        cancelAi()
        set({ phase: 'over', result, aiThinking: false, selected: null, legalTargets: [], pendingPromotion: null, hint: null })
        const { history, playerColor, difficulty, hintsUsed } = get()
        useGameHistory.getState().add(toGameRecord({ history, playerColor, difficulty, hintsUsed, result }))
      }

      /** Apply a move on the board and update state; returns false if illegal. */
      function applyMove(from: string, to: string, promotion = 'q'): boolean {
        try {
          chess.move({ from, to, promotion })
        } catch {
          return false
        }
        set({ ...snapshot(), notice: null, hint: null })
        const result = detectResult()
        if (result) finish(result)
        return true
      }

      function scheduleAi() {
        if (!isPlaying() || chess.turn() === get().playerColor) return

        cancelAi()
        const controller = new AbortController()
        aiAbort = controller
        const fen = chess.fen()
        set({ aiThinking: true, notice: null })

        // Send the whole game (not just the FEN) so the engine knows about repetitions.
        requestAiMove({ fen: DEFAULT_POSITION, moves: uciMoves(get().history) }, get().difficulty, controller.signal)
          .then((uci) => {
            // Ignore stale replies (game was undone/restarted meanwhile).
            if (controller.signal.aborted || chess.fen() !== fen || !isPlaying()) return
            if (uci) {
              const { from, to, promotion } = parseUciMove(uci)
              applyMove(from, to, promotion)
            }
            set({ aiThinking: false })
          })
          .catch((err: unknown) => {
            if (controller.signal.aborted) return
            console.error('Stockfish failed', err)
            set({ aiThinking: false, notice: 'Không thể khởi động Stockfish. Hãy thử Ván mới.' })
          })
          .finally(() => {
            if (aiAbort === controller) aiAbort = undefined
          })
      }

      function resetToIdle() {
        cancelAi()
        chess.reset()
        const color = previewColor(get().colorPreference)
        set({
          ...snapshot(),
          phase: 'idle',
          result: null,
          aiThinking: false,
          notice: null,
          clocks: { w: INITIAL_TIME_MS, b: INITIAL_TIME_MS },
          hint: null,
          hintsUsed: 0,
          drawOfferPly: null,
          reviewing: false,
          review: null,
          playerColor: color,
          orientation: color,
        })
      }

      return {
        ...snapshot(),
        phase: 'idle',
        result: null,
        aiThinking: false,
        notice: null,
        clocks: { w: INITIAL_TIME_MS, b: INITIAL_TIME_MS },
        hint: null,
        hintsUsed: 0,
        drawOfferPly: null,
        reviewing: false,
        review: null,
        playerColor: 'w',
        colorPreference: 'w',
        difficulty: 'hard',
        orientation: 'w',

        start: () => {
          if (get().phase !== 'idle') return
          const playerColor = resolveColor(get().colorPreference)
          void getPlayEngine().newGame()
          set({ phase: 'playing', playerColor, orientation: playerColor, notice: null })
          // Player is black: Stockfish opens.
          scheduleAi()
        },

        selectSquare: (square) => {
          const { selected, legalTargets, playerColor, aiThinking } = get()
          if (!isPlaying() || aiThinking || chess.turn() !== playerColor) return

          if (selected && legalTargets.includes(square)) {
            const isPromotion = chess
              .moves({ square: selected, verbose: true })
              .some((m) => m.to === square && m.promotion)
            if (isPromotion) {
              set({ pendingPromotion: { from: selected, to: square } })
              return
            }
            if (applyMove(selected, square)) scheduleAi()
            return
          }

          const piece = chess.get(square)
          if (piece?.color === playerColor && square !== selected) {
            const targets = chess.moves({ square, verbose: true }).map((m) => m.to)
            set({ selected: square, legalTargets: targets })
          } else {
            set({ selected: null, legalTargets: [] })
          }
        },

        promote: (piece) => {
          const pending = get().pendingPromotion
          if (!pending || !isPlaying()) return
          if (applyMove(pending.from, pending.to, piece)) scheduleAi()
        },

        cancelPromotion: () => set({ pendingPromotion: null, selected: null, legalTargets: [] }),

        newGame: resetToIdle,

        undo: () => {
          if (!isPlaying() || chess.history().length === 0) return
          cancelAi()
          // Take back moves until it is the player's turn again (player move + AI reply).
          chess.undo()
          if (chess.turn() !== get().playerColor) chess.undo()
          // The positions after the take-back are new, so the player may offer a draw again.
          set({ ...snapshot(), aiThinking: false, hint: null, drawOfferPly: null })
          // Player is black and undid back to the start: AI must play first again.
          scheduleAi()
        },

        resign: () => {
          if (!isPlaying()) return
          finish({ winner: opposite(get().playerColor), reason: 'resign' })
        },

        // AI accepts a draw only if it is not better than +0.5 pawns by a reliable (deep enough) analysis.
        offerDraw: () => {
          const ply = chess.history().length
          // Offers are made on the player's own turn (the analysis is paused while the AI thinks).
          if (!isPlaying() || ply === 0 || get().aiThinking || chess.turn() !== get().playerColor) return
          if (get().drawOfferPly === ply) {
            set({ notice: 'Bạn đã đề nghị hòa ở nước này. Hãy đi tiếp rồi thử lại.' })
            return
          }
          const analysis = useAnalysisStore.getState()
          const best = analysis.fen === chess.fen() ? analysis.lines[0] : undefined
          if (!best || analysis.depth < MIN_HINT_DEPTH) {
            set({ notice: 'AI đang đánh giá thế cờ, hãy thử lại sau giây lát.' })
            return
          }
          set({ drawOfferPly: ply })
          const aiSign = get().playerColor === 'w' ? -1 : 1
          const whiteCp = best.score.type === 'mate' ? Math.sign(best.score.value) * 10_000 : best.score.value
          if (whiteCp * aiSign > 50) {
            set({ notice: 'Stockfish từ chối lời đề nghị hòa.' })
            return
          }
          finish({ winner: null, reason: 'agreement' })
        },

        flip: () => set((s) => ({ orientation: opposite(s.orientation) })),

        // Settings are locked while a game is in progress.
        setDifficulty: (difficulty) => {
          if (!isPlaying()) set({ difficulty })
        },

        setColorPreference: (colorPreference) => {
          if (isPlaying()) return
          set({ colorPreference })
          resetToIdle()
        },

        tick: (elapsedMs) => {
          if (!isPlaying()) return
          const turn = chess.turn()
          const remaining = Math.max(0, get().clocks[turn] - elapsedMs)
          set({ clocks: { ...get().clocks, [turn]: remaining } })
          if (remaining > 0) return
          const winner = opposite(turn)
          finish(canMate(winner) ? { winner, reason: 'timeout' } : { winner: null, reason: 'timeout-insufficient' })
        },

        requestHint: () => {
          const { hint, hintsUsed, playerColor, aiThinking } = get()
          if (!isPlaying() || aiThinking || chess.turn() !== playerColor) return
          if (hint) {
            if (hint.level === 1) set({ hint: { ...hint, level: 2 } })
            return
          }
          if (hintsUsed >= MAX_HINTS) return
          const analysis = useAnalysisStore.getState()
          const best = analysis.fen === chess.fen() ? analysis.lines[0] : undefined
          if (!best || analysis.depth < MIN_HINT_DEPTH) return
          set({ hint: { level: 1, line: best }, hintsUsed: hintsUsed + 1 })
        },

        resume: () => scheduleAi(),

        exitReview: () => set({ reviewing: false, review: null }),

        reviewPly: (ply) => {
          const { phase, history } = get()
          if (phase !== 'over') return
          const target = Math.max(0, Math.min(ply, history.length))
          if (target === history.length) {
            set({ reviewing: true, review: null })
            return
          }
          const board = new Chess()
          for (const move of history.slice(0, target)) board.move(move.san)
          set({
            reviewing: true,
            review: { ply: target, fen: board.fen(), board: board.board(), turn: board.turn(), inCheck: board.inCheck() },
          })
        },
      }
    },
    {
      name: 'chessmaster-game',
      // Clocks change 10×/s; write them at most once per second, everything else immediately.
      storage: throttledStorage<PersistedGame>(['clocks']),
      version: 1,
      partialize: (s): PersistedGame => ({
        phase: s.phase,
        moves: uciMoves(s.history),
        clocks: s.clocks,
        result: s.result,
        hintsUsed: s.hintsUsed,
        drawOfferPly: s.drawOfferPly,
        playerColor: s.playerColor,
        colorPreference: s.colorPreference,
        difficulty: s.difficulty,
        orientation: s.orientation,
      }),
      merge: (persisted, current) => {
        const { moves, ...saved } = (persisted ?? {}) as Partial<PersistedGame>
        if (!replay(moves ?? [])) {
          // Corrupt save: keep only the preferences.
          return { ...current, colorPreference: saved.colorPreference ?? 'w', difficulty: saved.difficulty ?? 'hard' }
        }
        return { ...current, ...saved, ...snapshot() }
      },
    },
  ),
)

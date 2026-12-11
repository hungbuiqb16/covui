import { Chess, DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import { getReviewEngine, type StockfishEngine } from '@/services/stockfish'
import type { Color, Move } from '../types'
import { toWhiteScore, uciToMove } from '../utils/engine'
import { classifyGame, MATE_CP, scoreToCp, type MoveClass, type PositionEval } from './classify'

/** Search depth per position: a balance between speed and accuracy. */
const REVIEW_DEPTH = 14

type BoardMatrix = ReturnType<Chess['board']>

export type ReviewedPosition = { fen: string; board: BoardMatrix; turn: Color; inCheck: boolean }

export type ReviewState = {
  /** Identifies the analysed game (its start position and move list). */
  key: string | null
  /** Moves (UCI) of the analysed game. */
  moves: string[]
  status: 'idle' | 'running' | 'done' | 'error'
  error: string | null
  /** Every position of the game; index = ply. */
  positions: ReviewedPosition[]
  /** Engine evaluation per position, filled in as the analysis progresses. */
  evals: (PositionEval | undefined)[]
  /** Classification per move (index = ply - 1). */
  classes: (MoveClass | undefined)[]
  accuracy: Record<Color, number | null>
  /** Coach toggles for the current move. */
  explain: boolean
  showBest: boolean

  /** Analyse the game (no-op if this game is already analysed or in progress). */
  analyze: (history: Move[], startFen?: string) => void
  /** Load a finished review saved earlier (one evaluation per position). Ignored if the data does not fit. */
  restore: (history: Move[], startFen: string, evals: PositionEval[]) => void
  reset: () => void
  toggleExplain: () => void
  toggleBest: () => void
  clearToggles: () => void
}

const INITIAL = {
  key: null,
  moves: [],
  status: 'idle' as const,
  error: null,
  positions: [],
  evals: [],
  classes: [],
  accuracy: { w: null, b: null },
  explain: false,
  showBest: false,
}

const reviewKey = (startFen: string, moves: string[]) => `${startFen}|${moves.join(' ')}`

function buildPositions(history: Move[], startFen: string): ReviewedPosition[] {
  const chess = new Chess(startFen)
  const snap = () => ({ fen: chess.fen(), board: chess.board(), turn: chess.turn(), inCheck: chess.inCheck() })
  const positions = [snap()]
  for (const move of history) {
    chess.move(move.san)
    positions.push(snap())
  }
  return positions
}

async function evaluate(
  engine: StockfishEngine,
  position: ReviewedPosition,
  startFen: string,
  moves: string[],
  signal: AbortSignal,
): Promise<PositionEval> {
  const chess = new Chess(position.fen)
  if (chess.isCheckmate()) {
    const cp = position.turn === 'w' ? -MATE_CP : MATE_CP
    return { score: { type: 'cp', value: cp }, cp, best: null, secondCp: null, final: cp > 0 ? '1-0' : '0-1' }
  }
  if (chess.isStalemate() || chess.isInsufficientMaterial()) {
    return { score: { type: 'cp', value: 0 }, cp: 0, best: null, secondCp: null, final: '½-½' }
  }

  const { lines } = await engine.search({
    fen: startFen,
    moves,
    go: `depth ${REVIEW_DEPTH}`,
    signal,
    options: { MultiPV: 2, UCI_LimitStrength: false, 'Skill Level': 20 },
  })
  const [first, second] = lines
  if (!first) return { score: { type: 'cp', value: 0 }, cp: 0, best: null, secondCp: null }
  const score = toWhiteScore(first.score, position.turn)
  return {
    score,
    cp: scoreToCp(score),
    best: uciToMove(position.fen, first.pv[0]),
    secondCp: second ? scoreToCp(toWhiteScore(second.score, position.turn)) : null,
  }
}

/**
 * Full-game review: evaluates every position and classifies every move.
 * Each store gets its own engine so independent reviews never interrupt each other.
 */
export function createReviewStore(getEngine: () => StockfishEngine) {
  let abort: AbortController | undefined

  return create<ReviewState>()((set, get) => ({
    ...INITIAL,

    analyze: (history, startFen = DEFAULT_POSITION) => {
      const moves = history.map((m) => m.lan)
      const key = reviewKey(startFen, moves)
      if (get().key === key && get().status !== 'error') return

      abort?.abort()
      const controller = new AbortController()
      abort = controller
      const { signal } = controller
      const positions = buildPositions(history, startFen)
      set({ ...INITIAL, key, moves, status: 'running', positions })

      const run = async () => {
        const engine = getEngine()
        await engine.newGame()
        const evals: PositionEval[] = []
        for (let ply = 0; ply < positions.length; ply++) {
          evals[ply] = await evaluate(engine, positions[ply], startFen, moves.slice(0, ply), signal)
          if (signal.aborted) return
          set({ evals: [...evals], ...classifyGame(history, evals) })
        }
        set({ status: 'done' })
      }

      run().catch((err: unknown) => {
        if (signal.aborted) return
        set({ status: 'error', error: err instanceof Error ? err.message : String(err) })
      })
    },

    restore: (history, startFen, evals) => {
      if (evals.length !== history.length + 1) return
      abort?.abort()
      abort = undefined
      const moves = history.map((m) => m.lan)
      set({
        ...INITIAL,
        key: reviewKey(startFen, moves),
        moves,
        status: 'done',
        positions: buildPositions(history, startFen),
        evals,
        ...classifyGame(history, evals),
      })
    },

    reset: () => {
      abort?.abort()
      abort = undefined
      set(INITIAL)
    },

    toggleExplain: () => set((s) => ({ explain: !s.explain })),
    toggleBest: () => set((s) => ({ showBest: !s.showBest })),
    clearToggles: () => set({ explain: false, showBest: false }),
  }))
}

/** Review of the game played on the Play page. */
export const useReviewStore = createReviewStore(getReviewEngine)

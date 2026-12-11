import { Chess } from 'chess.js'
import { useEffect } from 'react'
import { create } from 'zustand'
import { toWhiteScore, type Color, type Move } from '@/features/game'
import { getAnalysisEngine, type EngineInfo, type EngineScore } from '@/services/stockfish'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { pathTo } from '../tree'

const LIVE_DEPTH = 22
/** Plies of each principal variation shown in the panel. */
const PV_PLIES = 10

export const MULTI_PV_OPTIONS = [1, 2, 3] as const
export type MultiPv = (typeof MULTI_PV_OPTIONS)[number]

/** One engine line: its moves in order and the evaluation (White's point of view). */
export type PvLine = { rank: number; score: EngineScore; depth: number; moves: Move[] }

type LiveEngineState = {
  enabled: boolean
  multiPv: MultiPv
  status: 'idle' | 'loading' | 'running' | 'done' | 'error'
  /** Position the lines belong to. */
  fen: string | null
  lines: PvLine[]
  depth: number
  error: string | null
  toggle: () => void
  setMultiPv: (n: MultiPv) => void
}

export const useLiveEngine = create<LiveEngineState>()((set) => ({
  enabled: true,
  multiPv: 3,
  status: 'idle',
  fen: null,
  lines: [],
  depth: 0,
  error: null,
  toggle: () => set((s) => ({ enabled: !s.enabled })),
  setMultiPv: (multiPv) => set({ multiPv }),
}))

function toPvLine(fen: string, turn: Color, info: EngineInfo): PvLine | null {
  const chess = new Chess(fen)
  const moves: Move[] = []
  for (const uci of info.pv.slice(0, PV_PLIES)) {
    try {
      moves.push(chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }))
    } catch {
      break
    }
  }
  if (!moves.length) return null
  return { rank: info.multipv, score: toWhiteScore(info.score, turn), depth: info.depth, moves }
}

/** Analyses the position shown on the Analysis board while the engine is switched on. */
export function useLiveEngineAnalysis() {
  const fen = useAnalysisBoard((s) => s.fen)
  const currentId = useAnalysisBoard((s) => s.currentId)
  const enabled = useLiveEngine((s) => s.enabled)
  const multiPv = useLiveEngine((s) => s.multiPv)

  useEffect(() => {
    const chess = new Chess(fen)
    // Nothing to search when the game is over on the board.
    if (!enabled || chess.isGameOver()) {
      getAnalysisEngine().stop()
      useLiveEngine.setState({ status: 'idle', fen: null, lines: [], depth: 0, error: null })
      return
    }

    const { tree, startFen } = useAnalysisBoard.getState()
    // Send the whole line (not just the FEN) so the engine knows about repetitions.
    const moves = pathTo(tree, currentId).map((n) => n.move!.lan)
    const turn = chess.turn()
    const controller = new AbortController()
    const infos: EngineInfo[] = []

    // Previous lines stay visible (no flicker) until the first result for this position arrives.
    useLiveEngine.setState((s) => ({ status: s.status === 'idle' || s.status === 'error' ? 'loading' : 'running', error: null }))

    getAnalysisEngine()
      .search({
        fen: startFen,
        moves,
        go: `depth ${LIVE_DEPTH}`,
        signal: controller.signal,
        options: { MultiPV: multiPv, UCI_LimitStrength: false, 'Skill Level': 20 },
        onInfo: (info) => {
          if (controller.signal.aborted) return
          infos[info.multipv - 1] = info
          // Publish once per completed depth (after the last line) to limit re-renders.
          if (info.multipv !== multiPv && infos.length >= multiPv) return
          const lines = infos.flatMap((i) => toPvLine(fen, turn, i) ?? [])
          useLiveEngine.setState({ status: 'running', fen, lines, depth: info.depth })
        },
      })
      .then(() => {
        if (!controller.signal.aborted) useLiveEngine.setState({ status: 'done' })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        useLiveEngine.setState({ status: 'error', error: err instanceof Error ? err.message : String(err) })
      })

    return () => controller.abort()
  }, [fen, currentId, enabled, multiPv])
}

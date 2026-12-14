import { DEFAULT_POSITION } from 'chess.js'
import { useEffect } from 'react'
import { getAnalysisEngine } from '@/services/stockfish'
import { useReviewStore } from '../review/useReviewStore'
import { useAnalysisStore } from '../store/useAnalysisStore'
import { useGameStore } from '../store/useGameStore'
import { toAnalysisLine, type AnalysisLine } from '../utils/engine'

const ANALYSIS_DEPTH = 18
const MULTI_PV = 3

/**
 * Analyses the current position (top 3 lines) during the game and, once it is over,
 * the final position (unless it has no legal moves).
 * Paused while Stockfish is thinking or the game review runs, so engines don't compete for the CPU.
 * Off during a game against a person: the evaluation would help one side.
 */
export function useEngineAnalysis() {
  const fen = useGameStore((s) => s.review?.fen ?? s.fen)
  const turn = useGameStore((s) => s.review?.turn ?? s.turn)
  const enabled = useGameStore(
    (s) =>
      (s.phase === 'playing' && s.opponent === 'ai') ||
      // After the game: the final position, unless it has no moves or the full review panel
      // (which has its own evaluations) is open.
      (s.phase === 'over' && !s.reviewing && s.result?.reason !== 'checkmate' && s.result?.reason !== 'stalemate'),
  )
  // Also yield the CPU to the full-game review while it runs.
  const reviewBusy = useReviewStore((s) => s.status === 'running')
  const paused = useGameStore((s) => s.aiThinking) || reviewBusy

  useEffect(() => {
    if (!enabled) {
      getAnalysisEngine().stop()
      useAnalysisStore.setState({ status: 'idle', fen: null, lines: [], depth: 0 })
      return
    }
    if (paused) {
      // Keep the last evaluation on screen until the AI has moved.
      getAnalysisEngine().stop()
      return
    }

    const { history, review } = useGameStore.getState()
    const moves = history.slice(0, review?.ply ?? history.length).map((m) => m.lan)

    const controller = new AbortController()
    const lines: AnalysisLine[] = []
    // Previous lines stay visible (no flicker) until the first result for this position arrives.
    useAnalysisStore.setState((s) => ({
      status: s.status === 'idle' || s.status === 'error' ? 'loading' : 'running',
      error: null,
    }))

    getAnalysisEngine()
      .search({
        fen: DEFAULT_POSITION,
        moves,
        go: `depth ${ANALYSIS_DEPTH}`,
        signal: controller.signal,
        options: { MultiPV: MULTI_PV, UCI_LimitStrength: false, 'Skill Level': 20 },
        onInfo: (info) => {
          if (controller.signal.aborted) return
          const line = toAnalysisLine(fen, info, turn)
          if (!line) return
          lines[info.multipv - 1] = line
          // Publish once per completed depth (after the last multipv line) to limit re-renders.
          if (info.multipv === MULTI_PV || lines.length < MULTI_PV) {
            useAnalysisStore.setState({ status: 'running', fen, lines: lines.filter(Boolean), depth: info.depth })
          }
        },
      })
      .then(() => {
        if (!controller.signal.aborted) useAnalysisStore.setState({ status: 'done' })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        useAnalysisStore.setState({ status: 'error', error: err instanceof Error ? err.message : String(err) })
      })

    return () => controller.abort()
  }, [fen, turn, enabled, paused])
}

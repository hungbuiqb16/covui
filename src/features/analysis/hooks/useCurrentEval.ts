import { Chess } from 'chess.js'
import { useMemo } from 'react'
import { scoreToCp, type PositionEval } from '@/features/game'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'
import { useLiveEngine } from './useLiveEngine'
import { useReviewedPlies } from './useReviewedPlies'

const MATE_CP = 10_000

/** Evaluation of a finished position (mate / draw), or null if the game goes on. */
export function finalEval(fen: string): PositionEval | null {
  const chess = new Chess(fen)
  if (chess.isCheckmate()) {
    const cp = chess.turn() === 'w' ? -MATE_CP : MATE_CP
    return { score: { type: 'cp', value: cp }, cp, best: null, secondCp: null, final: cp > 0 ? '1-0' : '0-1' }
  }
  if (chess.isDraw()) return { score: { type: 'cp', value: 0 }, cp: 0, best: null, secondCp: null, final: '½-½' }
  return null
}

/** Best available evaluation of the shown position: game result, live engine, then the full review. */
export function useCurrentEval(): PositionEval | undefined {
  const fen = useAnalysisBoard((s) => s.fen)
  const currentId = useAnalysisBoard((s) => s.currentId)
  const top = useLiveEngine((s) => (s.fen === fen ? s.lines[0] : undefined))
  const ply = useReviewedPlies().get(currentId)
  const reviewed = useBoardReview((s) => (ply === undefined ? undefined : s.evals[ply]))
  const final = useMemo(() => finalEval(fen), [fen])

  if (final) return final
  if (top) return { score: top.score, cp: scoreToCp(top.score), best: top.moves[0], secondCp: null }
  return reviewed
}

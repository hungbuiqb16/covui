import { useMemo } from 'react'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'
import { followMoves } from '../tree'

/**
 * Nodes covered by the full-game review, mapped to their ply in it (root = 0).
 * Empty while no review exists. Nodes off the reviewed line (variations, later moves) are absent.
 */
export function useReviewedPlies(): Map<string, number> {
  const tree = useAnalysisBoard((s) => s.tree)
  const reviewed = useBoardReview((s) => s.key !== null)
  const moves = useBoardReview((s) => s.moves)

  return useMemo(() => {
    if (!reviewed) return new Map()
    const ids = followMoves(tree, moves)
    return new Map([[tree.rootId, 0], ...ids.map((id, i) => [id, i + 1] as const)])
  }, [tree, moves, reviewed])
}

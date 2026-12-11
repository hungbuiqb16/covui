import { useEffect } from 'react'
import { useReviewStore } from '../review/useReviewStore'
import { useGameStore } from '../store/useGameStore'

/** Starts the full-game analysis when the player opens the review, and drops it for a new game. */
export function useGameReview() {
  const reviewing = useGameStore((s) => s.phase === 'over' && s.reviewing)
  const over = useGameStore((s) => s.phase === 'over')

  useEffect(() => {
    if (reviewing) useReviewStore.getState().analyze(useGameStore.getState().history)
  }, [reviewing])

  useEffect(() => {
    if (!over) useReviewStore.getState().reset()
  }, [over])
}

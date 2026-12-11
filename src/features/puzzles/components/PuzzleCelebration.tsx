import { useCallback, useEffect, useState } from 'react'
import { Fireworks, type FireworksVariant } from '@/features/game'
import { usePuzzleSession } from '../store/usePuzzleSession'

/**
 * Confetti on the Puzzles page:
 * - light: a puzzle solved without mistake, hint or shown solution (not inside a Rush / Survival run,
 *   where puzzles follow each other too fast for it);
 * - full: a Rush / Survival run ended with a new record.
 * Skipped for users who prefer reduced motion.
 */
export function PuzzleCelebration() {
  // `key` restarts the show if a new one is triggered while one is still playing.
  const [show, setShow] = useState<{ key: number; variant: FireworksVariant } | null>(null)

  useEffect(
    () =>
      usePuzzleSession.subscribe((state, prev) => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const trigger = (variant: FireworksVariant) => setShow((s) => ({ key: (s?.key ?? 0) + 1, variant }))

        const runEnded = state.run?.status === 'over' && prev.run?.status === 'running'
        if (runEnded && state.run?.newBest) {
          trigger('full')
          return
        }

        const solved =
          state.puzzle === prev.puzzle &&
          state.phase === 'done' &&
          prev.phase !== 'done' &&
          state.result?.solved &&
          !state.solutionShown
        if (solved && state.run?.status !== 'running') trigger('light')
      }),
    [],
  )

  // Stable, so the running animation is not restarted by a re-render.
  const hide = useCallback(() => setShow(null), [])

  return show ? <Fireworks key={show.key} variant={show.variant} onDone={hide} /> : null
}

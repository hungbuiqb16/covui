import { useCallback, useEffect, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { Fireworks } from './Fireworks'

/**
 * Fireworks when the player wins. Only right when the game ends: not for a finished game restored
 * on reload, nor when coming back from the review. Skipped for users who prefer reduced motion.
 */
export function WinCelebration() {
  const [show, setShow] = useState(0)

  useEffect(
    () =>
      useGameStore.subscribe((state, prev) => {
        if (prev.result || !state.result || state.result.winner !== state.playerColor) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        setShow((n) => n + 1)
      }),
    [],
  )

  // Stable, so the running animation is not restarted by a re-render.
  const hide = useCallback(() => setShow(0), [])

  // A new key restarts the show if another win happens while one is still playing.
  return show ? <Fireworks key={show} onDone={hide} /> : null
}

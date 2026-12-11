import { useEffect } from 'react'
import { useGameStore } from '../store/useGameStore'

const TICK_MS = 100

/** Runs the chess clock for the side to move while the game is in progress. */
export function useGameClock() {
  const playing = useGameStore((s) => s.phase === 'playing')
  const tick = useGameStore((s) => s.tick)

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      tick(now - last)
      last = now
    }, TICK_MS)
    return () => clearInterval(id)
  }, [playing, tick])
}

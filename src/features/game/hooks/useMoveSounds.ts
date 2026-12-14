import { useEffect } from 'react'
import { useBoardAppearance } from '../appearance/useBoardAppearance'
import { timeControlMs } from '../constants'
import { useGameStore } from '../store/useGameStore'
import { moveSoundKind, playSound } from '../utils/sound'

/** The player's clock warns once when it drops under this. */
const LOW_TIME_MS = 10_000

/** Sounds of the Play page: moves, start / end of the game, low time and hints. */
export function useMoveSounds() {
  const enabled = useBoardAppearance((s) => s.sound)

  useEffect(() => {
    if (!enabled) return
    return useGameStore.subscribe((state, prev) => {
      if (state.phase === 'playing' && prev.phase === 'idle') playSound('start')
      const last = state.history.at(-1)
      if (last && state.history.length > prev.history.length) playSound(moveSoundKind(last))
      if (state.phase === 'over' && prev.phase === 'playing') {
        playSound(state.result?.winner === state.playerColor ? 'win' : 'end')
      }
      const color = state.playerColor
      if (
        state.phase === 'playing' &&
        timeControlMs(state.timeControl) > LOW_TIME_MS &&
        prev.clocks[color] >= LOW_TIME_MS &&
        state.clocks[color] < LOW_TIME_MS &&
        state.clocks[color] > 0
      ) {
        playSound('lowtime')
      }
      // A new hint (nudge, then the move itself).
      if (state.hint && state.hint !== prev.hint) playSound('hint')
    })
  }, [enabled])
}

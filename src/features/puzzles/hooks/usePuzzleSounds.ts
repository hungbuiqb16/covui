import { useEffect } from 'react'
import { moveSoundKind, playSound, useBoardAppearance } from '@/features/game'
import { usePuzzleSession } from '../store/usePuzzleSession'

/** Move sounds on the puzzle board, a chime when a puzzle is solved, a buzz on a wrong move, hints. */
export function usePuzzleSounds() {
  const enabled = useBoardAppearance((s) => s.sound)

  useEffect(() => {
    if (!enabled) return
    return usePuzzleSession.subscribe((state, prev) => {
      if (state.puzzle !== prev.puzzle) return
      // A wrong move is shown on the board but never added to the line.
      if (state.feedback?.kind === 'wrong' && state.feedback.square && state.feedback !== prev.feedback) {
        playSound('wrong')
        return
      }
      if (state.hintLevel > prev.hintLevel) playSound('hint')
      if (state.line.length > prev.line.length) playSound(moveSoundKind(state.line.at(-1)!))
      // Solved cleanly (the result is saved right after the last move).
      if (state.phase === 'done' && prev.phase !== 'done' && state.result?.solved && !state.solutionShown) playSound('success')
    })
  }, [enabled])
}

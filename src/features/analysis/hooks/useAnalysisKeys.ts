import { useEffect } from 'react'
import { KEY_OWNERS } from '@/features/game'
import { useAnalysisBoard } from '../store/useAnalysisBoard'

/** ←/→ step through the current line, Home/End jump to its start/end, F flips the board. */
export function useAnalysisKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave the keys alone when another control already uses them (tabs, dialogs, inputs…).
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof Element && e.target.closest(KEY_OWNERS)) return
      const board = useAnalysisBoard.getState()
      const action = { ArrowLeft: board.back, ArrowRight: board.forward, Home: board.toStart, End: board.toEnd, f: board.flip, F: board.flip }[e.key]
      if (!action) return
      e.preventDefault()
      action()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

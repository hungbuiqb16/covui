import { useEffect } from 'react'
import { KEY_OWNERS } from '@/features/game'
import { useExplorer } from '../store/useExplorer'

/** ←/→ step through the line, Home/End jump to its start/end, F flips the board. */
export function useExplorerKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave the keys alone when another control already uses them (search box, dialogs…).
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof Element && e.target.closest(KEY_OWNERS)) return
      const s = useExplorer.getState()
      const action = { ArrowLeft: s.back, ArrowRight: s.forward, Home: s.toStart, End: s.toEnd, f: s.flip, F: s.flip }[e.key]
      if (!action) return
      e.preventDefault()
      action()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

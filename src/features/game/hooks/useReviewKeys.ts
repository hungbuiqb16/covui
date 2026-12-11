import { useEffect } from 'react'
import { useGameStore } from '../store/useGameStore'

/** Ply currently on the board while reviewing (history.length = final position). */
export function useReviewedPly() {
  return useGameStore((s) => (s.phase === 'over' ? (s.review?.ply ?? s.history.length) : null))
}

/** Elements that handle arrow/Home/End keys themselves. */
export const KEY_OWNERS =
  'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="tablist"], [data-slot="toggle-group"], [role="radiogroup"], [role="listbox"], [role="menu"], [role="slider"]'

/** ←/→ (and Home/End) step through a finished game. */
export function useReviewKeys() {
  const ply = useReviewedPly()
  const total = useGameStore((s) => s.history.length)
  const reviewPly = useGameStore((s) => s.reviewPly)

  useEffect(() => {
    if (ply === null) return
    const onKey = (e: KeyboardEvent) => {
      // Leave the keys alone when another control already uses them (tabs, toggle groups, dialogs, inputs…).
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof Element && e.target.closest(KEY_OWNERS)) return
      const next = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: total }[e.key]
      if (next === undefined) return
      e.preventDefault()
      reviewPly(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ply, total, reviewPly])
}

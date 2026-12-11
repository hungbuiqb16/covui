import { useEffect, useState } from 'react'
import { usePuzzleSession } from '../store/usePuzzleSession'
import { dayKey } from '../utils/days'

/** Milliseconds until just after the next local midnight. */
function untilMidnight() {
  const next = new Date()
  next.setHours(24, 0, 1, 0)
  return next.getTime() - Date.now()
}

/** Today's day key; changes at midnight (and when the tab comes back after being hidden). */
export function useToday() {
  const [today, setToday] = useState(() => dayKey())
  useEffect(() => {
    const check = () => setToday(dayKey())
    let timer = setTimeout(function tick() {
      check()
      timer = setTimeout(tick, untilMidnight())
    }, untilMidnight())
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

/** Daily mode: once the date changes, move on to the new daily puzzle. */
export function useDailyRollover() {
  const today = useToday()
  useEffect(() => usePuzzleSession.getState().refreshDaily(), [today])
}

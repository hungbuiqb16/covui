import { useEffect, useState } from 'react'
import { loadPuzzles, type Puzzle } from '../data/catalog'
import { dailyPuzzle } from '../utils/pick'
import { useToday } from './useToday'

/** Today's daily puzzle (the one opened by the "daily" mode); null while the catalog loads or if it fails. */
export function useDailyPuzzle(): Puzzle | null {
  const today = useToday()
  const [puzzle, setPuzzle] = useState<{ day: string; puzzle: Puzzle } | null>(null)

  useEffect(() => {
    let alive = true
    loadPuzzles()
      .then((catalog) => alive && setPuzzle({ day: today, puzzle: dailyPuzzle(catalog, today) }))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [today])

  return puzzle?.day === today ? puzzle.puzzle : null
}

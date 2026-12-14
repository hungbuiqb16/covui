import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { MODES, THEMES, type PuzzleMode, type ThemeKey } from '../constants'
import { usePuzzleSession } from '../store/usePuzzleSession'

/** Query keys of the puzzle solving page, e.g. `/puzzles/play?mode=themed&theme=pin`. */
export const PUZZLE_QUERY = { mode: 'mode', theme: 'theme' } as const

const isMode = (v: string | null): v is PuzzleMode => MODES.some((m) => m.value === v)
const isTheme = (v: string | null): v is ThemeKey => THEMES.some((t) => t.key === v)

/** Open the mode (and theme) given in the URL, then drop the query. */
export function usePuzzleQuery() {
  const { search, pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!search) return
    const params = new URLSearchParams(search)
    const mode = params.get(PUZZLE_QUERY.mode)
    const theme = params.get(PUZZLE_QUERY.theme)
    if (isMode(mode)) usePuzzleSession.getState().setMode(mode, isTheme(theme) ? theme : undefined)
    navigate(pathname, { replace: true })
  }, [search, pathname, navigate])
}

/** Link to the puzzle solving page opening a mode (and theme). */
export function puzzlesUrl(mode: PuzzleMode, theme?: ThemeKey) {
  const params = new URLSearchParams({ [PUZZLE_QUERY.mode]: mode })
  if (theme) params.set(PUZZLE_QUERY.theme, theme)
  return `${ROUTES.PUZZLE_PLAY}?${params}`
}

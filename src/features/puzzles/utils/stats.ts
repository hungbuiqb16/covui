import { isRunMode, RATED_MODES, THEMES, type ThemeKey } from '../constants'
import type { Attempt } from '../store/usePuzzleProfile'
import { dayKey, streakDays, weekActivity } from './days'

/** Attempts needed before a theme can be called a weakness. */
export const MIN_THEME_ATTEMPTS = 5

/**
 * Attempts that count for accuracy, solving time and theme stats. Rush / Survival are played against
 * the clock or sudden death, so they only count for their own records.
 */
export const practiceAttempts = (attempts: Attempt[]) => attempts.filter((a) => !isRunMode(a.mode))

export type ThemeStat = { key: ThemeKey; label: string; total: number; solved: number; accuracy: number | null }

export function summarize(attempts: Attempt[]) {
  const solved = attempts.filter((a) => a.solved)
  const avgMs = solved.length ? solved.reduce((sum, a) => sum + a.ms, 0) / solved.length : 0
  return {
    total: attempts.length,
    solved: solved.length,
    failed: attempts.length - solved.length,
    accuracy: attempts.length ? Math.round((solved.length / attempts.length) * 100) : null,
    avgSeconds: avgMs ? Math.round(avgMs / 1000) : null,
  }
}

/** Rating after each rated puzzle. */
export const ratingHistory = (attempts: Attempt[]) =>
  attempts.filter((a) => RATED_MODES.has(a.mode)).map((a) => ({ at: a.at, rating: a.after }))

export function themeStats(attempts: Attempt[]): ThemeStat[] {
  return THEMES.map((t) => {
    const list = attempts.filter((a) => a.tags.includes(t.tag))
    const solved = list.filter((a) => a.solved).length
    return {
      key: t.key,
      label: t.label,
      total: list.length,
      solved,
      accuracy: list.length ? Math.round((solved / list.length) * 100) : null,
    }
  })
}

/** Theme with the lowest accuracy among those played enough; null when there is not enough data. */
export function weakestTheme(stats: ThemeStat[]): ThemeStat | null {
  const ranked = stats.filter((s) => s.total >= MIN_THEME_ATTEMPTS).sort((a, b) => a.accuracy! - b.accuracy!)
  return ranked[0] ?? null
}

const days = (attempts: Attempt[]) => new Set(attempts.map((a) => dayKey(a.at)))

/** Days in a row with a daily puzzle played. */
export const dailyStreak = (attempts: Attempt[]) =>
  streakDays(new Set(attempts.filter((a) => a.mode === 'daily').map((a) => a.day ?? dayKey(a.at))))

/** Practice summary for the home page. */
export function activity(attempts: Attempt[], now = Date.now()) {
  const today = dayKey(now)
  const active = days(attempts)
  return {
    solvedToday: attempts.filter((a) => a.solved && dayKey(a.at) === today).length,
    streakDays: streakDays(active, now),
    week: weekActivity(active, now),
  }
}

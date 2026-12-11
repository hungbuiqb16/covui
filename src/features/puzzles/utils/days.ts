export const DAY_MS = 24 * 60 * 60 * 1000

/** Local calendar day of a timestamp, e.g. "2026-12-09". */
export function dayKey(time: number = Date.now()): string {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Same time `n` local calendar days earlier (negative = later). */
export function daysBefore(time: number, n: number): number {
  const d = new Date(time)
  d.setDate(d.getDate() - n)
  return d.getTime()
}

/**
 * Days in a row with activity, ending today — or yesterday when today has none yet, so a streak
 * is not shown as lost before the day is over.
 */
export function streakDays(activeDays: Set<string>, now = Date.now()): number {
  const first = activeDays.has(dayKey(now)) ? 0 : 1
  let count = 0
  while (activeDays.has(dayKey(daysBefore(now, first + count)))) count++
  return count
}

/** Activity for each day of the current week, Monday first. */
export function weekActivity(activeDays: Set<string>, now = Date.now()): boolean[] {
  const mondayOffset = (new Date(now).getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => activeDays.has(dayKey(daysBefore(now, mondayOffset - i))))
}

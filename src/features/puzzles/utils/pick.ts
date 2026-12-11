import { DAILY_RATING, DIFFICULTIES, REVIEW_INTERVAL_DAYS, THEME_MAP, type Difficulty, type ThemeKey } from '../constants'
import type { Puzzle } from '../data/catalog'
import type { Attempt } from '../store/usePuzzleProfile'
import { DAY_MS } from './days'

const randomItem = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)]

/**
 * Puzzles not in `avoid`; when every one was played already, any but the current one (repeats rather
 * than running dry); when the current one is the only puzzle left, that one again.
 */
function fresh(pool: Puzzle[], avoid: Set<string>, current?: string) {
  const unseen = pool.filter((p) => !avoid.has(p.id) && p.id !== current)
  if (unseen.length) return unseen
  const others = pool.filter((p) => p.id !== current)
  return others.length ? others : pool
}

/** A random puzzle close to `target`, widening the rating window until there is some choice; null if the pool is empty. */
export function pickNear(pool: Puzzle[], target: number, avoid: Set<string>, current?: string): Puzzle | null {
  const candidates = fresh(pool, avoid, current)
  if (!candidates.length) return null
  for (let window = 75; ; window *= 2) {
    const near = candidates.filter((p) => Math.abs(p.rating - target) <= window)
    if (near.length >= 3 || window > 3000) return randomItem(near.length ? near : candidates)
  }
}

/** A random puzzle; null if the pool is empty. */
export function pickRandom(pool: Puzzle[], avoid: Set<string>, current?: string): Puzzle | null {
  const candidates = fresh(pool, avoid, current)
  return candidates.length ? randomItem(candidates) : null
}

export const themePool = (puzzles: Puzzle[], theme: ThemeKey) =>
  puzzles.filter((p) => p.tags.includes(THEME_MAP[theme].tag))

export const difficultyTarget = (rating: number, difficulty: Difficulty) =>
  rating + DIFFICULTIES.find((d) => d.value === difficulty)!.offset

/** Small string hash (FNV-1a), to turn a date into a stable index. */
function hash(text: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return h >>> 0
}

/** Puzzle of the day: the same for everyone on a given date. */
export function dailyPuzzle(puzzles: Puzzle[], day: string): Puzzle {
  const pool = puzzles.filter((p) => p.rating >= DAILY_RATING.min && p.rating <= DAILY_RATING.max)
  return pool[hash(day) % pool.length]
}

export type ReviewItem = { id: string; due: number }

/**
 * Failed puzzles still to review, soonest due first. Each clean solve since the last failure pushes
 * the next review further away (see REVIEW_INTERVAL_DAYS); after the last one the puzzle is learned.
 */
export function reviewQueue(attempts: Attempt[], exists: (id: string) => boolean = () => true): ReviewItem[] {
  const byId = new Map<string, Attempt[]>()
  for (const a of attempts) byId.set(a.id, [...(byId.get(a.id) ?? []), a])

  const queue: ReviewItem[] = []
  for (const [id, list] of byId) {
    if (!exists(id)) continue
    const lastFail = list.findLastIndex((a) => !a.solved)
    if (lastFail === -1) continue
    const solvedSince = list.length - 1 - lastFail // every attempt after the last failure is a success
    if (solvedSince >= REVIEW_INTERVAL_DAYS.length) continue
    queue.push({ id, due: list.at(-1)!.at + REVIEW_INTERVAL_DAYS[solvedSince] * DAY_MS })
  }
  return queue.sort((a, b) => a.due - b.due)
}

/** Puzzles due for review now, and the size of the whole review list. */
export function reviewSummary(attempts: Attempt[], exists?: (id: string) => boolean, now = Date.now()) {
  const queue = reviewQueue(attempts, exists)
  return { due: queue.filter((r) => r.due <= now).length, total: queue.length }
}

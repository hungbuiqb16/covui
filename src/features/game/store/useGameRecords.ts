import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DIFFICULTY_LIST } from '../constants'
import type { DifficultyId, FriendLink, GameOverReason, Opponent } from '../types'
import { INITIAL_ELO } from '../utils/elo'

export type GameOutcome = 'win' | 'loss' | 'draw'

export type GameRecord = {
  /** End time (ms since epoch). */
  at: number
  outcome: GameOutcome
  reason: GameOverReason
  /** AI level (meaningless for games against a person). */
  difficulty: DifficultyId
  /** Missing on records made before Bluetooth play existed (= 'ai'). */
  opponent?: Opponent
  /** Games against a friend: how the phones were linked (missing = Bluetooth). */
  link?: FriendLink
  /** Rated games (against the AI): the player's Elo before / after. Missing on unrated games and older records. */
  elo?: { before: number; after: number }
  /** Plies played. */
  plies: number
}

type GameRecords = {
  records: GameRecord[]
  /** Elo before the first rated game, from the level picked at first launch. */
  startElo: number
  add: (record: GameRecord) => void
  setStartElo: (elo: number) => void
}

/** Results of finished games, oldest first, persisted in localStorage. */
export const useGameRecords = create<GameRecords>()(
  persist(
    (set) => ({
      records: [],
      startElo: INITIAL_ELO,
      add: (record) => set((s) => ({ records: [...s.records, record] })),
      setStartElo: (startElo) => set({ startElo }),
    }),
    { name: 'chessmaster-game-records', version: 0 },
  ),
)

const DAY = 24 * 60 * 60 * 1000

function startOfDay(at: number) {
  const d = new Date(at)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Records finished today / this calendar month (local time). */
export function recordsToday(records: GameRecord[], now = Date.now()) {
  const start = startOfDay(now)
  return records.filter((r) => r.at >= start && r.at < start + DAY)
}

export function recordsThisMonth(records: GameRecord[], now = Date.now()) {
  const d = new Date(now)
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
  return records.filter((r) => r.at >= start)
}

/** Full breakdown for the Statistics page. */
export function detailedStats(records: GameRecord[]) {
  const count = (list: GameRecord[], o: GameOutcome) => list.filter((r) => r.outcome === o).length
  let best = 0
  let run = 0
  for (const r of records) {
    run = r.outcome === 'win' ? run + 1 : 0
    best = Math.max(best, run)
  }
  const ai = records.filter((r) => (r.opponent ?? 'ai') === 'ai')
  const byDifficulty = DIFFICULTY_LIST.map(({ id: difficulty }) => {
    const list = ai.filter((r) => r.difficulty === difficulty)
    return { difficulty, played: list.length, wins: count(list, 'win'), draws: count(list, 'draw'), losses: count(list, 'loss') }
  })
  const friends = (['bluetooth', 'wifi'] as const).map((link) => {
    const list = records.filter((r) => r.opponent === 'bluetooth' && (r.link ?? 'bluetooth') === link)
    return { link, played: list.length, wins: count(list, 'win'), draws: count(list, 'draw'), losses: count(list, 'loss') }
  })
  return {
    ...summarizeRecords(records),
    wins: count(records, 'win'),
    draws: count(records, 'draw'),
    losses: count(records, 'loss'),
    bestStreak: best,
    byDifficulty,
    friends,
    /** Last 10 results, newest last. */
    recent: records.slice(-10).map((r) => r.outcome),
  }
}

/** The player's current Elo: after their last rated game (`start` before the first). */
export function currentElo(records: GameRecord[], start = INITIAL_ELO) {
  for (let i = records.length - 1; i >= 0; i--) {
    const elo = records[i].elo
    if (elo) return elo.after
  }
  return start
}

/** The player's current Elo, live. */
export const usePlayerElo = () => useGameRecords((s) => currentElo(s.records, s.startElo))

/** Rated games played so far. */
export const ratedGames = (records: GameRecord[]) => records.filter((r) => r.elo).length

/** Best Elo reached (including the starting one). */
export function peakElo(records: GameRecord[], start = INITIAL_ELO) {
  const first = records.find((r) => r.elo)?.elo?.before ?? start
  return records.reduce((best, r) => (r.elo ? Math.max(best, r.elo.after) : best), first)
}

/** Games played, win rate (%, null before the first game) and the current run of wins. */
export function summarizeRecords(records: GameRecord[]) {
  const wins = records.filter((r) => r.outcome === 'win').length
  let winStreak = 0
  for (let i = records.length - 1; i >= 0 && records[i].outcome === 'win'; i--) winStreak++
  return {
    played: records.length,
    winRate: records.length ? Math.round((wins / records.length) * 100) : null,
    winStreak,
  }
}

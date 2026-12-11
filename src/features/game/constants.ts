import type { Difficulty, DifficultyId, GameOverReason } from './types'

export const INITIAL_TIME_MS = 10 * 60 * 1000

export const PLAYER_ELO = 1500

/** Hints the player may reveal per game. */
export const MAX_HINTS = 3
/** Minimum analysis depth before a hint is offered (shallow lines are unreliable). */
export const MIN_HINT_DEPTH = 10

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  easy: { id: 'easy', label: 'Dễ', elo: 800, level: 1, badgeClass: 'bg-green-600/80', engine: { skill: 0, go: 'depth 1' } },
  medium: { id: 'medium', label: 'Trung bình', elo: 1400, level: 2, badgeClass: 'bg-sky-600/80', engine: { elo: 1400, go: 'movetime 300' } },
  hard: { id: 'hard', label: 'Khó', elo: 2000, level: 3, badgeClass: 'bg-purple-600/80', engine: { elo: 2000, go: 'movetime 700' } },
  expert: { id: 'expert', label: 'Chuyên gia', elo: 2600, level: 4, badgeClass: 'bg-red-600/80', engine: { elo: 2600, go: 'movetime 1200' } },
}

export const GAME_OVER_TEXT: Record<GameOverReason, string> = {
  checkmate: 'Chiếu hết',
  stalemate: 'Hết nước đi (stalemate)',
  insufficient: 'Không đủ quân để chiếu hết',
  threefold: 'Lặp lại thế cờ 3 lần',
  'fifty-move': 'Luật 50 nước',
  resign: 'Xin thua',
  agreement: 'Hòa theo thỏa thuận',
  timeout: 'Hết giờ',
  'timeout-insufficient': 'Hết giờ, nhưng đối thủ không đủ quân để chiếu hết',
}

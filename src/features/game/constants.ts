import type { Difficulty, DifficultyId, GameOverReason, TimeControl, FriendLink } from './types'

export const DEFAULT_TIME_CONTROL: TimeControl = { minutes: 10, increment: 0 }

export const TIME_CONTROL_PRESETS = [
  { id: 'blitz', label: 'Blitz', minutes: 3, increment: 0 },
  { id: 'rapid', label: 'Nhanh', minutes: 10, increment: 0 },
  { id: 'classical', label: 'Tiêu chuẩn', minutes: 30, increment: 0 },
] as const

/** Limits of the custom time control. */
export const CUSTOM_MINUTES = { min: 1, max: 180 } as const
export const CUSTOM_INCREMENT = { min: 0, max: 60 } as const

export const timeControlMs = (tc: TimeControl) => tc.minutes * 60_000

/** e.g. "10 + 0". */
export const formatTimeControl = (tc: TimeControl) => `${tc.minutes} + ${tc.increment}`

/** Hints the player may reveal per game. */
export const MAX_HINTS = 3
/** Minimum analysis depth before a hint is offered (shallow lines are unreliable). */
export const MIN_HINT_DEPTH = 10

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const

const LEVELS: Omit<Difficulty, 'level'>[] = [
  { id: 'beginner', label: 'Mới học', elo: 400, badgeClass: 'bg-emerald-600/80', engine: { skill: 0, go: 'depth 1', blunder: 0.4 } },
  { id: 'novice', label: 'Tập sự', elo: 600, badgeClass: 'bg-green-600/80', engine: { skill: 0, go: 'depth 1', blunder: 0.18 } },
  { id: 'easy', label: 'Dễ', elo: 800, badgeClass: 'bg-lime-600/80', engine: { skill: 0, go: 'depth 1' } },
  { id: 'casual', label: 'Nghiệp dư', elo: 1100, badgeClass: 'bg-teal-600/80', engine: { skill: 3, go: 'movetime 150' } },
  { id: 'medium', label: 'Trung bình', elo: 1400, badgeClass: 'bg-sky-600/80', engine: { elo: 1400, go: 'movetime 300' } },
  { id: 'club', label: 'Câu lạc bộ', elo: 1700, badgeClass: 'bg-blue-600/80', engine: { elo: 1700, go: 'movetime 450' } },
  { id: 'hard', label: 'Khó', elo: 2000, badgeClass: 'bg-purple-600/80', engine: { elo: 2000, go: 'movetime 700' } },
  { id: 'advanced', label: 'Nâng cao', elo: 2300, badgeClass: 'bg-fuchsia-600/80', engine: { elo: 2300, go: 'movetime 900' } },
  { id: 'expert', label: 'Chuyên gia', elo: 2600, badgeClass: 'bg-red-600/80', engine: { elo: 2600, go: 'movetime 1200' } },
  { id: 'master', label: 'Đại kiện tướng', elo: 3000, badgeClass: 'bg-rose-700/90', engine: { elo: 3000, go: 'movetime 1500' } },
]

/** AI levels, weakest first. */
export const DIFFICULTY_LIST: Difficulty[] = LEVELS.map((d, i) => ({ ...d, level: i + 1 }))

export const DIFFICULTIES = Object.fromEntries(DIFFICULTY_LIST.map((d) => [d.id, d])) as Record<DifficultyId, Difficulty>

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
  abandoned: 'Mất kết nối với đối thủ',
}

export const LINK_LABEL: Record<FriendLink, string> = { bluetooth: 'Bluetooth', wifi: 'Wi-Fi' }

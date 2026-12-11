// Mock data for the home dashboard. Replace with API data via services/ later.
import { ROUTES, type RoutePath } from '@/constants/routes'

export type DailyTask = { id: string; label: string; done: number; total: number }

export const DAILY_TASKS: DailyTask[] = [
  { id: 'play', label: 'Chơi 1 ván cờ', done: 1, total: 1 },
  { id: 'puzzle', label: 'Giải 3 câu đố chiến thuật', done: 0, total: 3 },
  { id: 'opening', label: 'Học 1 khai cuộc mới', done: 0, total: 1 },
]

export const USER_STATS = {
  elo: 1248,
  eloDelta: 24,
  winRate: 68,
  played: 25,
  wins: 17,
  losses: 8,
}

export type Suggestion = {
  id: string
  title: string
  description: string
  kind: 'puzzle' | 'opening' | 'lesson'
  path: RoutePath
}

export const SUGGESTIONS: Suggestion[] = [
  { id: 's1', title: 'Câu đố chiến thuật: Fork', description: 'Luyện đòn tấn công đôi', kind: 'puzzle', path: ROUTES.PUZZLES },
  { id: 's2', title: 'Khai cuộc: Italian Game', description: 'Phổ biến, dễ học, hiệu quả', kind: 'opening', path: ROUTES.OPENINGS },
  { id: 's3', title: 'Bài học: Kiểm soát trung tâm', description: 'Nền tảng của ván cờ', kind: 'lesson', path: ROUTES.LEARN },
]

export const STREAK = {
  week: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
}

export const MONTHLY_GOAL = {
  description: 'Chơi 50 ván và đạt Elo 1300',
  current: 25,
  target: 50,
}

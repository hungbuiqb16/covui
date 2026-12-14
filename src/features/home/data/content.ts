// Fixed content of the home dashboard (the numbers come from the game and puzzle records).
import { ROUTES, type RoutePath } from '@/constants/routes'

export type Suggestion = {
  id: string
  title: string
  description: string
  kind: 'puzzle' | 'opening' | 'analysis'
  path: RoutePath
}

export const SUGGESTIONS: Suggestion[] = [
  { id: 's1', title: 'Câu đố chiến thuật: Đòn đôi', description: 'Một quân tấn công hai mục tiêu cùng lúc', kind: 'puzzle', path: ROUTES.PUZZLES },
  { id: 's2', title: 'Khai cuộc: Italian Game', description: 'Phổ biến, dễ học, hiệu quả', kind: 'opening', path: ROUTES.OPENINGS },
  { id: 's3', title: 'Phân tích ván cờ', description: 'Xem lại thế cờ cùng máy tính', kind: 'analysis', path: ROUTES.ANALYSIS },
]

export const WEEK_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

/** Monthly goal: games played this month. */
export const MONTHLY_GAME_TARGET = 30

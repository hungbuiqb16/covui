import type { DifficultyId } from '@/features/game'
import type { SkillLevel } from './store/useProfile'

export type SkillLevelInfo = {
  id: SkillLevel
  label: string
  description: string
  /** Starting Elo (games) and puzzle rating. */
  elo: number
  /** AI level preselected on the Play screen. */
  ai: DifficultyId
}

export const SKILL_LEVELS: SkillLevelInfo[] = [
  { id: 'new', label: 'Mới học', description: 'Đang làm quen với luật chơi', elo: 400, ai: 'beginner' },
  { id: 'rules', label: 'Biết luật', description: 'Biết cách đi quân, mới chơi vài ván', elo: 800, ai: 'easy' },
  { id: 'intermediate', label: 'Trung bình', description: 'Chơi thường xuyên, biết vài đòn chiến thuật', elo: 1200, ai: 'casual' },
  { id: 'good', label: 'Khá', description: 'Biết khai cuộc, tính trước được vài nước', elo: 1600, ai: 'medium' },
  { id: 'strong', label: 'Giỏi', description: 'Từng thi đấu hoặc chơi online lâu năm', elo: 2000, ai: 'hard' },
]

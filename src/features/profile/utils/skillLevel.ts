import { useGameRecords, useGameStore } from '@/features/game'
import { usePuzzleProfile } from '@/features/puzzles'
import { SKILL_LEVELS } from '../constants'
import { useProfile, type SkillLevel } from '../store/useProfile'

/**
 * Saves the level and starts from it: Elo before the first rated game, puzzle rating before the
 * first rated puzzle (existing ratings are kept), and the AI level on the Play screen.
 */
export function applySkillLevel(id: SkillLevel) {
  const level = SKILL_LEVELS.find((l) => l.id === id)
  if (!level) return
  useProfile.setState({ level: id })
  useGameRecords.getState().setStartElo(level.elo)
  usePuzzleProfile.getState().seedRating(level.elo)
  useGameStore.getState().setDifficulty(level.ai)
}

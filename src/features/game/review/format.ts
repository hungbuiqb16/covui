import { formatScore } from '../utils/engine'
import type { PositionEval } from './classify'

/**
 * Evaluation text, e.g. "+1.25", "M3" / "-M3" (Black mates) or "1-0".
 * `short` drops the sign/decimals for tight spaces (e.g. the eval bar, where the side already shows who is better).
 */
export function formatEval(evaluation: PositionEval, short = false): string {
  if (evaluation.final) return evaluation.final
  const { score } = evaluation
  if (score.type === 'mate') return `${score.value < 0 && !short ? '-' : ''}M${Math.abs(score.value)}`
  if (!short) return formatScore(score)
  return Math.abs(score.value / 100).toFixed(1)
}

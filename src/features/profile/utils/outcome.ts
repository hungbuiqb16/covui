import type { GameOutcome } from '@/features/game'

/** Badge label and colors for a game result. */
export const OUTCOME_STYLE: Record<GameOutcome, { label: string; short: string; className: string }> = {
  win: { label: 'Thắng', short: 'T', className: 'bg-green-600 text-white' },
  draw: { label: 'Hòa', short: 'H', className: 'bg-neutral-500 text-white' },
  loss: { label: 'Thua', short: 'B', className: 'bg-red-600 text-white' },
}

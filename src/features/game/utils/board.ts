import { FILES, RANKS } from '../constants'
import type { Color } from '../types'

/** Files / ranks in display order for the given orientation. */
export function boardAxes(orientation: Color) {
  const flipped = orientation === 'b'
  return {
    files: flipped ? [...FILES].reverse() : [...FILES],
    ranks: flipped ? [...RANKS].reverse() : [...RANKS],
  }
}

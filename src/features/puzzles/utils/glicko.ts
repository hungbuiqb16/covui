/** Glicko-2 rating (http://www.glicko.net/glicko/glicko2.pdf), updated after every puzzle. */
export type Glicko = { rating: number; rd: number; vol: number }

export const INITIAL_RATING: Glicko = { rating: 1500, rd: 350, vol: 0.06 }

/** The puzzle set does not keep each puzzle's deviation; lichess puzzles are well established. */
const PUZZLE_RD = 80
/** Volatility constraint (the value lichess uses for puzzles). */
const TAU = 0.75
const SCALE = 173.7178
const EPSILON = 1e-6
/** Keep a small deviation so the rating still moves after many puzzles. */
const MIN_RD = 45
const MAX_RD = 350
const MIN_RATING = 400
/** Above this deviation the rating is still being established (shown with "?"). */
export const PROVISIONAL_RD = 110

/** New rating after one puzzle: `score` is 1 when solved, 0 when failed. */
export function updateRating(player: Glicko, puzzleRating: number, score: 0 | 1): Glicko {
  const mu = (player.rating - 1500) / SCALE
  const phi = player.rd / SCALE
  const muJ = (puzzleRating - 1500) / SCALE
  const phiJ = PUZZLE_RD / SCALE

  const g = 1 / Math.sqrt(1 + (3 * phiJ ** 2) / Math.PI ** 2)
  const expected = 1 / (1 + Math.exp(-g * (mu - muJ)))
  const v = 1 / (g ** 2 * expected * (1 - expected))
  const delta = v * g * (score - expected)

  // New volatility (Illinois algorithm, step 5 of the paper).
  const a = Math.log(player.vol ** 2)
  const f = (x: number) => {
    const ex = Math.exp(x)
    return (ex * (delta ** 2 - phi ** 2 - v - ex)) / (2 * (phi ** 2 + v + ex) ** 2) - (x - a) / TAU ** 2
  }
  let A = a
  let B: number
  if (delta ** 2 > phi ** 2 + v) B = Math.log(delta ** 2 - phi ** 2 - v)
  else {
    let k = 1
    while (f(a - k * TAU) < 0) k++
    B = a - k * TAU
  }
  let fA = f(A)
  let fB = f(B)
  while (Math.abs(B - A) > EPSILON) {
    const C = A + ((A - B) * fA) / (fB - fA)
    const fC = f(C)
    if (fC * fB <= 0) {
      A = B
      fA = fB
    } else {
      fA /= 2
    }
    B = C
    fB = fC
  }
  const vol = Math.exp(A / 2)

  const phiStar = Math.sqrt(phi ** 2 + vol ** 2)
  const newPhi = 1 / Math.sqrt(1 / phiStar ** 2 + 1 / v)
  const newMu = mu + newPhi ** 2 * g * (score - expected)

  return {
    rating: Math.max(MIN_RATING, newMu * SCALE + 1500),
    rd: Math.min(MAX_RD, Math.max(MIN_RD, newPhi * SCALE)),
    vol,
  }
}

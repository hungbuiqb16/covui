/** Elo rating of the player, from their games against the AI (whose level gives its rating). */

export const INITIAL_ELO = 1500
/** Never below this. */
const MIN_ELO = 100
/** Bigger steps while the rating settles, then smaller ones. */
const K_NEW = 40
const K = 20
const SETTLING_GAMES = 20

/** Expected score (0..1) against an opponent rated `opponent`. */
export function expectedScore(rating: number, opponent: number) {
  return 1 / (1 + 10 ** ((opponent - rating) / 400))
}

/** Rating after a game: `score` 1 = win, 0.5 = draw, 0 = loss; `ratedGames` = rated games before this one. */
export function nextElo(rating: number, opponent: number, score: 0 | 0.5 | 1, ratedGames: number) {
  const k = ratedGames < SETTLING_GAMES ? K_NEW : K
  return Math.max(MIN_ELO, Math.round(rating + k * (score - expectedScore(rating, opponent))))
}

/** "+14", "−3", "±0". */
export function formatEloChange(delta: number) {
  return delta > 0 ? `+${delta}` : delta < 0 ? `−${-delta}` : '±0'
}

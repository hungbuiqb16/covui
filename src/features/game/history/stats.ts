import { DIFFICULTIES, PLAYER_ELO } from '../constants'
import type { GameOutcome, GameRecord } from './useGameHistory'

/** Rating change per game; higher for the first games so the estimate settles quickly. */
const K_PROVISIONAL = 40
const K = 20
const PROVISIONAL_GAMES = 20
/** The Elo change badge compares with the rating this long ago. */
export const ELO_DELTA_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

const SCORE: Record<GameOutcome, number> = { win: 1, draw: 0.5, loss: 0 }

export type GameStats = {
  played: number
  wins: number
  draws: number
  losses: number
  /** Percentage of games won, 0–100. */
  winRate: number
  /** Elo estimated from results against each AI level. */
  elo: number
  /** Change of the estimate over the last ELO_DELTA_WINDOW_MS. */
  eloDelta: number
}

/** Win/loss counts and an Elo estimate from finished games (oldest first). */
export function computeGameStats(games: GameRecord[], now = Date.now()): GameStats {
  let elo = PLAYER_ELO
  let eloAtWindowStart = PLAYER_ELO
  let wins = 0
  let draws = 0

  games.forEach((game, i) => {
    const expected = 1 / (1 + 10 ** ((DIFFICULTIES[game.difficulty].elo - elo) / 400))
    elo += (i < PROVISIONAL_GAMES ? K_PROVISIONAL : K) * (SCORE[game.outcome] - expected)
    // Rating after the last game played before the window.
    if (game.playedAt < now - ELO_DELTA_WINDOW_MS) eloAtWindowStart = elo
    if (game.outcome === 'win') wins++
    else if (game.outcome === 'draw') draws++
  })

  const played = games.length
  return {
    played,
    wins,
    draws,
    losses: played - wins - draws,
    winRate: played ? Math.round((wins / played) * 100) : 0,
    elo: Math.round(elo),
    eloDelta: Math.round(elo) - Math.round(eloAtWindowStart),
  }
}

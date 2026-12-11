import { Chess } from 'chess.js'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DIFFICULTIES } from '../constants'
import type { Color, DifficultyId, GameOverReason, GameResult, Move } from '../types'

export type GameOutcome = 'win' | 'loss' | 'draw'

/** A finished game against Stockfish. */
export type GameRecord = {
  id: string
  playerColor: Color
  difficulty: DifficultyId
  outcome: GameOutcome
  reason: GameOverReason
  /** Moves in UCI notation, e.g. ["e2e4", "e7e5"]. */
  moves: string[]
  pgn: string
  hintsUsed: number
  /** Timestamp (ms) when the game ended. */
  playedAt: number
}

/** Oldest games are dropped beyond this, to keep localStorage small. */
export const MAX_GAMES = 500

type GameHistoryState = {
  games: GameRecord[]
  add: (game: GameRecord) => void
  clear: () => void
}

/** Finished games, newest last, saved in localStorage. */
export const useGameHistory = create<GameHistoryState>()(
  persist(
    (set) => ({
      games: [],
      add: (game) => set((s) => ({ games: [...s.games, game].slice(-MAX_GAMES) })),
      clear: () => set({ games: [] }),
    }),
    { name: 'chessmaster-game-history', version: 1 },
  ),
)

const pgnDate = (d: Date) =>
  `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`

const pgnResult = ({ winner }: GameResult) => (winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2')

type FinishedGame = {
  history: Move[]
  playerColor: Color
  difficulty: DifficultyId
  hintsUsed: number
  result: GameResult
}

/** Build the record of a game that just ended. */
export function toGameRecord({ history, playerColor, difficulty, hintsUsed, result }: FinishedGame): GameRecord {
  const now = new Date()
  const ai = `Stockfish (${DIFFICULTIES[difficulty].label})`
  const pgnGame = new Chess()
  for (const move of history) pgnGame.move(move.san)
  pgnGame.setHeader('Event', 'Cờ Vui vs Stockfish')
  pgnGame.setHeader('Date', pgnDate(now))
  pgnGame.setHeader('White', playerColor === 'w' ? 'Bạn' : ai)
  pgnGame.setHeader('Black', playerColor === 'b' ? 'Bạn' : ai)
  pgnGame.setHeader('Result', pgnResult(result))

  return {
    id: crypto.randomUUID(),
    playerColor,
    difficulty,
    outcome: result.winner === null ? 'draw' : result.winner === playerColor ? 'win' : 'loss',
    reason: result.reason,
    moves: history.map((m) => m.lan),
    pgn: pgnGame.pgn(),
    hintsUsed,
    playedAt: now.getTime(),
  }
}

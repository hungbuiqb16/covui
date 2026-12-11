import type { Color, Move, PieceSymbol, Square } from 'chess.js'

export type { Color, Move, PieceSymbol, Square }

/** Pieces a pawn may promote to. */
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

export type ColorPreference = Color | 'random'

export type DifficultyId = 'easy' | 'medium' | 'hard' | 'expert'

export type Difficulty = {
  id: DifficultyId
  label: string
  elo: number
  /** Number of signal bars (1-4) shown in the UI. */
  level: 1 | 2 | 3 | 4
  badgeClass: string
  engine: EngineStrength
}

/** How the opponent engine is limited. `elo` uses UCI_LimitStrength (min 1320); below that use `skill`. */
export type EngineStrength = {
  elo?: number
  skill?: number
  /** UCI `go` arguments for the move search. */
  go: string
}

export type GameOverReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'threefold'
  | 'fifty-move'
  | 'resign'
  | 'agreement'
  | 'timeout'
  /** Flag fell, but the opponent has too little material to ever mate. */
  | 'timeout-insufficient'

export type GameResult = {
  /** null = draw */
  winner: Color | null
  reason: GameOverReason
}

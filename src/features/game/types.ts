import type { Color, Move, PieceSymbol, Square } from 'chess.js'

export type { Color, Move, PieceSymbol, Square }

/** Pieces a pawn may promote to. */
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

export type ColorPreference = Color | 'random'

/** Minutes per side plus seconds added after each move (Fischer increment). */
export type TimeControl = { minutes: number; increment: number }

/** Who the player faces: Stockfish, or a friend on another phone ('bluetooth' for historical reasons: see FriendLink). */
export type Opponent = 'ai' | 'bluetooth'

/** How a game against a friend is linked ('bluetooth' opponent): Nearby, or the local network. */
export type FriendLink = 'bluetooth' | 'wifi'

/** AI levels, weakest first (the ids of the first four levels the app had are kept for saved games). */
export type DifficultyId = 'beginner' | 'novice' | 'easy' | 'casual' | 'medium' | 'club' | 'hard' | 'advanced' | 'expert' | 'master'

export type Difficulty = {
  id: DifficultyId
  label: string
  elo: number
  /** Position on the difficulty slider, 1 (weakest) to 10. */
  level: number
  badgeClass: string
  engine: EngineStrength
}

/** How the opponent engine is limited. `elo` uses UCI_LimitStrength (min 1320); below that use `skill`. */
export type EngineStrength = {
  elo?: number
  skill?: number
  /** Chance (0..1) of playing a random legal move instead: for levels below the weakest engine setting. */
  blunder?: number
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
  /** Lost the link to the opponent's phone mid-game. */
  | 'abandoned'

export type GameResult = {
  /** null = draw */
  winner: Color | null
  reason: GameOverReason
  /** Games against the AI: the player's Elo before / after this game. */
  elo?: { before: number; after: number }
}

import puzzlesUrl from './puzzles.json?url'

/** Layout of puzzles.json, produced by scripts/build-puzzles.mjs. */
type RawCatalog = {
  /** Lichess theme names; index = bit in the mask. */
  tags: string[]
  /** [id, fen, uci moves separated by spaces, rating, tag bitmask] */
  puzzles: [string, string, string, number, number][]
}

export type Puzzle = {
  id: string
  /** Position before the opponent's move that sets the puzzle up (or the puzzle itself, see `playerFirst`). */
  fen: string
  /** moves[0] is the opponent's setup move, then the player and the opponent alternate. */
  moves: string[]
  /** Puzzle rating; 0 when unknown (puzzles made by the player). */
  rating: number
  /** No setup move: the side to move in `fen` is the player and moves[0] is already the solution. */
  playerFirst?: boolean
  /** Lichess theme names. */
  tags: string[]
}

let pending: Promise<Puzzle[]> | null = null

/** Load the puzzle set once (a separate asset, fetched on first use). Sorted by rating. */
export function loadPuzzles(): Promise<Puzzle[]> {
  pending ??= fetch(puzzlesUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json() as Promise<RawCatalog>
    })
    .then(({ tags, puzzles }) =>
      puzzles.map(([id, fen, moves, rating, mask]) => ({
        id,
        fen,
        moves: moves.split(' '),
        rating,
        tags: tags.filter((_, i) => mask & (1 << i)),
      })),
    )
    .catch((err) => {
      pending = null
      throw err
    })
  return pending
}

/** Link to the puzzle on lichess. */
export const lichessUrl = (id: string) => `https://lichess.org/training/${id}`

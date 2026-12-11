import { Chess } from 'chess.js'
import { getPuzzleEngine, type EngineInfo, type EngineScore } from '@/services/stockfish'

/** Search depth for each position of a generated puzzle. */
const DEPTH = 14
/** The best move must beat the second best by this much (centipawns) to be "the" solution. */
const MIN_GAP = 150
/** Below this score (centipawns, for the player) there is nothing worth finding. */
const MIN_SCORE = -200
/** Longest solution in player moves; forced mates may go up to MAX_MATE moves. */
const MAX_MOVES = 3
const MAX_MATE = 5

export type MadePuzzle = {
  /** Solution in UCI, starting with the setup move when one was given. */
  moves: string[]
  /** Mate in N for the player, when the solution is a forced mate. */
  mateIn: number | null
}

export class PuzzleMakeError extends Error {}

/** Score for comparing moves: mates beat any material, a shorter mate beats a longer one. */
const value = (s: EngineScore) => (s.type === 'mate' ? Math.sign(s.value) * (100_000 - Math.abs(s.value) * 100) : s.value)

/** True when the best line clearly beats every other move (or is the only legal one). */
function isUnique([first, second]: EngineInfo[]) {
  if (!second) return true
  // Two mating lines: fine for a mate in one (the solver accepts any mating move), ambiguous otherwise.
  if (first.score.type === 'mate' && first.score.value > 0 && second.score.type === 'mate' && second.score.value > 0) {
    return first.score.value === 1
  }
  return value(first.score) - value(second.score) >= MIN_GAP
}

async function topTwo(fen: string, moves: string[], signal?: AbortSignal): Promise<EngineInfo[]> {
  const { lines } = await getPuzzleEngine().search({ fen, moves, go: `depth ${DEPTH}`, options: { MultiPV: 2 }, signal })
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  return lines.filter(Boolean)
}

/**
 * Turn a position into a puzzle: the player must find a move that is clearly better than the
 * others; the opponent answers with the engine's reply, and the solution goes on while each
 * player move stays the only good one (up to a few moves, or until mate).
 *
 * `setup` is the opponent's move that leads to the puzzle position (played automatically).
 * Throws PuzzleMakeError with a message for the player when there is no good puzzle here.
 */
export async function makePuzzle(fen: string, setup: string | null, signal?: AbortSignal): Promise<MadePuzzle> {
  const chess = new Chess(fen)
  if (setup) chess.move(setup)
  if (chess.isGameOver()) throw new PuzzleMakeError('Ván cờ đã kết thúc ở thế này.')
  if (chess.moves().length === 1) throw new PuzzleMakeError('Chỉ có một nước hợp lệ, không thành câu đố được.')

  const line = setup ? [setup] : []
  let lines = await topTwo(fen, line, signal)
  const first = lines[0]
  if (!first) throw new PuzzleMakeError('Stockfish không tìm được nước đi.')
  if (value(first.score) < MIN_SCORE) throw new PuzzleMakeError('Bên đi trước đang thua rõ, không có nước nào cứu được.')
  if (!isUnique(lines)) throw new PuzzleMakeError('Không có nước nào vượt trội rõ ràng so với các nước khác.')

  const mateIn = first.score.type === 'mate' && first.score.value > 0 ? first.score.value : null
  const maxMoves = mateIn ? Math.min(mateIn, MAX_MATE) : MAX_MOVES

  let played = 0
  while (played < maxMoves) {
    const [best] = lines
    line.push(best.pv[0])
    played++
    const reply = best.pv[1]
    if (!reply || played >= maxMoves) break
    // Keep going only if the player's next move is again the only good one.
    const next = await topTwo(fen, [...line, reply], signal)
    if (!next[0] || !isUnique(next)) break
    line.push(reply)
    lines = next
  }

  // The line may stop early (a later move was not unique): only call it a mate if it ends in one.
  const end = new Chess(fen)
  for (const move of line) end.move(move)
  return { moves: line, mateIn: end.isCheckmate() ? played : null }
}

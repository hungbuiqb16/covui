import { Chess } from 'chess.js'
import { getPlayEngine, type EngineInfo, type EngineScore } from '@/services/stockfish'
import { DIFFICULTIES } from '../constants'
import type { Color, DifficultyId, Move } from '../types'

const MIN_THINK_MS = 350

export type EnginePosition = {
  /** Starting position of the game. */
  fen: string
  /** Moves played since, in UCI notation. */
  moves: string[]
}

/** Ask the strength-limited engine for a move. Resolves to null if aborted. */
export async function requestAiMove(position: EnginePosition, difficulty: DifficultyId, signal: AbortSignal): Promise<string | null> {
  const { engine: strength } = DIFFICULTIES[difficulty]
  const started = performance.now()

  // The weakest levels sometimes play any legal move, as a beginner would.
  if (strength.blunder && Math.random() < strength.blunder) {
    const chess = new Chess(position.fen)
    for (const uci of position.moves) chess.move(parseUciMove(uci))
    const moves = chess.moves({ verbose: true })
    if (moves.length) {
      await new Promise((r) => setTimeout(r, MIN_THINK_MS))
      const m = moves[Math.floor(Math.random() * moves.length)]
      return signal.aborted ? null : m.from + m.to + (m.promotion ?? '')
    }
  }

  const { bestMove } = await getPlayEngine().search({
    ...position,
    go: strength.go,
    signal,
    options: {
      MultiPV: 1,
      UCI_LimitStrength: strength.elo !== undefined,
      UCI_Elo: strength.elo ?? 1320,
      'Skill Level': strength.skill ?? 20,
    },
  })

  // Keep a short delay so instant replies at low levels don't feel jarring.
  const remaining = MIN_THINK_MS - (performance.now() - started)
  if (remaining > 0) await new Promise((r) => setTimeout(r, remaining))

  return signal.aborted ? null : bestMove
}

export function parseUciMove(uci: string) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
  }
}

/** Convert a UCI move to a full chess.js Move (with SAN) for the given position. */
export function uciToMove(fen: string, uci: string): Move | null {
  try {
    return new Chess(fen).move(parseUciMove(uci))
  } catch {
    return null
  }
}

/** Engine scores are relative to the side to move; flip to White's point of view. */
export function toWhiteScore(score: EngineScore, turn: Color): EngineScore {
  return turn === 'w' ? score : { type: score.type, value: -score.value }
}

export function formatScore(score: EngineScore): string {
  if (score.type === 'mate') return `${score.value > 0 ? '' : '-'}M${Math.abs(score.value)}`
  const pawns = score.value / 100
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`
}

/** White's share of the evaluation bar, 0-100. */
export function whiteShare(score: EngineScore): number {
  if (score.type === 'mate') return score.value > 0 ? 100 : 0
  return 100 / (1 + Math.exp(-score.value / 250))
}

export function describeScore(score: EngineScore): string {
  const side = score.value > 0 ? 'Trắng' : 'Đen'
  if (score.type === 'mate') {
    return score.value === 0 ? 'Chiếu hết' : `${side} chiếu hết sau ${Math.abs(score.value)} nước`
  }
  const pawns = Math.abs(score.value) / 100
  if (pawns < 0.3) return 'Thế cờ cân bằng'
  if (pawns < 1) return `Ưu thế nhẹ cho ${side}`
  if (pawns < 2.5) return `${side} có lợi thế rõ rệt`
  return `${side} có lợi thế quyết định`
}

export type AnalysisLine = {
  rank: number
  move: Move
  /** White's point of view. */
  score: EngineScore
  depth: number
}

export function toAnalysisLine(fen: string, info: EngineInfo, turn: Color): AnalysisLine | null {
  const move = uciToMove(fen, info.pv[0])
  if (!move) return null
  return { rank: info.multipv, move, score: toWhiteScore(info.score, turn), depth: info.depth }
}

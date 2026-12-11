import type { EngineScore } from '@/services/stockfish'
import type { Color, Move } from '../types'

/** Quality of a played move, from best to worst. */
export type MoveClass = 'great' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'miss' | 'blunder'

/** Engine evaluation of one position of the game. */
export type PositionEval = {
  /** White's point of view. */
  score: EngineScore
  /** Centipawns from White's point of view; mates are mapped to ±MATE_CP. */
  cp: number
  /** Best move in this position (null when the game is over here). */
  best: Move | null
  /** Second-best line (White's POV, centipawns), used to spot "only moves". */
  secondCp: number | null
  /** Result text when the position is final, e.g. "1-0". */
  final?: string
}

export const MATE_CP = 10_000

export function scoreToCp(score: EngineScore): number {
  return score.type === 'mate' ? Math.sign(score.value) * MATE_CP : score.value
}

/** Winning chances (0-100) for the side with `cp` advantage (Lichess model). */
export function winPct(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
}

/** Accuracy (0-100) of a single move given its win-percentage loss (Lichess model). */
function moveAccuracy(loss: number): number {
  return Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669))
}

/** Win-% swing that makes the best move the "only move" (great move). */
const ONLY_MOVE_GAP = 20

function classifyMove(move: Move, prev: Move | undefined, prevClass: MoveClass | undefined, before: PositionEval, after: PositionEval) {
  const sign = move.color === 'w' ? 1 : -1
  const winBefore = winPct(sign * before.cp)
  const loss = Math.max(0, winBefore - winPct(sign * after.cp))

  let cls: MoveClass
  if (before.best?.lan === move.lan) {
    // The only good move, excluding obvious recaptures and the mating move itself.
    const onlyMove =
      before.secondCp !== null &&
      winBefore - winPct(sign * before.secondCp) >= ONLY_MOVE_GAP &&
      !(prev?.captured && prev.to === move.to) &&
      !after.final
    cls = onlyMove ? 'great' : 'best'
  } else if (loss < 2) cls = 'excellent'
  else if (loss < 5) cls = 'good'
  // The opponent just erred and the chance to punish it was not taken.
  else if (loss >= 10 && (prevClass === 'mistake' || prevClass === 'blunder')) cls = 'miss'
  else if (loss < 10) cls = 'inaccuracy'
  else if (loss < 20) cls = 'mistake'
  else cls = 'blunder'

  return { cls, loss }
}

export type GameClassification = {
  /** Per move (index = ply - 1); undefined until both surrounding positions are analysed. */
  classes: (MoveClass | undefined)[]
  accuracy: Record<Color, number | null>
}

export function classifyGame(history: Move[], evals: (PositionEval | undefined)[]): GameClassification {
  const classes: (MoveClass | undefined)[] = []
  const scores: Record<Color, number[]> = { w: [], b: [] }

  history.forEach((move, i) => {
    const before = evals[i]
    const after = evals[i + 1]
    if (!before || !after) return
    const { cls, loss } = classifyMove(move, history[i - 1], classes[i - 1], before, after)
    classes[i] = cls
    scores[move.color].push(moveAccuracy(loss))
  })

  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
  return { classes, accuracy: { w: mean(scores.w), b: mean(scores.b) } }
}

type ClassMeta = {
  label: string
  /** Completes "<move> …" in the coach comment. */
  phrase: string
  color: string
  /** Shown as a badge in the move list (minor classes are left plain). */
  notable: boolean
}

export const CLASS_META: Record<MoveClass, ClassMeta> = {
  great: { label: 'Tuyệt vời', phrase: 'là nước đi tuyệt vời!', color: '#3b82f6', notable: true },
  best: { label: 'Tốt nhất', phrase: 'là nước đi tốt nhất', color: '#16a34a', notable: false },
  excellent: { label: 'Xuất sắc', phrase: 'là nước đi xuất sắc', color: '#65a30d', notable: false },
  good: { label: 'Tốt', phrase: 'là một nước đi tốt', color: '#7c9a6f', notable: false },
  inaccuracy: { label: 'Không chính xác', phrase: 'là nước đi không chính xác', color: '#eab308', notable: true },
  mistake: { label: 'Sai lầm', phrase: 'là một sai lầm', color: '#f97316', notable: true },
  miss: { label: 'Bỏ lỡ', phrase: 'đã bỏ lỡ cơ hội trừng phạt đối thủ', color: '#f43f5e', notable: true },
  blunder: { label: 'Sai lầm nghiêm trọng', phrase: 'là sai lầm nghiêm trọng', color: '#dc2626', notable: true },
}

export const CLASS_ORDER: MoveClass[] = ['great', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder']

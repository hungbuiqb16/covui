import { Chess } from 'chess.js'
import { loadPuzzles, type Puzzle } from '@/features/puzzles'
import type { MoveTask } from '../hooks/useMoveTask'
import type { PuzzlesStep } from '../lessons/types'

/** Easiest puzzles of the theme the picks come from. */
const POOL = 60

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Small seeded PRNG (mulberry32), so a lesson always offers the same puzzles. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** `step.count` puzzles of the theme among the easiest ones, easiest first; the same ones every time for a lesson. */
export async function pickPuzzles(step: PuzzlesStep, seed: string): Promise<Puzzle[]> {
  const all = await loadPuzzles()
  const max = step.maxRating ?? Infinity
  const pool = all.filter((p) => !p.playerFirst && p.rating <= max && p.tags.includes(step.theme)).slice(0, POOL)
  const rnd = random(hash(seed))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, step.count).sort((a, b) => a.rating - b.rating)
}

/** A puzzle as a task: the opponent's setup move is already played. */
export function puzzleTask(p: Puzzle): MoveTask {
  const chess = new Chess(p.fen)
  const [setup, ...solution] = p.moves
  const m = chess.move({ from: setup.slice(0, 2), to: setup.slice(2, 4), promotion: setup[4] })
  return { fen: chess.fen(), solution, goal: p.tags.includes('mate') ? 'mate' : undefined, lastMove: { from: m.from, to: m.to } }
}

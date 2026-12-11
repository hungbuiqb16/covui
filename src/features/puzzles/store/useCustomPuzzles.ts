import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Puzzle } from '../data/catalog'

export type CustomPuzzle = {
  puzzle: Puzzle
  source: 'fen' | 'game'
  /** Where it comes from, e.g. "Ván vừa chơi · 12... Qxd4??". */
  label: string
  createdAt: number
}

/** Saved puzzles beyond this are dropped (oldest first). */
const MAX_CUSTOM = 300

type CustomPuzzlesState = {
  items: CustomPuzzle[]
  /** Save puzzles, skipping those already saved; returns the ids of the ones added. */
  add: (items: Omit<CustomPuzzle, 'createdAt'>[]) => string[]
  remove: (id: string) => void
}

/** Same starting position and same solution = same puzzle. */
const sameKey = (p: Puzzle) => `${p.fen}|${p.moves.join(' ')}`

let seq = 0
/** Ids of puzzles made by the player start with "u-" (lichess ids never contain a dash). */
export const newCustomId = () => `u-${Date.now().toString(36)}${(seq++).toString(36)}`
export const isCustomId = (id: string) => id.startsWith('u-')

/** Whether a puzzle id still exists: catalog puzzles always do, custom ones until deleted. */
export function customPuzzleExists(items: CustomPuzzle[]) {
  const ids = new Set(items.map((i) => i.puzzle.id))
  return (id: string) => !isCustomId(id) || ids.has(id)
}

/** Puzzles made by the player (from a FEN or from game mistakes), saved in localStorage. */
export const useCustomPuzzles = create<CustomPuzzlesState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (items) => {
        const known = new Set(get().items.map((i) => sameKey(i.puzzle)))
        const fresh = items.filter((i) => !known.has(sameKey(i.puzzle)))
        const now = Date.now()
        set((s) => ({ items: [...s.items, ...fresh.map((i) => ({ ...i, createdAt: now }))].slice(-MAX_CUSTOM) }))
        return fresh.map((i) => i.puzzle.id)
      },
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.puzzle.id !== id) })),
    }),
    { name: 'chessmaster-custom-puzzles', version: 1 },
  ),
)

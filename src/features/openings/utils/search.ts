import { FIRST_MOVES, type FirstMoveFilter } from '../constants'
import type { Book, Opening } from '../data/book'

const FIRST_MOVE_KEYS = new Set<string>(FIRST_MOVES.map((f) => f.value))

/** Letters that NFD does not split into a base letter + accent. */
const FOLD: Record<string, string> = { ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd' }

/** Lower case without diacritics, so "gruenfeld" / "Grünfeld", "moller" / "Møller" and "Queen's" / "Queen’s" match. */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[øæœßłđ]/g, (c) => FOLD[c])
    .replace(/’/g, "'")

/** Moves compared without check / mate signs, so "qh5" finds "Qh5+". */
const bareMoves = (s: string) => s.replace(/[+#]/g, '')

export type SearchIndex = { name: string; moves: string }[]

/** Searchable text of each opening (by id); build once per book. */
export const buildSearchIndex = (book: Book): SearchIndex =>
  book.openings.map((o) => ({ name: normalize(o.name), moves: bareMoves(o.san.join(' ').toLowerCase()) }))

/** Openings matching a name / ECO code / move prefix query and the optional ECO and first-move filters. */
export function searchOpenings(
  book: Book,
  index: SearchIndex,
  query: string,
  eco: string | null = null,
  first: FirstMoveFilter | null = null,
): Opening[] {
  const q = normalize(query.trim())
  // "1. e4 c5 2.Nf3" → "e4 c5 nf3", matched against the start of the line.
  const moves = bareMoves(q).replace(/\d+\.+/g, ' ').split(/\s+/).filter(Boolean).join(' ')

  return book.openings.filter((o) => {
    if (eco && o.eco[0] !== eco) return false
    if (first && (first === 'other' ? FIRST_MOVE_KEYS.has(o.uci[0]) : o.uci[0] !== first)) return false
    if (!q) return true
    const text = index[o.id]
    return text.name.includes(q) || o.eco.toLowerCase().startsWith(q) || (moves !== '' && text.moves.startsWith(moves))
  })
}

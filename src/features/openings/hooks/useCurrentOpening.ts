import { DEFAULT_POSITION } from 'chess.js'
import { useMemo } from 'react'
import { epdOf, type BookNode, type Opening } from '../data/book'
import { useBook } from '../store/useBook'
import { useExplorer } from '../store/useExplorer'

export type CurrentOpening = {
  /** Book node of each position of the line (index = ply), undefined when out of book. */
  lineNodes: (number | undefined)[]
  /** Book node of the position on the board. */
  node: BookNode | null
  /** Last named opening reached up to the current ply (names stick after leaving the book). */
  opening: Opening | null
  /** Ply where `opening` was reached. */
  openingPly: number
}

/** Opening of the position on the explorer board (null while the book is loading). */
export function useCurrentOpening(): CurrentOpening | null {
  const book = useBook((s) => s.book)
  const moves = useExplorer((s) => s.moves)
  const ply = useExplorer((s) => s.ply)

  const lineNodes = useMemo(
    () => (book ? [DEFAULT_POSITION, ...moves.map((m) => m.after)].map((fen) => book.byEpd.get(epdOf(fen))) : null),
    [book, moves],
  )

  return useMemo(() => {
    if (!book || !lineNodes) return null
    let opening: Opening | null = null
    let openingPly = 0
    for (let i = 0; i <= ply; i++) {
      const id = lineNodes[i] === undefined ? null : book.nodes[lineNodes[i]!].opening
      if (id !== null) {
        opening = book.openings[id]
        openingPly = i
      }
    }
    const current = lineNodes[ply]
    return { lineNodes, node: current === undefined ? null : book.nodes[current], opening, openingPly }
  }, [book, lineNodes, ply])
}

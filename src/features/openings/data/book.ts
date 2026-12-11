import bookUrl from './openings.json?url'

/** Layout of openings.json, produced by scripts/build-openings.mjs. */
type RawBook = {
  /** [eco, name, uci moves separated by spaces] */
  openings: [string, string, string][]
  /** [epd, index of the opening named here or -1, [uci, san, child node index][]]; node 0 = start. */
  nodes: [string, number, [string, string, number][]][]
}

export type Opening = {
  id: number
  eco: string
  /** Full name, e.g. "Sicilian Defense: Najdorf Variation, English Attack". */
  name: string
  /** Part before the colon, e.g. "Sicilian Defense". */
  family: string
  /** Part after the colon, or null for the main line of the family. */
  variation: string | null
  uci: string[]
  san: string[]
}

export type BookEdge = { uci: string; san: string; node: number }

export type BookNode = {
  epd: string
  /** Opening whose line ends exactly in this position, if any. */
  opening: number | null
  /** Continuations, most common first. */
  edges: BookEdge[]
  /** Number of openings whose line goes through (or ends in) this position. */
  lines: number
}

export type Book = {
  openings: Opening[]
  nodes: BookNode[]
  byEpd: Map<string, number>
}

/** Position part of a FEN (placement, side to move, castling, en passant). */
export const epdOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ')

function buildBook(raw: RawBook): Book {
  const nodes: BookNode[] = raw.nodes.map(([epd, opening, edges]) => ({
    epd,
    opening: opening === -1 ? null : opening,
    edges: edges.map(([uci, san, node]) => ({ uci, san, node })),
    lines: 0,
  }))

  const openings = raw.openings.map(([eco, name, line], id): Opening => {
    const colon = name.indexOf(':')
    const uci = line.split(' ')
    const san: string[] = []
    let node = nodes[0]
    node.lines++
    for (const move of uci) {
      const edge = node.edges.find((e) => e.uci === move)!
      san.push(edge.san)
      node = nodes[edge.node]
      node.lines++
    }
    return {
      id,
      eco,
      name,
      family: colon === -1 ? name : name.slice(0, colon),
      variation: colon === -1 ? null : name.slice(colon + 1).trim(),
      uci,
      san,
    }
  })

  for (const node of nodes) node.edges.sort((a, b) => nodes[b.node].lines - nodes[a.node].lines)
  return { openings, nodes, byEpd: new Map(nodes.map((n, i) => [n.epd, i])) }
}

let pending: Promise<Book> | null = null

/** Load the opening book once (a separate ~170 KB gzip asset, fetched on first use). */
export function loadBook(): Promise<Book> {
  pending ??= fetch(bookUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json() as Promise<RawBook>
    })
    .then(buildBook)
    .catch((err) => {
      pending = null
      throw err
    })
  return pending
}

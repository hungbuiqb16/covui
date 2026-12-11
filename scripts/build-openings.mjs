// Build src/features/openings/data/openings.json from the lichess opening dataset (CC0):
// https://github.com/lichess-org/chess-openings
//
// Usage: node scripts/build-openings.mjs [dir-with-a..e.tsv]   (downloads the files when no dir is given)
//
// Output (compact arrays, see src/features/openings/data/types.ts):
//   openings: [eco, name, uciLine][]
//   nodes:    [epd, openingIndex | -1, [uci, san, childNodeIndex][]][]   (node 0 = starting position)
// Positions are keyed by EPD, so transpositions share one node.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Chess } from 'chess.js'

const SOURCE = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master'
const FILES = ['a', 'b', 'c', 'd', 'e']
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outFile = join(root, 'src/features/openings/data/openings.json')

async function readTsv(name) {
  const dir = process.argv[2]
  if (dir) return readFile(join(dir, `${name}.tsv`), 'utf8')
  const res = await fetch(`${SOURCE}/${name}.tsv`)
  if (!res.ok) throw new Error(`${name}.tsv: HTTP ${res.status}`)
  return res.text()
}

const epdOf = (fen) => fen.split(' ').slice(0, 4).join(' ')

const rows = []
for (const name of FILES) {
  const lines = (await readTsv(name)).trim().split('\n').slice(1)
  for (const line of lines) {
    const [eco, openingName, pgn] = line.split('\t')
    rows.push({ eco, name: openingName, pgn })
  }
}

const openings = []
const nodes = []
const nodeIndex = new Map()

function nodeFor(epd) {
  let index = nodeIndex.get(epd)
  if (index === undefined) {
    index = nodes.length
    nodeIndex.set(epd, index)
    nodes.push([epd, -1, []])
  }
  return index
}

const chess = new Chess()
nodeFor(epdOf(chess.fen()))

for (const row of rows) {
  chess.reset()
  chess.loadPgn(row.pgn)
  const moves = chess.history({ verbose: true })
  const uci = moves.map((m) => m.lan)
  const openingIndex = openings.length
  openings.push([row.eco, row.name, uci.join(' ')])

  let current = 0
  for (const move of moves) {
    const child = nodeFor(epdOf(move.after))
    const edges = nodes[current][2]
    if (!edges.some((e) => e[0] === move.lan)) edges.push([move.lan, move.san, child])
    current = child
  }
  // First (lowest ECO) name wins when several lines end in the same position.
  if (nodes[current][1] === -1) nodes[current][1] = openingIndex
}

await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, JSON.stringify({ openings, nodes }))
const named = nodes.filter((n) => n[1] !== -1).length
console.log(`${openings.length} openings, ${nodes.length} positions (${named} named) -> ${outFile}`)

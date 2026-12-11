// Build src/features/puzzles/data/puzzles.json from the lichess puzzle database (CC0):
// https://database.lichess.org/#puzzles
//
// Usage: node scripts/build-puzzles.mjs [lichess_db_puzzle.csv.zst]   (streams the download when no file is given)
// Needs Node 22.15+ (built-in zstd).
//
// Keeps well-rated, popular puzzles and samples them evenly over rating bands × themes, so every
// theme has puzzles at every level. Output (see src/features/puzzles/data/catalog.ts):
//   tags:    lichess theme names, index = bit in the mask
//   puzzles: [id, fen, moves (uci, space separated), rating, tag bitmask][]
import { createReadStream } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { createZstdDecompress } from 'node:zlib'

const SOURCE = 'https://database.lichess.org/lichess_db_puzzle.csv.zst'
const outFile = join(dirname(fileURLToPath(import.meta.url)), '..', 'src/features/puzzles/data/puzzles.json')

/** Themes trained in the app, rarest first (a puzzle is filed under the first one it has). */
const TRAINED = ['doubleCheck', 'intermezzo', 'skewer', 'attraction', 'deflection', 'discoveredAttack', 'hangingPiece', 'pin', 'fork', 'mate']
/** Every tag kept in the output. */
const TAGS = [...TRAINED, 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'mateIn5', 'opening', 'middlegame', 'endgame', 'oneMove', 'short', 'long', 'veryLong']

const MIN_POPULARITY = 85
const MIN_PLAYS = 500
const MAX_DEVIATION = 90
const BAND = 200
const MIN_RATING = 600
const MAX_RATING = 2800
const PER_BUCKET = 75

// Deterministic sampling, so rebuilding gives the same set.
let seed = 0x9e3779b9
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

async function openInput() {
  const file = process.argv[2]
  if (file) return createReadStream(file)
  const res = await fetch(SOURCE)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return Readable.fromWeb(res.body)
}

/**
 * The file is written by pzstd: each zstd frame is preceded by a skippable frame holding its size.
 * Node's decoder rejects skippable frames, so drop them and pass the real frames through.
 */
async function* stripSkippableFrames(input) {
  let buf = Buffer.alloc(0)
  let passThrough = 0 // bytes of the current zstd frame still to forward
  for await (const chunk of input) {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk
    while (buf.length) {
      if (passThrough > 0) {
        const n = Math.min(passThrough, buf.length)
        yield buf.subarray(0, n)
        buf = buf.subarray(n)
        passThrough -= n
        continue
      }
      if (buf.length < 8) break
      const magic = buf.readUInt32LE(0)
      if ((magic & 0xfffffff0) !== 0x184d2a50) {
        // Regular frame without a size prefix: forward everything from here on.
        passThrough = Infinity
        continue
      }
      const size = buf.readUInt32LE(4)
      if (buf.length < 8 + size) break
      // pzstd stores the size of the next frame in a 4-byte skippable frame.
      if (size === 4) passThrough = buf.readUInt32LE(8)
      buf = buf.subarray(8 + size)
    }
  }
}

const buckets = new Map() // key -> { seen, items }
let total = 0
let kept = 0

const lines = createInterface({ input: Readable.from(stripSkippableFrames(await openInput())).pipe(createZstdDecompress()), crlfDelay: Infinity })
for await (const line of lines) {
  if (total++ === 0) continue // header
  // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = line.split(',')
  if (+popularity < MIN_POPULARITY || +plays < MIN_PLAYS || +deviation > MAX_DEVIATION) continue
  kept++
  const tags = themes.split(' ')
  const band = Math.floor((Math.min(Math.max(+rating, MIN_RATING), MAX_RATING) - MIN_RATING) / BAND)
  const key = `${band}:${TRAINED.find((t) => tags.includes(t)) ?? 'other'}`

  const bucket = buckets.get(key) ?? { seen: 0, items: [] }
  buckets.set(key, bucket)
  const mask = TAGS.reduce((m, tag, i) => (tags.includes(tag) ? m | (1 << i) : m), 0)
  const row = [id, fen, moves, +rating, mask]
  // Reservoir sampling: every eligible puzzle has the same chance to be kept.
  bucket.seen++
  if (bucket.items.length < PER_BUCKET) bucket.items.push(row)
  else {
    const j = Math.floor(random() * bucket.seen)
    if (j < PER_BUCKET) bucket.items[j] = row
  }
  if (total % 1_000_000 === 0) console.log(`${total} rows…`)
}

const puzzles = [...buckets.values()].flatMap((b) => b.items).sort((a, b) => a[3] - b[3])
await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, JSON.stringify({ tags: TAGS, puzzles }))

const perTheme = TRAINED.map((t, i) => `${t}=${puzzles.filter((p) => p[4] & (1 << i)).length}`).join(' ')
console.log(`${total - 1} rows, ${kept} eligible, ${puzzles.length} kept -> ${outFile}\n${perTheme}`)

// Checks the lesson content in src/features/learn/lessons/*.ts:
//  - every FEN, square, arrow and move is valid and legal; solutions end on the player's move;
//    `goal: 'mate'` solutions end in checkmate; puzzle steps have enough puzzles of their theme;
//  - with Stockfish (skip with --fast): each player move of a solution is among the best moves,
//    and other moves that are just as good are reported so they can go into `accept`.
//
// Usage: node scripts/check-lessons.mjs [--fast] [file filter]
import { spawn } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Chess } from 'chess.js'

const ROOT = join(import.meta.dirname, '..')
const DIR = join(ROOT, 'src/features/learn/lessons')
const args = process.argv.slice(2)
const fast = args.includes('--fast')
const filter = args.find((a) => !a.startsWith('--'))

const SQUARE = /^[a-h][1-8]$/
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/
const DEPTH = 14
/** A solution move may be at most this much worse than the engine's best (centipawns). */
const MAX_LOSS = 120
/** Other moves within this margin of the solution are "just as good". */
const SAME = 40

let errors = 0
let warnings = 0
const error = (where, msg) => {
  errors++
  console.log(`  ✗ ${where}: ${msg}`)
}
const warn = (where, msg) => {
  warnings++
  console.log(`  ! ${where}: ${msg}`)
}

// ---- Engine ----

let engine = null
/** Seconds before an analysis is given up (the engine is then restarted). */
const TIMEOUT_MS = 30_000

function parseScore(kind, n) {
  return kind === 'cp' ? n : n > 0 ? 100000 - n : -100000 - n
}

/** Lines of the deepest iteration reached (the engine may stop early, e.g. on a forced mate). */
function parseLines(out) {
  const byDepth = new Map()
  for (const line of out.split('\n')) {
    const m = / depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/.exec(line)
    if (!m) continue
    const depth = Number(m[1])
    if (!byDepth.has(depth)) byDepth.set(depth, new Map())
    byDepth.get(depth).set(Number(m[2]), { move: m[5], score: parseScore(m[3], Number(m[4])) })
  }
  const depths = [...byDepth.keys()].sort((x, y) => y - x)
  // The deepest depth may be cut short (fewer lines): take the deepest complete one if so.
  const full = depths.find((d) => byDepth.get(d).size >= Math.min(5, byDepth.get(depths.at(-1)).size)) ?? depths[0]
  return full === undefined ? [] : [...byDepth.get(full).entries()].sort((x, y) => x[0] - y[0]).map(([, l]) => l)
}

function startEngine() {
  let p = null
  let buf = ''
  let waiting = null
  function boot() {
    p = spawn(process.execPath, [join(ROOT, 'node_modules/stockfish/bin/stockfish-19-lite-single.js')])
    buf = ''
    p.stdout.on('data', (d) => {
      buf += d
      if (waiting && buf.includes('bestmove')) {
        const done = waiting
        waiting = null
        done(buf)
      }
    })
    p.on('exit', () => {
      p = null
      if (waiting) {
        const done = waiting
        waiting = null
        done(null)
      }
    })
    p.stdin.write('uci\nsetoption name MultiPV value 5\nisready\n')
  }
  boot()
  function run(cmd, fen) {
    return new Promise((resolve) => {
      if (!p) boot()
      buf = ''
      const timer = setTimeout(() => {
        waiting = null
        p?.kill()
        p = null
        resolve(null)
      }, TIMEOUT_MS)
      waiting = (out) => {
        clearTimeout(timer)
        if (out === null) console.log(`  ! engine stopped on ${fen}; restarted`)
        resolve(out)
      }
      p.stdin.write(cmd)
    })
  }
  return {
    /** Top moves with scores (centipawns from the side to move; mate = ±100000 - distance). */
    async analyse(fen) {
      const out = await run(`ucinewgame\nposition fen ${fen}\ngo depth ${DEPTH}\n`, fen)
      return out ? parseLines(out) : []
    },
    /** Score of one given move. */
    async score(fen, move) {
      const out = await run(`position fen ${fen}\ngo depth ${DEPTH} searchmoves ${move}\n`, fen)
      return out ? (parseLines(out)[0]?.score ?? null) : null
    },
    stop: () => p?.kill(),
  }
}

const fmt = (s) => (s === null ? '?' : Math.abs(s) > 90000 ? `#${s > 0 ? 100000 - s : -(100000 + s)}` : `${s}cp`)

// ---- Checks ----

function checkMarks(where, step) {
  for (const sq of step.highlights ?? []) if (!SQUARE.test(sq)) error(where, `bad highlight square "${sq}"`)
  for (const a of step.arrows ?? []) {
    if (!Array.isArray(a) || a.length !== 2 || !SQUARE.test(a[0]) || !SQUARE.test(a[1]) || a[0] === a[1]) error(where, `bad arrow ${JSON.stringify(a)}`)
  }
}

function play(chess, uci) {
  if (!UCI.test(uci)) return null
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  } catch {
    return null
  }
}

async function checkMoveStep(where, step) {
  let chess
  try {
    chess = new Chess(step.fen)
  } catch (e) {
    error(where, `invalid FEN: ${e.message}`)
    return
  }
  if (chess.isGameOver()) error(where, 'position is already over')
  // chess.js accepts a position where the side NOT to move is in check (its king could be taken).
  const parts = step.fen.split(' ')
  parts[1] = parts[1] === 'w' ? 'b' : 'w'
  parts[3] = '-'
  if (new Chess(parts.join(' '), { skipValidation: true }).inCheck()) return error(where, 'the side not to move is in check')
  const sol = step.solution
  if (!Array.isArray(sol) || sol.length === 0) return error(where, 'empty solution')
  if (sol.length % 2 === 0) error(where, 'solution must end on a player move (odd length)')

  // Legality of the line, and of the accepted alternatives.
  const fens = []
  const probe = new Chess(step.fen)
  for (const [i, uci] of sol.entries()) {
    fens.push(probe.fen())
    if (!play(probe, uci)) return error(where, `move ${i + 1} "${uci}" is illegal in ${probe.fen()}`)
    if (probe.isGameOver() && i < sol.length - 1) return error(where, `game over after move ${i + 1}, line continues`)
  }
  if (step.goal === 'mate' && !probe.isCheckmate()) error(where, `goal is mate but ${sol.join(' ')} does not mate`)
  for (const uci of step.accept ?? []) {
    const alt = new Chess(step.fen)
    if (!play(alt, uci)) error(where, `accepted move "${uci}" is illegal`)
    else if (step.goal === 'mate' && sol.length === 1 && !alt.isCheckmate()) error(where, `accepted move "${uci}" does not mate`)
  }

  if (fast || step.instructional) return
  // Engine: each player move should be (one of) the best.
  for (let i = 0; i < sol.length; i += 2) {
    const fen = fens[i]
    const top = await engine.analyse(fen)
    if (!top.length) continue
    const best = top[0]
    const mine = top.find((l) => l.move === sol[i])?.score ?? (await engine.score(fen, sol[i]))
    const lastMate = step.goal === 'mate' && i === sol.length - 1
    if (mine === null) continue
    if (best.score - mine > MAX_LOSS && !(lastMate && mine > 90000)) {
      error(where, `move ${i + 1} "${sol[i]}" scores ${fmt(mine)}, best is ${best.move} ${fmt(best.score)}`)
    }
    // Equally good alternatives (only matters for the first move: later ones must match exactly).
    const accepted = new Set([sol[i], ...(i === 0 ? (step.accept ?? []) : [])])
    const winning = mine > 90000 ? (s) => s > 90000 : (s) => s >= mine - SAME
    const others = top.filter((l) => !accepted.has(l.move) && winning(l.score))
    if (lastMate) continue // Any mate is accepted.
    if (others.length) {
      const list = others.map((l) => `${l.move} ${fmt(l.score)}`).join(', ')
      warn(where, `move ${i + 1}: solution ${sol[i]} ${fmt(mine)}; also good: ${list}${i === 0 ? ' (add to accept?)' : ' (line must be unique)'}`)
    }
    // Opponent reply: should be a sensible (best-ish) defence.
    if (i + 1 < sol.length) {
      const replyFen = fens[i + 1]
      const rtop = await engine.analyse(replyFen)
      const rmine = rtop.find((l) => l.move === sol[i + 1])?.score ?? (await engine.score(replyFen, sol[i + 1]))
      if (rtop.length && rmine !== null && rtop[0].score - rmine > MAX_LOSS) {
        warn(where, `reply ${i + 2} "${sol[i + 1]}" ${fmt(rmine)} is weak, best defence ${rtop[0].move} ${fmt(rtop[0].score)}`)
      }
    }
  }
}

function checkInfoStep(where, step) {
  if (step.fen === undefined) return
  try {
    new Chess(step.fen, { skipValidation: true })
    if (!/^([1-8pnbrqkPNBRQK]+\/){7}[1-8pnbrqkPNBRQK]+ [wb] /.test(step.fen)) throw new Error('malformed')
  } catch (e) {
    error(where, `invalid FEN: ${e.message}`)
  }
  if (step.orientation && step.orientation !== 'w' && step.orientation !== 'b') error(where, 'orientation must be w or b')
}

const catalog = JSON.parse(readFileSync(join(ROOT, 'src/features/puzzles/data/puzzles.json'), 'utf8'))
function checkPuzzlesStep(where, step) {
  const bit = catalog.tags.indexOf(step.theme)
  if (bit < 0) return error(where, `unknown theme "${step.theme}" (known: ${catalog.tags.join(', ')})`)
  const n = catalog.puzzles.filter(([, , , rating, mask]) => mask & (1 << bit) && rating <= (step.maxRating ?? Infinity)).length
  if (n < step.count) error(where, `only ${n} "${step.theme}" puzzles up to ${step.maxRating}, need ${step.count}`)
}

// ---- Run ----

const files = readdirSync(DIR).filter((f) => f.endsWith('.ts') && f !== 'types.ts' && f !== 'index.ts' && (!filter || f.includes(filter)))
if (!fast) engine = startEngine()
const ids = new Set()
let lessons = 0
let steps = 0
for (const file of files) {
  const mod = await import(pathToFileURL(join(DIR, file)).href)
  for (const [name, list] of Object.entries(mod)) {
    if (!Array.isArray(list)) continue
    console.log(`${file} › ${name} (${list.length} lessons)`)
    for (const lesson of list) {
      lessons++
      const at = lesson.id ?? '?'
      if (!/^[a-z0-9-]+$/.test(lesson.id ?? '')) error(at, 'id must be kebab-case')
      if (ids.has(lesson.id)) error(at, 'duplicate id')
      ids.add(lesson.id)
      if (!lesson.title || !lesson.summary) error(at, 'missing title or summary')
      if (!lesson.steps?.length) error(at, 'no steps')
      for (const [i, step] of (lesson.steps ?? []).entries()) {
        steps++
        const where = `${at} step ${i + 1}`
        if (!step.text) error(where, 'missing text')
        if (step.kind === 'info') checkInfoStep(where, step)
        else if (step.kind === 'move') await checkMoveStep(where, step)
        else if (step.kind === 'puzzles') checkPuzzlesStep(where, step)
        else error(where, `unknown kind "${step.kind}"`)
        if (step.kind !== 'puzzles') checkMarks(where, step)
      }
    }
  }
}
engine?.stop()
console.log(`\n${lessons} lessons, ${steps} steps: ${errors} errors, ${warnings} warnings${fast ? ' (no engine check)' : ''}`)
process.exit(errors ? 1 : 0)

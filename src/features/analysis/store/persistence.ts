import { Chess } from 'chess.js'
import { parseUciMove, uciToMove, type Color, type Move, type PositionEval } from '@/features/game'
import type { EngineScore } from '@/services/stockfish'
import { createTree, newNodeId, type MoveTree } from '../tree'
import { useAnalysisBoard, type GameSource } from './useAnalysisBoard'
import { useBoardReview } from './useBoardReview'

const STORAGE_KEY = 'chessmaster-analysis'
const VERSION = 1
const SAVE_DELAY_MS = 300

/** Evaluation without the chess.js Move object (best move as UCI). */
type SavedEval = { score: EngineScore; cp: number; best: string | null; secondCp: number | null; final?: string }

/**
 * Compact save: nodes as [id, parentId, uci] in depth-first order, so appending each one to its
 * parent restores the order of variations. Moves are replayed on load (chess.js Moves have methods).
 */
type Saved = {
  version: number
  startFen: string
  currentId: string
  source: GameSource
  headers: Record<string, string>
  orientation: Color
  nodes: [string, string, string][]
  /** Finished review of the main line, if any. */
  review: { moves: string[]; evals: SavedEval[] } | null
}

function serialize(): Saved {
  const { tree, startFen, currentId, source, headers, orientation } = useAnalysisBoard.getState()
  const nodes: Saved['nodes'] = []
  const visit = (id: string) => {
    for (const childId of tree.nodes[id].children) {
      const child = tree.nodes[childId]
      nodes.push([childId, id, child.move!.lan])
      visit(childId)
    }
  }
  visit(tree.rootId)

  const review = useBoardReview.getState()
  const done = review.status === 'done' && review.evals.every(Boolean)
  return {
    version: VERSION,
    startFen,
    currentId,
    source,
    headers,
    orientation,
    nodes,
    review: done
      ? {
          moves: review.moves,
          evals: review.evals.map((e) => ({ score: e!.score, cp: e!.cp, best: e!.best?.lan ?? null, secondCp: e!.secondCp, final: e!.final })),
        }
      : null,
  }
}

/** Rebuild the tree with fresh node ids (ids are a per-session counter); null if the data is corrupt. */
function rebuildTree(saved: Saved): { tree: MoveTree; currentId: string } | null {
  const tree = createTree(saved.startFen)
  const ids = new Map([[tree.rootId, tree.rootId]])
  for (const [oldId, oldParent, uci] of saved.nodes) {
    const parent = tree.nodes[ids.get(oldParent) ?? '']
    if (!parent) return null
    const move = new Chess(parent.fen).move(parseUciMove(uci))
    const id = newNodeId()
    ids.set(oldId, id)
    tree.nodes[id] = { id, parentId: parent.id, move, fen: move.after, children: [] }
    parent.children.push(id)
  }
  return { tree, currentId: ids.get(saved.currentId) ?? tree.rootId }
}

function restoreReview(saved: Saved) {
  if (!saved.review) return
  const chess = new Chess(saved.startFen)
  const fens = [chess.fen()]
  const history: Move[] = []
  for (const uci of saved.review.moves) {
    history.push(chess.move(parseUciMove(uci)))
    fens.push(chess.fen())
  }
  const evals: PositionEval[] = saved.review.evals.map((e, i) => ({
    ...e,
    best: e.best && fens[i] ? uciToMove(fens[i], e.best) : null,
  }))
  useBoardReview.getState().restore(history, saved.startFen, evals)
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw) as Saved
    if (saved.version !== VERSION) return
    const rebuilt = rebuildTree(saved)
    if (!rebuilt) return
    const { startFen, source, headers, orientation } = saved
    useAnalysisBoard.getState().restoreGame({ ...rebuilt, startFen, source, headers, orientation })
    restoreReview(saved)
  } catch {
    // Corrupt or outdated save: start with an empty board.
    localStorage.removeItem(STORAGE_KEY)
  }
}

let started = false

/** Restores the last analysis board and keeps saving it to localStorage. Safe to call more than once. */
export function initAnalysisPersistence() {
  if (started || typeof window === 'undefined') return
  started = true
  load()

  let timer: ReturnType<typeof setTimeout> | undefined
  const save = () => {
    clearTimeout(timer)
    timer = undefined
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize()))
    } catch {
      // Storage full or unavailable (private mode): the board just won't survive a reload.
    }
  }
  const schedule = () => {
    clearTimeout(timer)
    timer = setTimeout(save, SAVE_DELAY_MS)
  }
  const flush = () => timer !== undefined && save()

  useAnalysisBoard.subscribe((s, prev) => {
    const changed =
      s.tree !== prev.tree ||
      s.currentId !== prev.currentId ||
      s.headers !== prev.headers ||
      s.orientation !== prev.orientation ||
      s.startFen !== prev.startFen
    if (changed) schedule()
  })
  // Only finished (or cleared) reviews are worth saving; progress updates are skipped.
  useBoardReview.subscribe((s, prev) => {
    if (s.status !== prev.status) schedule()
  })
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
}

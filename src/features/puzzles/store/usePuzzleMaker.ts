import { DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import { checkFen, CLASS_META, createReviewStore, useGameStore, type Color, type Move, type MoveClass } from '@/features/game'
import { getPuzzleEngine } from '@/services/stockfish'
import type { Puzzle } from '../data/catalog'
import { makePuzzle, PuzzleMakeError, type MadePuzzle } from '../utils/maker'
import { newCustomId, useCustomPuzzles, type CustomPuzzle } from './useCustomPuzzles'

export type GameSource = 'play' | 'analysis'

/** Moves worth turning into a puzzle: the player had a clearly better move. */
const MISTAKES = new Set<MoveClass>(['mistake', 'miss', 'blunder'])

type MakerState = {
  status: 'idle' | 'running' | 'done' | 'error'
  /** What is being done now (shown with the progress bar). */
  stage: string
  progress: { done: number; total: number } | null
  /** Result or error message of the last job. */
  message: string | null
  /** Id of the last puzzle created (to play it right away). */
  lastId: string | null
  fromFen: (fen: string) => Promise<void>
  fromGame: (source: GameSource) => Promise<void>
  cancel: () => void
  clear: () => void
}

/** Separate review store, so scanning a game never touches the Play / Analysis reviews. */
const scanReview = createReviewStore(getPuzzleEngine)
let controller: AbortController | null = null

const sideName = (c: Color) => (c === 'w' ? 'Trắng' : 'Đen')
const isAbort = (err: unknown) => err instanceof DOMException && err.name === 'AbortError'

function toPuzzle(fen: string, made: MadePuzzle, playerFirst: boolean): Puzzle {
  return {
    id: newCustomId(),
    fen,
    moves: made.moves,
    rating: 0,
    tags: made.mateIn ? ['mate', `mateIn${made.mateIn}`] : [],
    ...(playerFirst && { playerFirst: true }),
  }
}

/** "12... Qxd4" */
function moveLabel(move: Move) {
  const number = move.before.split(' ')[5]
  return `${number}${move.color === 'w' ? '.' : '...'} ${move.san}`
}

type GameData = { history: Move[]; startFen: string; sides: Color[]; label: string; classes?: (MoveClass | undefined)[] }

async function loadGame(source: GameSource): Promise<GameData | string> {
  if (source === 'play') {
    const { phase, history, playerColor } = useGameStore.getState()
    if (phase !== 'over' || history.length === 0) return 'Chưa có ván nào kết thúc ở trang Play Chess.'
    return { history, startFen: DEFAULT_POSITION, sides: [playerColor], label: 'Ván vừa chơi' }
  }
  // Loaded on demand: the Analysis feature is not needed for anything else here.
  const analysis = await import('@/features/analysis')
  analysis.initAnalysisPersistence()
  const { tree, startFen, headers } = analysis.useAnalysisBoard.getState()
  const history = analysis.mainline(tree).map((n) => n.move!)
  if (history.length === 0) return 'Bàn phân tích chưa có nước đi nào.'
  // Reuse the full review of the Analysis page when it covers this exact line.
  const review = analysis.useBoardReview.getState()
  const reviewed = review.status === 'done' && review.moves.join(' ') === history.map((m) => m.lan).join(' ')
  const players = headers.White || headers.Black ? `${headers.White ?? '?'} – ${headers.Black ?? '?'}` : 'Bàn phân tích'
  return { history, startFen, sides: ['w', 'b'], label: players, classes: reviewed ? review.classes : undefined }
}

/** Full review of the game with the puzzle engine; resolves with the move classes. */
function reviewGame(history: Move[], startFen: string, onProgress: (done: number, total: number) => void, signal: AbortSignal) {
  return new Promise<(MoveClass | undefined)[]>((resolve, reject) => {
    const store = scanReview
    store.getState().reset()
    const stop = () => {
      unsubscribe()
      store.getState().reset()
      reject(new DOMException('Aborted', 'AbortError'))
    }
    const unsubscribe = store.subscribe((s) => {
      onProgress(s.evals.filter(Boolean).length, history.length + 1)
      if (s.status === 'done') {
        unsubscribe()
        signal.removeEventListener('abort', stop)
        resolve(s.classes)
      } else if (s.status === 'error') {
        unsubscribe()
        signal.removeEventListener('abort', stop)
        reject(new Error(s.error ?? 'Lỗi Stockfish'))
      }
    })
    signal.addEventListener('abort', stop, { once: true })
    store.getState().analyze(history, startFen)
  })
}

/** Builds puzzles with Stockfish: from a FEN typed by the player, or from the mistakes of a game. */
export const usePuzzleMaker = create<MakerState>()((set, get) => {
  const begin = () => {
    controller?.abort()
    controller = new AbortController()
    set({ status: 'running', stage: '', progress: null, message: null, lastId: null })
    return controller.signal
  }

  const fail = (err: unknown) => {
    if (isAbort(err)) set({ status: 'idle', progress: null, message: null })
    else set({ status: 'error', progress: null, message: err instanceof Error ? err.message : String(err) })
  }

  return {
    status: 'idle',
    stage: '',
    progress: null,
    message: null,
    lastId: null,

    fromFen: async (input) => {
      const check = checkFen(input)
      if (!check.ok) {
        set({ status: 'error', message: check.error })
        return
      }
      const { fen } = check
      const signal = begin()
      set({ stage: 'Stockfish đang tìm lời giải…' })
      try {
        const made = await makePuzzle(fen, null, signal)
        const puzzle = toPuzzle(fen, made, true)
        const side = sideName(fen.split(' ')[1] as Color)
        const added = useCustomPuzzles.getState().add([{ puzzle, source: 'fen', label: `Từ FEN · ${side} đi` }])
        const length = Math.ceil(made.moves.length / 2)
        set({
          status: 'done',
          lastId: added[0] ?? null,
          message: added.length
            ? `Đã tạo câu đố ${length} nước${made.mateIn ? ` (chiếu hết sau ${made.mateIn})` : ''}.`
            : 'Câu đố này đã có trong danh sách của bạn.',
        })
      } catch (err) {
        fail(err)
      }
    },

    fromGame: async (source) => {
      const signal = begin()
      try {
        const game = await loadGame(source)
        // Cancelled while the Analysis module was loading (the abort listener below is not attached yet).
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
        if (typeof game === 'string') throw new PuzzleMakeError(game)
        const { history, startFen, sides, label } = game

        let classes = game.classes
        if (!classes) {
          set({ stage: 'Đang phân tích ván…' })
          classes = await reviewGame(history, startFen, (done, total) => set({ progress: { done, total } }), signal)
        }

        const mistakes = history.map((move, i) => ({ move, i, cls: classes![i] })).filter(
          (m) => m.cls && MISTAKES.has(m.cls) && sides.includes(m.move.color),
        )
        if (mistakes.length === 0) {
          set({ status: 'done', progress: null, message: 'Không tìm thấy lỗi sai nào (Sai lầm / Bỏ lỡ / Sai lầm nghiêm trọng) trong ván.' })
          return
        }

        const made: Omit<CustomPuzzle, 'createdAt'>[] = []
        for (const [k, { move, i, cls }] of mistakes.entries()) {
          set({ stage: 'Đang tạo câu đố từ các lỗi sai…', progress: { done: k, total: mistakes.length } })
          // Start one move earlier, so the opponent's move that set up the chance is played first.
          const previous = i > 0 ? history[i - 1] : null
          const fen = previous ? previous.before : move.before
          try {
            const result = await makePuzzle(fen, previous?.lan ?? null, signal)
            made.push({
              puzzle: toPuzzle(fen, result, !previous),
              source: 'game',
              label: `${label} · ${moveLabel(move)} (${CLASS_META[cls!].label})`,
            })
          } catch (err) {
            if (!(err instanceof PuzzleMakeError)) throw err
          }
        }

        const added = useCustomPuzzles.getState().add(made)
        const skipped = mistakes.length - made.length
        if (made.length === 0) {
          set({
            status: 'done',
            progress: null,
            message: `Có ${mistakes.length} lỗi sai, nhưng ở các thế cờ đó không có nước đúng duy nhất nên chưa tạo được câu đố nào.`,
          })
          return
        }
        set({
          status: 'done',
          progress: null,
          lastId: added[0] ?? null,
          message:
            `Tạo được ${added.length} câu đố mới từ ${mistakes.length} lỗi sai` +
            (skipped ? ` (${skipped} thế cờ không có nước đúng duy nhất nên bị bỏ qua)` : '') +
            (made.length > added.length ? `, ${made.length - added.length} câu đã có sẵn` : '') +
            '.',
        })
      } catch (err) {
        fail(err)
      }
    },

    cancel: () => controller?.abort(),
    clear: () => get().status !== 'running' && set({ status: 'idle', message: null, progress: null, lastId: null }),
  }
})

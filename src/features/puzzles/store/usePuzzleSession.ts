import { Chess, DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BoardMatrix, Color, Move, PromotionPiece, Square } from '@/features/game'
import {
  isRunMode,
  REPLY_DELAY,
  RUN_LIVES,
  RUN_NEXT_DELAY,
  RUN_RAMP,
  SOLUTION_DELAY,
  WRONG_MOVE_DELAY,
  type Difficulty,
  type PuzzleMode,
  type RunMode,
  type RushMinutes,
  type ThemeKey,
} from '../constants'
import { loadPuzzles, type Puzzle } from '../data/catalog'
import { dayKey } from '../utils/days'
import { dailyPuzzle, difficultyTarget, pickNear, pickRandom, reviewQueue, themePool } from '../utils/pick'
import { customPuzzleExists, useCustomPuzzles } from './useCustomPuzzles'
import { bestRun, usePuzzleProfile } from './usePuzzleProfile'

/**
 * - setup: the opponent's first move is about to be played
 * - playing: waiting for the player
 * - busy: the computer is moving (or taking back a wrong move); input is ignored
 * - done: the whole solution is on the board (or there is no puzzle)
 */
export type PuzzlePhase = 'setup' | 'playing' | 'busy' | 'done'

export type PuzzleResult = { solved: boolean; delta: number }

/** A Rush / Survival series. */
export type Run = {
  mode: RunMode
  status: 'ready' | 'running' | 'over'
  score: number
  mistakes: number
  /** Date.now() when a Rush ends; null for Survival. */
  endsAt: number | null
  /** Puzzles of this run (no repeats). */
  seen: string[]
  /** The score beat the previous best of this variant. */
  newBest: boolean
}

type MoveInput = { from: string; to: string; promotion?: string }

type SessionState = {
  catalog: Puzzle[] | null
  catalogStatus: 'idle' | 'loading' | 'ready' | 'error'
  catalogError: string | null

  mode: PuzzleMode
  theme: ThemeKey
  difficulty: Difficulty
  rushMinutes: RushMinutes
  run: Run | null
  /** Shown instead of a puzzle (e.g. nothing to review). */
  notice: string | null

  puzzle: Puzzle | null
  phase: PuzzlePhase
  /** Index in `puzzle.moves` of the next move to play. */
  step: number
  /** Moves played from `puzzle.fen` (setup move included), for the Analysis link. */
  line: Move[]
  /** Side the player has. */
  orientation: Color
  /** Saved once per puzzle, at the first mistake / hint / solution, or when solved cleanly. */
  result: PuzzleResult | null
  /** 0 = none, 1 = piece to move highlighted, 2 = move shown as an arrow. */
  hintLevel: 0 | 1 | 2
  solutionShown: boolean
  /** Feedback on the last move of the player (no square once a wrong move is taken back). */
  feedback: { kind: 'correct' | 'wrong'; square: Square | null } | null
  startedAt: number

  // Snapshot of the position for rendering.
  fen: string
  board: BoardMatrix
  turn: Color
  inCheck: boolean
  lastMove: { from: Square; to: Square } | null
  selected: Square | null
  legalTargets: Square[]
  pendingPromotion: { from: Square; to: Square } | null

  /** Load the puzzle set and start the first puzzle. */
  init: () => void
  /** Daily mode: switch to the new daily puzzle once the day has changed. */
  refreshDaily: () => void
  /** Switch mode (and theme for the themed mode); loads a new puzzle. Leaving a running run abandons it. */
  setMode: (mode: PuzzleMode, theme?: ThemeKey) => void
  setDifficulty: (difficulty: Difficulty) => void
  setRushMinutes: (minutes: RushMinutes) => void
  /** Play a given puzzle (from the player's list); switches to the "Của bạn" mode. */
  playPuzzle: (id: string) => void
  startRun: () => void
  /** End the running Rush / Survival now (the score is saved). */
  stopRun: () => void
  next: () => void
  /** Play the puzzle again from the start (the saved result does not change). */
  restart: () => void
  selectSquare: (square: Square) => void
  promote: (piece: PromotionPiece) => void
  cancelPromotion: () => void
  hint: () => void
  showSolution: () => void
}

/** Bumped for every new puzzle/restart so that pending timers of the previous one do nothing. */
let generation = 0
let runTimer: ReturnType<typeof setTimeout> | undefined
let catalogById = new Map<string, Puzzle>()
/** Day of the daily puzzle on the board (daily mode). */
let dailyDay: string | null = null

function later(fn: () => void, ms: number) {
  const gen = generation
  setTimeout(() => gen === generation && fn(), ms)
}

function positionOf(fen: string, lastMove: { from: Square; to: Square } | null = null) {
  const chess = new Chess(fen)
  return {
    fen,
    board: chess.board(),
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    lastMove,
    selected: null,
    legalTargets: [],
    pendingPromotion: null,
  }
}

const playUci = (fen: string, uci: string) => new Chess(fen).move(uci)
/** The player moves second (after the setup move), unless the puzzle starts with the player. */
function playerColorOf(puzzle: Puzzle): Color {
  const turn = new Chess(puzzle.fen).turn()
  return puzzle.playerFirst ? turn : turn === 'w' ? 'b' : 'w'
}

/** A puzzle by id, from the lichess set or from the player's own puzzles. */
const findPuzzle = (id: string) =>
  catalogById.get(id) ?? useCustomPuzzles.getState().items.find((i) => i.puzzle.id === id)?.puzzle

const EMPTY_PUZZLE = {
  puzzle: null,
  phase: 'done' as PuzzlePhase,
  step: 0,
  line: [],
  result: null,
  hintLevel: 0 as const,
  solutionShown: false,
  feedback: null,
}

export const usePuzzleSession = create<SessionState>()(
  persist(
    (set, get) => {
      /** Save the result the first time the puzzle is decided. */
      const decide = (solved: boolean) => {
        const { puzzle, result, mode, startedAt } = get()
        if (!puzzle || result) return
        const day = mode === 'daily' ? (dailyDay ?? undefined) : undefined
        const delta = usePuzzleProfile.getState().record(puzzle, { mode, solved, ms: performance.now() - startedAt, day })
        set({ result: { solved, delta } })
      }

      /** Play the move at `step` (computer side or solution) and advance. */
      const advance = () => {
        const { puzzle, step, fen, line } = get()
        if (!puzzle || step >= puzzle.moves.length) return
        const move = playUci(fen, puzzle.moves[step])
        set({ step: step + 1, line: [...line, move], ...positionOf(move.after, move) })
      }

      /** Play the rest of the solution move by move. */
      const playOut = () => {
        const { puzzle, step } = get()
        if (!puzzle || step >= puzzle.moves.length) {
          set({ phase: 'done' })
          return
        }
        advance()
        later(playOut, SOLUTION_DELAY)
      }

      const start = (puzzle: Puzzle) => {
        generation++
        set({ ...EMPTY_PUZZLE, puzzle, phase: 'setup', notice: null, orientation: playerColorOf(puzzle), ...positionOf(puzzle.fen) })
        if (puzzle.playerFirst) {
          set({ phase: 'playing', startedAt: performance.now() })
          return
        }
        later(() => {
          advance()
          set({ phase: 'playing', startedAt: performance.now() })
        }, REPLY_DELAY)
      }

      /** Show a puzzle already played (today's daily puzzle) with its solution and saved result. */
      const showFinished = (puzzle: Puzzle, result: PuzzleResult) => {
        generation++
        const chess = new Chess(puzzle.fen)
        for (const move of puzzle.moves) chess.move(move)
        const line = chess.history({ verbose: true })
        const last = line.at(-1)!
        set({
          ...EMPTY_PUZZLE,
          puzzle,
          step: puzzle.moves.length,
          line,
          result,
          notice: null,
          orientation: playerColorOf(puzzle),
          ...positionOf(last.after, last),
        })
      }

      /** No puzzle on the board: a run waiting to start, or a message. */
      const clearBoard = (notice: string | null) => {
        generation++
        set({ ...EMPTY_PUZZLE, notice, ...positionOf(DEFAULT_POSITION) })
      }

      // ---- Rush / Survival ----------------------------------------------------------------------

      const stopRunTimer = () => {
        clearTimeout(runTimer)
        runTimer = undefined
      }

      const prepareRun = (mode: RunMode) => {
        stopRunTimer()
        set({ run: { mode, status: 'ready', score: 0, mistakes: 0, endsAt: null, seen: [], newBest: false } })
        clearBoard(null)
      }

      const nextRunPuzzle = () => {
        const { catalog, run } = get()
        if (!catalog || run?.status !== 'running') return
        const ramp = RUN_RAMP[run.mode]
        const puzzle = pickNear(catalog, ramp.start + run.seen.length * ramp.step, new Set(run.seen))
        // Empty catalog: nothing to play, end the run with its current score.
        if (!puzzle) return endRun()
        set({ run: { ...run, seen: [...run.seen, puzzle.id] } })
        start(puzzle)
      }

      const endRun = () => {
        const { run, rushMinutes } = get()
        if (run?.status !== 'running') return
        stopRunTimer()
        generation++ // cancel the pending moves of the puzzle on the board
        const variant = run.mode === 'rush' ? (`rush${rushMinutes}` as const) : 'survival'
        const profile = usePuzzleProfile.getState()
        const previousBest = bestRun(profile.runs, variant)
        profile.recordRun({ variant, score: run.score, at: Date.now() })
        set({
          run: { ...run, status: 'over', newBest: run.score > previousBest },
          phase: 'done',
          selected: null,
          legalTargets: [],
          pendingPromotion: null,
        })
      }

      // ---- Moves --------------------------------------------------------------------------------

      const onSolved = () => {
        decide(true)
        set({ phase: 'done' })
        const { run } = get()
        if (run?.status === 'running') {
          set({ run: { ...run, score: run.score + 1 } })
          later(nextRunPuzzle, RUN_NEXT_DELAY)
        }
      }

      const onWrong = (fen: string, move: Move, line: Move[]) => {
        decide(false)
        set({ phase: 'busy', feedback: { kind: 'wrong', square: move.to }, ...positionOf(move.after, move) })
        const { run } = get()

        // In a run there is no second try: count the mistake and go on (or stop).
        if (run?.status === 'running') {
          const mistakes = run.mistakes + 1
          set({ run: { ...run, mistakes } })
          later(() => (mistakes >= RUN_LIVES[run.mode] ? endRun() : nextRunPuzzle()), WRONG_MOVE_DELAY)
          return
        }

        later(() => {
          const prev = line.at(-1)
          set({
            phase: 'playing',
            feedback: { kind: 'wrong', square: null },
            ...positionOf(fen, prev ? { from: prev.from, to: prev.to } : null),
          })
        }, WRONG_MOVE_DELAY)
      }

      const playerMove = (input: MoveInput) => {
        const { puzzle, phase, step, fen, line } = get()
        if (!puzzle || phase !== 'playing') return
        let move: Move
        try {
          move = new Chess(fen).move(input)
        } catch {
          return
        }
        const expected = puzzle.moves[step]
        // Any mate is accepted, even if it is not the move stored in the solution.
        const mate = new Chess(move.after).isCheckmate()
        if (move.lan !== expected && !mate) {
          onWrong(fen, move, line)
          return
        }

        set({
          step: step + 1,
          line: [...line, move],
          hintLevel: 0,
          feedback: { kind: 'correct', square: move.to },
          ...positionOf(move.after, move),
        })
        if (step + 1 >= puzzle.moves.length || mate) {
          onSolved()
          return
        }
        set({ phase: 'busy' })
        later(() => {
          advance()
          set({ phase: 'playing' })
        }, REPLY_DELAY)
      }

      // ---- Choosing puzzles -----------------------------------------------------------------------

      const openDaily = (catalog: Puzzle[]) => {
        const today = dayKey()
        dailyDay = today
        const puzzle = dailyPuzzle(catalog, today)
        const done = usePuzzleProfile
          .getState()
          .attempts.findLast((a) => a.mode === 'daily' && a.id === puzzle.id && (a.day ?? dayKey(a.at)) === today)
        if (done) showFinished(puzzle, { solved: done.solved, delta: 0 })
        else start(puzzle)
      }

      const openReview = () => {
        const { puzzle } = get()
        const now = Date.now()
        const queue = reviewQueue(usePuzzleProfile.getState().attempts, customPuzzleExists(useCustomPuzzles.getState().items))
        const due = queue.filter((r) => r.due <= now)
        // Another due puzzle first; the current one again only if it is the last one due.
        const first = [...due.filter((r) => r.id !== puzzle?.id), ...due].map((r) => findPuzzle(r.id)).find(Boolean)
        if (first) {
          start(first)
          return
        }
        clearBoard(
          queue.length
            ? `Đã ôn hết các câu đến hạn. Còn ${queue.length} câu sẽ quay lại trong những ngày tới.`
            : 'Chưa có câu nào cần ôn. Các câu bạn giải sai sẽ xuất hiện ở đây.',
        )
      }

      /** The player's own puzzles: unplayed ones first, then failed ones, then any. */
      const openCustom = () => {
        const { puzzle } = get()
        const all = useCustomPuzzles.getState().items.map((i) => i.puzzle)
        // Look from the puzzle after the current one, so the choice goes round the whole list.
        const at = all.findIndex((p) => p.id === puzzle?.id)
        const items = [...all.slice(at + 1), ...all.slice(0, at + 1)].filter((p) => p.id !== puzzle?.id)
        if (!items.length) {
          clearBoard(
            all.length
              ? 'Đây là câu đố duy nhất của bạn. Tạo thêm từ FEN hoặc từ ván của bạn bên dưới.'
              : 'Bạn chưa có câu đố nào. Tạo từ FEN hoặc từ các lỗi sai trong ván của bạn bên dưới.',
          )
          return
        }
        const last = new Map(usePuzzleProfile.getState().attempts.map((a) => [a.id, a.solved]))
        start(items.find((p) => !last.has(p.id)) ?? items.find((p) => last.get(p.id) === false) ?? pickRandom(items, new Set())!)
      }

      const next = () => {
        const { catalog, mode, theme, difficulty, puzzle } = get()
        if (!catalog) return
        if (!isRunMode(mode)) {
          stopRunTimer()
          set({ run: null })
        }
        const profile = usePuzzleProfile.getState()
        const seen = new Set(profile.attempts.map((a) => a.id))
        const startPicked = (picked: Puzzle | null) =>
          picked ? start(picked) : clearBoard('Chưa có câu đố nào phù hợp. Hãy chọn chủ đề hoặc chế độ khác.')
        switch (mode) {
          case 'rated':
            return startPicked(pickNear(catalog, difficultyTarget(profile.rating.rating, difficulty), seen, puzzle?.id))
          case 'themed':
            return startPicked(pickNear(themePool(catalog, theme), difficultyTarget(profile.rating.rating, difficulty), seen, puzzle?.id))
          case 'random':
            return startPicked(pickRandom(catalog, seen, puzzle?.id))
          case 'daily':
            return openDaily(catalog)
          case 'review':
            return openReview()
          case 'rush':
          case 'survival':
            return prepareRun(mode)
          case 'custom':
            return openCustom()
        }
      }

      const inRun = () => isRunMode(get().mode)

      return {
        catalog: null,
        catalogStatus: 'idle',
        catalogError: null,
        mode: 'rated',
        theme: 'fork',
        difficulty: 'normal',
        rushMinutes: 3,
        run: null,
        notice: null,
        ...EMPTY_PUZZLE,
        phase: 'setup',
        orientation: 'w',
        startedAt: 0,
        ...positionOf(DEFAULT_POSITION),

        init: () => {
          const { catalogStatus, puzzle, run, notice } = get()
          if (catalogStatus === 'ready') {
            if (!puzzle && !run && !notice) next()
            return
          }
          if (catalogStatus === 'loading') return
          set({ catalogStatus: 'loading', catalogError: null })
          loadPuzzles().then(
            (catalog) => {
              catalogById = new Map(catalog.map((p) => [p.id, p]))
              set({ catalog, catalogStatus: 'ready' })
              next()
            },
            (err: unknown) => set({ catalogStatus: 'error', catalogError: err instanceof Error ? err.message : String(err) }),
          )
        },

        refreshDaily: () => {
          const { mode, catalog, phase } = get()
          // Not in the middle of solving: the puzzle of the day it was opened can still be finished.
          if (mode !== 'daily' || !catalog || !dailyDay || dailyDay === dayKey() || phase !== 'done') return
          openDaily(catalog)
        },

        setMode: (mode, theme) => {
          // Clicking the mode of a run in progress must not throw the run away.
          if (mode === get().mode && get().run?.status === 'running') return
          set({ mode, ...(theme && { theme }) })
          next()
        },
        setDifficulty: (difficulty) => {
          set({ difficulty })
          next()
        },
        setRushMinutes: (rushMinutes) => {
          if (get().run?.status === 'running') return
          set({ rushMinutes })
        },

        playPuzzle: (id) => {
          const puzzle = findPuzzle(id)
          if (!puzzle) return
          stopRunTimer()
          set({ mode: 'custom', run: null })
          start(puzzle)
        },

        startRun: () => {
          const { mode, rushMinutes, catalog } = get()
          if (!isRunMode(mode) || !catalog) return
          stopRunTimer()
          const ms = rushMinutes * 60_000
          set({
            run: {
              mode,
              status: 'running',
              score: 0,
              mistakes: 0,
              endsAt: mode === 'rush' ? Date.now() + ms : null,
              seen: [],
              newBest: false,
            },
          })
          if (mode === 'rush') runTimer = setTimeout(endRun, ms)
          nextRunPuzzle()
        },

        stopRun: () => endRun(),
        next,
        restart: () => {
          const { puzzle, result } = get()
          if (!puzzle || inRun()) return
          start(puzzle)
          set({ result })
        },

        selectSquare: (square) => {
          const { selected, legalTargets, fen, phase, orientation } = get()
          if (phase !== 'playing') return
          const chess = new Chess(fen)

          if (selected && legalTargets.includes(square)) {
            const isPromotion = chess.moves({ square: selected, verbose: true }).some((m) => m.to === square && m.promotion)
            if (isPromotion) set({ pendingPromotion: { from: selected, to: square } })
            else playerMove({ from: selected, to: square })
            return
          }

          const piece = chess.get(square)
          if (piece?.color === orientation && square !== selected) {
            set({ selected: square, legalTargets: chess.moves({ square, verbose: true }).map((m) => m.to) })
          } else {
            set({ selected: null, legalTargets: [] })
          }
        },

        promote: (piece) => {
          const pending = get().pendingPromotion
          if (pending) playerMove({ ...pending, promotion: piece })
        },

        cancelPromotion: () => set({ pendingPromotion: null, selected: null, legalTargets: [] }),

        hint: () => {
          const { phase, hintLevel } = get()
          if (phase !== 'playing' || hintLevel === 2 || inRun()) return
          // A hint counts as a failed puzzle (like a mistake).
          decide(false)
          set({ hintLevel: hintLevel === 0 ? 1 : 2 })
        },

        showSolution: () => {
          if (get().phase !== 'playing' || inRun()) return
          decide(false)
          set({ phase: 'busy', solutionShown: true, hintLevel: 0, feedback: null })
          playOut()
        },
      }
    },
    {
      name: 'chessmaster-puzzle-settings',
      version: 1,
      // Only the chosen mode is remembered; the puzzle itself starts fresh.
      partialize: (s) => ({ mode: s.mode, theme: s.theme, difficulty: s.difficulty, rushMinutes: s.rushMinutes }),
    },
  ),
)

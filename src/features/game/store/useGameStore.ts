import { Chess, DEFAULT_POSITION } from 'chess.js'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getPlayEngine } from '@/services/stockfish'
import { DEFAULT_TIME_CONTROL, DIFFICULTIES, MAX_HINTS, MIN_HINT_DEPTH, timeControlMs } from '../constants'
import type { Color, ColorPreference, DifficultyId, GameResult, Move, Opponent, PromotionPiece, Square, TimeControl, FriendLink } from '../types'
import { parseUciMove, requestAiMove, type AnalysisLine } from '../utils/engine'
import { throttledStorage } from './throttledStorage'
import { useAnalysisStore } from './useAnalysisStore'
import { currentElo, ratedGames, useGameRecords } from './useGameRecords'
import { nextElo } from '../utils/elo'

// The Chess instance is the source of truth for the position; the store holds
// a serializable snapshot of it for React to render.
const chess = new Chess()
let aiAbort: AbortController | undefined

type BoardMatrix = ReturnType<Chess['board']>

/**
 * What the local player does in a game against a remote opponent. The link (Bluetooth or Wi-Fi) registers
 * itself with setRemoteSink and sends these to the other phone, which replays them with the
 * matching remote* action.
 */
export type RemoteEvent =
  | { type: 'move'; uci: string; ply: number; clockMs: number }
  | { type: 'resign' }
  | { type: 'draw-offer' }
  | { type: 'draw-answer'; accept: boolean }
  /** The local player's flag fell. */
  | { type: 'flag' }
  | { type: 'rematch' }

let remoteSink: ((event: RemoteEvent) => void) | null = null

export function setRemoteSink(sink: ((event: RemoteEvent) => void) | null) {
  remoteSink = sink
}

const emit = (event: RemoteEvent) => remoteSink?.(event)

/**
 * idle    – board set up, settings editable, waiting for the player to press Start
 * playing – game in progress, settings locked
 * over    – game finished (see `result`)
 */
export type GamePhase = 'idle' | 'playing' | 'over'

/**
 * A revealed hint for the current position. Level 1 = nudge (which piece / what to look for),
 * level 2 = the exact move. The move is frozen when first requested.
 */
export type Hint = { level: 1 | 2; line: AnalysisLine }

/** A past position shown while reviewing a finished game. */
export type ReviewPosition = {
  /** Number of moves played to reach it (0 = starting position). */
  ply: number
  fen: string
  board: BoardMatrix
  turn: Color
  inCheck: boolean
}

type GameState = {
  phase: GamePhase
  board: BoardMatrix
  fen: string
  history: Move[]
  turn: Color
  inCheck: boolean
  selected: Square | null
  legalTargets: Square[]
  /** Player's promotion move waiting for a piece choice. */
  pendingPromotion: { from: Square; to: Square } | null
  result: GameResult | null
  aiThinking: boolean
  /** Transient message shown to the player (engine errors, declined draw…). */
  notice: string | null
  clocks: Record<Color, number>
  hint: Hint | null
  hintsUsed: number
  /** Ply at which the player last offered a draw (one offer per move). */
  drawOfferPly: number | null
  /** True once the player dismissed the game-over overlay to review the game. */
  reviewing: boolean
  /** Past position on the board while reviewing; null = final position. */
  review: ReviewPosition | null

  playerColor: Color
  colorPreference: ColorPreference
  difficulty: DifficultyId
  timeControl: TimeControl
  orientation: Color

  opponent: Opponent
  /** Friend games: Bluetooth or Wi-Fi (the choice on the setup screen, then the current game's link). */
  link: FriendLink
  /** Nickname of the remote opponent. */
  opponentName: string
  /** The remote opponent is waiting for an answer to a draw offer. */
  drawOfferIncoming: boolean
  /** The link to the remote opponent is up. */
  remoteConnected: boolean
  /** Who asked for another game after this one (remote games). */
  rematch: { me: boolean; peer: boolean }

  start: () => void
  selectSquare: (square: Square) => void
  promote: (piece: PromotionPiece) => void
  cancelPromotion: () => void
  /** Back to the idle (pre-game) state with a fresh board. */
  newGame: () => void
  undo: () => void
  resign: () => void
  offerDraw: () => void
  flip: () => void
  setDifficulty: (difficulty: DifficultyId) => void
  setColorPreference: (pref: ColorPreference) => void
  setTimeControl: (timeControl: TimeControl) => void
  tick: (elapsedMs: number) => void
  /** First call reveals a nudge (uses one hint), second call reveals the move (free). */
  requestHint: () => void
  /** Restart the AI after a reload if it is its turn. */
  resume: () => void
  /** Show the position after `ply` moves of the finished game. */
  reviewPly: (ply: number) => void
  /** Leave review mode and show the game-over overlay again. */
  exitReview: () => void

  setOpponent: (opponent: Opponent) => void
  setLink: (link: FriendLink) => void
  /** Starts a game against the remote opponent with the settings both phones agreed on. */
  startRemote: (game: { playerColor: Color; timeControl: TimeControl; opponentName: string; link: FriendLink }) => void
  /** Plays the opponent's move; false if it doesn't fit the game (out of turn, wrong ply, illegal). */
  remoteMove: (uci: string, ply: number, clockMs: number) => boolean
  remoteResign: () => void
  remoteDrawOffer: () => void
  /** Answers the opponent's draw offer. */
  answerDraw: (accept: boolean) => void
  remoteDrawAnswer: (accept: boolean) => void
  remoteFlag: () => void
  /** The link to the opponent dropped: a game in progress ends without a result. */
  abandon: () => void
  requestRematch: () => void
}

/** What survives a page reload. The position is stored as its move list and replayed. */
type PersistedGame = Pick<
  GameState,
  | 'phase'
  | 'clocks'
  | 'result'
  | 'hintsUsed'
  | 'drawOfferPly'
  | 'playerColor'
  | 'colorPreference'
  | 'difficulty'
  | 'timeControl'
  | 'orientation'
  | 'opponent'
  | 'link'
  | 'opponentName'
> & { moves: string[] }

const resolveColor = (pref: ColorPreference): Color =>
  pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref

/** Color shown before the game starts; "random" previews as white until Start resolves it. */
const previewColor = (pref: ColorPreference): Color => (pref === 'random' ? 'w' : pref)

const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w')

const fullClocks = (tc: TimeControl): Record<Color, number> => ({ w: timeControlMs(tc), b: timeControlMs(tc) })

/** Moves played so far in UCI notation, e.g. ["e2e4", "e7e5"]. */
const uciMoves = (history: Move[]) => history.map((m) => m.lan)

function snapshot() {
  return {
    fen: chess.fen(),
    board: chess.board(),
    history: chess.history({ verbose: true }),
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    selected: null,
    legalTargets: [],
    pendingPromotion: null,
  }
}

function detectResult(): GameResult | null {
  if (chess.isCheckmate()) return { winner: opposite(chess.turn()), reason: 'checkmate' }
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' }
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient' }
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'threefold' }
  if (chess.isDraw()) return { winner: null, reason: 'fifty-move' }
  return null
}

/** Light / dark square (0 / 1). */
const shade = (square: string) => (square.charCodeAt(0) + Number(square[1])) % 2

/**
 * FIDE 6.9: when a flag falls, the opponent wins unless no sequence of legal moves (even with
 * the help of the other side) could let it mate.
 */
function canMate(color: Color): boolean {
  const pieces = chess
    .board()
    .flat()
    .filter((p): p is NonNullable<typeof p> => p !== null && p.type !== 'k')
  const own = pieces.filter((p) => p.color === color)
  if (own.length === 0) return false
  if (own.some((p) => p.type === 'p' || p.type === 'r' || p.type === 'q')) return true
  // Only minor pieces left.
  const bishopsOnly = pieces.every((p) => p.type === 'b')
  if (own.every((p) => p.type === 'b')) {
    // Every bishop on one colour and nothing else on the board: mate is impossible.
    return !bishopsOnly || new Set(pieces.map((p) => shade(p.square))).size > 1
  }
  // Two minor pieces can mate; a lone knight only with enemy pieces hemming the king in.
  return own.length > 1 || pieces.length > own.length
}

/** Replay saved UCI moves onto the shared Chess instance; false if the data is corrupt. */
function replay(moves: string[]): boolean {
  chess.reset()
  try {
    for (const uci of moves) chess.move(parseUciMove(uci))
    return true
  } catch {
    chess.reset()
    return false
  }
}

function cancelAi() {
  aiAbort?.abort()
  aiAbort = undefined
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => {
      const isPlaying = () => get().phase === 'playing'

      function finish(result: GameResult) {
        cancelAi()
        const { playerColor, difficulty, opponent, link } = get()
        const outcome = result.winner === null ? 'draw' : result.winner === playerColor ? 'win' : 'loss'
        // Games against the AI are rated, the AI's level giving its rating; not before the player's first move.
        const played = chess.history({ verbose: true }).some((m) => m.color === playerColor)
        if (opponent === 'ai' && played && result.reason !== 'abandoned') {
          const { records, startElo } = useGameRecords.getState()
          const before = currentElo(records, startElo)
          const score = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0
          result = { ...result, elo: { before, after: nextElo(before, DIFFICULTIES[difficulty].elo, score, ratedGames(records)) } }
        }
        // A dropped link is nobody's win or loss.
        if (result.reason !== 'abandoned') {
          useGameRecords.getState().add({
            at: Date.now(),
            outcome,
            reason: result.reason,
            difficulty,
            opponent,
            ...(opponent === 'bluetooth' && { link }),
            plies: chess.history().length,
            ...(result.elo && { elo: result.elo }),
          })
        }
        set({
          phase: 'over',
          result,
          aiThinking: false,
          selected: null,
          legalTargets: [],
          pendingPromotion: null,
          hint: null,
          drawOfferIncoming: false,
        })
      }

      /** Apply a move on the board and update state; returns false if illegal. */
      function applyMove(from: string, to: string, promotion = 'q'): boolean {
        const mover = chess.turn()
        try {
          chess.move({ from, to, promotion })
        } catch {
          return false
        }
        // Fischer increment: the side that just moved gains time.
        const { clocks, timeControl } = get()
        const bonus = timeControl.increment * 1000
        set({ ...snapshot(), notice: null, hint: null, ...(bonus && { clocks: { ...clocks, [mover]: clocks[mover] + bonus } }) })
        const result = detectResult()
        if (result) finish(result)
        return true
      }

      function scheduleAi() {
        if (!isPlaying() || get().opponent !== 'ai' || chess.turn() === get().playerColor) return

        cancelAi()
        const controller = new AbortController()
        aiAbort = controller
        const fen = chess.fen()
        set({ aiThinking: true, notice: null })

        // Send the whole game (not just the FEN) so the engine knows about repetitions.
        requestAiMove({ fen: DEFAULT_POSITION, moves: uciMoves(get().history) }, get().difficulty, controller.signal)
          .then((uci) => {
            // Ignore stale replies (game was undone/restarted meanwhile).
            if (controller.signal.aborted || chess.fen() !== fen || !isPlaying()) return
            if (uci) {
              const { from, to, promotion } = parseUciMove(uci)
              applyMove(from, to, promotion)
            }
            set({ aiThinking: false })
          })
          .catch((err: unknown) => {
            if (controller.signal.aborted) return
            console.error('Stockfish failed', err)
            set({ aiThinking: false, notice: 'Không thể khởi động Stockfish. Hãy thử Ván mới.' })
          })
          .finally(() => {
            if (aiAbort === controller) aiAbort = undefined
          })
      }

      /** After the local player's move: the AI replies, or the move goes to the remote opponent. */
      function afterPlayerMove() {
        if (get().opponent === 'ai') {
          scheduleAi()
          return
        }
        const { history, clocks, playerColor, drawOfferIncoming } = get()
        // Moving instead of answering declines the opponent's draw offer.
        if (drawOfferIncoming) {
          set({ drawOfferIncoming: false })
          emit({ type: 'draw-answer', accept: false })
        }
        const last = history[history.length - 1]
        if (last) emit({ type: 'move', uci: last.lan, ply: history.length, clockMs: clocks[playerColor] })
      }

      const remotePlaying = () => isPlaying() && get().opponent === 'bluetooth'

      function resetToIdle() {
        cancelAi()
        chess.reset()
        const color = previewColor(get().colorPreference)
        set({
          ...snapshot(),
          phase: 'idle',
          result: null,
          aiThinking: false,
          notice: null,
          clocks: fullClocks(get().timeControl),
          hint: null,
          hintsUsed: 0,
          drawOfferPly: null,
          drawOfferIncoming: false,
          rematch: { me: false, peer: false },
          reviewing: false,
          review: null,
          playerColor: color,
          orientation: color,
        })
      }

      return {
        ...snapshot(),
        phase: 'idle',
        result: null,
        aiThinking: false,
        notice: null,
        clocks: fullClocks(DEFAULT_TIME_CONTROL),
        hint: null,
        hintsUsed: 0,
        drawOfferPly: null,
        reviewing: false,
        review: null,
        playerColor: 'w',
        colorPreference: 'w',
        difficulty: 'hard',
        timeControl: DEFAULT_TIME_CONTROL,
        orientation: 'w',
        opponent: 'ai',
        link: 'bluetooth',
        opponentName: '',
        drawOfferIncoming: false,
        remoteConnected: false,
        rematch: { me: false, peer: false },

        start: () => {
          // Remote games are started by the link (startRemote), once both phones agree.
          if (get().phase !== 'idle' || get().opponent !== 'ai') return
          const playerColor = resolveColor(get().colorPreference)
          void getPlayEngine().newGame()
          set({ phase: 'playing', playerColor, orientation: playerColor, notice: null })
          // Player is black: Stockfish opens.
          scheduleAi()
        },

        selectSquare: (square) => {
          const { selected, legalTargets, playerColor, aiThinking } = get()
          if (!isPlaying() || aiThinking || chess.turn() !== playerColor) return

          if (selected && legalTargets.includes(square)) {
            const isPromotion = chess
              .moves({ square: selected, verbose: true })
              .some((m) => m.to === square && m.promotion)
            if (isPromotion) {
              set({ pendingPromotion: { from: selected, to: square } })
              return
            }
            if (applyMove(selected, square)) afterPlayerMove()
            return
          }

          const piece = chess.get(square)
          if (piece?.color === playerColor && square !== selected) {
            const targets = chess.moves({ square, verbose: true }).map((m) => m.to)
            set({ selected: square, legalTargets: targets })
          } else {
            set({ selected: null, legalTargets: [] })
          }
        },

        promote: (piece) => {
          const pending = get().pendingPromotion
          if (!pending || !isPlaying()) return
          if (applyMove(pending.from, pending.to, piece)) afterPlayerMove()
        },

        cancelPromotion: () => set({ pendingPromotion: null, selected: null, legalTargets: [] }),

        newGame: resetToIdle,

        undo: () => {
          // No take-backs against a person.
          if (!isPlaying() || get().opponent !== 'ai' || chess.history().length === 0) return
          cancelAi()
          // Take back moves until it is the player's turn again (player move + AI reply).
          chess.undo()
          if (chess.turn() !== get().playerColor) chess.undo()
          // The positions after the take-back are new, so the player may offer a draw again.
          set({ ...snapshot(), aiThinking: false, hint: null, drawOfferPly: null })
          // Player is black and undid back to the start: AI must play first again.
          scheduleAi()
        },

        resign: () => {
          if (!isPlaying()) return
          if (get().opponent === 'bluetooth') emit({ type: 'resign' })
          finish({ winner: opposite(get().playerColor), reason: 'resign' })
        },

        // AI accepts a draw only if it is not better than +0.5 pawns by a reliable (deep enough) analysis.
        offerDraw: () => {
          const ply = chess.history().length
          // Offers are made on the player's own turn (the analysis is paused while the AI thinks).
          if (!isPlaying() || ply === 0 || get().aiThinking || chess.turn() !== get().playerColor) return
          if (get().drawOfferPly === ply) {
            set({ notice: 'Bạn đã đề nghị hòa ở nước này. Hãy đi tiếp rồi thử lại.' })
            return
          }
          if (get().opponent === 'bluetooth') {
            set({ drawOfferPly: ply, notice: 'Đã gửi lời đề nghị hòa, chờ đối thủ trả lời…' })
            emit({ type: 'draw-offer' })
            return
          }
          const analysis = useAnalysisStore.getState()
          const best = analysis.fen === chess.fen() ? analysis.lines[0] : undefined
          if (!best || analysis.depth < MIN_HINT_DEPTH) {
            set({ notice: 'AI đang đánh giá thế cờ, hãy thử lại sau giây lát.' })
            return
          }
          set({ drawOfferPly: ply })
          const aiSign = get().playerColor === 'w' ? -1 : 1
          const whiteCp = best.score.type === 'mate' ? Math.sign(best.score.value) * 10_000 : best.score.value
          if (whiteCp * aiSign > 50) {
            set({ notice: 'Stockfish từ chối lời đề nghị hòa.' })
            return
          }
          finish({ winner: null, reason: 'agreement' })
        },

        flip: () => set((s) => ({ orientation: opposite(s.orientation) })),

        // Settings are locked while a game is in progress.
        setDifficulty: (difficulty) => {
          if (!isPlaying()) set({ difficulty })
        },

        setColorPreference: (colorPreference) => {
          if (isPlaying()) return
          set({ colorPreference })
          resetToIdle()
        },

        setTimeControl: (timeControl) => {
          if (get().phase !== 'idle') return
          set({ timeControl, clocks: fullClocks(timeControl) })
        },

        tick: (elapsedMs) => {
          if (!isPlaying()) return
          const turn = chess.turn()
          const remaining = Math.max(0, get().clocks[turn] - elapsedMs)
          set({ clocks: { ...get().clocks, [turn]: remaining } })
          if (remaining > 0) return
          if (get().opponent === 'bluetooth') {
            // Each phone calls its own player's flag; the opponent's comes as a message, so both agree.
            if (turn !== get().playerColor) return
            emit({ type: 'flag' })
          }
          const winner = opposite(turn)
          finish(canMate(winner) ? { winner, reason: 'timeout' } : { winner: null, reason: 'timeout-insufficient' })
        },

        requestHint: () => {
          const { hint, hintsUsed, playerColor, aiThinking, opponent } = get()
          if (!isPlaying() || opponent !== 'ai' || aiThinking || chess.turn() !== playerColor) return
          if (hint) {
            if (hint.level === 1) set({ hint: { ...hint, level: 2 } })
            return
          }
          if (hintsUsed >= MAX_HINTS) return
          const analysis = useAnalysisStore.getState()
          const best = analysis.fen === chess.fen() ? analysis.lines[0] : undefined
          if (!best || analysis.depth < MIN_HINT_DEPTH) return
          set({ hint: { level: 1, line: best }, hintsUsed: hintsUsed + 1 })
        },

        resume: () => scheduleAi(),

        exitReview: () => set({ reviewing: false, review: null }),

        setOpponent: (opponent) => {
          if (get().phase === 'idle') set({ opponent })
        },

        setLink: (link) => {
          if (get().phase === 'idle') set({ link })
        },

        startRemote: ({ playerColor, timeControl, opponentName, link }) => {
          cancelAi()
          chess.reset()
          set({
            ...snapshot(),
            phase: 'playing',
            result: null,
            aiThinking: false,
            notice: null,
            clocks: fullClocks(timeControl),
            hint: null,
            hintsUsed: 0,
            drawOfferPly: null,
            drawOfferIncoming: false,
            rematch: { me: false, peer: false },
            reviewing: false,
            review: null,
            playerColor,
            orientation: playerColor,
            timeControl,
            opponent: 'bluetooth',
            link,
            opponentName,
          })
        },

        remoteMove: (uci, ply, clockMs) => {
          if (!remotePlaying() || chess.turn() === get().playerColor || ply !== chess.history().length + 1) return false
          const mover = chess.turn()
          const { from, to, promotion } = parseUciMove(uci)
          if (!applyMove(from, to, promotion)) return false
          // The opponent's own clock is the reference for their time (it already includes the increment).
          if (Number.isFinite(clockMs)) set((s) => ({ clocks: { ...s.clocks, [mover]: Math.max(0, clockMs) } }))
          return true
        },

        remoteResign: () => {
          if (remotePlaying()) finish({ winner: get().playerColor, reason: 'resign' })
        },

        remoteDrawOffer: () => {
          if (remotePlaying()) set({ drawOfferIncoming: true })
        },

        answerDraw: (accept) => {
          if (!remotePlaying() || !get().drawOfferIncoming) return
          set({ drawOfferIncoming: false })
          emit({ type: 'draw-answer', accept })
          if (accept) finish({ winner: null, reason: 'agreement' })
        },

        remoteDrawAnswer: (accept) => {
          if (!remotePlaying()) return
          if (accept) finish({ winner: null, reason: 'agreement' })
          else set({ notice: 'Đối thủ từ chối lời đề nghị hòa.' })
        },

        remoteFlag: () => {
          const { playerColor, clocks } = get()
          // Only the side to move can run out of time.
          if (!remotePlaying() || chess.turn() === playerColor) return
          set({ clocks: { ...clocks, [opposite(playerColor)]: 0 } })
          finish(canMate(playerColor) ? { winner: playerColor, reason: 'timeout' } : { winner: null, reason: 'timeout-insufficient' })
        },

        abandon: () => {
          if (remotePlaying()) finish({ winner: null, reason: 'abandoned' })
        },

        requestRematch: () => {
          const { phase, opponent, rematch, remoteConnected } = get()
          if (phase !== 'over' || opponent !== 'bluetooth' || rematch.me || !remoteConnected) return
          set({ rematch: { ...rematch, me: true } })
          emit({ type: 'rematch' })
        },

        reviewPly: (ply) => {
          const { phase, history } = get()
          if (phase !== 'over') return
          const target = Math.max(0, Math.min(ply, history.length))
          if (target === history.length) {
            set({ reviewing: true, review: null })
            return
          }
          const board = new Chess()
          for (const move of history.slice(0, target)) board.move(move.san)
          set({
            reviewing: true,
            review: { ply: target, fen: board.fen(), board: board.board(), turn: board.turn(), inCheck: board.inCheck() },
          })
        },
      }
    },
    {
      name: 'chessmaster-game',
      // Clocks change 10×/s; write them at most once per second, everything else immediately.
      storage: throttledStorage<PersistedGame>(['clocks']),
      version: 1,
      partialize: (s): PersistedGame => ({
        phase: s.phase,
        moves: uciMoves(s.history),
        clocks: s.clocks,
        result: s.result,
        hintsUsed: s.hintsUsed,
        drawOfferPly: s.drawOfferPly,
        playerColor: s.playerColor,
        colorPreference: s.colorPreference,
        difficulty: s.difficulty,
        timeControl: s.timeControl,
        orientation: s.orientation,
        opponent: s.opponent,
        link: s.link,
        opponentName: s.opponentName,
      }),
      merge: (persisted, current) => {
        const { moves, ...saved } = (persisted ?? {}) as Partial<PersistedGame>
        // Corrupt save, or a game against a phone that is no longer connected: keep only the preferences.
        const lostRemoteGame = saved.opponent === 'bluetooth' && saved.phase === 'playing'
        if (lostRemoteGame || !replay(moves ?? [])) {
          chess.reset()
          return {
            ...current,
            colorPreference: saved.colorPreference ?? 'w',
            difficulty: saved.difficulty ?? 'hard',
            timeControl: saved.timeControl ?? DEFAULT_TIME_CONTROL,
            opponent: saved.opponent ?? 'ai',
            link: saved.link ?? 'bluetooth',
          }
        }
        return { ...current, ...saved, ...snapshot() }
      },
    },
  ),
)

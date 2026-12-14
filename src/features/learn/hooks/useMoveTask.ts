import { Chess } from 'chess.js'
import { useEffect, useRef, useState } from 'react'
import { moveSoundKind, playSoundIfOn, type PromotionPiece, type Square } from '@/features/game'

export type MoveTask = {
  fen: string
  /** Player move, reply, player move…, ending on a player move (UCI). */
  solution: string[]
  /** Other moves accepted instead of solution[0]; the task ends right after one of them. */
  accept?: string[]
  /** Any checkmating move is accepted for the last player move. */
  goal?: 'mate'
  /** Move that led to `fen` (highlighted, e.g. the puzzle's setup move). */
  lastMove?: { from: Square; to: Square } | null
}

/** playing: the player's turn; wrong: their last try was wrong (being taken back); solved: done. */
export type TaskStatus = 'playing' | 'wrong' | 'solved'

const REPLY_MS = 550
const UNDO_MS = 700

function uciOf(move: { from: string; to: string; promotion?: string }) {
  return `${move.from}${move.to}${move.promotion ?? ''}`
}

function view(chess: Chess, lastMove: { from: Square; to: Square } | null) {
  return { board: chess.board(), turn: chess.turn(), inCheck: chess.inCheck(), lastMove }
}

/**
 * State of a "find the move" task on an interactive board. Mount it with a `key` per task: the
 * state starts from `task` and is not reset when `task` changes.
 */
export function useMoveTask(task: MoveTask, onSolved: () => void) {
  const [chess] = useState(() => new Chess(task.fen))
  const [player] = useState(() => chess.turn())
  const [position, setPosition] = useState(() => view(chess, task.lastMove ?? null))
  const [selection, setSelectionState] = useState<{ selected: Square | null; legalTargets: Square[] }>({ selected: null, legalTargets: [] })
  const selectionRef = useRef(selection)
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null)
  const [ply, setPly] = useState(0)
  const [status, setStatus] = useState<TaskStatus>('playing')
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState(false)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  function setSelection(next: { selected: Square | null; legalTargets: Square[] }) {
    selectionRef.current = next
    setSelectionState(next)
  }

  function play(from: Square, to: Square, promotion?: PromotionPiece) {
    setSelection({ selected: null, legalTargets: [] })
    setPendingPromotion(null)
    const before = position.lastMove
    let move
    try {
      move = chess.move({ from, to, promotion })
    } catch {
      return
    }
    playSoundIfOn(moveSoundKind(move))
    setPosition(view(chess, { from, to }))

    const uci = uciOf(move)
    const last = ply === task.solution.length - 1
    const alternative = ply === 0 && uci !== task.solution[0] && !!task.accept?.includes(uci)
    const mates = last && task.goal === 'mate' && chess.isCheckmate()
    const ok = uci === task.solution[ply] || alternative || mates

    if (!ok) {
      setStatus('wrong')
      setBusy(true)
      later(() => {
        chess.undo()
        setPosition(view(chess, before))
        setBusy(false)
      }, UNDO_MS)
      return
    }
    setHint(false)
    if (last || alternative || mates) {
      setStatus('solved')
      onSolved()
      return
    }
    // The opponent's reply, then the player's next move.
    setStatus('playing')
    setBusy(true)
    later(() => {
      const reply = task.solution[ply + 1]
      const m = chess.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
      playSoundIfOn(moveSoundKind(m))
      setPosition(view(chess, { from: m.from, to: m.to }))
      setPly(ply + 2)
      setBusy(false)
    }, REPLY_MS)
  }

  const canMove = status !== 'solved' && !busy && chess.turn() === player

  function onSelect(square: Square) {
    if (!canMove) return
    const { selected, legalTargets } = selectionRef.current
    if (selected && legalTargets.includes(square)) {
      const promotion = chess.moves({ square: selected, verbose: true }).some((m) => m.to === square && m.promotion)
      if (promotion) setPendingPromotion({ from: selected, to: square })
      else play(selected, square)
      return
    }
    const piece = chess.get(square)
    if (piece?.color === player && square !== selected) {
      setSelection({ selected: square, legalTargets: chess.moves({ square, verbose: true }).map((m) => m.to) })
    } else {
      setSelection({ selected: null, legalTargets: [] })
    }
  }

  const expected = status !== 'solved' && !busy ? task.solution[ply] : undefined

  return {
    ...position,
    player,
    selected: selection.selected,
    legalTargets: selection.legalTargets,
    getSelection: () => selectionRef.current,
    onSelect,
    pendingPromotion,
    promote: (piece: PromotionPiece) => pendingPromotion && play(pendingPromotion.from, pendingPromotion.to, piece),
    cancelPromotion: () => {
      setPendingPromotion(null)
      setSelection({ selected: null, legalTargets: [] })
    },
    status,
    /** Correct moves so far are being answered. */
    busy,
    /** After the first correct move of a longer line. */
    progressed: ply > 0,
    hint,
    showHint: () => {
      setHint(true)
      if (status === 'wrong') setStatus('playing')
    },
    /** The move to play now, for the hint arrow. */
    hintMove: hint && expected ? { from: expected.slice(0, 2) as Square, to: expected.slice(2, 4) as Square } : null,
  }
}

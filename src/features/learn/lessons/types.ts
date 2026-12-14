/**
 * Lesson content. Kept free of runtime imports so scripts/check-lessons.mjs can load the content
 * files directly with Node.
 *
 * Squares are algebraic ("e4"), moves are UCI ("e2e4", "e7e8q"). Text supports **bold** and
 * paragraphs separated by a blank line.
 */

export type Arrow = [from: string, to: string]

type Marks = {
  /** Green arrows drawn on the board. */
  arrows?: Arrow[]
  /** Squares tinted to draw the eye. */
  highlights?: string[]
}

/** Explanation; "Tiếp tục" moves on. Without `fen` there is no board. */
export type InfoStep = Marks & {
  kind: 'info'
  text: string
  fen?: string
  /** Side at the bottom (white by default). */
  orientation?: 'w' | 'b'
}

/** The player finds the move (or line). The board is seen from the side to move in `fen`. */
export type MoveStep = Marks & {
  kind: 'move'
  /** The task, e.g. "Trắng đi: hãy chiếu hết trong một nước." */
  text: string
  fen: string
  /** Player move, opponent reply, player move...: always ends on a player move. */
  solution: string[]
  /** Other moves accepted instead of solution[0]; the step ends right after one of them. */
  accept?: string[]
  /** Any checkmating move is accepted for the last player move. */
  goal?: 'mate'
  /** Shown once solved: why the move works. */
  success?: string
  /**
   * Teaches a rule (how a piece moves...), not the best move: the engine check of
   * scripts/check-lessons.mjs is skipped.
   */
  instructional?: true
}

/** Practice on puzzles of a theme from the app's puzzle set (tactics). */
export type PuzzlesStep = {
  kind: 'puzzles'
  text: string
  /** Lichess theme tag, e.g. "fork". */
  theme: string
  count: number
  /** Easiest puzzles first; only puzzles up to this rating. */
  maxRating?: number
}

export type LessonStep = InfoStep | MoveStep | PuzzlesStep

export type Lesson = {
  /** Unique across all courses, kebab-case. */
  id: string
  title: string
  /** One line under the title in the lesson list. */
  summary: string
  steps: LessonStep[]
}

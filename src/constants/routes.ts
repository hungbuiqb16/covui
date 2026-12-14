export const ROUTES = {
  HOME: '/',
  PLAY: '/play',
  ANALYSIS: '/analysis',
  PUZZLES: '/puzzles',
  PUZZLE_STATS: '/puzzles/stats',
  OPENINGS: '/openings',
  LEARN: '/learn',
  /** Lessons of a course. */
  LEARN_COURSE: '/learn/:course',
  LEARN_LESSON: '/learn/:course/:lesson',
  HISTORY: '/history',
  STATISTICS: '/statistics',
  SETTINGS: '/settings',
} as const

/** Query of the Analysis page that opens the last finished game from the Play page. */
export const ANALYZE_LAST_GAME_PARAM = 'game=last'

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES]

/** Query keys of the Analysis page that open a line of moves (e.g. from the opening library). */
export const ANALYSIS_QUERY = {
  /** Start position (FEN); the standard one when absent. */
  fen: 'fen',
  /** Moves from the start position in UCI, comma separated. */
  line: 'line',
  /** Shown as the event name above the moves. */
  title: 'title',
  /** 'b' to show the board from Black's side. */
  side: 'side',
} as const

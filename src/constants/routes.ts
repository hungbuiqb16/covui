export const ROUTES = {
  HOME: '/',
  PLAY: '/play',
  /** Create / join a room to play a friend over Bluetooth or Wi-Fi (?mode=host|join&via=bluetooth|wifi). */
  PLAY_FRIEND: '/play/friend',
  ANALYSIS: '/analysis',
  PUZZLES: '/puzzles',
  /** Solving screen; /puzzles is the mode / level picker. */
  PUZZLE_PLAY: '/puzzles/play',
  PUZZLE_STATS: '/puzzles/stats',
  OPENINGS: '/openings',
  /** Explorer board; /openings is the list of openings. */
  OPENINGS_EXPLORE: '/openings/explore',
  LEARN: '/learn',
  /** Lessons of a course. */
  LEARN_COURSE: '/learn/:course',
  LEARN_LESSON: '/learn/:course/:lesson',
  HISTORY: '/history',
  STATISTICS: '/statistics',
  SETTINGS: '/settings',
  /** One group of settings: /settings/account, /settings/board… */
  SETTINGS_SECTION: '/settings/:section',
  PROFILE: '/profile',
  /** Nickname and account deletion, opened from the profile. */
  PROFILE_ACCOUNT: '/profile/account',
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

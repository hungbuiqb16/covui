/** Tactical themes that can be trained on their own; `tag` is the lichess theme name. */
export const THEMES = [
  { key: 'fork', tag: 'fork', label: 'Đòn đôi', en: 'Fork', description: 'Một quân tấn công hai mục tiêu cùng lúc.' },
  { key: 'pin', tag: 'pin', label: 'Ghim quân', en: 'Pin', description: 'Quân bị ghim không thể đi vì sẽ lộ quân giá trị hơn phía sau.' },
  { key: 'skewer', tag: 'skewer', label: 'Đòn xiên', en: 'Skewer', description: 'Tấn công quân giá trị lớn, buộc nó tránh đi để lộ quân phía sau.' },
  {
    key: 'discoveredAttack',
    tag: 'discoveredAttack',
    label: 'Tấn công mở',
    en: 'Discovered Attack',
    description: 'Di chuyển một quân để mở đường tấn công cho quân phía sau.',
  },
  { key: 'doubleCheck', tag: 'doubleCheck', label: 'Chiếu kép', en: 'Double Check', description: 'Hai quân cùng chiếu, vua buộc phải chạy.' },
  {
    key: 'hangingPiece',
    tag: 'hangingPiece',
    label: 'Quân bỏ không',
    en: 'Hanging Pieces',
    description: 'Ăn quân đối thủ để không được bảo vệ.',
  },
  { key: 'deflection', tag: 'deflection', label: 'Đánh lạc hướng', en: 'Deflection', description: 'Kéo quân phòng thủ rời khỏi nhiệm vụ của nó.' },
  { key: 'decoy', tag: 'attraction', label: 'Nhử quân', en: 'Decoy', description: 'Dụ quân đối thủ (thường là vua) vào ô bất lợi.' },
  {
    key: 'zwischenzug',
    tag: 'intermezzo',
    label: 'Nước xen giữa',
    en: 'Zwischenzug',
    description: 'Thay vì đáp lại ngay, chen vào một nước đe dọa mạnh hơn.',
  },
  { key: 'mate', tag: 'mate', label: 'Chiếu hết', en: 'Checkmate', description: 'Tìm chuỗi nước dẫn tới chiếu hết.' },
] as const

export type ThemeKey = (typeof THEMES)[number]['key']
export const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.key, t])) as Record<ThemeKey, (typeof THEMES)[number]>

/** Extra tags worth showing once a puzzle is done. */
export const TAG_LABELS: Record<string, string> = {
  ...Object.fromEntries(THEMES.map((t) => [t.tag, t.label])),
  mateIn1: 'Chiếu hết sau 1 nước',
  mateIn2: 'Chiếu hết sau 2 nước',
  mateIn3: 'Chiếu hết sau 3 nước',
  mateIn4: 'Chiếu hết sau 4 nước',
  mateIn5: 'Chiếu hết sau 5+ nước',
  opening: 'Khai cuộc',
  middlegame: 'Trung cuộc',
  endgame: 'Tàn cuộc',
}

/** Puzzle difficulty relative to the player's rating. */
export const DIFFICULTIES = [
  { value: 'easy', label: 'Dễ', offset: -300 },
  { value: 'normal', label: 'Vừa', offset: 0 },
  { value: 'hard', label: 'Khó', offset: 300 },
] as const

export type Difficulty = (typeof DIFFICULTIES)[number]['value']

export type PuzzleMode = 'rated' | 'themed' | 'random' | 'daily' | 'review' | 'rush' | 'survival' | 'custom'
/** Modes played as a timed / sudden-death series of puzzles. */
export type RunMode = Extract<PuzzleMode, 'rush' | 'survival'>

export const MODES: { value: PuzzleMode; label: string; description: string }[] = [
  { value: 'rated', label: 'Tính điểm', description: 'Câu đố vừa sức, kết quả thay đổi điểm của bạn.' },
  { value: 'themed', label: 'Theo chủ đề', description: 'Luyện một dạng chiến thuật. Có tính điểm.' },
  { value: 'random', label: 'Ngẫu nhiên', description: 'Câu bất kỳ ở mọi độ khó, không tính điểm.' },
  { value: 'daily', label: 'Hằng ngày', description: 'Một câu đố mới mỗi ngày, giữ chuỗi ngày liên tiếp.' },
  { value: 'review', label: 'Ôn lại', description: 'Giải lại các câu từng sai, nhắc lại sau 1 và 3 ngày.' },
  { value: 'rush', label: 'Đua giờ', description: 'Giải càng nhiều càng tốt trong thời gian giới hạn, sai 3 câu là dừng.' },
  { value: 'survival', label: 'Sinh tồn', description: 'Câu khó dần, không giới hạn thời gian, sai 1 câu là kết thúc.' },
  { value: 'custom', label: 'Của bạn', description: 'Câu đố bạn tạo từ FEN hoặc từ các lỗi sai trong ván của mình.' },
]

/** Modes that change the puzzle rating. */
export const RATED_MODES = new Set<PuzzleMode>(['rated', 'themed'])
export const isRunMode = (mode: PuzzleMode): mode is RunMode => mode === 'rush' || mode === 'survival'

/** Rush length options (minutes). */
export const RUSH_MINUTES = [3, 5] as const
export type RushMinutes = (typeof RUSH_MINUTES)[number]
/** Mistakes allowed in a run before it ends. */
export const RUN_LIVES: Record<RunMode, number> = { rush: 3, survival: 1 }
/** Puzzle rating of the n-th puzzle of a run: start + n × step (both modes get harder as you go). */
export const RUN_RAMP: Record<RunMode, { start: number; step: number }> = {
  rush: { start: 600, step: 70 },
  survival: { start: 700, step: 50 },
}
/** Pause between two puzzles of a run (ms). */
export const RUN_NEXT_DELAY = 350

/**
 * Spaced review of failed puzzles: after the k-th clean solve since the last failure, the puzzle
 * comes back after REVIEW_INTERVAL_DAYS[k] days; once past the last one it is considered learned.
 */
export const REVIEW_INTERVAL_DAYS = [0, 1, 3]

/** Daily puzzles are chosen in this rating range, whatever the player's level. */
export const DAILY_RATING = { min: 1200, max: 2000 }

/** Home page goal: puzzles solved per day. */
export const DAILY_PUZZLE_GOAL = 3

/** Delay before the computer plays its moves (ms), so the player can follow them. */
export const REPLY_DELAY = 450
/** Delay between the moves of a shown solution (ms), slower so each move can be followed. */
export const SOLUTION_DELAY = 1000
/** How long a wrong move stays on the board before it is taken back (ms). */
export const WRONG_MOVE_DELAY = 700

// Public API of the game feature — import from '@/features/game' only.
export { AiHintCard } from './components/AiHintCard'
export { ChessBoard } from './components/ChessBoard'
export { GameControls } from './components/GameControls'
export { GamePanelTabs } from './components/GamePanelTabs'
export { GameSetup } from './components/GameSetup'
export { LeaveGameDialog } from './components/LeaveGameDialog'
export { WinCelebration } from './components/WinCelebration'
export { PlayerBar } from './components/PlayerBar'
export { useBoardAppearance, type CoordinatesMode } from './appearance/useBoardAppearance'
export { PIECE_SETS } from './appearance/pieces'
export { BOARD_THEME_MAP, BOARD_THEMES } from './appearance/themes'
export { DIFFICULTIES, DIFFICULTY_LIST, formatTimeControl, GAME_OVER_TEXT, LINK_LABEL } from './constants'
export { useEngineAnalysis } from './hooks/useEngineAnalysis'
export { useGameClock } from './hooks/useGameClock'
export { useGameReview } from './hooks/useGameReview'
export { useReviewKeys } from './hooks/useReviewKeys'
export { useMoveSounds } from './hooks/useMoveSounds'
export { ReviewPanel } from './review/components/ReviewPanel'
export { ReviewSummary } from './review/components/ReviewSummary'
export { setRemoteSink, useGameStore, type RemoteEvent } from './store/useGameStore'
export {
  detailedStats,
  currentElo,
  peakElo,
  ratedGames,
  recordsThisMonth,
  recordsToday,
  summarizeRecords,
  useGameRecords,
  usePlayerElo,
  type GameOutcome,
  type GameRecord,
} from './store/useGameRecords'
export type * from './types'

// Building blocks shared with other features (e.g. the Analysis board).
export { BoardView, type BoardMatrix } from './components/BoardView'
export { PieceIcon } from './components/PieceIcon'
export { boardAxes } from './utils/board'
export { MoveSan } from './components/MoveSan'
export { MiniBoard, type MiniBoardSquare } from './components/MiniBoard'
export { PromotionChooser } from './components/PromotionPicker'
export { BoardArrow } from './review/components/BoardArrow'
export { Fireworks, type FireworksVariant } from './components/Fireworks'
export { EvalBar } from './review/components/EvalBar'
export { EvalGraph } from './review/components/EvalGraph'
export { MoveBadge } from './review/components/MoveBadge'
export { CLASS_META, CLASS_ORDER, scoreToCp, type MoveClass, type PositionEval } from './review/classify'
export { describeMove } from './utils/describe-move'
export { moveSoundKind, playSound, playSoundIfOn } from './utils/sound'
export { formatEval } from './review/format'
export { createReviewStore, type ReviewState } from './review/useReviewStore'
export { checkFen, type FenCheck } from './utils/fen'
export { KEY_OWNERS } from './hooks/useReviewKeys'
export { describeScore, formatScore, parseUciMove, toWhiteScore, uciToMove } from './utils/engine'
export { formatEloChange, INITIAL_ELO } from './utils/elo'

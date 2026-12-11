import { createReviewStore } from '@/features/game'
import { getBoardReviewEngine } from '@/services/stockfish'

/** Full review of the main line on the Analysis board. */
export const useBoardReview = createReviewStore(getBoardReviewEngine)

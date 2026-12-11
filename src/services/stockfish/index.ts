import { StockfishEngine } from './StockfishEngine'

export * from './StockfishEngine'

// Served from public/engine (copied from node_modules by scripts/copy-stockfish.mjs).
const ENGINE_URL = `${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`

/**
 * One lazily created worker per role. A worker that failed to load or crashed is replaced on the
 * next call, so a transient failure (e.g. a network hiccup) does not break the engine until reload.
 */
function engineSlot(): () => StockfishEngine {
  let engine: StockfishEngine | undefined
  return () => {
    if (!engine || engine.failed) engine = new StockfishEngine(ENGINE_URL)
    return engine
  }
}

/** Plays as the opponent (strength-limited). */
export const getPlayEngine = engineSlot()

/** Analyses the current position at full strength. */
export const getAnalysisEngine = engineSlot()

/** Post-game review on the Play page, so it never interrupts live analysis. */
export const getReviewEngine = engineSlot()

/** Full-game reviews on the Analysis page, independent of the Play page review. */
export const getBoardReviewEngine = engineSlot()

/** Builds puzzles (from a FEN or from the mistakes of a game) on the Puzzles page. */
export const getPuzzleEngine = engineSlot()

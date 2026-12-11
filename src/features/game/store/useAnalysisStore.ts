import { create } from 'zustand'
import type { AnalysisLine } from '../utils/engine'

export type AnalysisStatus = 'idle' | 'loading' | 'running' | 'done' | 'error'

type AnalysisState = {
  status: AnalysisStatus
  /** FEN the lines below belong to. */
  fen: string | null
  lines: AnalysisLine[]
  depth: number
  error: string | null
}

/** Live engine analysis of the current position; written by useEngineAnalysis. */
export const useAnalysisStore = create<AnalysisState>()(() => ({
  status: 'idle',
  fen: null,
  lines: [],
  depth: 0,
  error: null,
}))

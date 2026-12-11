import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PIECE_SETS, type PieceSetId } from './pieces'
import { BOARD_THEMES, type BoardThemeId } from './themes'

export type CoordinatesMode = 'inside' | 'outside' | 'none'

type BoardAppearance = {
  boardTheme: BoardThemeId
  pieceSet: PieceSetId
  coordinates: CoordinatesMode
  showLegalMoves: boolean
  highlightLastMove: boolean
  sound: boolean
  set: (patch: Partial<Omit<BoardAppearance, 'set'>>) => void
}

/** User preferences for how the board looks, persisted in localStorage. */
export const useBoardAppearance = create<BoardAppearance>()(
  persist(
    (set) => ({
      boardTheme: 'green',
      pieceSet: 'flat',
      coordinates: 'inside',
      showLegalMoves: true,
      highlightLastMove: true,
      sound: true,
      set: (patch) => set(patch),
    }),
    {
      name: 'chessmaster-board',
      version: 11,
      // v1: Staunty became the default piece set; switch existing users over once.
      // v2: Fantasy set removed; fall back to the default for any unknown set.
      // v3: Spatial set removed (same fallback).
      // v4: Flat became the default piece set; switch existing users over once.
      // v5: Merida set removed (unknown sets fall back to the default).
      // v6: Several board themes removed; unknown themes fall back to the default.
      // v7: Gray theme removed (same fallback).
      // v8: Luxury piece set removed (unknown sets fall back to the default).
      // v9: Celtic set replaced by the Modern set; keep those users on its replacement.
      // v10: Ice board theme replaced by the Burgundy theme; keep those users on its replacement.
      // v11: Slate board theme replaced by the Coral theme (same).
      migrate: (persisted, version) => {
        const state = persisted as Partial<BoardAppearance>
        if ((state.boardTheme as string | undefined) === 'ice') state.boardTheme = 'burgundy'
        if ((state.boardTheme as string | undefined) === 'slate') state.boardTheme = 'coral'
        if ((state.pieceSet as string | undefined) === 'celtic') state.pieceSet = 'modern'
        const known = PIECE_SETS.some((s) => s.id === state.pieceSet)
        if (version < 4 || !known) state.pieceSet = 'flat'
        if (!BOARD_THEMES.some((t) => t.id === state.boardTheme)) state.boardTheme = 'green'
        return state as BoardAppearance
      },
    },
  ),
)

import type { PuzzleMode } from '../constants'

/** Tabs of the Puzzles lobby; `short` names the group on the solving page's header. */
export const LOBBY_TABS = [
  { id: 'levels', label: 'Theo chế độ', short: 'Chế độ' },
  { id: 'modes', label: 'Theo chủ đề', short: 'Chủ đề' },
  { id: 'tactics', label: 'Chiến thuật', short: 'Chiến thuật' },
] as const

export type LobbyTab = (typeof LOBBY_TABS)[number]['id']

/** The lobby tab a mode is picked from: levels (rated), tactics (themed), or the other modes. */
export function lobbyTabOf(mode: PuzzleMode): LobbyTab {
  if (mode === 'rated') return 'levels'
  if (mode === 'themed') return 'tactics'
  return 'modes'
}

/** Short name of the group the mode belongs to ("Chế độ", "Chủ đề", "Chiến thuật"). */
export const lobbyGroupName = (mode: PuzzleMode) => LOBBY_TABS.find((t) => t.id === lobbyTabOf(mode))!.short

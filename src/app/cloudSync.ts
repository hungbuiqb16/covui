import { initAuth, useAuth } from '@/features/auth'
import { startGameHistorySync, useGameHistory } from '@/features/game'
import { startPuzzleSync, usePuzzleProfile } from '@/features/puzzles'
import { supabase } from '@/services/supabase'

let stopSync: (() => void) | undefined

/**
 * Sign-in starts syncing the puzzle profile and game history with the account
 * (local data made as a guest is merged in). Sign-out stops syncing and clears
 * that data from this device so the next player starts fresh.
 */
export function initCloudSync() {
  if (!supabase) return
  const client = supabase

  useAuth.subscribe((state, prev) => {
    const userId = state.user?.id
    const prevId = prev.user?.id
    if (userId === prevId) return

    // Stop first so clearing the stores is not uploaded as a profile reset.
    stopSync?.()
    stopSync = undefined

    if (prevId) {
      usePuzzleProfile.getState().resetProfile()
      useGameHistory.getState().clear()
    }
    if (userId) {
      const stops = [startPuzzleSync(client, userId), startGameHistorySync(client, userId)]
      stopSync = () => stops.forEach((stop) => stop())
    }
  })

  initAuth()
}

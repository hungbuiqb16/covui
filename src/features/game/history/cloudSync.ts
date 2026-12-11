import type { SupabaseClient } from '@supabase/supabase-js'
import { createDebouncedRunner, fetchAllRows, inChunks } from '@/services/supabase'
import { MAX_GAMES, useGameHistory, type GameRecord } from './useGameHistory'

type GameRow = {
  id: string
  user_id: string
  player_color: GameRecord['playerColor']
  difficulty: GameRecord['difficulty']
  outcome: GameRecord['outcome']
  reason: GameRecord['reason']
  moves: string[]
  pgn: string
  hints_used: number
  played_at: string
}

const toRow = (g: GameRecord, userId: string): GameRow => ({
  id: g.id,
  user_id: userId,
  player_color: g.playerColor,
  difficulty: g.difficulty,
  outcome: g.outcome,
  reason: g.reason,
  moves: g.moves,
  pgn: g.pgn,
  hints_used: g.hintsUsed,
  played_at: new Date(g.playedAt).toISOString(),
})

const fromRow = (r: GameRow): GameRecord => ({
  id: r.id,
  playerColor: r.player_color,
  difficulty: r.difficulty,
  outcome: r.outcome,
  reason: r.reason,
  moves: r.moves,
  pgn: r.pgn,
  hintsUsed: r.hints_used,
  playedAt: Date.parse(r.played_at),
})

/**
 * Merge the local game history with the account's, then upload every new game.
 * Returns a function that stops syncing.
 */
export function startGameHistorySync(supabase: SupabaseClient, userId: string): () => void {
  /** Game ids the server already has. */
  const synced = new Set<string>()
  let stopped = false
  let unsubscribe = () => {}

  const upload = createDebouncedRunner(async () => {
    const pending = useGameHistory.getState().games.filter((g) => !synced.has(g.id))
    if (pending.length === 0) return
    await inChunks(pending, (chunk) =>
      supabase.from('games').upsert(chunk.map((g) => toRow(g, userId)), { onConflict: 'id', ignoreDuplicates: true }),
    )
    for (const g of pending) synced.add(g.id)
  })

  void (async () => {
    try {
      const remote = await fetchAllRows<GameRow>(
        (from, to) => supabase.from('games').select('*').order('played_at', { ascending: false }).range(from, to),
        MAX_GAMES,
      )
      if (stopped) return
      for (const row of remote) synced.add(row.id)

      const byId = new Map<string, GameRecord>()
      for (const g of [...remote.map(fromRow), ...useGameHistory.getState().games]) byId.set(g.id, g)
      const games = [...byId.values()].sort((a, b) => a.playedAt - b.playedAt).slice(-MAX_GAMES)
      useGameHistory.setState({ games })

      unsubscribe = useGameHistory.subscribe(upload.schedule)
      upload.schedule()
    } catch (err) {
      console.error('Could not load game history from the cloud', err)
    }
  })()

  return () => {
    stopped = true
    unsubscribe()
    upload.stop()
  }
}

import type { SupabaseClient } from '@supabase/supabase-js'
import { createDebouncedRunner, fetchAllRows, inChunks } from '@/services/supabase'
import type { PuzzleMode } from '../constants'
import { MAX_ATTEMPTS, MAX_RUNS, usePuzzleProfile, type Attempt, type RunRecord } from './usePuzzleProfile'

type ProfileRow = {
  user_id: string
  rating: number
  rd: number
  vol: number
  streak: number
  best_streak: number
  last_attempt_at: string | null
  updated_at?: string
}

type AttemptRow = {
  user_id: string
  puzzle_id: string
  mode: PuzzleMode
  solved: boolean
  ms: number
  puzzle_rating: number
  rating_before: number
  rating_after: number
  tags: string[]
  played_at: string
  day: string | null
}

type RunRow = { user_id: string; variant: RunRecord['variant']; score: number; played_at: string }

const iso = (ms: number) => new Date(ms).toISOString()

// Keys match each table's primary key, so local and remote copies of a row compare equal.
const attemptKey = (a: Attempt) => `${a.at}|${a.id}`
const runKey = (r: RunRecord) => `${r.at}|${r.variant}`

const attemptToRow = (a: Attempt, userId: string): AttemptRow => ({
  user_id: userId,
  puzzle_id: a.id,
  mode: a.mode,
  solved: a.solved,
  ms: a.ms,
  puzzle_rating: a.puzzleRating,
  rating_before: a.before,
  rating_after: a.after,
  tags: a.tags,
  played_at: iso(a.at),
  day: a.day ?? null,
})

const rowToAttempt = (r: AttemptRow): Attempt => ({
  id: r.puzzle_id,
  mode: r.mode,
  solved: r.solved,
  ms: r.ms,
  puzzleRating: r.puzzle_rating,
  before: r.rating_before,
  after: r.rating_after,
  tags: r.tags,
  at: Date.parse(r.played_at),
  ...(r.day && { day: r.day }),
})

const runToRow = (r: RunRecord, userId: string): RunRow => ({
  user_id: userId,
  variant: r.variant,
  score: r.score,
  played_at: iso(r.at),
})

const rowToRun = (r: RunRow): RunRecord => ({ variant: r.variant, score: r.score, at: Date.parse(r.played_at) })

/** Union of two lists by key, oldest first, keeping the newest `max` items. */
function mergeByKey<T extends { at: number }>(a: T[], b: T[], key: (item: T) => string, max: number): T[] {
  const map = new Map<string, T>()
  for (const item of [...a, ...b]) map.set(key(item), item)
  return [...map.values()].sort((x, y) => x.at - y.at).slice(-max)
}

const lastAt = (attempts: Attempt[]) => attempts.reduce((max, a) => Math.max(max, a.at), 0)

/**
 * Merge the local puzzle profile with the account's, then keep uploading changes.
 * The rating and streak come from whichever side played the most recent puzzle;
 * attempts and runs from both sides are kept. Returns a function that stops syncing.
 */
export function startPuzzleSync(supabase: SupabaseClient, userId: string): () => void {
  /** Rows the server already has. */
  const syncedAttempts = new Set<string>()
  const syncedRuns = new Set<string>()
  let stopped = false
  let unsubscribe = () => {}

  const upload = createDebouncedRunner(async () => {
    const state = usePuzzleProfile.getState()

    // The player reset their profile: clear the account's copy too.
    if (state.attempts.length === 0 && state.runs.length === 0 && (syncedAttempts.size > 0 || syncedRuns.size > 0)) {
      const attempts = await supabase.from('puzzle_attempts').delete().eq('user_id', userId)
      if (attempts.error) throw attempts.error
      const runs = await supabase.from('puzzle_runs').delete().eq('user_id', userId)
      if (runs.error) throw runs.error
      syncedAttempts.clear()
      syncedRuns.clear()
    }

    const attempts = state.attempts.filter((a) => !syncedAttempts.has(attemptKey(a)))
    const runs = state.runs.filter((r) => !syncedRuns.has(runKey(r)))

    await inChunks(attempts, (chunk) =>
      supabase.from('puzzle_attempts').upsert(chunk.map((a) => attemptToRow(a, userId)), { ignoreDuplicates: true }),
    )
    for (const a of attempts) syncedAttempts.add(attemptKey(a))

    await inChunks(runs, (chunk) =>
      supabase.from('puzzle_runs').upsert(chunk.map((r) => runToRow(r, userId)), { ignoreDuplicates: true }),
    )
    for (const r of runs) syncedRuns.add(runKey(r))

    const last = lastAt(state.attempts)
    const profile: ProfileRow = {
      user_id: userId,
      ...state.rating,
      streak: state.streak,
      best_streak: state.bestStreak,
      last_attempt_at: last ? iso(last) : null,
      updated_at: new Date().toISOString(),
    }
    const { error } = await supabase.from('puzzle_profiles').upsert(profile)
    if (error) throw error
  })

  void (async () => {
    try {
      const [profileRes, remoteAttempts, remoteRuns] = await Promise.all([
        supabase.from('puzzle_profiles').select('*').eq('user_id', userId).maybeSingle<ProfileRow>(),
        fetchAllRows<AttemptRow>(
          (from, to) => supabase.from('puzzle_attempts').select('*').order('played_at', { ascending: false }).range(from, to),
          MAX_ATTEMPTS,
        ),
        fetchAllRows<RunRow>(
          (from, to) => supabase.from('puzzle_runs').select('*').order('played_at', { ascending: false }).range(from, to),
          MAX_RUNS,
        ),
      ])
      if (profileRes.error) throw profileRes.error
      if (stopped) return

      const local = usePuzzleProfile.getState()
      const remote = profileRes.data
      const attempts = mergeByKey(local.attempts, remoteAttempts.map(rowToAttempt), attemptKey, MAX_ATTEMPTS)
      const runs = mergeByKey(local.runs, remoteRuns.map(rowToRun), runKey, MAX_RUNS)
      for (const a of remoteAttempts) syncedAttempts.add(`${Date.parse(a.played_at)}|${a.puzzle_id}`)
      for (const r of remoteRuns) syncedRuns.add(`${Date.parse(r.played_at)}|${r.variant}`)

      const remoteLast = remote?.last_attempt_at ? Date.parse(remote.last_attempt_at) : 0
      const useRemote = remote !== null && remoteLast > lastAt(local.attempts)
      usePuzzleProfile.setState({
        attempts,
        runs,
        rating: useRemote ? { rating: remote.rating, rd: remote.rd, vol: remote.vol } : local.rating,
        streak: useRemote ? remote.streak : local.streak,
        bestStreak: Math.max(local.bestStreak, remote?.best_streak ?? 0),
      })

      unsubscribe = usePuzzleProfile.subscribe(upload.schedule)
      upload.schedule()
    } catch (err) {
      console.error('Could not load the puzzle profile from the cloud', err)
    }
  })()

  return () => {
    stopped = true
    unsubscribe()
    upload.stop()
  }
}

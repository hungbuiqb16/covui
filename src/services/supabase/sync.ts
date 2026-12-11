/** Supabase limits a select to 1000 rows by default; read a table page by page. */
const PAGE_SIZE = 1000

type PageResult<T> = PromiseLike<{ data: T[] | null; error: unknown }>

/** Run `page(from, to)` until a page comes back short; throws the first error. */
export async function fetchAllRows<T>(page: (from: number, to: number) => PageResult<T>, limit = Infinity): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; from < limit; from += PAGE_SIZE) {
    const { data, error } = await page(from, Math.min(from + PAGE_SIZE, limit) - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE_SIZE) break
  }
  return rows
}

/** Insert in chunks so a big first upload does not hit the request size limit. */
export async function inChunks<T>(items: T[], run: (chunk: T[]) => PromiseLike<{ error: unknown }>, size = 500) {
  for (let i = 0; i < items.length; i += size) {
    const { error } = await run(items.slice(i, i + size))
    if (error) throw error
  }
}

/**
 * Runs `task` at most once at a time, `delayMs` after the last `schedule()` call.
 * A call made while the task is running schedules one more run afterwards.
 */
export function createDebouncedRunner(task: () => Promise<void>, delayMs = 1000) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false
  let again = false
  let stopped = false

  const run = async () => {
    if (stopped) return
    if (running) {
      again = true
      return
    }
    running = true
    try {
      await task()
    } catch (err) {
      console.error('Cloud sync failed', err)
    } finally {
      running = false
      if (again && !stopped) {
        again = false
        schedule()
      }
    }
  }

  function schedule() {
    if (stopped) return
    clearTimeout(timer)
    timer = setTimeout(run, delayMs)
  }

  return {
    schedule,
    stop: () => {
      stopped = true
      clearTimeout(timer)
    },
  }
}

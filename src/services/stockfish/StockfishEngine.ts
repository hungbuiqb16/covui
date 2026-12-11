/**
 * Thin UCI client around the Stockfish WASM build running in a Web Worker.
 * Searches are serialized: starting a new search stops the running one first.
 */

export type EngineScore = { type: 'cp' | 'mate'; value: number }

/** One principal variation from an `info` line. Score is from the side to move's perspective. */
export type EngineInfo = {
  multipv: number
  depth: number
  score: EngineScore
  pv: string[]
}

export type EngineOptions = Record<string, string | number | boolean>

export type SearchRequest = {
  fen: string
  /** Moves (UCI) played from `fen`; lets the engine see repetitions. */
  moves?: string[]
  /** UCI `go` arguments, e.g. `depth 18` or `movetime 500`. */
  go: string
  options?: EngineOptions
  signal?: AbortSignal
  onInfo?: (info: EngineInfo) => void
}

export type SearchResult = {
  bestMove: string | null
  /** Latest line per multipv index (index 0 = best line). */
  lines: EngineInfo[]
}

const INFO_RE = /^info .*\bdepth (\d+).*\bmultipv (\d+).*\bscore (cp|mate) (-?\d+)\b.*\bpv (.+)$/

export function parseInfo(line: string): EngineInfo | null {
  // Bound scores come from aspiration-window fail highs/lows and are not exact.
  if (line.includes('bound')) return null
  const m = INFO_RE.exec(line)
  if (!m) return null
  return {
    depth: Number(m[1]),
    multipv: Number(m[2]),
    score: { type: m[3] as EngineScore['type'], value: Number(m[4]) },
    pv: m[5].trim().split(/\s+/),
  }
}

/** Max wait for the worker to start (`uciok`), including the WASM download on a slow network. */
const HANDSHAKE_TIMEOUT_MS = 30_000
/** Max wait for `readyok`; the engine answers at once unless it is stuck. Searches have no limit. */
const READY_TIMEOUT_MS = 10_000

export class StockfishEngine {
  private readonly worker: Worker
  private readonly listeners = new Set<(line: string) => void>()
  private readonly ready: Promise<void>
  /** Tail of the search queue; each search waits for the previous one to finish. */
  private queue: Promise<unknown> = Promise.resolve()
  private searching = false
  private latestSearch = 0
  private broken = false

  constructor(url: string) {
    this.worker = new Worker(url)
    this.worker.onmessage = (e: MessageEvent<string>) => {
      for (const listener of this.listeners) listener(e.data)
    }
    // A worker that failed to load or crashed never answers again: mark it so a new one is created.
    this.worker.addEventListener('error', () => this.markFailed())
    this.ready = this.handshake()
    // Failures are reported to the callers through their searches; this only records the state.
    this.ready.catch(() => this.markFailed())
  }

  /** True once the worker failed to load or crashed; such an engine must be replaced. */
  get failed() {
    return this.broken
  }

  private markFailed() {
    if (this.broken) return
    this.broken = true
    this.worker.terminate()
  }

  private send(command: string) {
    this.worker.postMessage(command)
  }

  /**
   * Resolves with the first line matching `predicate`. With `timeoutMs`, a worker that does not
   * answer in time is considered dead: it is marked failed (so it gets replaced) and the wait rejects.
   */
  private waitFor(predicate: (line: string) => boolean, timeoutMs?: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const onError = (e: ErrorEvent) => {
        cleanup()
        reject(new Error(e.message || 'Stockfish worker failed to load'))
      }
      const listener = (line: string) => {
        if (!predicate(line)) return
        cleanup()
        resolve(line)
      }
      const timer =
        timeoutMs === undefined
          ? undefined
          : setTimeout(() => {
              cleanup()
              this.markFailed()
              reject(new Error('Stockfish did not respond'))
            }, timeoutMs)
      const cleanup = () => {
        clearTimeout(timer)
        this.listeners.delete(listener)
        this.worker.removeEventListener('error', onError)
      }
      this.listeners.add(listener)
      this.worker.addEventListener('error', onError)
    })
  }

  private async handshake() {
    // Includes downloading and compiling the WASM, hence the longer limit.
    const uciok = this.waitFor((l) => l === 'uciok', HANDSHAKE_TIMEOUT_MS)
    this.send('uci')
    await uciok
    await this.isReady()
  }

  private async isReady() {
    const readyok = this.waitFor((l) => l === 'readyok', READY_TIMEOUT_MS)
    this.send('isready')
    await readyok
  }

  private setOptions(options: EngineOptions) {
    for (const [name, value] of Object.entries(options)) this.send(`setoption name ${name} value ${value}`)
  }

  /** Reset engine state (hash, history) between games. */
  newGame(): Promise<void> {
    return this.enqueue(async () => {
      this.send('ucinewgame')
      await this.isReady()
    })
  }

  /**
   * Start a search. A newer search supersedes older ones: a running search is
   * stopped, and queued ones that have not started resolve with no move.
   */
  search(request: SearchRequest): Promise<SearchResult> {
    const id = ++this.latestSearch
    if (this.searching) this.send('stop')
    return this.enqueue(() =>
      id === this.latestSearch ? this.runSearch(request, id) : Promise.resolve({ bestMove: null, lines: [] }),
    )
  }

  stop() {
    if (this.searching) this.send('stop')
  }

  terminate() {
    this.worker.terminate()
    this.listeners.clear()
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue
      .then(() => this.ready)
      .then(() => {
        // Tasks queued before a crash would wait forever on the terminated worker.
        if (this.broken) throw new Error('Stockfish worker stopped')
        return task()
      })
    this.queue = run.catch(() => undefined)
    return run
  }

  private async runSearch({ fen, moves, go, options, signal, onInfo }: SearchRequest, id: number): Promise<SearchResult> {
    if (signal?.aborted) return { bestMove: null, lines: [] }

    if (options) {
      this.setOptions(options)
      await this.isReady()
      // Aborted or replaced by a newer search meanwhile: the abort listener was not attached yet.
      if (signal?.aborted || id !== this.latestSearch) return { bestMove: null, lines: [] }
    }

    const lines: EngineInfo[] = []
    const onLine = (line: string) => {
      const info = parseInfo(line)
      if (!info) return
      lines[info.multipv - 1] = info
      onInfo?.(info)
    }
    const onAbort = () => this.send('stop')

    this.listeners.add(onLine)
    signal?.addEventListener('abort', onAbort)
    this.searching = true
    try {
      const done = this.waitFor((l) => l.startsWith('bestmove'))
      this.send(`position fen ${fen}${moves?.length ? ` moves ${moves.join(' ')}` : ''}`)
      this.send(`go ${go}`)
      const bestLine = await done
      const bestMove = bestLine.split(' ')[1]
      return { bestMove: bestMove && bestMove !== '(none)' ? bestMove : null, lines }
    } finally {
      this.searching = false
      this.listeners.delete(onLine)
      signal?.removeEventListener('abort', onAbort)
    }
  }
}

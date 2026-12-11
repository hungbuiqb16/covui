import type { PersistStorage, StorageValue } from 'zustand/middleware'

/**
 * localStorage adapter for zustand `persist` that avoids writing on every clock tick.
 *
 * A save is written immediately when anything other than the fast-changing fields
 * (e.g. the clocks) changes; otherwise at most once per `intervalMs`. Pending data is
 * flushed when the page is hidden or closed, so at most a fraction of a second is lost.
 */
export function throttledStorage<S extends object>(fastKeys: (keyof S)[], intervalMs = 1000): PersistStorage<S> {
  let pending: { name: string; value: StorageValue<S> } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let lastSlowPart = ''

  const flush = () => {
    clearTimeout(timer)
    timer = undefined
    if (!pending) return
    try {
      localStorage.setItem(pending.name, JSON.stringify(pending.value))
    } catch {
      // Storage full or unavailable (private mode): the game just won't survive a reload.
    }
    pending = null
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
  }

  return {
    getItem: (name) => {
      const raw = localStorage.getItem(name)
      return raw ? (JSON.parse(raw) as StorageValue<S>) : null
    },
    setItem: (name, value) => {
      pending = { name, value }
      const slow = { ...value.state } as Record<string, unknown>
      for (const key of fastKeys) delete slow[key as string]
      const slowPart = JSON.stringify(slow)
      if (slowPart !== lastSlowPart) {
        lastSlowPart = slowPart
        flush()
      } else {
        timer ??= setTimeout(flush, intervalMs)
      }
    },
    removeItem: (name) => {
      pending = null
      clearTimeout(timer)
      timer = undefined
      localStorage.removeItem(name)
    },
  }
}

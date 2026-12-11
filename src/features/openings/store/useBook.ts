import { create } from 'zustand'
import { loadBook, type Book } from '../data/book'

type BookState = {
  book: Book | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: string | null
  load: () => void
}

/** The opening book, loaded on demand. */
export const useBook = create<BookState>()((set, get) => ({
  book: null,
  status: 'idle',
  error: null,
  load: () => {
    if (get().status === 'loading' || get().status === 'ready') return
    set({ status: 'loading', error: null })
    loadBook().then(
      (book) => set({ book, status: 'ready' }),
      (err: unknown) => set({ status: 'error', error: err instanceof Error ? err.message : String(err) }),
    )
  },
}))

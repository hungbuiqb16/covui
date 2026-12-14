import { Chess } from 'chess.js'
import { ChevronRight, Loader2, Search } from 'lucide-react'
import { Fragment, useDeferredValue, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ROUTES } from '@/constants/routes'
import { MiniBoard, PieceIcon, type Color, type MiniBoardSquare, type PieceSymbol } from '@/features/game'
import { cn } from '@/utils/cn'
import { FEATURED_TABS, type FeaturedTabId } from '../constants'
import type { Opening } from '../data/book'
import { useBook } from '../store/useBook'
import { useExplorer } from '../store/useExplorer'
import { buildSearchIndex, searchOpenings } from '../utils/search'

/** Search results shown at most (each card draws a small board). */
const MAX_RESULTS = 50

type Card = { opening: Opening; title: string; subtitle: string }

/** Position at the end of the opening's line. */
function finalBoard(uci: string[]): MiniBoardSquare[][] {
  const chess = new Chess()
  for (const move of uci) chess.move(move)
  return chess.board() as MiniBoardSquare[][]
}

/** One move in figurine notation: a piece icon + the rest ("Nf3" → ♘f3). */
function Figurine({ san, color }: { san: string; color: Color }) {
  const piece = /^[KQRBN]/.test(san) ? (san[0].toLowerCase() as PieceSymbol) : null
  return (
    <span className="inline-flex items-center">
      {piece && <PieceIcon type={piece} color={color} className="size-[1.25em]" />}
      {piece ? san.slice(1) : san}
    </span>
  )
}

/** "1. e4 e5 2. ♘f3 ♘c6 3. ♗b5" */
function MoveLine({ san }: { san: string[] }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1 text-sm text-foreground/90">
      {san.map((m, i) => (
        <Fragment key={i}>
          {i % 2 === 0 && <span className="text-muted-foreground">{i / 2 + 1}.</span>}
          <Figurine san={m} color={i % 2 === 0 ? 'w' : 'b'} />
        </Fragment>
      ))}
    </span>
  )
}

function OpeningCard({ card, onOpen }: { card: Card; onOpen: (o: Opening) => void }) {
  const board = useMemo(() => finalBoard(card.opening.uci), [card.opening.uci])
  return (
    <button
      type="button"
      onClick={() => onOpen(card.opening)}
      className="flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10"
    >
      <MiniBoard board={board} className="grid aspect-square w-20 shrink-0 grid-cols-8 overflow-hidden rounded-md" />
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block font-bold">{card.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{card.subtitle}</span>
        <MoveLine san={card.opening.san} />
      </span>
      <ChevronRight className="size-5 shrink-0 text-foreground/80" strokeWidth={2.2} />
    </button>
  )
}

/**
 * List screen of the Openings section: search the whole book, or browse curated openings
 * (popular / for White / for Black). Picking one opens it on the explorer board.
 */
export function OpeningList() {
  const navigate = useNavigate()
  const book = useBook((s) => s.book)
  const status = useBook((s) => s.status)
  const error = useBook((s) => s.error)
  const load = useBook((s) => s.load)

  const [tab, setTab] = useState<FeaturedTabId>('popular')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const searching = deferredQuery.trim() !== ''

  const index = useMemo(() => (book ? buildSearchIndex(book) : []), [book])
  // A name can appear on several lines of the book; the first is the main line.
  const byName = useMemo(() => {
    const map = new Map<string, Opening>()
    for (const o of book?.openings ?? []) if (!map.has(o.name)) map.set(o.name, o)
    return map
  }, [book])
  const current = FEATURED_TABS.find((t) => t.id === tab)!

  const { cards, total } = useMemo((): { cards: Card[]; total: number } => {
    if (!book) return { cards: [], total: 0 }
    if (searching) {
      const matches = searchOpenings(book, index, deferredQuery)
      return {
        cards: matches.slice(0, MAX_RESULTS).map((o) => ({ opening: o, title: o.family, subtitle: `${o.eco} · ${o.variation ?? 'Dòng chính'}` })),
        total: matches.length,
      }
    }
    const featured = current.openings.flatMap((f) => {
      const o = byName.get(f.name)
      return o ? [{ opening: o, title: f.vi, subtitle: f.name }] : []
    })
    return { cards: featured, total: featured.length }
  }, [book, index, byName, current, searching, deferredQuery])

  function open(opening: Opening) {
    const explorer = useExplorer.getState()
    explorer.loadLine(opening.uci, opening.id)
    // Openings "for Black" are shown from Black's side.
    const side = searching ? 'w' : current.side
    if (explorer.orientation !== side) explorer.flip()
    void navigate(ROUTES.OPENINGS_EXPLORE)
  }

  return (
    <div className="space-y-4">
      <p className="text-foreground/80">Khám phá các khai cuộc phổ biến và học cách triển khai hiệu quả.</p>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm khai cuộc..."
          aria-label="Tìm khai cuộc"
          title="Tên, mã ECO hoặc nước đi (vd: e4 c5 Nf3)"
          className="h-12 rounded-xl bg-card pl-11 text-base"
        />
      </div>

      {!searching && (
        <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Nhóm khai cuộc">
          {FEATURED_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'h-10 rounded-full border text-sm font-semibold transition-colors',
                tab === t.id
                  ? 'border-transparent bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-[#1b1203] shadow'
                  : 'bg-card text-foreground/85 hover:bg-foreground/5',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {status === 'error' ? (
        <div className="space-y-2 py-6 text-center text-sm">
          <p className="text-destructive">Không tải được sách khai cuộc: {error}</p>
          <Button size="sm" variant="outline" onClick={load}>
            Thử lại
          </Button>
        </div>
      ) : !book ? (
        <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Đang tải…
        </p>
      ) : cards.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Không tìm thấy khai cuộc nào.</p>
      ) : (
        <div className="space-y-3">
          {searching && <p className="text-sm text-muted-foreground">{total} kết quả</p>}
          {cards.map((c) => (
            <OpeningCard key={c.opening.id} card={c} onOpen={open} />
          ))}
          {total > cards.length && (
            <p className="py-2 text-center text-xs text-muted-foreground">
              Đang hiện {cards.length}/{total} kết quả, gõ cụ thể hơn để thu hẹp.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

import { ChevronRight, Library, Loader2, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/utils/cn'
import { ECO_GROUPS, FIRST_MOVES, type FirstMoveFilter } from '../constants'
import type { Opening } from '../data/book'
import { useBook } from '../store/useBook'
import { useExplorer } from '../store/useExplorer'

/** Most openings shown while searching (the list stays fast to render). */
const MAX_RESULTS = 200
const FIRST_MOVE_KEYS = new Set<string>(FIRST_MOVES.map((f) => f.value))

/** Letters that NFD does not split into a base letter + accent. */
const FOLD: Record<string, string> = { ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd' }

/** Lower case without diacritics, so "gruenfeld" / "Grünfeld", "moller" / "Møller" and "Queen's" / "Queen’s" match. */
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[øæœßłđ]/g, (c) => FOLD[c])
    .replace(/’/g, "'")

/** Moves compared without check / mate signs, so "qh5" finds "Qh5+". */
const bareMoves = (s: string) => s.replace(/[+#]/g, '')

type Family = { name: string; openings: Opening[] }

/** "1. e4 c5 2. Nf3" → "1.e4 c5 2.Nf3" */
function formatLine(san: string[]) {
  return san.map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${m}` : m)).join(' ')
}

function ecoRange(openings: Opening[]) {
  const codes = openings.map((o) => o.eco).sort()
  return codes[0] === codes.at(-1) ? codes[0] : `${codes[0]}–${codes.at(-1)}`
}

type ChipsProps<T extends string> = {
  label: string
  options: readonly { value: T; label: string; title?: string }[]
  value: T | null
  onChange: (value: T | null) => void
}

function Chips<T extends string>({ label, options, value, onChange }: ChipsProps<T>) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          aria-pressed={value === o.value}
          onClick={() => onChange(value === o.value ? null : o.value)}
          className={cn(
            'rounded-md border px-2 py-0.5 text-xs font-medium text-muted-foreground hover:bg-gold/10',
            value === o.value && 'border-gold/60 bg-gold/20 text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function OpeningRow({ opening, active, onPick }: { opening: Opening; active: boolean; onPick: (o: Opening) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(opening)}
        className={cn('w-full rounded-md px-2 py-1 text-left hover:bg-gold/15', active && 'bg-gold/25')}
      >
        <span className="flex items-baseline gap-2">
          <span className="w-8 shrink-0 text-[11px] text-muted-foreground tabular-nums">{opening.eco}</span>
          <span className="min-w-0 flex-1 text-[13px] leading-snug">{opening.variation ?? 'Dòng chính'}</span>
        </span>
        <span className="block truncate pl-10 text-[11px] text-muted-foreground">{formatLine(opening.san)}</span>
      </button>
    </li>
  )
}

/** Searchable list of all openings, grouped by family. Picking one puts its line on the board. */
export function OpeningLibrary() {
  const book = useBook((s) => s.book)
  const status = useBook((s) => s.status)
  const error = useBook((s) => s.error)
  const load = useBook((s) => s.load)
  const loadLine = useExplorer((s) => s.loadLine)
  const openingId = useExplorer((s) => s.openingId)

  const [query, setQuery] = useState('')
  const [eco, setEco] = useState<string | null>(null)
  const [first, setFirst] = useState<FirstMoveFilter | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const deferredQuery = useDeferredValue(query)

  // Searchable text of each opening, computed once per book.
  const index = useMemo(
    () => book?.openings.map((o) => ({ name: normalize(o.name), moves: bareMoves(o.san.join(' ').toLowerCase()) })) ?? [],
    [book],
  )

  const { families, count, truncated } = useMemo(() => {
    if (!book) return { families: [] as Family[], count: 0, truncated: false }
    const q = normalize(deferredQuery.trim())
    // "1. e4 c5 2.Nf3" → "e4 c5 nf3", matched against the start of the line.
    const moves = bareMoves(q).replace(/\d+\.+/g, ' ').split(/\s+/).filter(Boolean).join(' ')

    const matches = book.openings.filter((o) => {
      if (eco && o.eco[0] !== eco) return false
      if (first && (first === 'other' ? FIRST_MOVE_KEYS.has(o.uci[0]) : o.uci[0] !== first)) return false
      if (!q) return true
      const text = index[o.id]
      return text.name.includes(q) || o.eco.toLowerCase().startsWith(q) || (moves !== '' && text.moves.startsWith(moves))
    })

    const shown = q ? matches.slice(0, MAX_RESULTS) : matches
    const byName = new Map<string, Family>()
    for (const o of shown) {
      const family = byName.get(o.family) ?? { name: o.family, openings: [] }
      family.openings.push(o)
      byName.set(o.family, family)
    }
    return { families: [...byName.values()], count: matches.length, truncated: shown.length < matches.length }
  }, [book, index, deferredQuery, eco, first])

  const searching = deferredQuery.trim() !== ''
  const toggle = (name: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (!next.delete(name)) next.add(name)
      return next
    })

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Library className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Thư viện khai cuộc</h2>
        {book && <span className="text-xs text-muted-foreground tabular-nums">{count} biến</span>}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tên, mã ECO hoặc nước đi (vd: e4 c5 Nf3)"
          aria-label="Tìm khai cuộc"
          className="h-8 pl-8"
        />
      </div>
      <div className="space-y-1.5">
        <Chips label="Nhóm ECO" options={ECO_GROUPS} value={eco} onChange={setEco} />
        <Chips label="Nước đầu của Trắng" options={FIRST_MOVES} value={first} onChange={setFirst} />
      </div>

      <div className="max-h-[420px] min-h-24 overflow-y-auto rounded-md bg-inset/40 p-1">
        {status === 'error' ? (
          <div className="space-y-2 py-4 text-center text-sm">
            <p className="text-destructive">Không tải được sách khai cuộc: {error}</p>
            <Button size="sm" variant="outline" onClick={load}>
              Thử lại
            </Button>
          </div>
        ) : !book ? (
          <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Đang tải…
          </p>
        ) : families.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Không tìm thấy khai cuộc nào.</p>
        ) : (
          <ul>
            {families.map((family) => {
              const open = searching || expanded.has(family.name)
              return (
                <li key={family.name}>
                  <button
                    type="button"
                    onClick={() => toggle(family.name)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-gold/10"
                  >
                    <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')} />
                    <span className="min-w-0 flex-1 truncate font-medium">{family.name}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                      {ecoRange(family.openings)} · {family.openings.length}
                    </span>
                  </button>
                  {open && (
                    <ul className="mb-1 ml-3 border-l border-gold/20 pl-1">
                      {family.openings.map((o) => (
                        <OpeningRow key={o.id} opening={o} active={o.id === openingId} onPick={(op) => loadLine(op.uci, op.id)} />
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
            {truncated && (
              <li className="px-2 py-2 text-center text-xs text-muted-foreground">
                Đang hiện {MAX_RESULTS}/{count} kết quả, gõ cụ thể hơn để thu hẹp.
              </li>
            )}
          </ul>
        )}
      </div>
    </Card>
  )
}

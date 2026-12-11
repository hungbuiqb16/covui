import { Chess } from 'chess.js'
import { GitBranch, Loader2 } from 'lucide-react'
import { useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { MoveSan } from '@/features/game'
import { useCurrentOpening } from '../hooks/useCurrentOpening'
import { useBook } from '../store/useBook'
import { useExplorer } from '../store/useExplorer'

/** Rows shown without scrolling (32px rows + 4px gaps = the 248px list height). */
const VISIBLE_ROWS = 7

/** Continuations of the current position that are in the book, with the opening each one leads to. */
export function BookMoves() {
  const book = useBook((s) => s.book)
  const status = useBook((s) => s.status)
  const fen = useExplorer((s) => s.fen)
  const { play, setHover } = useExplorer.getState()
  const current = useCurrentOpening()
  const node = current?.node

  const rows = useMemo(() => {
    if (!book || !node) return []
    const chess = new Chess(fen)
    return node.edges.map((edge) => {
      const move = chess.move(edge.uci)
      chess.undo()
      const child = book.nodes[edge.node]
      return { edge, move, lines: child.lines, opening: child.opening === null ? null : book.openings[child.opening] }
    })
  }, [book, node, fen])

  const total = rows.reduce((sum, r) => sum + r.lines, 0)

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <GitBranch className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Nước tiếp theo trong sách</h2>
      </div>
      {status === 'loading' || status === 'idle' ? (
        <p className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Đang tải sách khai cuộc…
        </p>
      ) : status === 'error' ? (
        <p className="py-2 text-center text-xs text-destructive">Không tải được sách khai cuộc.</p>
      ) : rows.length === 0 ? (
        <p className="py-2 text-center text-xs text-muted-foreground">
          {node ? 'Đây là nước cuối của dòng lý thuyết này.' : 'Không có dữ liệu cho thế cờ ngoài sách.'}
        </p>
      ) : (
        <>
          {/* Fixed-height rows: the list shows exactly VISIBLE_ROWS of them, the rest scrolls. */}
          <ul className="max-h-[248px] space-y-1 overflow-y-auto" onMouseLeave={() => setHover(null)}>
            {rows.map(({ edge, move, lines, opening }) => (
              <li key={edge.uci}>
                <button
                  type="button"
                  onClick={() => play(edge.uci)}
                  onMouseEnter={() => setHover(edge.uci)}
                  onFocus={() => setHover(edge.uci)}
                  onBlur={() => setHover(null)}
                  className="relative flex h-8 w-full items-center gap-2 overflow-hidden rounded-md bg-panel-2 px-2 text-left text-sm hover:bg-gold/15"
                  title={opening ? `${opening.eco} · ${opening.name}` : undefined}
                >
                  {/* Share of the book lines that go through this move. */}
                  <span className="absolute inset-y-0 left-0 bg-gold/10" style={{ width: `${(lines / total) * 100}%` }} />
                  <span className="relative w-14 shrink-0 font-semibold">
                    <MoveSan move={move} />
                  </span>
                  <span className="relative min-w-0 flex-1 truncate text-xs text-muted-foreground">
                    {opening ? opening.name : '—'}
                  </span>
                  <span className="relative shrink-0 text-[11px] text-muted-foreground tabular-nums" title="Số biến trong sách đi qua nước này">
                    {lines}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length > VISIBLE_ROWS && (
            <p className="text-center text-[11px] text-muted-foreground">Cuộn để xem thêm {rows.length - VISIBLE_ROWS} nước</p>
          )}
        </>
      )}
    </Card>
  )
}

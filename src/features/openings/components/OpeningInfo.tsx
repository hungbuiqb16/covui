import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FilePlus2,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import { Fragment } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ANALYSIS_QUERY, ROUTES } from '@/constants/routes'
import { MoveSan } from '@/features/game'
import { cn } from '@/utils/cn'
import { useCurrentOpening } from '../hooks/useCurrentOpening'
import { useBook } from '../store/useBook'
import { useExplorer } from '../store/useExplorer'

function MoveList() {
  const moves = useExplorer((s) => s.moves)
  const ply = useExplorer((s) => s.ply)
  const goTo = useExplorer((s) => s.goTo)
  const current = useCurrentOpening()
  // First ply whose position is not in the book (the line left theory there).
  const leftAt = current?.lineNodes.findIndex((n) => n === undefined) ?? -1

  if (moves.length === 0) {
    return <p className="py-2 text-center text-xs text-muted-foreground">Đi quân trên bàn cờ hoặc chọn một khai cuộc trong thư viện.</p>
  }

  return (
    <div className="flex flex-wrap items-center gap-x-0.5 gap-y-0.5 text-sm">
      {moves.map((move, i) => (
        <Fragment key={i}>
          {i + 1 === leftAt && (
            <span className="mx-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-300">Ngoài sách</span>
          )}
          {move.color === 'w' && <span className="ml-0.5 text-xs text-muted-foreground tabular-nums">{i / 2 + 1}.</span>}
          <button
            type="button"
            onClick={() => goTo(i + 1)}
            className={cn(
              'rounded px-1 py-0.5 hover:bg-gold/15',
              leftAt !== -1 && i + 1 >= leftAt ? 'text-foreground/60' : 'font-medium',
              ply === i + 1 && 'bg-gold/30 text-foreground',
            )}
          >
            <MoveSan move={move} />
          </button>
        </Fragment>
      ))}
    </div>
  )
}

function ExplorerNav() {
  const navigate = useNavigate()
  const { back, forward, toStart, toEnd, flip, reset } = useExplorer.getState()
  const ply = useExplorer((s) => s.ply)
  const moves = useExplorer((s) => s.moves)
  const orientation = useExplorer((s) => s.orientation)
  const current = useCurrentOpening()
  const book = useBook((s) => s.book)
  const atEnd = ply === moves.length

  const openInAnalysis = () => {
    // The Analysis board opens at the end of the line, so name it after the last opening reached.
    const named = current?.lineNodes.findLast((n) => n !== undefined && book!.nodes[n].opening !== null)
    const opening = named === undefined ? null : book!.openings[book!.nodes[named].opening!]
    const params = new URLSearchParams({ [ANALYSIS_QUERY.line]: moves.map((m) => m.lan).join(',') })
    if (opening) params.set(ANALYSIS_QUERY.title, `${opening.eco} · ${opening.name}`)
    if (orientation === 'b') params.set(ANALYSIS_QUERY.side, 'b')
    navigate(`${ROUTES.ANALYSIS}?${params}`)
  }

  const buttons: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean }[] = [
    { icon: ChevronsLeft, label: 'Về đầu (Home)', onClick: toStart, disabled: ply === 0 },
    { icon: ChevronLeft, label: 'Nước trước (←)', onClick: back, disabled: ply === 0 },
    { icon: ChevronRight, label: 'Nước sau (→)', onClick: forward, disabled: atEnd },
    { icon: ChevronsRight, label: 'Cuối dòng (End)', onClick: toEnd, disabled: atEnd },
    { icon: RefreshCw, label: 'Lật bàn cờ (F)', onClick: flip },
    { icon: FilePlus2, label: 'Về thế ban đầu, xóa các nước', onClick: reset, disabled: moves.length === 0 },
  ]

  return (
    <div className="grid grid-cols-6 gap-1.5">
      {buttons.map(({ icon: Icon, label, onClick, disabled }) => (
        <Button
          key={label}
          variant="outline"
          title={label}
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          className="h-8 rounded-md bg-card"
        >
          <Icon />
        </Button>
      ))}
      <Button
        onClick={openInAnalysis}
        disabled={moves.length === 0}
        title="Mở dòng này trên bàn phân tích"
        className="col-span-6 h-8 gap-1.5 rounded-md bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-xs font-semibold [&_svg]:size-3.5!"
      >
        <BarChart3 /> Phân tích với Stockfish
      </Button>
    </div>
  )
}

/** Name of the opening on the board, its move list and navigation. */
export function OpeningInfo() {
  const current = useCurrentOpening()
  const ply = useExplorer((s) => s.ply)
  const opening = current?.opening
  const inBook = current?.node != null

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-start gap-2">
        <BookOpen className="mt-0.5 size-4 shrink-0 text-gold" />
        <div className="min-w-0 flex-1">
          {opening ? (
            <>
              <p className="text-sm leading-snug font-semibold">
                <span className="mr-1.5 rounded bg-gold/20 px-1.5 py-0.5 text-xs text-gold tabular-nums">{opening.eco}</span>
                {opening.family}
              </p>
              {opening.variation && <p className="mt-0.5 text-[13px] text-muted-foreground">{opening.variation}</p>}
            </>
          ) : (
            <p className="text-sm font-semibold">{ply === 0 ? 'Thế cờ ban đầu' : 'Chưa có tên khai cuộc'}</p>
          )}
          {current && !inBook && (
            <p className="mt-1 text-xs text-amber-300">Thế cờ này đã ra khỏi sách khai cuộc.</p>
          )}
          {current && inBook && opening && current.openingPly < ply && (
            <p className="mt-1 text-xs text-muted-foreground">Vẫn trong sách, chưa có tên biến riêng.</p>
          )}
        </div>
      </div>
      <div className="max-h-[160px] overflow-y-auto rounded-md bg-inset/40 p-2">
        <MoveList />
      </div>
      <ExplorerNav />
    </Card>
  )
}

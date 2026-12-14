import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Info, List, Loader2, Lock, Search, Star } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/utils/cn'
import { DIFFICULTIES, GAME_OVER_TEXT, LINK_LABEL } from '../constants'
import { useAnalysisStore } from '../store/useAnalysisStore'
import { useGameStore } from '../store/useGameStore'
import type { Move } from '../types'
import { describeScore, formatScore, whiteShare, type AnalysisLine } from '../utils/engine'
import { useReviewedPly } from '../hooks/useReviewKeys'
import { MoveSan } from './MoveSan'

function LineRow({ line, best }: { line: AnalysisLine; best?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-md px-3 py-1.5 text-sm',
        best ? 'border border-green-600/40 bg-green-900/30' : 'bg-panel-2',
      )}
    >
      {best ? (
        <Star className="size-4 fill-green-500 text-green-500" />
      ) : (
        <span className="w-4 text-center text-xs font-medium text-muted-foreground">{line.rank}</span>
      )}
      <MoveSan move={line.move} className={cn('flex-1 font-semibold', best && 'text-green-400')} />
      <span className="text-xs tabular-nums">{formatScore(line.score)}</span>
    </div>
  )
}

function AnalysisTab() {
  const { status, lines, depth, error, fen: analysedFen } = useAnalysisStore()
  const phase = useGameStore((s) => s.phase)
  const review = useGameStore((s) => s.review)
  const fen = useGameStore((s) => s.review?.fen ?? s.fen)
  const turn = useGameStore((s) => s.review?.turn ?? s.turn)
  const result = useGameStore((s) => s.result)
  const reviewedMove = useGameStore((s) => (s.review ? s.history[s.review.ply - 1] : undefined))
  // Best-move lines would give the answer away mid-game; reveal them only after the game.
  const showLines = phase === 'over'
  const vsPerson = useGameStore((s) => s.opponent === 'bluetooth')

  if (phase === 'playing' && vsPerson) {
    return (
      <p className="flex items-center justify-center gap-1.5 py-6 text-center text-sm text-muted-foreground">
        <Lock className="size-4 shrink-0" /> Phân tích Stockfish sẽ có sau khi ván đấu kết thúc.
      </p>
    )
  }
  if (phase === 'idle') {
    return <p className="py-6 text-center text-sm text-muted-foreground">Nhấn <b>Bắt đầu ván đấu</b> để Stockfish phân tích.</p>
  }
  if (!review && (result?.reason === 'checkmate' || result?.reason === 'stalemate')) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Ván đấu kết thúc bằng {GAME_OVER_TEXT[result.reason].toLowerCase()}, không còn nước đi để phân tích.
      </p>
    )
  }
  if (status === 'error') return <p className="py-6 text-center text-sm text-destructive">Lỗi Stockfish: {error}</p>

  const [best, ...alternatives] = lines
  // After the game, don't show lines of a different position while switching between moves.
  if (!best || (showLines && analysedFen !== fen)) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {status === 'loading' ? 'Đang tải Stockfish…' : 'Đang phân tích…'}
        </div>
        <Skeleton className="h-7 w-1/2" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      {showLines && (
        <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          {!review ? (
            'Phân tích thế cờ cuối ván'
          ) : reviewedMove ? (
            <>
              Thế cờ sau nước {Math.ceil(review.ply / 2)}
              {review.ply % 2 ? '.' : '...'}
              <MoveSan move={reviewedMove} className="text-foreground" />
            </>
          ) : (
            'Thế cờ ban đầu'
          )}
        </div>
      )}
      <div className="flex items-center gap-3">
        <span className="rounded-md bg-panel-2 px-2 py-0.5 text-base font-bold tabular-nums">{formatScore(best.score)}</span>
        <span className="flex-1 text-sm text-muted-foreground">{describeScore(best.score)}</span>
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground" title="Độ sâu tìm kiếm">
          {status === 'running' && <Loader2 className="size-3 animate-spin" />}
          độ sâu {depth}
        </span>
      </div>
      {/* White's share on a dark track, so it reads in the light theme too. */}
      <div className="h-2 overflow-hidden rounded-full bg-neutral-700 ring-1 ring-black/10 dark:bg-track dark:ring-0" aria-label="Thanh đánh giá">
        <div className="h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${whiteShare(best.score)}%` }} />
      </div>

      {!showLines && (
        <p className="flex items-center gap-1.5 rounded-md bg-panel-2 px-3 py-2 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0" />
          Các nước đi tốt nhất sẽ hiện sau khi ván đấu kết thúc. Bấm nút 💡 nếu cần gợi ý.
        </p>
      )}

      {showLines && (
        <>
          <div className="flex items-center gap-1.5 pt-1 text-sm font-semibold">
            <Star className="size-4 fill-gold text-gold" /> Nước đi tốt nhất cho {turn === 'w' ? 'Trắng' : 'Đen'}
          </div>
          <LineRow line={best} best />
        </>
      )}

      {showLines && alternatives.length > 0 && (
        <>
          <div className="flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
            <Search className="size-4" /> Các phương án khác
          </div>
          <div className="space-y-1.5">
            {alternatives.map((line) => (
              <LineRow key={line.rank} line={line} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function MovesTab() {
  const history = useGameStore((s) => s.history)
  const reviewPly = useGameStore((s) => s.reviewPly)
  const ply = useReviewedPly()
  const listRef = useRef<HTMLOListElement>(null)

  // Follow the game: keep the latest move in view.
  useEffect(() => {
    const list = listRef.current
    if (list && ply === null) list.scrollTop = list.scrollHeight
  }, [history.length, ply])

  if (history.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Chưa có nước đi nào.</p>
  }

  const pairs = Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => [history[i * 2], history[i * 2 + 1]])
  const canReview = ply !== null

  const cell = (move: Move | undefined, index: number) => {
    if (!move) return <span />
    const active = ply === index + 1
    return (
      <button
        type="button"
        disabled={!canReview}
        onClick={() => reviewPly(index + 1)}
        className={cn(
          'w-fit rounded px-1.5 py-0.5 text-left font-medium disabled:cursor-default',
          canReview && 'hover:bg-gold/15',
          active && 'bg-gold/25 text-foreground',
        )}
      >
        <MoveSan move={move} />
      </button>
    )
  }

  const nav = [
    { icon: ChevronsLeft, label: 'Đầu ván', to: 0 },
    { icon: ChevronLeft, label: 'Nước trước', to: (ply ?? 0) - 1 },
    { icon: ChevronRight, label: 'Nước sau', to: (ply ?? 0) + 1 },
    { icon: ChevronsRight, label: 'Cuối ván', to: history.length },
  ]

  return (
    <div className="space-y-2">
      <ol ref={listRef} className="max-h-[260px] space-y-0.5 overflow-y-auto pr-1 text-sm">
        {pairs.map(([white, black], i) => (
          <li key={i} className="grid grid-cols-[2.5rem_1fr_1fr] items-center rounded px-2 py-0.5 odd:bg-panel-2">
            <span className="text-muted-foreground">{i + 1}.</span>
            {cell(white, i * 2)}
            {cell(black, i * 2 + 1)}
          </li>
        ))}
      </ol>
      {canReview && (
        <div className="grid grid-cols-4 gap-1.5">
          {nav.map(({ icon: Icon, label, to }) => (
            <Button
              key={label}
              variant="outline"
              title={label}
              aria-label={label}
              onClick={() => reviewPly(to)}
              disabled={to < 0 || to > history.length || to === ply}
              className="h-8 rounded-md bg-card"
            >
              <Icon />
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

function InfoTab() {
  const difficulty = useGameStore((s) => DIFFICULTIES[s.difficulty])
  const playerColor = useGameStore((s) => s.playerColor)
  const result = useGameStore((s) => s.result)
  const phase = useGameStore((s) => s.phase)
  const fen = useGameStore((s) => s.fen)
  const moves = useGameStore((s) => s.history.length)
  const timeControl = useGameStore((s) => s.timeControl)
  const opponent = useGameStore((s) => (s.opponent === 'bluetooth' ? `${s.opponentName || 'Bạn bè'} · ${LINK_LABEL[s.link]}` : null))

  const rows = [
    ['Đối thủ', opponent ?? `Stockfish AI · ${difficulty.label} (~${difficulty.elo})`],
    ['Bạn cầm quân', playerColor === 'w' ? 'Trắng' : 'Đen'],
    ['Thời gian', `${timeControl.minutes} phút${timeControl.increment ? ` + ${timeControl.increment} giây/nước` : ''} mỗi bên`],
    ['Số nước', String(moves)],
    ['Trạng thái', result ? GAME_OVER_TEXT[result.reason] : phase === 'idle' ? 'Chưa bắt đầu' : 'Đang diễn ra'],
  ]

  return (
    <div className="space-y-1.5">
      <dl className="divide-y rounded-md bg-panel-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 px-3 py-1.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-md bg-inset px-3 py-1.5 font-mono text-[11px] break-all text-muted-foreground">{fen}</div>
    </div>
  )
}

const TABS = [
  { value: 'analysis', label: 'Phân tích', icon: Search, content: <AnalysisTab /> },
  { value: 'moves', label: 'Nước đi', icon: List, content: <MovesTab /> },
  { value: 'info', label: 'Thông tin', icon: Info, content: <InfoTab /> },
]

export function GamePanelTabs() {
  return (
    <Card className="gap-0 overflow-hidden rounded-xl py-0 shadow-none">
      <Tabs defaultValue="analysis" className="gap-0">
        <TabsList variant="line" className="h-9! w-full justify-stretch border-b p-0">
          {TABS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="h-full gap-1.5 rounded-none text-xs after:bottom-0! after:bg-gold data-[state=active]:bg-gold/10! data-[state=active]:text-foreground [&_svg]:size-3.5!"
            >
              <Icon /> {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, content }) => (
          <TabsContent key={value} value={value} className="p-3">
            {content}
          </TabsContent>
        ))}
      </Tabs>
    </Card>
  )
}

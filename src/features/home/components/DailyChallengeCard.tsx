import { Chess } from 'chess.js'
import { ArrowRight, Flame, Play } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/constants/routes'
import { MiniBoard, type Color, type MiniBoardSquare } from '@/features/game'
import { puzzlesUrl, useDailyPuzzle } from '@/features/puzzles'

/** Position the player has to solve: after the opponent's setup move (unless the puzzle has none). */
function puzzlePosition(fen: string, moves: string[], playerFirst?: boolean) {
  const chess = new Chess(fen)
  if (!playerFirst && moves[0]) {
    const m = moves[0]
    chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  }
  return { board: chess.board() as MiniBoardSquare[][], turn: chess.turn() as Color }
}


export function DailyChallengeCard() {
  const puzzle = useDailyPuzzle()
  const position = useMemo(
    () => (puzzle ? puzzlePosition(puzzle.fen, puzzle.moves, puzzle.playerFirst) : null),
    [puzzle],
  )

  return (
    <section className="rounded-2xl border bg-card p-3 sm:p-4">
      <header className="mb-3 flex items-center gap-2 px-1">
        <Flame className="size-6 fill-gold/40 text-gold" strokeWidth={2} />
        <h2 className="flex-1 text-lg font-bold">Thử thách hôm nay</h2>
        <Link to={ROUTES.PUZZLES} className="flex items-center gap-1 text-sm text-foreground/90 hover:text-gold">
          Xem thêm <ArrowRight className="size-4" />
        </Link>
      </header>

      <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] items-center gap-3 rounded-xl border bg-panel-2/50 p-3 sm:gap-5">
        {position ? (
          <MiniBoard board={position.board} flipped={position.turn === 'b'} />
        ) : (
          <Skeleton className="aspect-square rounded-lg" />
        )}
        <div className="min-w-0 space-y-2">
          <h3 className="text-base leading-tight font-bold sm:text-xl">Câu đố chiến thuật</h3>
          <p className="text-sm leading-snug text-muted-foreground">
            {position ? `Đến lượt ${position.turn === 'w' ? 'Trắng' : 'Đen'}.` : 'Đang tải…'}
            <br />
            Bạn tìm ra nước đi tốt nhất?
          </p>
          <Button
            asChild
            className="h-10 w-full gap-2 rounded-full bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-sm font-bold text-[#1b1203] hover:brightness-110 [&_svg]:size-4!"
          >
            <Link to={puzzlesUrl('daily')}>
              <Play className="fill-current" /> Giải ngay
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

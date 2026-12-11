import { Check, FileText, History, Loader2, Play, Sparkles, Swords, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/features/game'
import { cn } from '@/utils/cn'
import { useCustomPuzzles } from '../store/useCustomPuzzles'
import { usePuzzleMaker } from '../store/usePuzzleMaker'
import { usePuzzleProfile } from '../store/usePuzzleProfile'
import { usePuzzleSession } from '../store/usePuzzleSession'

const FEN_PLACEHOLDER = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'

function MakerStatus() {
  const { status, stage, progress, message, lastId, cancel } = usePuzzleMaker()
  const playPuzzle = usePuzzleSession((s) => s.playPuzzle)

  if (status === 'running') {
    return (
      <div className="space-y-2 rounded-md bg-panel-2 p-2.5">
        <div className="flex items-center gap-2 text-xs">
          <Loader2 className="size-3.5 animate-spin text-gold" />
          <span className="flex-1">{stage}</span>
          {progress && (
            <span className="text-muted-foreground tabular-nums">
              {progress.done}/{progress.total}
            </span>
          )}
          <button type="button" onClick={cancel} className="text-muted-foreground hover:text-foreground">
            Hủy
          </button>
        </div>
        {progress && (
          <Progress
            value={(progress.done / Math.max(1, progress.total)) * 100}
            className="h-1.5 bg-track"
            indicatorClassName="bg-gold"
          />
        )}
      </div>
    )
  }
  if (!message) return null
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-md px-2.5 py-2 text-xs',
        status === 'error' ? 'bg-red-500/10 text-red-300' : 'bg-green-500/10 text-green-300',
      )}
    >
      {status === 'error' ? <X className="mt-0.5 size-3.5 shrink-0" /> : <Check className="mt-0.5 size-3.5 shrink-0" />}
      <span className="flex-1">{message}</span>
      {lastId && (
        <button type="button" onClick={() => playPuzzle(lastId)} className="shrink-0 font-semibold underline-offset-2 hover:underline">
          Giải ngay
        </button>
      )}
    </div>
  )
}

function FenForm() {
  const [fen, setFen] = useState('')
  const running = usePuzzleMaker((s) => s.status === 'running')
  const fromFen = usePuzzleMaker((s) => s.fromFen)
  return (
    <form
      className="space-y-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        void fromFen(fen)
      }}
    >
      <textarea
        value={fen}
        onChange={(e) => setFen(e.target.value)}
        placeholder={FEN_PLACEHOLDER}
        aria-label="FEN"
        rows={2}
        spellCheck={false}
        className="w-full resize-none rounded-md border border-input bg-transparent px-2.5 py-1.5 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      <Button type="submit" size="sm" disabled={running || !fen.trim()} className="h-8 w-full gap-1.5 text-xs">
        <Sparkles /> Tìm lời giải và lưu câu đố
      </Button>
      <p className="text-[11px] text-muted-foreground">
        Bên đến lượt đi là bạn. Stockfish chỉ nhận thế cờ có một nước đúng vượt trội hẳn các nước khác.
      </p>
    </form>
  )
}

function GameSources() {
  const running = usePuzzleMaker((s) => s.status === 'running')
  const fromGame = usePuzzleMaker((s) => s.fromGame)
  const lastGame = useGameStore((s) => (s.phase === 'over' ? s.history.length : 0))
  return (
    <div className="grid grid-cols-2 gap-1.5">
      <Button
        variant="outline"
        disabled={running || lastGame === 0}
        onClick={() => void fromGame('play')}
        title={lastGame ? 'Các lỗi sai của bạn trong ván vừa chơi với Stockfish' : 'Chưa có ván nào kết thúc ở trang Play Chess'}
        className="h-auto flex-col gap-0.5 bg-card py-2 text-xs"
      >
        <Swords className="size-4!" />
        Ván vừa chơi
      </Button>
      <Button
        variant="outline"
        disabled={running}
        onClick={() => void fromGame('analysis')}
        title="Lỗi sai của cả hai bên trên nhánh chính của bàn phân tích"
        className="h-auto flex-col gap-0.5 bg-card py-2 text-xs"
      >
        <History className="size-4!" />
        Bàn phân tích
      </Button>
    </div>
  )
}

/** The player's own puzzles: create them (from a FEN or from game mistakes) and pick one to solve. */
export function CustomPuzzlesPanel() {
  const items = useCustomPuzzles((s) => s.items)
  const remove = useCustomPuzzles((s) => s.remove)
  const attempts = usePuzzleProfile((s) => s.attempts)
  const currentId = usePuzzleSession((s) => s.puzzle?.id)
  const playPuzzle = usePuzzleSession((s) => s.playPuzzle)
  const [tab, setTab] = useState<'game' | 'fen'>('game')

  const lastResult = useMemo(() => new Map(attempts.map((a) => [a.id, a.solved])), [attempts])
  const newestFirst = useMemo(() => [...items].reverse(), [items])

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Câu đố của bạn</h2>
        <span className="text-xs text-muted-foreground tabular-nums">{items.length} câu</span>
      </div>

      <div className="flex rounded-md border p-0.5" role="group" aria-label="Cách tạo câu đố">
        {(
          [
            ['game', 'Từ ván của bạn'],
            ['fen', 'Từ FEN'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              'flex-1 rounded px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground',
              tab === value && 'bg-gold/20 text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'game' ? <GameSources /> : <FenForm />}
      <MakerStatus />

      {newestFirst.length > 0 && (
        <ul className="max-h-[260px] space-y-1 overflow-y-auto">
          {newestFirst.map(({ puzzle, label, source }) => {
            const result = lastResult.get(puzzle.id)
            return (
              <li
                key={puzzle.id}
                className={cn('group flex items-center gap-2 rounded-md bg-panel-2 px-2 py-1.5', currentId === puzzle.id && 'ring-1 ring-gold/60')}
              >
                {source === 'fen' ? (
                  <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <Swords className="size-3.5 shrink-0 text-muted-foreground" />
                )}
                <button
                  type="button"
                  onClick={() => playPuzzle(puzzle.id)}
                  className="min-w-0 flex-1 truncate text-left text-xs hover:text-gold"
                  title={label}
                >
                  {label}
                </button>
                {result === undefined ? (
                  <span className="text-[10px] text-sky-300">Mới</span>
                ) : result ? (
                  <Check className="size-3.5 text-green-400" aria-label="Đã giải đúng" />
                ) : (
                  <X className="size-3.5 text-red-400" aria-label="Chưa giải đúng" />
                )}
                <button
                  type="button"
                  onClick={() => playPuzzle(puzzle.id)}
                  aria-label="Giải câu này"
                  className="text-muted-foreground hover:text-gold"
                >
                  <Play className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(puzzle.id)}
                  aria-label="Xóa câu đố"
                  className="text-muted-foreground hover:text-red-400"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

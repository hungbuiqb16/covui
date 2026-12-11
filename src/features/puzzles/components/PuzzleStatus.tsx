import { BarChart3, ChevronRight, Eye, Lightbulb, Loader2, RotateCcw } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ANALYSIS_QUERY, ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'
import { RATED_MODES, TAG_LABELS } from '../constants'
import { lichessUrl } from '../data/catalog'
import { usePuzzleSession } from '../store/usePuzzleSession'

function useMessage(): { text: string; tone: 'neutral' | 'good' | 'bad' } {
  const { phase, feedback, result, solutionShown, orientation } = usePuzzleSession()
  const side = orientation === 'w' ? 'Trắng' : 'Đen'
  if (phase === 'setup') return { text: 'Đối thủ đang đi…', tone: 'neutral' }
  if (phase === 'done') {
    if (solutionShown) return { text: 'Đây là lời giải. Thử câu tiếp nhé!', tone: 'neutral' }
    return result?.solved
      ? { text: 'Chính xác! Bạn đã giải xong câu đố.', tone: 'good' }
      : { text: 'Đã giải xong, nhưng có sai sót hoặc dùng gợi ý.', tone: 'neutral' }
  }
  if (feedback?.kind === 'wrong') return { text: 'Chưa đúng. Thử nước khác!', tone: 'bad' }
  if (feedback?.kind === 'correct') return { text: 'Đúng rồi! Tiếp tục…', tone: 'good' }
  return { text: `Đến lượt bạn: tìm nước tốt nhất cho ${side}.`, tone: 'neutral' }
}

/** Opens the puzzle (start position + moves played) on the Analysis board. */
function useOpenInAnalysis() {
  const navigate = useNavigate()
  return () => {
    const { puzzle, line, orientation } = usePuzzleSession.getState()
    if (!puzzle) return
    const params = new URLSearchParams({
      [ANALYSIS_QUERY.fen]: puzzle.fen,
      [ANALYSIS_QUERY.line]: line.map((m) => m.lan).join(','),
      [ANALYSIS_QUERY.title]: puzzle.rating > 0 ? `Câu đố #${puzzle.id} · ${puzzle.rating}` : 'Câu đố của bạn',
    })
    if (orientation === 'b') params.set(ANALYSIS_QUERY.side, 'b')
    navigate(`${ROUTES.ANALYSIS}?${params}`)
  }
}

/** What to do now, the result of the puzzle and the actions (hint, solution, next…). */
export function PuzzleStatus() {
  const { puzzle, phase, result, hintLevel, mode, orientation, catalogStatus, catalogError, notice } = usePuzzleSession()
  const { next, restart, hint, showSolution, init, setMode } = usePuzzleSession.getState()
  const openInAnalysis = useOpenInAnalysis()
  const message = useMessage()

  if (catalogStatus === 'error') {
    return (
      <Card className="gap-2 rounded-xl p-3 text-center text-sm shadow-none">
        <p className="text-destructive">Không tải được bộ câu đố: {catalogError}</p>
        <Button size="sm" variant="outline" onClick={init} className="mx-auto">
          Thử lại
        </Button>
      </Card>
    )
  }
  if (!puzzle && notice) {
    return (
      <Card className="gap-3 rounded-xl p-4 text-center text-sm shadow-none">
        <p className="text-muted-foreground">{notice}</p>
        <Button variant="outline" onClick={() => setMode('rated')} className="mx-auto h-8 bg-card text-xs">
          Luyện câu đố tính điểm
        </Button>
      </Card>
    )
  }
  if (!puzzle) {
    return (
      <Card className="flex-row items-center justify-center gap-2 rounded-xl p-4 text-sm text-muted-foreground shadow-none">
        <Loader2 className="size-4 animate-spin" /> Đang tải câu đố…
      </Card>
    )
  }

  const done = phase === 'done'
  const rated = RATED_MODES.has(mode)

  return (
    <Card className="gap-3 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2.5">
        <span
          className={cn('size-5 shrink-0 rounded ring-1 ring-black/40', orientation === 'w' ? 'bg-[#f0f0f0]' : 'bg-[#403d39]')}
        />
        <p
          className={cn(
            'flex-1 text-sm font-semibold',
            message.tone === 'good' && 'text-green-400',
            message.tone === 'bad' && 'text-red-400',
          )}
        >
          {message.text}
        </p>
      </div>

      {result && (
        <div className="flex items-center justify-between rounded-md bg-panel-2 px-3 py-2 text-sm">
          <span className={result.solved ? 'text-green-400' : 'text-red-400'}>{result.solved ? 'Thành công' : 'Thất bại'}</span>
          {rated ? (
            <span className={cn('font-bold tabular-nums', result.delta >= 0 ? 'text-green-400' : 'text-red-400')}>
              {result.delta >= 0 ? '+' : ''}
              {result.delta}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Không tính điểm</span>
          )}
        </div>
      )}

      {done && (
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <p>
            {puzzle.rating > 0 ? (
              <>
                Độ khó câu đố: <b className="text-foreground tabular-nums">{puzzle.rating}</b> ·{' '}
                <a href={lichessUrl(puzzle.id)} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                  lichess #{puzzle.id}
                </a>
              </>
            ) : (
              'Câu đố do bạn tạo, lời giải từ Stockfish.'
            )}
          </p>
          <div className="flex flex-wrap gap-1">
            {puzzle.tags
              .filter((t) => TAG_LABELS[t])
              .map((t) => (
                <span key={t} className="rounded bg-gold/15 px-1.5 py-0.5 text-[11px] text-gold">
                  {TAG_LABELS[t]}
                </span>
              ))}
          </div>
        </div>
      )}

      {done && mode === 'daily' && (
        <p className="rounded-md bg-panel-2 px-3 py-2 text-center text-xs text-muted-foreground">
          Câu đố hằng ngày tiếp theo sẽ có vào ngày mai.
        </p>
      )}
      {done ? (
        <div className={cn('grid gap-1.5', mode === 'daily' ? 'grid-cols-2' : 'grid-cols-[2fr_1fr_1fr]')}>
          {mode !== 'daily' && (
            <Button
              onClick={next}
              className="h-9 gap-1 rounded-md bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-semibold"
            >
              Câu tiếp <ChevronRight />
            </Button>
          )}
          <Button variant="outline" onClick={restart} title="Giải lại câu này (không tính điểm lại)" className="h-9 gap-1 bg-card text-xs">
            <RotateCcw /> Làm lại
          </Button>
          <Button variant="outline" onClick={openInAnalysis} title="Mở trên bàn phân tích" className="h-9 gap-1 bg-card text-xs">
            <BarChart3 /> Phân tích
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            variant="outline"
            onClick={hint}
            disabled={phase !== 'playing' || hintLevel === 2}
            title={rated && !result ? 'Dùng gợi ý sẽ tính là giải sai' : undefined}
            className="h-9 gap-1.5 bg-card text-xs"
          >
            <Lightbulb /> {hintLevel === 0 ? 'Gợi ý' : 'Hiện nước đi'}
          </Button>
          <Button
            variant="outline"
            onClick={showSolution}
            disabled={phase !== 'playing'}
            className="h-9 gap-1.5 bg-card text-xs"
          >
            <Eye /> Xem lời giải
          </Button>
        </div>
      )}
      {!done && mode !== 'daily' && (
        <button type="button" onClick={next} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
          Bỏ qua câu này
        </button>
      )}
    </Card>
  )
}

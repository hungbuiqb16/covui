import {
  BarChart3,
  CalendarDays,
  HeartPulse,
  History,
  Puzzle,
  Shapes,
  Shuffle,
  Sparkles,
  Timer,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'
import { DIFFICULTIES, MODES, RUSH_MINUTES, THEMES, type PuzzleMode } from '../constants'
import { customPuzzleExists, useCustomPuzzles } from '../store/useCustomPuzzles'
import { bestRun, usePuzzleProfile } from '../store/usePuzzleProfile'
import { usePuzzleSession } from '../store/usePuzzleSession'
import { reviewSummary } from '../utils/pick'
import { dailyStreak } from '../utils/stats'

const MODE_ICONS: Record<PuzzleMode, LucideIcon> = {
  rated: TrendingUp,
  themed: Shapes,
  random: Shuffle,
  daily: CalendarDays,
  review: History,
  rush: Timer,
  survival: HeartPulse,
  custom: Sparkles,
}

const segment = (active: boolean) =>
  cn(
    'flex-1 rounded px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50',
    active && 'bg-gold/20 text-foreground',
  )

function DifficultyPicker() {
  const difficulty = usePuzzleSession((s) => s.difficulty)
  const setDifficulty = usePuzzleSession((s) => s.setDifficulty)
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">Độ khó</span>
      <div className="flex flex-1 rounded-md border p-0.5" role="group" aria-label="Độ khó">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.value}
            type="button"
            title={d.offset === 0 ? 'Quanh điểm của bạn' : `Điểm ${d.offset > 0 ? '+' : ''}${d.offset}`}
            aria-pressed={difficulty === d.value}
            onClick={() => setDifficulty(d.value)}
            className={segment(difficulty === d.value)}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function ThemePicker() {
  const theme = usePuzzleSession((s) => s.theme)
  const setMode = usePuzzleSession((s) => s.setMode)
  return (
    <div className="grid grid-cols-2 gap-1" role="group" aria-label="Chủ đề">
      {THEMES.map((t) => (
        <button
          key={t.key}
          type="button"
          title={t.description}
          aria-pressed={theme === t.key}
          onClick={() => setMode('themed', t.key)}
          className={cn('rounded-md border px-2 py-1 text-left hover:bg-gold/10', theme === t.key && 'border-gold/60 bg-gold/20')}
        >
          <span className="block text-xs font-medium">{t.label}</span>
        </button>
      ))}
    </div>
  )
}

function RushMinutesPicker() {
  const minutes = usePuzzleSession((s) => s.rushMinutes)
  const running = usePuzzleSession((s) => s.run?.status === 'running')
  const setRushMinutes = usePuzzleSession((s) => s.setRushMinutes)
  const runs = usePuzzleProfile((s) => s.runs)
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">Thời gian</span>
      <div className="flex flex-1 rounded-md border p-0.5" role="group" aria-label="Thời gian Đua giờ">
        {RUSH_MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            disabled={running}
            aria-pressed={minutes === m}
            onClick={() => setRushMinutes(m)}
            className={segment(minutes === m)}
          >
            {m} phút · kỷ lục {bestRun(runs, `rush${m}`)}
          </button>
        ))}
      </div>
    </div>
  )
}

/** One line of context under the mode tiles (streak, queue, record…). */
function ModeInfo({ mode }: { mode: PuzzleMode }) {
  const attempts = usePuzzleProfile((s) => s.attempts)
  const runs = usePuzzleProfile((s) => s.runs)
  const custom = useCustomPuzzles((s) => s.items)
  const text = useMemo(() => {
    if (mode === 'daily') {
      const days = dailyStreak(attempts)
      return days ? `🔥 Chuỗi câu đố hằng ngày: ${days} ngày liên tiếp.` : 'Giải câu đố mỗi ngày để bắt đầu chuỗi ngày liên tiếp.'
    }
    if (mode === 'review') {
      const { due, total } = reviewSummary(attempts, customPuzzleExists(custom))
      return `${due} câu đến hạn ôn · ${total} câu trong danh sách ôn.`
    }
    if (mode === 'survival') return `Kỷ lục: ${bestRun(runs, 'survival')} câu.`
    return null
  }, [mode, attempts, runs, custom])
  return text ? <p className="text-xs text-muted-foreground">{text}</p> : null
}

/** Mode tiles and the options of the selected mode. Changing them loads a new puzzle. */
export function PuzzleModePicker() {
  const mode = usePuzzleSession((s) => s.mode)
  const setMode = usePuzzleSession((s) => s.setMode)

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <Puzzle className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Chế độ luyện</h2>
      </div>

      <div className="grid grid-cols-3 gap-1" role="group" aria-label="Chế độ">
        {MODES.map((m) => {
          const Icon = MODE_ICONS[m.value]
          return (
            <button
              key={m.value}
              type="button"
              title={m.description}
              aria-pressed={mode === m.value}
              onClick={() => setMode(m.value)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-[11px] font-medium text-muted-foreground hover:bg-gold/10 hover:text-foreground',
                mode === m.value && 'border-gold/60 bg-gold/20 text-foreground',
              )}
            >
              <Icon className="size-4" />
              {m.label}
            </button>
          )
        })}
        <Link
          to={ROUTES.PUZZLE_STATS}
          title="Thống kê kết quả và điểm yếu chiến thuật"
          className="flex flex-col items-center gap-1 rounded-md border border-dashed px-1 py-2 text-[11px] font-medium text-muted-foreground hover:bg-gold/10 hover:text-foreground"
        >
          <BarChart3 className="size-4" />
          Thống kê
        </Link>
      </div>

      <p className="text-xs text-muted-foreground">{MODES.find((m) => m.value === mode)!.description}</p>
      <ModeInfo mode={mode} />
      {mode === 'themed' && <ThemePicker />}
      {(mode === 'rated' || mode === 'themed') && <DifficultyPicker />}
      {mode === 'rush' && <RushMinutesPicker />}
    </Card>
  )
}

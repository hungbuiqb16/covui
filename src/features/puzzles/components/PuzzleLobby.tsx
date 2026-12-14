import {
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChessKnight,
  ChessPawn,
  ChessRook,
  ArrowRightLeft,
  ChevronRight,
  Crown,
  Eye,
  Flame,
  Gift,
  GitFork,
  HeartPulse,
  History,
  Magnet,
  MoveDiagonal,
  Pin,
  Shuffle,
  Sparkles,
  Sword,
  Target,
  Timer,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'
import { DIFFICULTIES, MODES, THEMES, type Difficulty, type PuzzleMode, type ThemeKey } from '../constants'
import { usePuzzleProfile } from '../store/usePuzzleProfile'
import { usePuzzleSession } from '../store/usePuzzleSession'
import { LOBBY_TABS, lobbyTabOf, type LobbyTab } from '../utils/lobby'
import { difficultyTarget } from '../utils/pick'
import { practiceAttempts, summarize } from '../utils/stats'

/** Look of each level row of the "Theo chế độ" tab (the levels themselves come from DIFFICULTIES). */
const LEVEL_STYLE: Record<Difficulty, { title: string; icon: LucideIcon; tile: string }> = {
  easy: { title: 'Dễ', icon: ChessPawn, tile: 'from-[#5fb84a] to-[#2f7d2a]' },
  normal: {
    title: 'Trung bình',
    icon: ChessKnight,
    tile: 'from-[#ffc83d] to-[#d48a0a]',
  },
  hard: { title: 'Khó', icon: ChessRook, tile: 'from-[#f59a4a] to-[#c2551c]' },
}

/** Practice modes of the "Theo chủ đề" tab, in display order. */
const OTHER_MODES: {
  mode: Exclude<PuzzleMode, 'rated' | 'themed'>
  icon: LucideIcon
  tile: string
}[] = [
  { mode: 'daily', icon: CalendarDays, tile: 'from-[#4aa3f5] to-[#1c63c2]' },
  { mode: 'review', icon: History, tile: 'from-[#38c2b0] to-[#1a7f72]' },
  { mode: 'random', icon: Shuffle, tile: 'from-[#9b8cff] to-[#5b46d6]' },
  { mode: 'rush', icon: Timer, tile: 'from-[#ff7a7a] to-[#c93636]' },
  { mode: 'survival', icon: HeartPulse, tile: 'from-[#ff6fae] to-[#b8326f]' },
  { mode: 'custom', icon: Sparkles, tile: 'from-[#b07cff] to-[#7a3fd1]' },
]

const THEME_ICONS: Record<ThemeKey, LucideIcon> = {
  fork: GitFork,
  pin: Pin,
  skewer: Sword,
  discoveredAttack: Eye,
  doubleCheck: Zap,
  hangingPiece: Gift,
  deflection: MoveDiagonal,
  decoy: Magnet,
  zwischenzug: ArrowRightLeft,
  mate: Crown,
}

const THEME_TILES = [
  'from-[#5fb84a] to-[#2f7d2a]',
  'from-[#ffc83d] to-[#d48a0a]',
  'from-[#f59a4a] to-[#c2551c]',
  'from-[#b07cff] to-[#7a3fd1]',
  'from-[#4aa3f5] to-[#1c63c2]',
]

const ROW =
  'flex w-full items-center gap-4 rounded-2xl border bg-card px-3 py-3 text-left transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10'

function Tile({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cn('grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md', className)}>
      {children}
    </span>
  )
}

function Row({ tile, title, subtitle, onClick }: { tile: ReactNode; title: string; subtitle: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={ROW}>
      {tile}
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{subtitle}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-foreground/80" strokeWidth={2.2} />
    </button>
  )
}

function StatCard({ icon: Icon, iconClass, value, label }: { icon: LucideIcon; iconClass: string; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border bg-card px-2 py-3 text-center">
      <Icon className={cn('size-7', iconClass)} strokeWidth={2.2} />
      <span className="text-xl font-bold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}

function Stats() {
  const attempts = usePuzzleProfile((s) => s.attempts)
  const streak = usePuzzleProfile((s) => s.streak)
  const { solved, accuracy } = useMemo(() => summarize(practiceAttempts(attempts)), [attempts])

  return (
    <div className="grid grid-cols-3 gap-3">
      <StatCard icon={ChartNoAxesColumnIncreasing} iconClass="text-green-500" value={solved.toLocaleString('vi-VN')} label="Đã giải" />
      <StatCard icon={Target} iconClass="text-red-400" value={accuracy === null ? '–' : `${accuracy}%`} label="Tỷ lệ đúng" />
      <StatCard icon={Flame} iconClass="fill-orange-400/40 text-orange-400" value={String(streak)} label="Chuỗi hiện tại" />
    </div>
  )
}

/**
 * Opens the solving page in the chosen mode. A mode / level / theme that is already selected is
 * resumed as is (the current puzzle or run is kept); anything else loads a new puzzle.
 */
function useOpenPuzzles() {
  const navigate = useNavigate()
  const go = () => void navigate(ROUTES.PUZZLE_PLAY)

  return {
    level: (difficulty: Difficulty) => {
      const s = usePuzzleSession.getState()
      if (s.mode !== 'rated' || s.difficulty !== difficulty) {
        usePuzzleSession.setState({ difficulty })
        s.setMode('rated')
      }
      go()
    },
    theme: (theme: ThemeKey) => {
      const s = usePuzzleSession.getState()
      if (s.mode !== 'themed' || s.theme !== theme) s.setMode('themed', theme)
      go()
    },
    mode: (mode: PuzzleMode) => {
      const s = usePuzzleSession.getState()
      if (s.mode !== mode) s.setMode(mode)
      go()
    },
  }
}

function LevelsTab() {
  const rating = usePuzzleProfile((s) => Math.round(s.rating.rating))
  const open = useOpenPuzzles()

  return (
    <div className="space-y-3">
      {DIFFICULTIES.map((d) => {
        const { title, icon: Icon, tile } = LEVEL_STYLE[d.value]
        return (
          <Row
            key={d.value}
            title={title}
            subtitle={`Elo ~${difficultyTarget(rating, d.value)} · ${d.offset === 0 ? 'vừa sức bạn' : `điểm của bạn ${d.offset > 0 ? '+' : '−'}${Math.abs(d.offset)}`}`}
            onClick={() => open.level(d.value)}
            tile={
              <Tile className={tile}>
                <Icon className="size-8 fill-current" />
              </Tile>
            }
          />
        )
      })}
    </div>
  )
}

function ModesTab() {
  const open = useOpenPuzzles()
  return (
    <div className="space-y-3">
      {OTHER_MODES.map(({ mode, icon: Icon, tile }) => {
        const m = MODES.find((x) => x.value === mode)!
        return (
          <Row
            key={mode}
            title={m.label}
            subtitle={m.description}
            onClick={() => open.mode(mode)}
            tile={
              <Tile className={tile}>
                <Icon className="size-7" />
              </Tile>
            }
          />
        )
      })}
    </div>
  )
}

function ThemesTab() {
  const open = useOpenPuzzles()
  return (
    <div className="space-y-3">
      {THEMES.map((t, i) => {
        const Icon = THEME_ICONS[t.key]
        return (
          <Row
            key={t.key}
            title={t.label}
            subtitle={t.description}
            onClick={() => open.theme(t.key)}
            tile={
              <Tile className={THEME_TILES[i % THEME_TILES.length]}>
                <Icon className="size-7" />
              </Tile>
            }
          />
        )
      })}
    </div>
  )
}

/** Entry screen of the Puzzles section: stats, then the level / mode / tactic to practise, and the statistics. */
export function PuzzleLobby() {
  const [tab, setTab] = useState<LobbyTab>(() => lobbyTabOf(usePuzzleSession.getState().mode))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-full border bg-card p-1" role="tablist" aria-label="Loại câu đố">
        {LOBBY_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'h-10 rounded-full text-sm font-semibold transition-colors',
              tab === t.id
                ? 'bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-[#1b1203] shadow'
                : 'text-foreground/80 hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Stats />

      {tab === 'levels' ? <LevelsTab /> : tab === 'modes' ? <ModesTab /> : <ThemesTab />}
    </div>
  )
}

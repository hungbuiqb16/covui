import { BarChart3, ChevronRight, Cpu, Flame, Puzzle, Trophy, Users } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { SectionCard } from '@/components/common/SectionCard'
import { ROUTES } from '@/constants/routes'
import { currentElo, DIFFICULTIES, detailedStats, LINK_LABEL, peakElo, ratedGames, useGameRecords } from '@/features/game'
import { cn } from '@/utils/cn'
import { OUTCOME_STYLE } from '../utils/outcome'

const numberFormat = new Intl.NumberFormat('vi-VN')

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg bg-panel-2 px-2 py-3 text-center">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
    </div>
  )
}

/** Win / draw / loss proportions as one bar. */
function ResultBar({ wins, draws, losses }: { wins: number; draws: number; losses: number }) {
  const total = wins + draws + losses
  if (!total) return <div className="h-2 rounded-full bg-track" />
  return (
    <div className="flex h-2 overflow-hidden rounded-full bg-track">
      <div className="bg-green-600" style={{ width: `${(wins / total) * 100}%` }} />
      <div className="bg-neutral-500" style={{ width: `${(draws / total) * 100}%` }} />
      <div className="bg-red-600" style={{ width: `${(losses / total) * 100}%` }} />
    </div>
  )
}

function BreakdownRow({ label, played, wins, draws, losses }: { label: string; played: number; wins: number; draws: number; losses: number }) {
  return (
    <li className="space-y-1.5 px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {played ? `${wins}T · ${draws}H · ${losses}B` : 'Chưa chơi'}
        </span>
      </div>
      <ResultBar wins={wins} draws={draws} losses={losses} />
    </li>
  )
}

export function GameStatistics() {
  const records = useGameRecords((s) => s.records)
  const s = useMemo(() => detailedStats(records), [records])
  const startElo = useGameRecords((s) => s.startElo)
  const elo = { current: currentElo(records, startElo), peak: peakElo(records, startElo), rated: ratedGames(records) }

  return (
    <div className="space-y-4">
      <SectionCard title="Elo" icon={Trophy} size="sm">
        <div className="grid grid-cols-2 gap-2">
          <Tile value={String(elo.current)} label="Hiện tại" />
          <Tile value={String(elo.peak)} label="Cao nhất" />
        </div>
        <p className="px-1 text-xs text-muted-foreground">
          Tính từ {elo.rated} ván với máy. Thắng máy mạnh hơn được cộng nhiều, thua máy yếu hơn bị trừ nhiều; ván với bạn bè không tính
          Elo.
        </p>
      </SectionCard>

      <SectionCard title="Tổng quan" icon={BarChart3} size="sm">
        <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-4">
          <Tile value={numberFormat.format(s.played)} label="Ván đã chơi" />
          <Tile value={s.winRate === null ? '–' : `${s.winRate}%`} label="Tỷ lệ thắng" />
          <Tile value={numberFormat.format(s.winStreak)} label="Chuỗi thắng" />
          <Tile value={numberFormat.format(s.bestStreak)} label="Chuỗi dài nhất" />
        </div>
        <div className="space-y-1.5 px-1 pt-1">
          <ResultBar wins={s.wins} draws={s.draws} losses={s.losses} />
          <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>Thắng {s.wins}</span>
            <span>Hòa {s.draws}</span>
            <span>Thua {s.losses}</span>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Phong độ gần đây" icon={Flame} size="sm">
        {s.recent.length ? (
          <div className="flex flex-wrap gap-1.5 px-1">
            {s.recent.map((o, i) => (
              <span
                key={i}
                title={OUTCOME_STYLE[o].label}
                className={cn('grid size-7 place-items-center rounded-md text-xs font-bold', OUTCOME_STYLE[o].className)}
              >
                {OUTCOME_STYLE[o].short}
              </span>
            ))}
          </div>
        ) : (
          <div className="px-1 text-sm text-muted-foreground">Chưa có ván đấu nào.</div>
        )}
        <Link to={ROUTES.HISTORY} className="flex items-center gap-1 px-1 text-xs text-gold hover:underline">
          Xem lịch sử ván đấu <ChevronRight className="size-3.5" />
        </Link>
      </SectionCard>

      <SectionCard title="Với máy theo cấp độ" icon={Cpu} size="sm">
        <ul className="divide-y overflow-hidden rounded-lg bg-inset">
          {s.byDifficulty.every((d) => !d.played) && <li className="px-3 py-2.5 text-sm text-muted-foreground">Chưa chơi ván nào với máy.</li>}
          {s.byDifficulty.filter((d) => d.played).map((d) => (
            <BreakdownRow key={d.difficulty} label={`${DIFFICULTIES[d.difficulty].label} (${DIFFICULTIES[d.difficulty].elo})`} {...d} />
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Với bạn bè" icon={Users} size="sm">
        <ul className="divide-y overflow-hidden rounded-lg bg-inset">
          {s.friends.map((f) => (
            <BreakdownRow key={f.link} label={LINK_LABEL[f.link]} {...f} />
          ))}
        </ul>
      </SectionCard>

      <Link
        to={ROUTES.PUZZLE_STATS}
        className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:bg-foreground/5"
      >
        <Puzzle className="size-5 text-gold" />
        <span className="flex-1 text-sm font-semibold">Thống kê câu đố</span>
        <Trophy className="size-4 text-muted-foreground" />
        <ChevronRight className="size-4" />
      </Link>
    </div>
  )
}

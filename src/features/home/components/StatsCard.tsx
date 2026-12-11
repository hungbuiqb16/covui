import { BarChart3, Handshake, Swords, ThumbsDown, Trophy, type LucideIcon } from 'lucide-react'
import { useMemo } from 'react'
import { SectionCard } from '@/components/common/SectionCard'
import { computeGameStats, useGameHistory } from '@/features/game'
import { cn } from '@/utils/cn'

const numberFormat = new Intl.NumberFormat('en-US')

function MiniStat({ icon: Icon, value, label, iconClass }: { icon: LucideIcon; value: number; label: string; iconClass?: string }) {
  return (
    <div className="text-center">
      <Icon className={cn('mx-auto size-5 text-muted-foreground', iconClass)} strokeWidth={1.8} />
      <div className="mt-1 text-lg font-bold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  )
}

function EloDelta({ delta }: { delta: number }) {
  if (delta === 0) return null
  return (
    <span title="So với 7 ngày trước" className={delta > 0 ? 'text-green-400' : 'text-red-400'}>
      {delta > 0 ? `▲+${delta}` : `▼${delta}`}
    </span>
  )
}

/** Results of the games played against the AI. */
export function StatsCard() {
  const games = useGameHistory((s) => s.games)
  const s = useMemo(() => computeGameStats(games), [games])
  const empty = s.played === 0

  return (
    <SectionCard title="Thống kê của bạn" icon={BarChart3} size="sm">
      <div className="grid grid-cols-2 divide-x rounded-lg bg-panel-2 py-2.5">
        <div className="text-center">
          <div className="text-2xl font-bold">{empty ? '—' : numberFormat.format(s.elo)}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            Elo ước tính <EloDelta delta={s.eloDelta} />
          </div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">{empty ? '—' : `${s.winRate}%`}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">Tỷ lệ thắng</div>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-4 divide-x">
        <MiniStat icon={Swords} value={s.played} label="Ván đã chơi" />
        <MiniStat icon={Trophy} value={s.wins} label="Thắng" iconClass="text-gold" />
        <MiniStat icon={Handshake} value={s.draws} label="Hòa" />
        <MiniStat icon={ThumbsDown} value={s.losses} label="Thua" />
      </div>
      {empty && <p className="mt-2 text-center text-xs text-muted-foreground">Chơi ván đầu tiên với AI để xem thống kê.</p>}
    </SectionCard>
  )
}

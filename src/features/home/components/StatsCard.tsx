import { BarChart3, Handshake, Swords, ThumbsDown, Trophy, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'
import { detailedStats, useGameRecords, usePlayerElo } from '@/features/game'
import { SectionCard } from '@/components/common/SectionCard'

const numberFormat = new Intl.NumberFormat('vi-VN')

function MiniStat({ icon: Icon, value, label, iconClass }: { icon: LucideIcon; value: number; label: string; iconClass?: string }) {
  return (
    <div className="min-w-0 text-center">
      <Icon className={cn('mx-auto size-5 text-muted-foreground', iconClass)} strokeWidth={1.8} />
      <div className="mt-1 text-lg font-bold">{numberFormat.format(value)}</div>
      <div className="truncate text-xs text-muted-foreground">{label}</div>
    </div>
  )
}

export function StatsCard() {
  const records = useGameRecords((s) => s.records)
  const s = detailedStats(records)
  const elo = usePlayerElo()

  return (
    <SectionCard title="Thống kê của bạn" icon={BarChart3} size="sm">
      <Link to={ROUTES.STATISTICS} className="block rounded-lg transition-colors hover:bg-foreground/5">
        <div className="grid grid-cols-2 divide-x rounded-lg bg-panel-2 py-2.5">
          <div className="text-center">
            <div className="text-2xl font-bold">{elo}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">Elo</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{s.winRate === null ? '–' : `${s.winRate}%`}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">Tỷ lệ thắng</div>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-4 divide-x">
          <MiniStat icon={Trophy} value={s.wins} label="Thắng" iconClass="text-gold" />
          <MiniStat icon={Handshake} value={s.draws} label="Hòa" />
          <MiniStat icon={ThumbsDown} value={s.losses} label="Thua" />
          <MiniStat icon={Swords} value={s.played} label="Ván đã chơi" />
        </div>
      </Link>
    </SectionCard>
  )
}

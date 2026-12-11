import { BarChart3, Swords, ThumbsDown, Trophy, type LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'
import { USER_STATS } from '../data/mock'
import { SectionCard } from '@/components/common/SectionCard'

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

export function StatsCard() {
  const s = USER_STATS

  return (
    <SectionCard title="Thống kê của bạn" icon={BarChart3} size="sm">
      <div className="grid grid-cols-2 divide-x rounded-lg bg-panel-2 py-2.5">
        <div className="text-center">
          <div className="text-2xl font-bold">{numberFormat.format(s.elo)}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            Elo ước tính{' '}
            <span className={s.eloDelta >= 0 ? 'text-green-400' : 'text-red-400'}>
              {s.eloDelta >= 0 ? '▲+' : '▼'}
              {s.eloDelta}
            </span>
          </div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">{s.winRate}%</div>
          <div className="mt-0.5 text-xs text-muted-foreground">Tỷ lệ thắng</div>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-3 divide-x">
        <MiniStat icon={Swords} value={s.played} label="Ván đã chơi" />
        <MiniStat icon={Trophy} value={s.wins} label="Thắng" iconClass="text-gold" />
        <MiniStat icon={ThumbsDown} value={s.losses} label="Thua" />
      </div>
    </SectionCard>
  )
}

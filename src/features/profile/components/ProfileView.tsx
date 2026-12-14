import {
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Crown,
  Flame,
  History,
  ShieldCheck,
  Target,
  Trophy,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { ROUTES, type RoutePath } from '@/constants/routes'
import { summarizeRecords, useGameRecords, usePlayerElo } from '@/features/game'
import { cn } from '@/utils/cn'
import { useProfile } from '../store/useProfile'

const ROW = 'flex w-full items-center gap-4 px-4 py-4 text-left transition-colors'

const MENU: { title: string; icon: LucideIcon; path?: RoutePath }[] = [
  { title: 'Tài khoản', icon: User, path: ROUTES.PROFILE_ACCOUNT },
  { title: 'Thống kê chi tiết', icon: ChartNoAxesColumnIncreasing, path: ROUTES.STATISTICS },
  { title: 'Lịch sử ván đấu', icon: History, path: ROUTES.HISTORY },
  { title: 'Thành tích', icon: Trophy },
  { title: 'Bạn bè', icon: Users },
]

function StatCard({ icon: Icon, iconClass, value, label }: { icon: LucideIcon; iconClass: string; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border bg-card px-2 py-3 text-center">
      <Icon className={cn('size-7', iconClass)} strokeWidth={2} />
      <span className="text-xl font-bold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}

/** Player card (avatar, nickname, Elo), game stats against the AI and links to related pages. */
export function ProfileView() {
  const nickname = useProfile((s) => s.nickname)
  const records = useGameRecords((s) => s.records)
  const { played, winRate, winStreak } = useMemo(() => summarizeRecords(records), [records])
  const elo = usePlayerElo()

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 pt-2">
        <div className="grid size-28 place-items-center rounded-full border-4 border-gold bg-gradient-to-b from-[#2a2f3d] to-[#151925] shadow-lg shadow-gold/20">
          <Crown className="size-14 fill-gold text-gold" strokeWidth={1.5} />
        </div>
        <h2 className="text-2xl font-bold">{nickname}</h2>
        <span className="flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/10 px-3 py-1 text-sm font-semibold">
          <ShieldCheck className="size-4 text-gold" />
          Elo <span className="text-gold">{elo}</span>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard icon={Trophy} iconClass="text-gold" value={String(played)} label="Ván đã chơi" />
        <StatCard icon={Target} iconClass="text-red-400" value={winRate === null ? '–' : `${winRate}%`} label="Tỷ lệ thắng" />
        <StatCard icon={Flame} iconClass="fill-orange-400/40 text-orange-400" value={String(winStreak)} label="Chuỗi thắng" />
      </div>

      <nav className="divide-y overflow-hidden rounded-2xl border bg-card">
        {MENU.map(({ title, icon: Icon, path }) => {
          const content = (
            <>
              <Icon className="size-6 shrink-0 text-foreground/90" strokeWidth={1.8} />
              <span className="flex-1 font-semibold">{title}</span>
              {!path && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Sắp có</span>}
              <ChevronRight className="size-5 shrink-0 text-foreground/80" strokeWidth={2.2} />
            </>
          )
          return path ? (
            <Link key={title} to={path} className={cn(ROW, 'hover:bg-foreground/5 active:bg-foreground/10')}>
              {content}
            </Link>
          ) : (
            <div key={title} className={cn(ROW, 'opacity-55')} aria-disabled>
              {content}
            </div>
          )
        })}
      </nav>
    </div>
  )
}

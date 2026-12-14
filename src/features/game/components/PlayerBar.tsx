import { Bot, Clock, User } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/utils/cn'
import { formatClock } from '../utils/format'

type PlayerBarProps = {
  name: string
  /** Omitted for players without a rating (a friend over Bluetooth). */
  elo?: number
  isAi?: boolean
  badge?: { label: string; className: string }
  online?: boolean
  thinking?: boolean
  clockMs: number
  active: boolean
}

/** Slim one-line player row (44px) shown directly above/below the board. */
export function PlayerBar({ name, elo, isAi, badge, online, thinking, clockMs, active }: PlayerBarProps) {
  const lowTime = clockMs < 30_000

  return (
    <div className="flex h-11 items-center gap-2.5">
      <Avatar className="size-9 rounded-md">
        <AvatarFallback className={cn('rounded-md', isAi ? 'bg-slate-600/60' : 'bg-gray-600 text-white')}>
          {isAi ? <Bot className="size-5 text-sky-200" /> : <User className="size-5 fill-current" />}
        </AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="truncate text-sm font-semibold">{name}</span>
        {elo !== undefined && <span className="shrink-0 text-sm text-muted-foreground">({elo})</span>}
        {badge && <Badge className={cn('shrink-0 rounded-md px-1.5 py-0 text-[11px] text-white', badge.className)}>{badge.label}</Badge>}
        {online && <span className="size-2 shrink-0 rounded-full bg-green-500" aria-label="Đang trực tuyến" />}
        {thinking && <span className="truncate animate-pulse text-sm text-gold">Đang suy nghĩ…</span>}
      </div>

      <div
        className={cn(
          'flex h-9 items-center justify-end gap-1.5 rounded-lg border px-3 text-lg font-semibold tabular-nums transition-[background-color,border-color,color]',
          // Dark pill for both players; the side to move gets a gold outline (red when time is short).
          // Only the active pill reserves room for the clock icon; the waiting one hugs the time.
          'border-foreground/15 bg-card text-foreground/85',
          active && 'min-w-[88px] border-gold/80 bg-gold/10 text-foreground',
          active && lowTime && 'border-red-500 bg-red-500/15 text-red-400',
        )}
      >
        {active && <Clock className={cn('size-4', lowTime ? 'text-red-400' : 'text-gold')} />}
        {formatClock(clockMs)}
      </div>
    </div>
  )
}

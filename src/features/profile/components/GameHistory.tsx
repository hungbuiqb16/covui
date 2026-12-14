import { History, Swords } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { DIFFICULTIES, formatEloChange, GAME_OVER_TEXT, LINK_LABEL, useGameRecords, type GameRecord } from '@/features/game'
import { cn } from '@/utils/cn'
import { OUTCOME_STYLE } from '../utils/outcome'

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function opponentLabel(r: GameRecord) {
  return r.opponent === 'bluetooth' ? `Bạn bè (${LINK_LABEL[r.link ?? 'bluetooth']})` : `Máy · ${DIFFICULTIES[r.difficulty].label}`
}

function HistoryRow({ record }: { record: GameRecord }) {
  const o = OUTCOME_STYLE[record.outcome]
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <span className={cn('grid h-7 w-12 shrink-0 place-items-center rounded-md text-xs font-bold', o.className)}>{o.label}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{opponentLabel(record)}</div>
        <div className="truncate text-xs text-muted-foreground">
          {GAME_OVER_TEXT[record.reason]} · {Math.ceil(record.plies / 2)} nước
        </div>
        {record.elo && (
          <div
            className={cn(
              'text-xs font-semibold tabular-nums',
              record.elo.after > record.elo.before ? 'text-green-500' : record.elo.after < record.elo.before ? 'text-red-500' : 'text-muted-foreground',
            )}
          >
            Elo {record.elo.after} ({formatEloChange(record.elo.after - record.elo.before)})
          </div>
        )}
      </div>
      <time className="shrink-0 text-right text-[11px] text-muted-foreground tabular-nums" dateTime={new Date(record.at).toISOString()}>
        {dateFormat.format(record.at)}
      </time>
    </li>
  )
}

/** Finished games, newest first. */
export function GameHistory() {
  const records = useGameRecords((s) => s.records)

  if (!records.length) {
    return (
      <Card className="items-center gap-3 rounded-xl px-4 py-10 text-center shadow-none">
        <History className="size-10 text-muted-foreground" strokeWidth={1.5} />
        <div className="text-sm text-muted-foreground">Chưa có ván đấu nào. Các ván đã kết thúc sẽ hiện ở đây.</div>
        <Button asChild className="gap-1.5">
          <Link to={ROUTES.PLAY}>
            <Swords /> Chơi ngay
          </Link>
        </Button>
      </Card>
    )
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-xl p-0 shadow-none">
      <div className="border-b px-3 py-2 text-xs text-muted-foreground">{records.length} ván đã chơi</div>
      <ul className="divide-y">
        {[...records].reverse().map((r) => (
          <HistoryRow key={`${r.at}-${r.plies}`} record={r} />
        ))}
      </ul>
    </Card>
  )
}

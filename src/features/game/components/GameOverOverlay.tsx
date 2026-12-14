import { BarChart3, Flag, Handshake, History, LogOut, RotateCcw, Trophy } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { ANALYZE_LAST_GAME_PARAM, ROUTES } from '@/constants/routes'
import { GAME_OVER_TEXT } from '../constants'
import { formatEloChange } from '../utils/elo'
import { useGameStore } from '../store/useGameStore'

/** Title and icon for each result: a trophy for a win, a white flag for a loss, a handshake for a draw. */
const OUTCOME = {
  win: { title: 'Bạn thắng!', icon: Trophy, iconClass: 'text-gold' },
  loss: { title: 'Bạn thua', icon: Flag, iconClass: 'fill-white text-slate-400 dark:text-slate-300' },
  draw: { title: 'Hòa', icon: Handshake, iconClass: 'text-sky-400' },
}

export function GameOverOverlay() {
  const navigate = useNavigate()
  const result = useGameStore((s) => s.result)
  const playerColor = useGameStore((s) => s.playerColor)
  const reviewing = useGameStore((s) => s.reviewing)
  const hasMoves = useGameStore((s) => s.history.length > 0)
  const newGame = useGameStore((s) => s.newGame)
  const reviewPly = useGameStore((s) => s.reviewPly)
  const vsPerson = useGameStore((s) => s.opponent === 'bluetooth')
  const connected = useGameStore((s) => s.remoteConnected)
  const rematch = useGameStore((s) => s.rematch)
  const requestRematch = useGameStore((s) => s.requestRematch)

  if (!result || reviewing) return null

  const outcome = result.winner === null ? 'draw' : result.winner === playerColor ? 'win' : 'loss'
  const { title, icon: Icon, iconClass } = OUTCOME[outcome]

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/55 backdrop-blur-[2px]">
      {/* Fits small boards: narrower padding and buttons that wrap. */}
      <div className="mx-3 flex max-w-[calc(100%-1.5rem)] flex-col items-center gap-3 rounded-2xl border bg-card px-5 py-5 text-center shadow-2xl sm:px-10 sm:py-6">
        <Icon className={`size-8 sm:size-10 ${iconClass}`} />
        <div className="text-2xl font-bold sm:text-3xl">{title}</div>
        <div className="text-muted-foreground">{GAME_OVER_TEXT[result.reason]}</div>
        {result.elo && (
          <div className="flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-3 py-1 text-sm font-semibold">
            Elo <span className="text-gold tabular-nums">{result.elo.after}</span>
            <span
              className={cn(
                'tabular-nums',
                result.elo.after > result.elo.before ? 'text-green-500' : result.elo.after < result.elo.before ? 'text-red-500' : 'text-muted-foreground',
              )}
            >
              ({formatEloChange(result.elo.after - result.elo.before)})
            </span>
          </div>
        )}
        {vsPerson && (
          <div className="text-sm font-medium text-gold">
            {!connected
              ? result.reason === 'abandoned'
                ? null
                : 'Đối thủ đã rời phòng'
              : rematch.peer && !rematch.me
                ? 'Đối thủ muốn chơi lại!'
                : rematch.me
                  ? 'Đang chờ đối thủ đồng ý…'
                  : null}
          </div>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {hasMoves && (
            <Button variant="outline" onClick={() => reviewPly(Number.MAX_SAFE_INTEGER)} className="gap-1.5">
              <History /> Xem lại ván
            </Button>
          )}
          {hasMoves && (
            <Button
              variant="outline"
              onClick={() => navigate(`${ROUTES.ANALYSIS}?${ANALYZE_LAST_GAME_PARAM}`)}
              title="Mở ván này trên bàn phân tích"
              className="gap-1.5"
            >
              <BarChart3 /> Phân tích
            </Button>
          )}
          {vsPerson && connected ? (
            <>
              <Button variant="outline" onClick={newGame} className="gap-1.5">
                <LogOut /> Rời phòng
              </Button>
              <Button onClick={requestRematch} disabled={rematch.me} className="gap-1.5 font-semibold">
                <RotateCcw /> {rematch.peer && !rematch.me ? 'Đồng ý chơi lại' : 'Chơi lại'}
              </Button>
            </>
          ) : (
            <Button onClick={newGame} className="font-semibold">
              Ván mới
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

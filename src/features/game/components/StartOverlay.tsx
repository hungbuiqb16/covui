import { Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DIFFICULTIES } from '../constants'
import { useGameStore } from '../store/useGameStore'

const COLOR_LABEL = { w: 'Trắng', b: 'Đen', random: 'Ngẫu nhiên' } as const

/** Pre-game overlay: summarises the chosen settings and starts the game. */
export function StartOverlay() {
  const phase = useGameStore((s) => s.phase)
  const difficulty = useGameStore((s) => DIFFICULTIES[s.difficulty])
  const colorPreference = useGameStore((s) => s.colorPreference)
  const start = useGameStore((s) => s.start)

  if (phase !== 'idle') return null

  return (
    <div className="absolute inset-0 grid place-items-center bg-black/45 backdrop-blur-[1px]">
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card/95 px-6 py-5 text-center shadow-2xl">
        <div>
          <div className="text-xl font-bold">Sẵn sàng chưa?</div>
          <div className="mt-1 text-sm text-muted-foreground">
            Stockfish · {difficulty.label} (~{difficulty.elo}) · Bạn cầm {COLOR_LABEL[colorPreference]}
          </div>
        </div>
        <Button
          onClick={start}
          autoFocus
          className="h-11 gap-2 rounded-lg bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] px-8 text-base font-semibold text-[#1b1203] shadow-lg shadow-gold/20 hover:brightness-110 [&_svg]:size-5!"
        >
          <Play /> Bắt đầu ván đấu
        </Button>
        <p className="text-xs text-muted-foreground">
          Chọn độ khó và màu quân ở bảng <span className="xl:hidden">bên dưới</span>
          <span className="hidden xl:inline">bên cạnh</span> trước khi bắt đầu.
        </p>
      </div>
    </div>
  )
}

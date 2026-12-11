import { ChessPawn, Crown, Lock, Shuffle, type LucideIcon } from 'lucide-react'
import { SectionCard } from '@/components/common/SectionCard'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/utils/cn'
import { DIFFICULTIES } from '../constants'
import { useGameStore } from '../store/useGameStore'
import type { ColorPreference, DifficultyId } from '../types'
import { BoardAppearanceDialog } from './BoardAppearanceDialog'
import { OPTION_ACTIVE, OPTION_IDLE } from './option-styles'
import { SignalBars } from './SignalBars'

const COLOR_OPTIONS: { value: ColorPreference; label: string; icon: LucideIcon; iconClass?: string }[] = [
  { value: 'w', label: 'Trắng', icon: ChessPawn, iconClass: 'fill-current' },
  { value: 'b', label: 'Đen', icon: ChessPawn },
  { value: 'random', label: 'Ngẫu nhiên', icon: Shuffle },
]

function DifficultyIcon() {
  return <SignalBars level={4} className="text-gold" />
}

export function GameSettingsCard() {
  const difficulty = useGameStore((s) => s.difficulty)
  const colorPreference = useGameStore((s) => s.colorPreference)
  const setDifficulty = useGameStore((s) => s.setDifficulty)
  const setColorPreference = useGameStore((s) => s.setColorPreference)
  // Difficulty and side can't change mid-game; Restart to change them.
  const locked = useGameStore((s) => s.phase === 'playing')

  return (
    <SectionCard title="Độ khó AI" icon={DifficultyIcon} size="sm" className="p-3">
      <Select value={difficulty} disabled={locked} onValueChange={(v) => setDifficulty(v as DifficultyId)}>
        <SelectTrigger className="h-8! w-full rounded-md px-3 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.values(DIFFICULTIES).map((d) => (
            <SelectItem key={d.id} value={d.id} className="py-1.5 text-sm">
              <SignalBars level={d.level} className="mr-2 text-purple-400" />
              {d.label} (~{d.elo} Elo)
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="mt-1 flex items-center gap-2 px-1">
        <Crown className="size-4 fill-gold text-gold" />
        <span className="text-sm font-semibold">Màu quân</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Màu quân">
        {COLOR_OPTIONS.map(({ value, label, icon: Icon, iconClass }) => {
          const active = colorPreference === value
          return (
            <Button
              key={value}
              role="radio"
              aria-checked={active}
              variant="outline"
              disabled={locked}
              onClick={() => setColorPreference(value)}
              className={cn(
                'h-8 gap-1.5 rounded-md px-2 text-xs [&_svg]:size-3.5!',
                active ? OPTION_ACTIVE : OPTION_IDLE,
              )}
            >
              <Icon className={iconClass} />
              {label}
            </Button>
          )
        })}
      </div>
      {locked && (
        <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
          <Lock className="size-3" /> Đã khoá trong lúc chơi. Nhấn Ván mới để thay đổi.
        </p>
      )}
      <div className="mt-1">
        <BoardAppearanceDialog />
      </div>
    </SectionCard>
  )
}

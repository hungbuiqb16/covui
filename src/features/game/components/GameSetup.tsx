import {
  Bluetooth,
  ChessPawn,
  Clock,
  Cpu,
  Crown,
  Flame,
  Gamepad2,
  Hourglass,
  LogIn,
  Minus,
  Network,
  Play,
  Plus,
  Search,
  Shuffle,
  Star,
  Timer,
  Users,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ComponentType, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import heroBanner from '@/assets/images/hero-banner.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/utils/cn'
import { CUSTOM_INCREMENT, CUSTOM_MINUTES, DIFFICULTIES, DIFFICULTY_LIST, formatTimeControl, TIME_CONTROL_PRESETS } from '../constants'
import { usePlayerElo } from '../store/useGameRecords'
import { useGameStore } from '../store/useGameStore'
import type { ColorPreference, DifficultyId, FriendLink, Opponent, TimeControl } from '../types'
import { SignalBars } from './SignalBars'

const TILE = 'relative flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2.5 text-center transition-colors'
const TILE_ON = 'border-gold bg-gradient-to-b from-gold/30 to-gold/10'
const TILE_OFF = 'bg-card hover:bg-foreground/5'
const GOLD_BUTTON = 'bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-bold text-[#1b1203] shadow-lg shadow-gold/20 hover:brightness-110'

const OPPONENTS: { id: Opponent | 'local'; title: string; subtitle: string; icon: LucideIcon; available: boolean }[] = [
  { id: 'ai', title: 'AI', subtitle: '(Stockfish)', icon: Cpu, available: true },
  { id: 'bluetooth', title: 'Bạn bè', subtitle: '(2 máy)', icon: Users, available: true },
  { id: 'local', title: 'Chơi offline', subtitle: '(2 người)', icon: Gamepad2, available: false },
]

const LINKS: { id: FriendLink; title: string; subtitle: string; icon: LucideIcon }[] = [
  { id: 'bluetooth', title: 'Bluetooth', subtitle: 'Ở gần nhau, không cần mạng', icon: Bluetooth },
  { id: 'wifi', title: 'Wi-Fi', subtitle: 'Cùng mạng, nhập địa chỉ IP', icon: Wifi },
]

const PRESET_ICONS: Record<(typeof TIME_CONTROL_PRESETS)[number]['id'], LucideIcon> = {
  blitz: Zap,
  rapid: Flame,
  classical: Hourglass,
}

const COLOR_OPTIONS: { value: ColorPreference; label: string; icon: LucideIcon; iconClass?: string }[] = [
  { value: 'w', label: 'Trắng', icon: ChessPawn, iconClass: 'fill-current' },
  { value: 'b', label: 'Đen', icon: ChessPawn },
  { value: 'random', label: 'Ngẫu nhiên', icon: Shuffle },
]

function Section({
  icon: Icon,
  iconClass,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string }>
  iconClass?: string
  title: string
  children: ReactNode
}) {
  return (
    <section className="space-y-2.5">
      <h2 className="flex items-center gap-2 font-bold">
        <Icon className={cn('size-5 text-gold', iconClass)} />
        {title}
      </h2>
      {children}
    </section>
  )
}

function CustomTimeDialog({
  open,
  onOpenChange,
  initial,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: TimeControl
  onSave: (tc: TimeControl) => void
}) {
  const [minutes, setMinutes] = useState(String(initial.minutes))
  const [increment, setIncrement] = useState(String(initial.increment))
  const m = Number(minutes)
  const i = Number(increment)
  const valid =
    minutes !== '' &&
    increment !== '' &&
    Number.isInteger(m) &&
    m >= CUSTOM_MINUTES.min &&
    m <= CUSTOM_MINUTES.max &&
    Number.isInteger(i) &&
    i >= CUSTOM_INCREMENT.min &&
    i <= CUSTOM_INCREMENT.max

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    onSave({ minutes: m, increment: i })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Thời gian tùy chỉnh</DialogTitle>
          <DialogDescription>Thời gian mỗi bên và số giây cộng thêm sau mỗi nước đi.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="custom-minutes">Phút mỗi bên</Label>
              <Input
                id="custom-minutes"
                type="number"
                inputMode="numeric"
                min={CUSTOM_MINUTES.min}
                max={CUSTOM_MINUTES.max}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="h-11 text-base"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="custom-increment">Giây cộng thêm</Label>
              <Input
                id="custom-increment"
                type="number"
                inputMode="numeric"
                min={CUSTOM_INCREMENT.min}
                max={CUSTOM_INCREMENT.max}
                value={increment}
                onChange={(e) => setIncrement(e.target.value)}
                className="h-11 text-base"
              />
            </div>
          </div>
          {!valid && (
            <p className="text-sm text-destructive">
              Phút từ {CUSTOM_MINUTES.min}–{CUSTOM_MINUTES.max}, giây cộng thêm từ {CUSTOM_INCREMENT.min}–{CUSTOM_INCREMENT.max}.
            </p>
          )}
          <Button type="submit" disabled={!valid} className={cn('h-11 w-full rounded-full text-base', GOLD_BUTTON)}>
            Xác nhận
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const STEP_BUTTON =
  'grid size-9 shrink-0 place-items-center rounded-full border bg-background transition-colors hover:bg-foreground/5 active:bg-foreground/10 disabled:opacity-35'

/** How the AI level compares with the player's Elo. */
function matchup(aiElo: number, playerElo: number) {
  const diff = aiElo - playerElo
  if (diff <= -250) return { label: 'Dễ hơn bạn', className: 'bg-green-600/15 text-green-600 dark:text-green-400' }
  if (diff >= 250) return { label: 'Mạnh hơn bạn', className: 'bg-red-600/15 text-red-600 dark:text-red-400' }
  return { label: 'Vừa sức', className: 'bg-gold/15 text-gold' }
}

/** AI level on a slider (weakest to strongest), with − / + for one step at a time. */
function DifficultySlider({ value, onChange }: { value: DifficultyId; onChange: (id: DifficultyId) => void }) {
  const d = DIFFICULTIES[value]
  const playerElo = usePlayerElo()
  const fit = matchup(d.elo, playerElo)
  const last = DIFFICULTY_LIST.length
  const go = (level: number) => onChange(DIFFICULTY_LIST[Math.min(last, Math.max(1, level)) - 1].id)

  return (
    <div className="rounded-xl border bg-card px-4 pt-3 pb-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-lg font-bold">{d.label}</div>
          <div className="text-xs text-muted-foreground tabular-nums">
            Cấp {d.level}/{last} · khoảng {d.elo} Elo
          </div>
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', fit.className)}>{fit.label}</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" aria-label="Giảm độ khó" disabled={d.level === 1} onClick={() => go(d.level - 1)} className={STEP_BUTTON}>
          <Minus className="size-4" />
        </button>
        <Slider
          min={1}
          max={last}
          step={1}
          value={[d.level]}
          onValueChange={([level]) => go(level)}
          aria-label="Độ khó AI"
          aria-valuetext={`${d.label}, khoảng ${d.elo} Elo`}
        />
        <button type="button" aria-label="Tăng độ khó" disabled={d.level === last} onClick={() => go(d.level + 1)} className={STEP_BUTTON}>
          <Plus className="size-4" />
        </button>
      </div>
      <div className="mt-1 flex justify-between px-12 text-[11px] text-muted-foreground">
        <span>{DIFFICULTY_LIST[0].elo}</span>
        <span>Elo của bạn: {playerElo}</span>
        <span>{DIFFICULTY_LIST[last - 1].elo}</span>
      </div>
    </div>
  )
}

/** Pre-game screen of the Play page: opponent, AI strength, time control and side, then Start. */
export function GameSetup() {
  const difficulty = useGameStore((s) => s.difficulty)
  const colorPreference = useGameStore((s) => s.colorPreference)
  const timeControl = useGameStore((s) => s.timeControl)
  const opponent = useGameStore((s) => s.opponent)
  const link = useGameStore((s) => s.link)
  const { setDifficulty, setColorPreference, setTimeControl, setOpponent, setLink, start } = useGameStore.getState()
  const vsFriend = opponent === 'bluetooth'
  const [customOpen, setCustomOpen] = useState(false)

  const preset = TIME_CONTROL_PRESETS.find((p) => p.minutes === timeControl.minutes && p.increment === timeControl.increment)

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="px-4 pt-3">
        <PageHeader title="Chơi cờ" />
      </div>
      <div className="relative mx-4 mt-2 h-28 overflow-hidden rounded-2xl">
        <img src={heroBanner} alt="" aria-hidden className="absolute inset-0 size-full object-cover object-[75%_40%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="space-y-5 px-4 pt-4 pb-2">
        <Section icon={Star} iconClass="fill-gold" title="Đối thủ">
          <div className="grid grid-cols-3 gap-2.5">
            {OPPONENTS.map(({ id, title, subtitle, icon: Icon, available }) => {
              const active = id === opponent
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!available}
                  aria-pressed={active}
                  onClick={() => id !== 'local' && setOpponent(id)}
                  className={cn(TILE, 'min-h-24', active ? TILE_ON : cn(TILE_OFF, !available && 'opacity-55'))}
                >
                  {!available && (
                    <span className="absolute -top-2 right-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      Sắp có
                    </span>
                  )}
                  <Icon className={cn('size-7', active && 'text-gold')} strokeWidth={1.8} />
                  <span className="text-sm font-bold">{title}</span>
                  <span className="text-xs text-muted-foreground">{subtitle}</span>
                </button>
              )
            })}
          </div>
        </Section>

        {vsFriend && (
          <Section icon={Network} title="Kết nối">
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Kết nối">
              {LINKS.map(({ id, title, subtitle, icon: Icon }) => {
                const active = id === link
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setLink(id)}
                    className={cn(TILE, 'min-h-20 px-2', active ? TILE_ON : TILE_OFF)}
                  >
                    <Icon className={cn('size-6', active ? 'text-gold' : 'text-foreground/80')} strokeWidth={1.8} />
                    <span className="text-sm font-bold">{title}</span>
                    <span className="text-[11px] leading-tight text-muted-foreground min-[360px]:text-xs">{subtitle}</span>
                  </button>
                )
              })}
            </div>
          </Section>
        )}

        {!vsFriend && (
          <Section icon={({ className }) => <SignalBars level={4} className={className} />} title="Độ khó AI">
            <DifficultySlider value={difficulty} onChange={setDifficulty} />
          </Section>
        )}

        <Section icon={Timer} title="Thời gian">
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Thời gian">
            {TIME_CONTROL_PRESETS.map((p) => {
              const Icon = PRESET_ICONS[p.id]
              const active = preset?.id === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTimeControl({ minutes: p.minutes, increment: p.increment })}
                  className={cn(TILE, active ? TILE_ON : TILE_OFF)}
                >
                  <Icon className={cn('size-6', active ? 'fill-gold/40 text-gold' : 'text-foreground/80')} strokeWidth={1.8} />
                  <span className="text-xs font-bold whitespace-nowrap min-[360px]:text-[13px]">{p.label}</span>
                  <span className="text-xs text-muted-foreground">{formatTimeControl(p)}</span>
                </button>
              )
            })}
            <button
              type="button"
              role="radio"
              aria-checked={!preset}
              onClick={() => setCustomOpen(true)}
              className={cn(TILE, !preset ? TILE_ON : TILE_OFF)}
            >
              <Clock className={cn('size-6', !preset ? 'text-gold' : 'text-foreground/80')} strokeWidth={1.8} />
              <span className="text-xs font-bold whitespace-nowrap min-[360px]:text-[13px]">Tùy chỉnh</span>
              <span className="text-xs text-muted-foreground">{preset ? '-' : formatTimeControl(timeControl)}</span>
            </button>
          </div>
        </Section>

        <Section icon={Crown} iconClass="fill-gold" title="Màu quân">
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Màu quân">
            {COLOR_OPTIONS.map(({ value, label, icon: Icon, iconClass }) => {
              const active = colorPreference === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setColorPreference(value)}
                  className={cn(
                    'flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors min-[360px]:gap-2 min-[360px]:text-sm',
                    active ? TILE_ON : TILE_OFF,
                  )}
                >
                  <Icon className={cn('size-4', iconClass)} />
                  {label}
                </button>
              )
            })}
          </div>
        </Section>

        {vsFriend && (
          <p className="flex gap-2.5 rounded-xl bg-sky-500/10 px-3.5 py-3 text-sm text-foreground/85">
            {link === 'wifi' ? (
              <Wifi className="mt-0.5 size-4 shrink-0 text-sky-500" />
            ) : (
              <Bluetooth className="mt-0.5 size-4 shrink-0 text-sky-500" />
            )}
            <span>
              {link === 'wifi' ? (
                <>
                  Hai máy dùng chung một mạng Wi-Fi, hoặc một máy bật điểm phát sóng cho máy kia. Người <b>tạo phòng</b> chọn thời gian
                  và màu quân, rồi đọc địa chỉ phòng cho người kia nhập ở <b>Vào phòng</b>.
                </>
              ) : (
                <>
                  Hai máy ở gần nhau, không cần Internet. Người <b>tạo phòng</b> chọn thời gian và màu quân; người kia <b>tìm phòng</b> để
                  vào.
                </>
              )}
            </span>
          </p>
        )}
      </div>

      {/* Stays in reach above the tab bar while the options scroll. */}
      <div className="sticky bottom-(--app-footer-h) bg-gradient-to-t from-background from-70% to-transparent px-4 pt-4 pb-4">
        {vsFriend ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Button asChild variant="outline" className="h-14 gap-2 rounded-full bg-card text-base font-bold [&_svg]:size-5!">
              <Link to={`${ROUTES.PLAY_FRIEND}?mode=join&via=${link}`}>
                {link === 'wifi' ? <LogIn /> : <Search />} {link === 'wifi' ? 'Vào phòng' : 'Tìm phòng'}
              </Link>
            </Button>
            <Button asChild className={cn('h-14 gap-2 rounded-full text-base [&_svg]:size-5!', GOLD_BUTTON)}>
              <Link to={`${ROUTES.PLAY_FRIEND}?mode=host&via=${link}`}>
                {link === 'wifi' ? <Wifi /> : <Bluetooth />} Tạo phòng
              </Link>
            </Button>
          </div>
        ) : (
          <Button onClick={start} className={cn('h-14 w-full gap-2.5 rounded-full text-lg [&_svg]:size-5!', GOLD_BUTTON)}>
            <Play className="fill-current" /> Bắt đầu chơi
          </Button>
        )}
      </div>

      {/* Remounted on open so it starts from the current values. */}
      {customOpen && <CustomTimeDialog open onOpenChange={setCustomOpen} initial={timeControl} onSave={setTimeControl} />}
    </div>
  )
}

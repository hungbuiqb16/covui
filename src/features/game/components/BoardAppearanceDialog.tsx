import { Check, Palette } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/utils/cn'
import { PIECE_SETS } from '../appearance/pieces'
import { BOARD_THEME_MAP, BOARD_THEMES } from '../appearance/themes'
import { useBoardAppearance, type CoordinatesMode } from '../appearance/useBoardAppearance'
import { OPTION_ACTIVE_ON } from './option-styles'
import { PieceIcon } from './PieceIcon'

type OptionTileProps = {
  active: boolean
  label: string
  onClick: () => void
  /** Width of the preview (the check badge sits on its corner). */
  previewClassName: string
  children: ReactNode
}

function OptionTile({ active, label, onClick, previewClassName, children }: OptionTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'group relative flex min-w-0 flex-col items-center gap-1.5 rounded-xl border-2 p-2 text-sm transition-colors',
        // The selected tile is marked by the check badge only (no frame).
        active ? 'border-transparent' : 'border-transparent hover:border-border hover:bg-foreground/5',
      )}
    >
      <span className={cn('relative w-full', previewClassName)}>
        {children}
        {active && (
          <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-gold text-primary-foreground shadow">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
      </span>
      <span className={cn('max-w-full text-center leading-tight break-words', active ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{label}</span>
    </button>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

const COORDINATE_OPTIONS: { value: CoordinatesMode; label: string }[] = [
  { value: 'inside', label: 'Bên trong' },
  { value: 'outside', label: 'Bên ngoài' },
  { value: 'none', label: 'Ẩn' },
]

export function BoardAppearanceDialog() {
  const { boardTheme, pieceSet, coordinates, showLegalMoves, highlightLastMove, sound, set } = useBoardAppearance()
  const theme = BOARD_THEME_MAP[boardTheme]

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-8 w-full gap-1.5 rounded-md bg-transparent text-xs dark:bg-transparent">
          <Palette className="size-3.5 text-gold" /> Giao diện bàn cờ
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Giao diện bàn cờ</DialogTitle>
          <DialogDescription>Thay đổi được áp dụng ngay và được lưu cho lần sau.</DialogDescription>
        </DialogHeader>

        <Section title="Màu bàn cờ">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BOARD_THEMES.map((t) => (
              <OptionTile key={t.id} label={t.label} active={t.id === boardTheme} onClick={() => set({ boardTheme: t.id })} previewClassName="max-w-16">
                <div className="grid aspect-square w-full grid-cols-2 overflow-hidden rounded-md shadow">
                  {[t.light, t.dark, t.dark, t.light].map((c, i) => (
                    <span key={i} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </OptionTile>
            ))}
          </div>
        </Section>

        <Section title="Bộ quân cờ">
          <div className="grid grid-cols-3 gap-2">
            {PIECE_SETS.map((s) => (
              <OptionTile key={s.id} label={s.label} active={s.id === pieceSet} onClick={() => set({ pieceSet: s.id })} previewClassName="max-w-36">
                {/* Shrinks with the tile on narrow screens (up to 3 × 48px). */}
                <div className="grid w-full grid-cols-3 overflow-hidden rounded-md shadow">
                  {(['n', 'q', 'k'] as const).map((type, i) => (
                    <span key={type} className="grid aspect-square place-items-center" style={{ backgroundColor: i % 2 ? theme.dark : theme.light }}>
                      <PieceIcon set={s.id} type={type} color={i === 1 ? 'b' : 'w'} className="size-[90%]" />
                    </span>
                  ))}
                </div>
              </OptionTile>
            ))}
          </div>
        </Section>

        <Section title="Toạ độ">
          <ToggleGroup
            type="single"
            variant="outline"
            value={coordinates}
            onValueChange={(v) => v && set({ coordinates: v as CoordinatesMode })}
            className="w-full"
          >
            {COORDINATE_OPTIONS.map((o) => (
              <ToggleGroupItem
                key={o.value}
                value={o.value}
                // Every item keeps its left border, overlapping the previous one by 1px; the selected
                // item is raised so its gold border shows on all four sides.
                className={cn(
                  'h-10 flex-1 border-l! border-foreground/15 text-muted-foreground not-first:-ml-px data-[state=on]:z-10',
                  OPTION_ACTIVE_ON,
                )}
              >
                {o.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Section>

        <Section title="Hiển thị">
          <div className="space-y-3 rounded-xl border p-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="show-legal">Hiện các nước đi hợp lệ</Label>
              <Switch id="show-legal" checked={showLegalMoves} onCheckedChange={(v) => set({ showLegalMoves: v })} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="highlight-last">Tô sáng nước vừa đi</Label>
              <Switch id="highlight-last" checked={highlightLastMove} onCheckedChange={(v) => set({ highlightLastMove: v })} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="move-sound">Âm thanh khi đi quân</Label>
              <Switch id="move-sound" checked={sound} onCheckedChange={(v) => set({ sound: v })} />
            </div>
          </div>
        </Section>
      </DialogContent>
    </Dialog>
  )
}

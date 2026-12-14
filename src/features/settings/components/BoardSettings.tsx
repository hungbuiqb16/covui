import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { BOARD_THEME_MAP, BOARD_THEMES, PIECE_SETS, PieceIcon, useBoardAppearance, type CoordinatesMode } from '@/features/game'
import { cn } from '@/utils/cn'
import { Segmented, SettingsGroup, SettingsItem, SwitchRow, ValueRow } from './SettingsControls'
import { SettingsDialog } from './SettingsDialog'

const COORDINATE_OPTIONS: { value: CoordinatesMode; label: string }[] = [
  { value: 'inside', label: 'Trong' },
  { value: 'outside', label: 'Ngoài' },
  { value: 'none', label: 'Ẩn' },
]

/** A choice in a picker: preview with a check badge when selected, name below. */
function OptionTile({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl p-2 text-sm transition-colors hover:bg-foreground/5"
    >
      <span
        className={cn('relative w-full rounded-md ring-2 ring-offset-2 ring-offset-background', active ? 'ring-gold' : 'ring-transparent')}
      >
        {children}
        {active && (
          <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-gold text-primary-foreground shadow">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
      </span>
      <span className={cn('max-w-full text-center leading-tight', active ? 'font-semibold' : 'text-muted-foreground')}>{label}</span>
    </button>
  )
}

/** 2×2 squares in the theme's colors. */
function Swatch({ light, dark, className }: { light: string; dark: string; className?: string }) {
  return (
    <span className={cn('grid aspect-square grid-cols-2 overflow-hidden rounded-[4px] shadow', className)}>
      {[light, dark, dark, light].map((c, i) => (
        <span key={i} style={{ backgroundColor: c }} />
      ))}
    </span>
  )
}

/** Board colors, piece set, coordinates and move hints. Changes apply right away. */
export function BoardSettings() {
  const { boardTheme, pieceSet, coordinates, showLegalMoves, highlightLastMove, set } = useBoardAppearance()
  const theme = BOARD_THEME_MAP[boardTheme]
  const pieces = PIECE_SETS.find((p) => p.id === pieceSet)

  return (
    <div className="space-y-5">
      <SettingsGroup title="Giao diện">
        <SettingsDialog
          title="Màu bàn cờ"
          trigger={
            <ValueRow
              label="Màu bàn cờ"
              value={
                <>
                  <Swatch light={theme.light} dark={theme.dark} className="size-5" />
                  {theme.label}
                </>
              }
            />
          }
        >
          {(close) => (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {BOARD_THEMES.map((t) => (
                <OptionTile
                  key={t.id}
                  label={t.label}
                  active={t.id === boardTheme}
                  onClick={() => {
                    set({ boardTheme: t.id })
                    close()
                  }}
                >
                  <Swatch light={t.light} dark={t.dark} className="w-full" />
                </OptionTile>
              ))}
            </div>
          )}
        </SettingsDialog>

        <SettingsDialog title="Bộ quân cờ" trigger={<ValueRow label="Bộ quân cờ" value={pieces?.label} />}>
          {(close) => (
            <div className="grid grid-cols-3 gap-2">
              {PIECE_SETS.map((s) => (
                <OptionTile
                  key={s.id}
                  label={s.label}
                  active={s.id === pieceSet}
                  onClick={() => {
                    set({ pieceSet: s.id })
                    close()
                  }}
                >
                  <span className="grid w-full grid-cols-3 overflow-hidden rounded-md shadow">
                    {(['n', 'q', 'k'] as const).map((type, i) => (
                      <span
                        key={type}
                        className="grid aspect-square place-items-center"
                        style={{ backgroundColor: i % 2 ? theme.dark : theme.light }}
                      >
                        <PieceIcon set={s.id} type={type} color={i === 1 ? 'b' : 'w'} className="size-[90%]" />
                      </span>
                    ))}
                  </span>
                </OptionTile>
              ))}
            </div>
          )}
        </SettingsDialog>

        <SettingsItem label="Tọa độ">
          <Segmented label="Tọa độ" value={coordinates} options={COORDINATE_OPTIONS} onChange={(v) => set({ coordinates: v })} />
        </SettingsItem>
      </SettingsGroup>

      <SettingsGroup title="Khi chơi">
        <SwitchRow
          id="settings-legal-moves"
          label="Hiển thị nước đi hợp lệ"
          checked={showLegalMoves}
          onCheckedChange={(v) => set({ showLegalMoves: v })}
        />
        <SwitchRow
          id="settings-last-move"
          label="Tô sáng nước vừa đi"
          checked={highlightLastMove}
          onCheckedChange={(v) => set({ highlightLastMove: v })}
        />
      </SettingsGroup>
    </div>
  )
}

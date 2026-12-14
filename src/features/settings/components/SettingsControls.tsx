import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/utils/cn'

/** Building blocks of a settings screen: grouped rows with the control on the right. */

const ROW = 'flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left'

/** A rounded card of rows separated by hairlines, with an optional caption above and note below. */
export function SettingsGroup({ title, note, children }: { title?: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      {title && <h2 className="px-1 text-sm font-semibold text-muted-foreground">{title}</h2>}
      <div className="divide-y overflow-hidden rounded-2xl border bg-card">{children}</div>
      {note && <p className="px-1 text-xs text-muted-foreground">{note}</p>}
    </section>
  )
}

/** Label on the left, any control on the right. */
export function SettingsItem({ label, description, children }: { label: ReactNode; description?: string; children: ReactNode }) {
  return (
    <div className={ROW}>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
      {children}
    </div>
  )
}

type ValueRowProps = Omit<ComponentProps<'button'>, 'value'> & {
  label: string
  value?: ReactNode
  /** Red label, no value (e.g. deleting the account). */
  destructive?: boolean
}

/** Shows the current value; tapping it opens a picker (used as a dialog trigger). */
export function ValueRow({ label, value, destructive, className, ...props }: ValueRowProps) {
  return (
    <button
      type="button"
      className={cn(
        ROW,
        'transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5 focus-visible:outline-none active:bg-foreground/10',
        className,
      )}
      {...props}
    >
      <span className={cn('min-w-0 flex-1 font-semibold', destructive && 'text-destructive')}>{label}</span>
      {value !== undefined && <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gold">{value}</span>}
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" strokeWidth={2.2} />
    </button>
  )
}

/** On / off option; the whole row toggles it. */
export function SwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <label htmlFor={id} className={cn(ROW, 'cursor-pointer')}>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  )
}

export type SegmentOption<T extends string> = { value: T; label: string; icon?: LucideIcon; iconClass?: string }

/**
 * Small side-by-side choices (e.g. light / dark). With icons, the label is only the tooltip and
 * accessible name, and the buttons are square tiles.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: SegmentOption<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div className="flex shrink-0 gap-1.5" role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const active = o.value === value
        const Icon = o.icon
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={Icon ? o.label : undefined}
            title={Icon ? o.label : undefined}
            onClick={() => onChange(o.value)}
            className={cn(
              'grid h-10 place-items-center rounded-lg border-2 text-sm font-semibold transition-colors',
              Icon ? 'w-12' : 'px-3',
              active
                ? 'border-gold bg-gold/15 text-foreground'
                : 'border-transparent bg-foreground/8 text-muted-foreground hover:text-foreground',
            )}
          >
            {Icon ? <Icon className={cn('size-6', active && 'text-gold', o.iconClass)} /> : o.label}
          </button>
        )
      })}
    </div>
  )
}

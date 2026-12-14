import { ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

type SettingsRowProps = {
  to: string
  icon: LucideIcon
  title: string
  description: string
}

/** One entry of the settings menu: gold icon, title, one-line description and a chevron. */
export function SettingsRow({ to, icon: Icon, title, description }: SettingsRowProps) {
  return (
    <Link
      to={to}
      className="flex w-full items-center gap-4 rounded-2xl border bg-card px-4 py-3.5 text-left transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10"
    >
      <Icon className="size-7 shrink-0 text-gold" strokeWidth={1.8} />
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{description}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-foreground/80" strokeWidth={2.2} />
    </Link>
  )
}

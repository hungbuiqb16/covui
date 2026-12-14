import { Settings } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import logo from '@/assets/images/logo.png'
import { ROUTES } from '@/constants/routes'

/**
 * App bar on phones (and the Android app), shown on Home only. Phones have no sidebar: pages are
 * reached through the bottom tab bar. Height = --app-header-h (includes the status bar inset).
 */
export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-20 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      <div className="flex h-14 items-center gap-1 px-4">
        <NavLink to={ROUTES.HOME} className="mr-auto flex items-center gap-2.5">
          <img src={logo} alt="" aria-hidden className="size-9" />
          <span className="text-xl font-bold tracking-tight">Cờ Vua</span>
        </NavLink>
        <Link
          to={ROUTES.SETTINGS}
          aria-label="Cài đặt"
          className="grid size-10 place-items-center rounded-full text-foreground/85 transition-colors hover:bg-foreground/5 active:bg-foreground/10"
        >
          <Settings className="size-6" />
        </Link>
      </div>
    </header>
  )
}

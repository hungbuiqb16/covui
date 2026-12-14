import { GraduationCap, House, Play, Puzzle, User, type LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { ROUTES, type RoutePath } from '@/constants/routes'
import { cn } from '@/utils/cn'

type Tab = {
  title: string
  path: RoutePath
  icon: LucideIcon
  /** Other pages opened from this tab, shown as part of it. */
  also?: RoutePath[]
}

const TABS: Tab[] = [
  { title: 'Trang chủ', path: ROUTES.HOME, icon: House },
  { title: 'Học', path: ROUTES.LEARN, icon: GraduationCap, also: [ROUTES.OPENINGS] },
  { title: 'Chơi', path: ROUTES.PLAY, icon: Play },
  { title: 'Luyện tập', path: ROUTES.PUZZLES, icon: Puzzle },
  // Settings are reached from the profile.
  { title: 'Cá nhân', path: ROUTES.PROFILE, icon: User, also: [ROUTES.STATISTICS, ROUTES.HISTORY] },
]

/**
 * Floating glass tab bar on phones (and the Android app). --app-footer-h reserves its height plus
 * the gap below it and the gesture bar inset.
 */
export function MobileBottomNav() {
  const { pathname } = useLocation()

  return (
    <nav
      className={cn(
        'fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-30 rounded-full md:hidden',
        // Frosted glass: translucent, blurs what scrolls underneath, light rim and soft shadow.
        'border border-white/40 bg-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.18)] backdrop-blur-xl backdrop-saturate-150',
        'dark:border-white/12 dark:bg-[#1c2333]/65 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]',
      )}
    >
      <ul className="grid h-16 grid-cols-5 p-1">
        {TABS.map((tab) => {
          const active = [tab.path, ...(tab.also ?? [])].some(
            (path) => pathname === path || (path !== ROUTES.HOME && pathname.startsWith(`${path}/`)),
          )
          return (
            <li key={tab.path}>
              <NavLink
                to={tab.path}
                className={cn(
                  // No pill behind the tab, selected or pressed: the gold colour marks the current one, a
                  // slight shrink acknowledges the tap.
                  'flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-[color,transform] [-webkit-tap-highlight-color:transparent] active:scale-95 min-[360px]:text-[11px]',
                  active ? 'text-gold-dark dark:text-gold' : 'text-foreground/85',
                )}
              >
                <tab.icon className={cn('size-6', active && 'fill-gold/30')} strokeWidth={active ? 2.2 : 1.9} />
                <span className="max-w-full truncate">{tab.title}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

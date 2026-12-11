import { NavLink } from 'react-router'
import logo from '@/assets/images/logo.png'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { ROUTES } from '@/constants/routes'

/** Only on mobile, where the sidebar is hidden: gives access to the sidebar drawer. Height = --app-header-h. */
export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b bg-sidebar px-3 md:hidden">
      <SidebarTrigger />
      <NavLink to={ROUTES.HOME} className="flex items-center gap-2">
        <img src={logo} alt="" aria-hidden className="size-7" />
        <span className="text-lg font-bold">Cờ Vui</span>
      </NavLink>
    </header>
  )
}

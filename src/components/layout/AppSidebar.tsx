import logo from '@/assets/images/logo.png'
import { NavLink, useLocation } from 'react-router'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar'
import { MAIN_NAV, SECONDARY_NAV, type NavItem } from '@/constants/navigation'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'
import { SidebarTools } from './SidebarTools'

function NavMenu({ items }: { items: NavItem[] }) {
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenu className="gap-0.5">
      {items.map((item) => {
        // Sub-pages (e.g. /puzzles/stats) keep their section highlighted.
        const active = pathname === item.path || (item.path !== '/' && pathname.startsWith(`${item.path}/`))
        return (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton
              asChild
              isActive={active}
              className={cn(
                'h-auto gap-3 rounded-lg border border-transparent px-3 py-2 [&>svg]:size-5',
                'data-[active=true]:border-gold/40 data-[active=true]:bg-gradient-to-r data-[active=true]:from-gold/40 data-[active=true]:to-gold/15',
              )}
            >
              <NavLink to={item.path} onClick={() => setOpenMobile(false)}>
                <item.icon className={active ? 'text-gold' : 'text-muted-foreground'} strokeWidth={1.8} />
                <div className="min-w-0">
                  <div className="text-sm leading-tight font-semibold">{item.title}</div>
                  <div className={cn('text-xs', active ? 'text-foreground/80' : 'text-muted-foreground')}>
                    {item.description}
                  </div>
                </div>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}

export function AppSidebar() {
  return (
    <Sidebar className="border-r">
      <SidebarHeader className="h-14 justify-center px-5">
        <NavLink to={ROUTES.HOME} className="flex items-center gap-2">
          <img src={logo} alt="" aria-hidden className="size-8" />
          <span className="text-xl font-bold tracking-tight">Cờ Vui</span>
        </NavLink>
      </SidebarHeader>

      <SidebarContent className="overflow-x-hidden px-2 pt-2">
        <NavMenu items={MAIN_NAV} />
      </SidebarContent>

      <SidebarFooter className="gap-2 px-2 pb-3">
        <SidebarSeparator className="mx-2" />
        <NavMenu items={SECONDARY_NAV} />
        <div className="px-1">
          <SidebarTools />
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

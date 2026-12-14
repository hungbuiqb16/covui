import type { CSSProperties } from 'react'
import { Outlet, useLocation } from 'react-router'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { MobileTopBar } from '@/components/layout/MobileTopBar'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'

export function AppLayout() {
  // On phones the top bar is shown on Home only; other pages just keep clear of the status bar.
  const showTopBar = useLocation().pathname === ROUTES.HOME

  return (
    <SidebarProvider style={{ '--sidebar-width': '240px' } as CSSProperties}>
      <AppSidebar />
      {/*
        --app-header-h / --app-footer-h: heights of the mobile top bar and tab bar, system insets
        included (none from md up); pages use them to fit the viewport.
      */}
      <SidebarInset
        className={cn(
          'min-w-0 pb-(--app-footer-h) [--app-footer-h:calc(5rem+env(safe-area-inset-bottom))]',
          showTopBar
            ? '[--app-header-h:calc(3.5rem+env(safe-area-inset-top))]'
            : 'pt-(--app-header-h) [--app-header-h:env(safe-area-inset-top)]',
          'md:pt-0 md:[--app-header-h:0px] md:[--app-footer-h:0px]',
        )}
      >
        {showTopBar && <MobileTopBar />}
        <Outlet />
      </SidebarInset>
      <MobileBottomNav />
    </SidebarProvider>
  )
}

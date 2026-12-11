import type { CSSProperties } from 'react'
import { Outlet } from 'react-router'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { MobileTopBar } from '@/components/layout/MobileTopBar'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

export function AppLayout() {
  return (
    <SidebarProvider style={{ '--sidebar-width': '240px' } as CSSProperties}>
      <AppSidebar />
      {/* --app-header-h: height of the mobile top bar (none from md up); pages use it to fit the viewport. */}
      <SidebarInset className="min-w-0 [--app-header-h:3rem] md:[--app-header-h:0px]">
        <MobileTopBar />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}

import { Maximize, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen()
}

/** Search, account and display controls shown at the bottom of the sidebar. */
export function SidebarTools() {
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" placeholder="Tìm kiếm…" className="h-8 rounded-md bg-card pl-8 text-xs" />
      </div>

      <div className="flex items-center gap-2">
        <UserMenu />
        <ThemeToggle />
        <Button
          variant="outline"
          size="icon"
          aria-label="Toàn màn hình"
          title="Toàn màn hình"
          onClick={toggleFullscreen}
          className="size-8 rounded-md bg-card"
        >
          <Maximize />
        </Button>
      </div>
    </div>
  )
}

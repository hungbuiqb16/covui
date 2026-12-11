import { ChevronUp, LogIn, LogOut, Settings, User } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROUTES } from '@/constants/routes'
import { displayUser, LoginDialog, useAuth } from '@/features/auth'

export function UserMenu() {
  const status = useAuth((s) => s.status)
  const user = useAuth((s) => s.user)
  const signOut = useAuth((s) => s.signOut)
  const [loginOpen, setLoginOpen] = useState(false)

  const profile = user ? displayUser(user) : null
  const name = profile?.name ?? (status === 'signed-out' ? 'Khách' : 'Bạn')

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring">
          <Avatar className="size-7">
            {profile?.avatarUrl && <AvatarImage src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" />}
            <AvatarFallback className="bg-gray-600 text-white">
              <User className="size-4 fill-current" />
            </AvatarFallback>
          </Avatar>
          <span className="flex-1 truncate text-xs font-semibold">{name}</span>
          <ChevronUp className="size-3.5 text-muted-foreground" strokeWidth={2.5} />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56">
          {profile && (
            <>
              <DropdownMenuLabel className="font-normal">
                <p className="truncate text-sm font-semibold">{profile.name}</p>
                <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          {status === 'signed-out' && (
            <DropdownMenuItem onSelect={() => setLoginOpen(true)}>
              <LogIn /> Đăng nhập
            </DropdownMenuItem>
          )}
          <DropdownMenuItem>
            <User /> Hồ sơ
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to={ROUTES.SETTINGS}>
              <Settings /> Cài đặt
            </Link>
          </DropdownMenuItem>
          {status === 'signed-in' && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => void signOut().catch(console.error)}>
                <LogOut /> Đăng xuất
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {status !== 'disabled' && <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />}
    </>
  )
}

import {
  BarChart3,
  BookOpen,
  GraduationCap,
  History,
  House,
  Play,
  Puzzle,
  Settings,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { ROUTES, type RoutePath } from './routes'

export type NavItem = {
  title: string
  description: string
  path: RoutePath
  icon: LucideIcon
}

export const MAIN_NAV: NavItem[] = [
  { title: 'Trang chủ', description: 'Tổng quan', path: ROUTES.HOME, icon: House },
  { title: 'Chơi cờ', description: 'Đấu với AI', path: ROUTES.PLAY, icon: Play },
  { title: 'Phân tích', description: 'Phân tích ván cờ', path: ROUTES.ANALYSIS, icon: BarChart3 },
  { title: 'Câu đố', description: 'Luyện chiến thuật', path: ROUTES.PUZZLES, icon: Puzzle },
  { title: 'Khai cuộc', description: 'Thư viện khai cuộc', path: ROUTES.OPENINGS, icon: BookOpen },
  { title: 'Học cờ', description: 'Bài học cờ vua', path: ROUTES.LEARN, icon: GraduationCap },
  { title: 'Lịch sử', description: 'Lịch sử ván đấu', path: ROUTES.HISTORY, icon: History },
  { title: 'Thống kê', description: 'Thống kê tiến bộ', path: ROUTES.STATISTICS, icon: TrendingUp },
]

export const SECONDARY_NAV: NavItem[] = [
  { title: 'Cài đặt', description: 'Tùy chỉnh ứng dụng', path: ROUTES.SETTINGS, icon: Settings },
]

export const ALL_NAV = [...MAIN_NAV, ...SECONDARY_NAV]

export function findNavItem(pathname: string): NavItem | undefined {
  // "/learn/" is the same page as "/learn".
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ALL_NAV.find((item) => item.path === path)
}

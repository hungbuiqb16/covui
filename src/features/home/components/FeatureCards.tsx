import { BarChart3, BookOpen, ChevronRight, Gamepad2, GraduationCap, Puzzle, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES, type RoutePath } from '@/constants/routes'
import { cn } from '@/utils/cn'

type Feature = {
  title: string
  description: string
  path: RoutePath
  icon: LucideIcon
  iconClass: string
  hoverClass: string
  highlight?: boolean
}

const FEATURES: Feature[] = [
  { title: 'Chơi cờ', description: 'Đấu với AI', path: ROUTES.PLAY, icon: Gamepad2, iconClass: 'text-gold', hoverClass: '', highlight: true },
  { title: 'Phân tích', description: 'Phân tích ván cờ', path: ROUTES.ANALYSIS, icon: BarChart3, iconClass: 'text-purple-400', hoverClass: 'hover:border-purple-400/60' },
  { title: 'Câu đố', description: 'Luyện chiến thuật', path: ROUTES.PUZZLES, icon: Puzzle, iconClass: 'text-sky-400', hoverClass: 'hover:border-sky-400/60' },
  { title: 'Khai cuộc', description: 'Thư viện khai cuộc', path: ROUTES.OPENINGS, icon: BookOpen, iconClass: 'text-sky-300', hoverClass: 'hover:border-sky-300/60' },
  { title: 'Học cờ', description: 'Bài học cờ vua', path: ROUTES.LEARN, icon: GraduationCap, iconClass: 'text-violet-400', hoverClass: 'hover:border-violet-400/60' },
]

export function FeatureCards() {
  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {FEATURES.map((f) => (
        <Link
          key={f.path}
          to={f.path}
          className={cn(
            // In the 2-column phone layout, a last card left alone takes the whole row.
            'group relative flex flex-col gap-1 rounded-xl border p-4 transition-colors last:odd:col-span-2 md:last:odd:col-span-1',
            f.highlight ? 'border-gold/60 bg-gradient-to-br from-gold/35 to-gold/10' : cn('bg-panel-2', f.hoverClass),
          )}
        >
          <f.icon className={cn('mb-2 size-7', f.iconClass)} strokeWidth={1.6} />
          <div className="text-sm font-semibold">{f.title}</div>
          <div className={cn('text-xs', f.highlight ? 'text-foreground/80' : 'text-muted-foreground')}>{f.description}</div>
          <ChevronRight
            className={cn(
              'absolute right-4 bottom-4 size-4 transition-transform group-hover:translate-x-1',
              f.highlight && 'text-gold',
            )}
            strokeWidth={2.5}
          />
        </Link>
      ))}
    </section>
  )
}

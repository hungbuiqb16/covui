import { BookOpen, ChevronRight, GraduationCap, Puzzle, Sparkles, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'
import { SUGGESTIONS, type Suggestion } from '../data/mock'
import { SectionCard } from '@/components/common/SectionCard'

const KIND_STYLE: Record<Suggestion['kind'], { icon: LucideIcon; className: string }> = {
  puzzle: { icon: Puzzle, className: 'bg-purple-500/20 text-purple-400' },
  opening: { icon: BookOpen, className: 'bg-sky-500/20 text-sky-300' },
  lesson: { icon: GraduationCap, className: 'bg-green-500/20 text-green-400' },
}

export function SuggestionsCard() {
  return (
    <SectionCard title="Đề xuất cho bạn" icon={Sparkles} iconClassName="fill-current" size="sm">
      <ul className="divide-y overflow-hidden rounded-lg bg-inset">
        {SUGGESTIONS.map((item) => {
          const { icon: Icon, className } = KIND_STYLE[item.kind]
          return (
            <li key={item.id}>
              <Link to={item.path} className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-foreground/5">
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-md', className)}>
                  <Icon className="size-5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{item.title}</div>
                  <div className="truncate text-xs text-muted-foreground">{item.description}</div>
                </div>
                <ChevronRight className="size-4 shrink-0" strokeWidth={2.5} />
              </Link>
            </li>
          )
        })}
      </ul>
    </SectionCard>
  )
}

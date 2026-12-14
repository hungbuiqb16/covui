import { Check, ChevronRight, Play } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'
import type { Course } from '../constants'
import { useLearnProgress } from '../store/useLearnProgress'
import { lessonUrl } from '../utils/courses'

/** A course: description, progress and its lessons in order. */
export function CourseView({ course }: { course: Course }) {
  const done = useLearnProgress((s) => s.done)
  const finished = course.lessons.filter((l) => done[l.id]).length
  const next = course.lessons.find((l) => !done[l.id]) ?? course.lessons[0]
  const Icon = course.icon

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-4">
        <span className={cn('grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md', course.tile)}>
          <Icon className="size-8 fill-white/25" />
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm text-muted-foreground">{course.description}</p>
          <div className="flex items-center gap-3">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
              <span
                className="block h-full rounded-full bg-gradient-to-r from-[#ffc83d] to-[#e09b0c]"
                style={{ width: `${course.lessons.length ? (finished / course.lessons.length) * 100 : 0}%` }}
              />
            </span>
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {finished} / {course.lessons.length}
            </span>
          </div>
        </div>
      </div>

      {next && (
        <Button asChild className="h-12 w-full gap-2 rounded-full bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-base font-bold text-[#1b1203]">
          <Link to={lessonUrl(course.id, next.id)}>
            <Play className="fill-current" /> {finished === 0 ? 'Bắt đầu học' : finished === course.lessons.length ? 'Học lại từ đầu' : 'Học tiếp'}
          </Link>
        </Button>
      )}

      <ol className="divide-y overflow-hidden rounded-2xl border bg-card">
        {course.lessons.map((lesson, i) => {
          const complete = !!done[lesson.id]
          return (
            <li key={lesson.id}>
              <Link
                to={lessonUrl(course.id, lesson.id)}
                className="flex items-center gap-3 px-3 py-3 transition-colors hover:bg-foreground/5 active:bg-foreground/10"
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums',
                    complete ? 'bg-green-600 text-white' : lesson.id === next?.id ? 'bg-gold/20 text-gold ring-2 ring-gold/60' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {complete ? <Check className="size-5" strokeWidth={3} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{lesson.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{lesson.summary}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

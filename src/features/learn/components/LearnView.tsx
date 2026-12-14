import { Check, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'
import { COURSES, type Course } from '../constants'
import { useLearnProgress } from '../store/useLearnProgress'
import { courseUrl, lessonUrl } from '../utils/courses'

const TABS = [
  { id: 'path', label: 'Lộ trình học' },
  { id: 'lessons', label: 'Danh sách bài' },
] as const

const ROW = 'flex items-center gap-3 rounded-2xl border bg-card p-3 min-[360px]:gap-4'

function CourseRow({ course, index }: { course: Course; index: number }) {
  const Icon = course.icon
  const doneMap = useLearnProgress((s) => s.done)
  const done = course.lessons.filter((l) => doneMap[l.id]).length
  const total = course.lessons.length
  const body = (
    <>
      <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md min-[360px]:size-14', course.tile)}>
        <Icon className="size-8 fill-white/25" />
      </span>
      <span className="min-w-0 flex-1 space-y-2">
        <span className="flex items-center gap-2">
          <span className="truncate text-base font-bold min-[360px]:text-lg">
            {index + 1}. {course.title}
          </span>
          {!course.link && total > 0 && done === total && <Check className="size-5 shrink-0 text-green-500" strokeWidth={3} />}
        </span>
        {course.link ? (
          <span className="block text-sm text-muted-foreground">{course.link.description}</span>
        ) : (
          <span className="flex items-center gap-3">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
              <span
                className="block h-full rounded-full bg-gradient-to-r from-[#ffc83d] to-[#e09b0c]"
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </span>
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {done} / {total}
            </span>
          </span>
        )}
      </span>
      <ChevronRight className="size-5 shrink-0 text-foreground/80" strokeWidth={2.2} />
    </>
  )

  return (
    <Link
      to={course.link?.path ?? courseUrl(course.id)}
      className={cn(
        ROW,
        'transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10',
      )}
    >
      {body}
    </Link>
  )
}

/** Every lesson, grouped by course. */
function LessonList() {
  const done = useLearnProgress((s) => s.done)
  return (
    <div className="space-y-4">
      {COURSES.filter((c) => !c.link).map((course) => (
        <section key={course.id} className="space-y-2">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">{course.title}</h2>
          <ol className="divide-y overflow-hidden rounded-2xl border bg-card">
            {course.lessons.map((lesson, i) => (
              <li key={lesson.id}>
                <Link
                  to={lessonUrl(course.id, lesson.id)}
                  className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-foreground/5 active:bg-foreground/10"
                >
                  <span
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums',
                      done[lesson.id] ? 'bg-green-600 text-white' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {done[lesson.id] ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{lesson.title}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

/** The Learn section: the learning path (courses in order) and the list of lessons. */
export function LearnView() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('path')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-full border bg-card p-1" role="tablist" aria-label="Học cờ vua">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'h-10 rounded-full text-sm font-semibold transition-colors',
              tab === t.id
                ? 'bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-[#1b1203] shadow'
                : 'text-foreground/80 hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'path' ? (
        <div className="space-y-3">
          {COURSES.map((c, i) => (
            <CourseRow key={c.id} course={c} index={i} />
          ))}
        </div>
      ) : (
        <LessonList />
      )}
    </div>
  )
}

import { AlarmClock, BookOpen, Check, ChessKing, ChessPawn, ChevronRight, CircleCheck, GraduationCap, List, SquarePlay, TrendingUp } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'
import { COURSES, type Course } from '../constants'
import type { Lesson } from '../lessons/types'
import { useLearnProgress } from '../store/useLearnProgress'
import { courseUrl, lessonUrl } from '../utils/courses'

const TABS = [
  { id: 'path', label: 'Lộ trình học', icon: GraduationCap },
  { id: 'lessons', label: 'Danh sách bài', icon: List },
] as const

const GOLD_BAR = 'bg-gradient-to-r from-[#ffc83d] to-[#e09b0c]'

/** Courses made of lessons (not links to another section). */
const LESSON_COURSES = COURSES.filter((c) => !c.link)
const ALL_LESSONS = LESSON_COURSES.flatMap((c) => c.lessons)

/** Rough study time of a lesson: ~1.5 min per step, ~1 min per practice puzzle. */
const lessonMinutes = (lesson: Lesson) =>
  lesson.steps.reduce((sum, step) => sum + (step.kind === 'puzzles' ? step.count : 1.5), 0)

/** "25 phút", "1,5 giờ", "0 giờ". */
function formatStudyTime(minutes: number) {
  if (minutes > 0 && minutes < 60) return `${Math.round(minutes)} phút`
  const hours = Math.round((minutes / 60) * 10) / 10
  return `${hours.toLocaleString('vi-VN')} giờ`
}

function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('block h-2 flex-1 overflow-hidden rounded-full bg-foreground/10', className)}>
      <span className={cn('block h-full rounded-full transition-[width]', GOLD_BAR)} style={{ width: `${value * 100}%` }} />
    </span>
  )
}

function CourseRow({ course, index }: { course: Course; index: number }) {
  const Icon = course.icon
  const doneMap = useLearnProgress((s) => s.done)
  const done = course.lessons.filter((l) => doneMap[l.id]).length
  const total = course.lessons.length

  return (
    <Link
      to={course.link?.path ?? courseUrl(course.id)}
      className="flex items-center gap-3 rounded-2xl border bg-card p-3 transition-colors hover:border-gold/40 hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10 min-[360px]:gap-4 sm:p-4"
    >
      <span
        className={cn(
          'grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md min-[360px]:size-14 sm:size-16',
          course.tile,
        )}
      >
        <Icon className="size-8 fill-white/25 sm:size-9" />
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-base font-bold min-[360px]:text-lg">
            {index + 1}. {course.title}
          </span>
          {!course.link && total > 0 && done === total && <Check className="size-5 shrink-0 text-green-500" strokeWidth={3} />}
        </span>
        <span className="line-clamp-2 block text-sm text-muted-foreground">{course.summary}</span>
        {!course.link && (
          <span className="flex items-center gap-4 pt-1.5">
            <ProgressBar value={total ? done / total : 0} />
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {done} / {total}
            </span>
          </span>
        )}
      </span>
      <ChevronRight className="size-5 shrink-0 text-foreground/80" strokeWidth={2.2} />
    </Link>
  )
}

const PATH_FEATURES = ['Hệ thống bài học từ cơ bản đến nâng cao', 'Kết hợp lý thuyết và thực hành', 'Theo dõi tiến độ học tập']

/** Showcase card next to the courses (wide screens): illustration and what the path offers. Always dark, like the hero banner. */
function PathIntroCard() {
  return (
    <div className="relative hidden flex-col overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-b from-[#1c1a17] via-[#12110f] to-[#0b0a09] p-8 text-white shadow-lg shadow-black/20 lg:flex">
      {/* Illustration: a glowing pawn standing on an open book, a faint king behind. */}
      <div className="relative grid h-64 place-items-center" aria-hidden>
        <span className="absolute size-56 rounded-full bg-[radial-gradient(circle,rgba(255,200,61,0.45),rgba(224,155,12,0.12)_45%,transparent_70%)]" />
        <ChessKing className="absolute top-2 right-6 size-28 text-white/10" strokeWidth={1.2} />
        <ChessPawn
          className="relative -mb-6 size-24 fill-[#ffc83d]/60 text-[#ffd36b] drop-shadow-[0_0_18px_rgba(255,200,61,0.8)]"
          strokeWidth={1.4}
        />
        <BookOpen
          className="relative size-40 fill-[#f5e6c4]/15 text-[#ffc83d] drop-shadow-[0_0_24px_rgba(255,200,61,0.55)]"
          strokeWidth={1}
        />
      </div>

      <h2 className="mt-auto bg-gradient-to-b from-[#ffd36b] to-[#e09b0c] bg-clip-text text-3xl font-extrabold text-transparent">
        Lộ trình học cờ vua
      </h2>
      <ul className="mt-5 space-y-3">
        {PATH_FEATURES.map((text) => (
          <li key={text} className="flex items-center gap-3 text-base">
            <CircleCheck className="size-5 shrink-0 fill-[#ffc83d] text-[#1b1203]" strokeWidth={2.4} />
            {text}
          </li>
        ))}
      </ul>
      {/* Gold swoosh at the bottom right. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -bottom-20 size-64 rounded-full border-t-2 border-l border-gold/50 blur-[1px]"
      />
    </div>
  )
}

function Stat({ icon: Icon, value, label }: { icon: ComponentType<{ className?: string }>; value: string | number; label: string }) {
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold/10 text-gold sm:size-14">
        <Icon className="size-5 sm:size-7" />
      </span>
      <span className="min-w-0">
        <span className="block text-lg font-bold tabular-nums sm:text-2xl">{value}</span>
        <span className="block text-xs text-muted-foreground sm:text-sm">{label}</span>
      </span>
    </div>
  )
}

/** Overall progress over every lesson, and the size of the path. */
function OverviewCard() {
  const doneMap = useLearnProgress((s) => s.done)
  const finished = ALL_LESSONS.filter((l) => doneMap[l.id])
  const ratio = ALL_LESSONS.length ? finished.length / ALL_LESSONS.length : 0
  const minutes = finished.reduce((sum, l) => sum + lessonMinutes(l), 0)

  return (
    <section className="grid gap-5 rounded-2xl border bg-card p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-8">
      <div className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <TrendingUp className="size-5 text-gold" /> Tiến độ tổng quan
        </h2>
        <div className="flex items-center gap-5">
          <span className="text-3xl font-extrabold text-gold tabular-nums sm:text-4xl">{Math.round(ratio * 100)}%</span>
          <ProgressBar value={ratio} className="h-2.5" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 border-t pt-4 lg:flex lg:gap-0 lg:divide-x lg:border-t-0 lg:pt-0 lg:[&>*]:px-8 lg:[&>*:last-child]:pr-0">
        <Stat icon={BookOpen} value={COURSES.length} label="Chủ đề" />
        <Stat icon={SquarePlay} value={ALL_LESSONS.length} label="Bài học" />
        <Stat icon={AlarmClock} value={formatStudyTime(minutes)} label="Thời gian học (ước tính)" />
      </div>
    </section>
  )
}

/** Every lesson, grouped by course. */
function LessonList() {
  const done = useLearnProgress((s) => s.done)
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {LESSON_COURSES.map((course) => (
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
    <div className="space-y-5 lg:space-y-6">
      <div className="grid grid-cols-2 gap-1 rounded-full border bg-card p-1 lg:max-w-3xl" role="tablist" aria-label="Học cờ vua">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'flex h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors lg:h-12 lg:text-base',
              tab === t.id
                ? 'bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-[#1b1203] shadow'
                : 'text-foreground/80 hover:text-foreground',
            )}
          >
            <t.icon className="size-4 lg:size-5" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'path' ? (
        <>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
            <PathIntroCard />
            <div className="space-y-3">
              {COURSES.map((c, i) => (
                <CourseRow key={c.id} course={c} index={i} />
              ))}
            </div>
          </div>
          <OverviewCard />
        </>
      ) : (
        <LessonList />
      )}
    </div>
  )
}

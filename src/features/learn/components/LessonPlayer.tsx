import { PartyPopper } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { playSoundIfOn } from '@/features/game'
import type { Course } from '../constants'
import type { Lesson } from '../lessons/types'
import { useLearnProgress } from '../store/useLearnProgress'
import { courseUrl, lessonUrl } from '../utils/courses'
import { LessonLayout } from './LessonLayout'
import { InfoStepView, MoveStepView, NextButton, Panel, PuzzlesStepView } from './StepViews'

function StepProgress({ index, total }: { index: number; total: number }) {
  return (
    <div className="flex items-center gap-3 px-1">
      <div className="flex h-2 flex-1 gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i <= index ? 'flex-1 rounded-full bg-gold' : 'flex-1 rounded-full bg-foreground/10'} />
        ))}
      </div>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {Math.min(index + 1, total)}/{total}
      </span>
    </div>
  )
}

/** Plays a lesson step by step, then marks it done and offers the next one. Mount with key = lesson id. */
export function LessonPlayer({ course, lesson, next }: { course: Course; lesson: Lesson; next: Lesson | null }) {
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const total = lesson.steps.length

  function onNext() {
    if (index + 1 < total) {
      setIndex(index + 1)
      return
    }
    useLearnProgress.getState().complete(lesson.id)
    playSoundIfOn('win')
    setIndex(total)
  }

  if (index >= total) {
    return (
      <LessonLayout
        panel={
          <Panel>
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-gold/15 text-gold">
                <PartyPopper className="size-8" />
              </span>
              <h2 className="text-xl font-bold text-foreground">Hoàn thành bài học!</h2>
              <p className="text-sm text-muted-foreground">
                Bạn đã học xong <b className="text-foreground">{lesson.title}</b>.
                {next ? ' Sẵn sàng cho bài tiếp theo chứ?' : ` Bạn đã đi hết khóa ${course.title}.`}
              </p>
            </div>
            {next ? (
              <NextButton onClick={() => void navigate(lessonUrl(course.id, next.id), { replace: true })}>
                Bài tiếp theo: {next.title}
              </NextButton>
            ) : (
              <NextButton onClick={() => void navigate(courseUrl(course.id), { replace: true })}>Về khóa học</NextButton>
            )}
            <Button variant="outline" className="h-11 w-full rounded-full bg-card" onClick={() => setIndex(0)}>
              Học lại bài này
            </Button>
          </Panel>
        }
      />
    )
  }

  const step = lesson.steps[index]
  const top = <StepProgress index={index} total={total} />
  // Keys remount each step, so its state starts fresh.
  if (step.kind === 'info') return <InfoStepView key={index} step={step} top={top} onNext={onNext} />
  if (step.kind === 'puzzles') return <PuzzlesStepView key={index} step={step} lessonId={lesson.id} top={top} onNext={onNext} />
  return (
    <MoveStepView
      key={index}
      task={{ fen: step.fen, solution: step.solution, accept: step.accept, goal: step.goal }}
      text={step.text}
      success={step.success}
      arrows={step.arrows}
      highlights={step.highlights}
      top={top}
      onNext={onNext}
    />
  )
}

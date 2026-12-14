import { CircleCheck, CircleX, Lightbulb, Loader2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { PieceIcon, playSoundIfOn } from '@/features/game'
import { cn } from '@/utils/cn'
import { useMoveTask, type MoveTask } from '../hooks/useMoveTask'
import type { Arrow, InfoStep, PuzzlesStep } from '../lessons/types'
import { pickPuzzles, puzzleTask } from '../utils/practice'
import { StaticBoard, TaskBoard } from './LessonBoard'
import { LessonLayout } from './LessonLayout'
import { RichText } from './RichText'

const GOLD = 'bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-bold text-[#1b1203] hover:brightness-110'

type StepProps = {
  /** Above the panel: lesson progress. */
  top: ReactNode
  onNext: () => void
}

export function Panel({ children }: { children: ReactNode }) {
  return <div className="space-y-3 rounded-2xl border bg-card p-4 text-[15px] text-foreground/85">{children}</div>
}

export function NextButton({ onClick, children = 'Tiếp tục' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <Button onClick={onClick} className={cn('h-12 w-full rounded-full text-base', GOLD)}>
      {children}
    </Button>
  )
}

export function InfoStepView({ step, top, onNext }: StepProps & { step: InfoStep }) {
  return (
    <LessonLayout
      board={
        step.fen && (
          <StaticBoard fen={step.fen} orientation={step.orientation} arrows={step.arrows} highlights={step.highlights} />
        )
      }
      panel={
        <>
          {top}
          <Panel>
            <RichText text={step.text} />
            <NextButton onClick={onNext} />
          </Panel>
        </>
      }
    />
  )
}

type MoveViewProps = StepProps & {
  task: MoveTask
  text: string
  success?: string
  arrows?: Arrow[]
  highlights?: string[]
  /** Shown above the text, e.g. "Câu 2/5". */
  label?: string
  nextLabel?: string
}

/** A "find the move" task: board, the task text, feedback, hint and next. Mount with a key per task. */
export function MoveStepView({ task, text, success, arrows, highlights, label, nextLabel, top, onNext }: MoveViewProps) {
  const t = useMoveTask(task, () => playSoundIfOn('success'))

  useEffect(() => {
    if (t.status === 'wrong') playSoundIfOn('wrong')
  }, [t.status])

  return (
    <LessonLayout
      board={<TaskBoard task={t} arrows={arrows} highlights={highlights} />}
      panel={
        <>
          {top}
          <Panel>
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <PieceIcon type="k" color={t.player} className="size-5" />
              {t.player === 'w' ? 'Trắng đi' : 'Đen đi'}
              {label && <span className="ml-auto rounded-full bg-muted px-2 py-0.5">{label}</span>}
            </div>
            <RichText text={text} />
            {t.status === 'wrong' && (
              <p className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
                <CircleX className="size-5 shrink-0" /> Chưa đúng. Hãy thử lại!
              </p>
            )}
            {t.status === 'playing' && t.progressed && (
              <p className="flex items-center gap-2 rounded-xl bg-green-600/10 px-3 py-2 text-sm font-semibold text-green-600 dark:text-green-400">
                {t.busy ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <CircleCheck className="size-5 shrink-0" />}
                {t.busy ? 'Đúng rồi! Đối thủ đang đáp lại…' : 'Đúng rồi! Tìm nước tiếp theo.'}
              </p>
            )}
            {t.status === 'solved' ? (
              <>
                <div className="flex gap-2 rounded-xl bg-green-600/10 px-3 py-2.5 text-sm text-green-700 dark:text-green-300">
                  <CircleCheck className="mt-0.5 size-5 shrink-0" />
                  <RichText text={success ?? 'Chính xác!'} />
                </div>
                <NextButton onClick={onNext}>{nextLabel}</NextButton>
              </>
            ) : (
              <Button
                variant="outline"
                onClick={t.showHint}
                disabled={t.hint || t.busy}
                className="h-11 w-full gap-2 rounded-full bg-card"
              >
                <Lightbulb className="size-4" /> {t.hint ? 'Đi theo mũi tên' : 'Gợi ý'}
              </Button>
            )}
          </Panel>
        </>
      }
    />
  )
}

/** Practice on puzzles of the theme, one after the other. */
export function PuzzlesStepView({ step, lessonId, top, onNext }: StepProps & { step: PuzzlesStep; lessonId: string }) {
  const [tasks, setTasks] = useState<{ id: string; task: MoveTask; mate: boolean }[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    let live = true
    pickPuzzles(step, lessonId)
      .then((list) => live && setTasks(list.map((p) => ({ id: p.id, task: puzzleTask(p), mate: p.tags.includes('mate') }))))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [step, lessonId])

  if (!tasks?.length) {
    return (
      <LessonLayout
        panel={
          <>
            {top}
            <Panel>
              <RichText text={step.text} />
              {failed ? (
                <>
                  <p className="text-sm text-destructive">Không tải được câu đố. Bạn có thể bỏ qua phần luyện tập này.</p>
                  <NextButton onClick={onNext}>Bỏ qua</NextButton>
                </>
              ) : (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Đang tải câu đố…
                </p>
              )}
            </Panel>
          </>
        }
      />
    )
  }

  const current = tasks[index]
  const last = index === tasks.length - 1
  return (
    <MoveStepView
      key={current.id}
      task={current.task}
      text={index === 0 ? step.text : current.mate ? 'Tìm nước chiếu hết.' : 'Tìm nước đi tốt nhất.'}
      label={`Câu ${index + 1}/${tasks.length}`}
      nextLabel={last ? 'Tiếp tục' : 'Câu tiếp theo'}
      top={top}
      onNext={() => (last ? onNext() : setIndex(index + 1))}
    />
  )
}

import { Navigate, useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { courseUrl, findLesson, LessonPlayer } from '@/features/learn'

/** /learn/:course/:lesson – plays a lesson. */
export default function LessonPage() {
  const { course: courseId, lesson: lessonId } = useParams()
  const found = findLesson(courseId, lessonId)
  if (!found) return <Navigate to={ROUTES.LEARN} replace />
  const { course, lesson, index, next } = found

  return (
    <>
      <div className="px-4 pt-3 xl:px-5">
        <PageHeader title={`${index + 1}. ${lesson.title}`} fallback={courseUrl(course.id)} />
      </div>
      <LessonPlayer key={lesson.id} course={course} lesson={lesson} next={next} />
    </>
  )
}

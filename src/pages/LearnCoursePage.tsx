import { Navigate, useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { CourseView, findCourse } from '@/features/learn'

/** /learn/:course – the lessons of a course. */
export default function LearnCoursePage() {
  const course = findCourse(useParams().course)
  if (!course) return <Navigate to={ROUTES.LEARN} replace />

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 lg:p-5">
      <PageHeader title={course.title} fallback={ROUTES.LEARN} />
      <CourseView course={course} />
    </div>
  )
}

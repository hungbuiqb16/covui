import { ROUTES } from '@/constants/routes'
import { COURSES } from '../constants'

export const courseUrl = (courseId: string) => ROUTES.LEARN_COURSE.replace(':course', courseId)
export const lessonUrl = (courseId: string, lessonId: string) =>
  ROUTES.LEARN_LESSON.replace(':course', courseId).replace(':lesson', lessonId)

export const findCourse = (id: string | undefined) => COURSES.find((c) => c.id === id && !c.link)

/** The lesson, its position in the course and the next lesson (null after the last). */
export function findLesson(courseId: string | undefined, lessonId: string | undefined) {
  const course = findCourse(courseId)
  const index = course?.lessons.findIndex((l) => l.id === lessonId) ?? -1
  if (!course || index < 0) return null
  return { course, lesson: course.lessons[index], index, next: course.lessons[index + 1] ?? null }
}

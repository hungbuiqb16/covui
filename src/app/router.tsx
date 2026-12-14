import { createBrowserRouter, type RouteObject } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { AppLayout } from '@/layouts/AppLayout'

const comingSoon = async () => ({ Component: (await import('@/pages/ComingSoonPage')).default })

const PLACEHOLDER_ROUTES: RouteObject[] = [
  ROUTES.HISTORY,
  ROUTES.STATISTICS,
  ROUTES.SETTINGS,
].map((path) => ({ path, lazy: comingSoon }))

// Pages are lazy-loaded so each route gets its own chunk.
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: ROUTES.HOME, lazy: async () => ({ Component: (await import('@/pages/HomePage')).default }) },
      { path: ROUTES.PLAY, lazy: async () => ({ Component: (await import('@/pages/PlayPage')).default }) },
      { path: ROUTES.ANALYSIS, lazy: async () => ({ Component: (await import('@/pages/AnalysisPage')).default }) },
      { path: ROUTES.OPENINGS, lazy: async () => ({ Component: (await import('@/pages/OpeningsPage')).default }) },
      { path: ROUTES.PUZZLES, lazy: async () => ({ Component: (await import('@/pages/PuzzlesPage')).default }) },
      { path: ROUTES.PUZZLE_STATS, lazy: async () => ({ Component: (await import('@/pages/PuzzleStatsPage')).default }) },
      { path: ROUTES.LEARN, lazy: async () => ({ Component: (await import('@/pages/LearnPage')).default }) },
      { path: ROUTES.LEARN_COURSE, lazy: async () => ({ Component: (await import('@/pages/LearnCoursePage')).default }) },
      { path: ROUTES.LEARN_LESSON, lazy: async () => ({ Component: (await import('@/pages/LessonPage')).default }) },
      ...PLACEHOLDER_ROUTES,
      { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).default }) },
    ],
  },
])

import { createBrowserRouter } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { AppLayout } from '@/layouts/AppLayout'

// Pages are lazy-loaded so each route gets its own chunk.
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: ROUTES.HOME, lazy: async () => ({ Component: (await import('@/pages/HomePage')).default }) },
      { path: ROUTES.PLAY, lazy: async () => ({ Component: (await import('@/pages/PlayPage')).default }) },
      { path: ROUTES.PLAY_FRIEND, lazy: async () => ({ Component: (await import('@/pages/FriendLobbyPage')).default }) },
      { path: ROUTES.ANALYSIS, lazy: async () => ({ Component: (await import('@/pages/AnalysisPage')).default }) },
      { path: ROUTES.OPENINGS, lazy: async () => ({ Component: (await import('@/pages/OpeningsPage')).default }) },
      { path: ROUTES.OPENINGS_EXPLORE, lazy: async () => ({ Component: (await import('@/pages/OpeningExplorerPage')).default }) },
      { path: ROUTES.LEARN, lazy: async () => ({ Component: (await import('@/pages/LearnPage')).default }) },
      { path: ROUTES.LEARN_COURSE, lazy: async () => ({ Component: (await import('@/pages/LearnCoursePage')).default }) },
      { path: ROUTES.LEARN_LESSON, lazy: async () => ({ Component: (await import('@/pages/LessonPage')).default }) },
      { path: ROUTES.PUZZLES, lazy: async () => ({ Component: (await import('@/pages/PuzzlesPage')).default }) },
      { path: ROUTES.PROFILE, lazy: async () => ({ Component: (await import('@/pages/ProfilePage')).default }) },
      { path: ROUTES.PROFILE_ACCOUNT, lazy: async () => ({ Component: (await import('@/pages/ProfileAccountPage')).default }) },
      { path: ROUTES.SETTINGS, lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).default }) },
      { path: ROUTES.SETTINGS_SECTION, lazy: async () => ({ Component: (await import('@/pages/SettingsSectionPage')).default }) },
      { path: ROUTES.PUZZLE_PLAY, lazy: async () => ({ Component: (await import('@/pages/PuzzlePlayPage')).default }) },
      { path: ROUTES.PUZZLE_STATS, lazy: async () => ({ Component: (await import('@/pages/PuzzleStatsPage')).default }) },
      { path: ROUTES.HISTORY, lazy: async () => ({ Component: (await import('@/pages/HistoryPage')).default }) },
      { path: ROUTES.STATISTICS, lazy: async () => ({ Component: (await import('@/pages/StatisticsPage')).default }) },
      { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).default }) },
    ],
  },
])

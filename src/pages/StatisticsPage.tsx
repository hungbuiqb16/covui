import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { GameStatistics } from '@/features/profile'

/** /statistics – detailed results of the games played. */
export default function StatisticsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-4 lg:p-5">
      <PageHeader title="Thống kê chi tiết" fallback={ROUTES.PROFILE} />
      <GameStatistics />
    </div>
  )
}

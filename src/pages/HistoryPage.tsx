import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { GameHistory } from '@/features/profile'

/** /history – finished games, newest first. */
export default function HistoryPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-4 lg:p-5">
      <PageHeader title="Lịch sử ván đấu" fallback={ROUTES.PROFILE} />
      <GameHistory />
    </div>
  )
}

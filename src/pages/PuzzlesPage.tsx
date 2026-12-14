import { PageHeader } from '@/components/common/PageHeader'
import { PuzzleLobby, useDailyRollover } from '@/features/puzzles'

export default function PuzzlesPage() {
  useDailyRollover()

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-4 lg:p-5">
      <PageHeader title="Luyện tập" />
      <PuzzleLobby />
    </div>
  )
}

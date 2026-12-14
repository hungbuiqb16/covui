import { PageHeader } from '@/components/common/PageHeader'
import { LearnView } from '@/features/learn'

export default function LearnPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 lg:p-5">
      <PageHeader title="Học cờ vua" />
      <LearnView />
    </div>
  )
}

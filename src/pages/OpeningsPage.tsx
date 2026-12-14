import { useEffect } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { OpeningList, useBook } from '@/features/openings'

export default function OpeningsPage() {
  useEffect(() => useBook.getState().load(), [])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 lg:p-5">
      <PageHeader title="Khai cuộc" />
      <OpeningList />
    </div>
  )
}

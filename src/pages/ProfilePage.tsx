import { PageHeader } from '@/components/common/PageHeader'
import { ProfileView } from '@/features/profile'

export default function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 lg:p-5">
      <PageHeader title="Hồ sơ" />
      <ProfileView />
    </div>
  )
}

import { PageHeader } from '@/components/common/PageHeader'
import { SettingsList } from '@/features/settings'

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-4 lg:p-5">
      <PageHeader title="Cài đặt" />
      <SettingsList />
    </div>
  )
}

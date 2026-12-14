import { Navigate, useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { findSettingsSection } from '@/features/settings'

/** /settings/:section – one group of settings (account, appearance, board…). */
export default function SettingsSectionPage() {
  const section = findSettingsSection(useParams().section)
  if (!section) return <Navigate to={ROUTES.SETTINGS} replace />

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-4 lg:p-5">
      <PageHeader title={section.title} fallback={ROUTES.SETTINGS} />
      <section.Content />
    </div>
  )
}

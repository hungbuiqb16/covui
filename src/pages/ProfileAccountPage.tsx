import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { AccountSettings } from '@/features/settings'

/** /profile/account – change the nickname or delete the account. */
export default function ProfileAccountPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-4 lg:p-5">
      <PageHeader title="Tài khoản" fallback={ROUTES.PROFILE} />
      <AccountSettings />
    </div>
  )
}

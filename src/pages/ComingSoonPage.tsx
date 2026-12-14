import { Construction } from 'lucide-react'
import { useLocation } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { findNavItem } from '@/constants/navigation'

/** Placeholder for navigation entries that are not implemented yet. */
export default function ComingSoonPage() {
  const nav = findNavItem(useLocation().pathname)

  return (
    <div className="flex flex-1 flex-col p-4 lg:p-5">
      <div className="md:hidden">
        <PageHeader title={nav?.title ?? ''} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <Construction className="size-12 text-gold" />
        <h2 className="text-2xl font-semibold">{nav?.title}</h2>
        <p className="text-muted-foreground">{nav?.description} — đang được phát triển.</p>
      </div>
    </div>
  )
}

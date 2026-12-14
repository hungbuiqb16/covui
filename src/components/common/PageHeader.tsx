import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { ROUTES, type RoutePath } from '@/constants/routes'

/**
 * Back arrow + page title, as on a phone screen. Back = previous page, or `fallback` (Home by
 * default) when the page was opened directly.
 */
export function PageHeader({ title, fallback = ROUTES.HOME }: { title: string; fallback?: RoutePath | (string & {}) }) {
  const navigate = useNavigate()

  function goBack() {
    if ((window.history.state as { idx?: number } | null)?.idx) void navigate(-1)
    else void navigate(fallback)
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={goBack}
        aria-label="Quay lại"
        className="-ml-2 grid size-10 place-items-center rounded-full transition-colors hover:bg-foreground/5 active:bg-foreground/10"
      >
        <ArrowLeft className="size-6" strokeWidth={2.2} />
      </button>
      <h1 className="text-2xl font-bold">{title}</h1>
    </div>
  )
}

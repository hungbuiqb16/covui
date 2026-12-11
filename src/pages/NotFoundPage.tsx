import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'

export default function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-5xl font-bold">404</h2>
      <p className="text-muted-foreground">Không tìm thấy trang.</p>
      <Button asChild variant="outline">
        <Link to={ROUTES.HOME}>Về trang chủ</Link>
      </Button>
    </div>
  )
}

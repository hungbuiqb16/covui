import type { ComponentType, ReactNode } from 'react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/utils/cn'

type SectionCardProps = {
  title: string
  icon: ComponentType<{ className?: string; strokeWidth?: number }>
  iconClassName?: string
  /** `sm`: compact header for dense side panels. */
  size?: 'default' | 'sm'
  className?: string
  children: ReactNode
}

/** Card with a gold icon + title header, shared across features. */
export function SectionCard({ title, icon: Icon, iconClassName, size = 'default', className, children }: SectionCardProps) {
  const sm = size === 'sm'
  return (
    <Card className={cn('gap-1 rounded-2xl p-3 shadow-none', sm && 'gap-2 rounded-xl', className)}>
      <CardHeader className={cn('flex items-center gap-3 px-3 py-2', sm && 'gap-2 px-1 py-0.5')}>
        <Icon className={cn('size-6 text-gold', sm && 'size-4', iconClassName)} strokeWidth={2} />
        <CardTitle className={sm ? 'text-sm' : 'text-lg'}>{title}</CardTitle>
      </CardHeader>
      {children}
    </Card>
  )
}

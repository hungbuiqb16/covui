import { useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/utils/cn'

type SettingsDialogProps = {
  /** The row that opens the dialog. */
  trigger: ReactNode
  title: string
  description?: string
  className?: string
  /** Content, or a function of `close` for content that closes the dialog itself (e.g. on save). */
  children: ReactNode | ((close: () => void) => ReactNode)
}

export function SettingsDialog({ trigger, title, description, className, children }: SettingsDialogProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn('max-h-[90svh] overflow-y-auto sm:max-w-md', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {/* Always rendered so the dialog stays labelled for screen readers. */}
          <DialogDescription className={cn(!description && 'sr-only')}>{description ?? title}</DialogDescription>
        </DialogHeader>
        {typeof children === 'function' ? children(() => setOpen(false)) : children}
      </DialogContent>
    </Dialog>
  )
}

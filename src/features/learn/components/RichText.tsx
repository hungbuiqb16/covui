import { Fragment } from 'react'
import { cn } from '@/utils/cn'

/** Lesson text: paragraphs separated by a blank line, **bold** spans. */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('space-y-2 leading-relaxed', className)}>
      {text.split(/\n\s*\n/).map((para, i) => (
        <p key={i}>
          {para.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <b key={j} className="font-semibold text-foreground">
                {part.slice(2, -2)}
              </b>
            ) : (
              <Fragment key={j}>{part}</Fragment>
            ),
          )}
        </p>
      ))}
    </div>
  )
}

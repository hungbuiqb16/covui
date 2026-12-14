import * as React from 'react'
import { Slider as SliderPrimitive } from 'radix-ui'
import { cn } from '@/utils/cn'

/** Single-thumb slider (Radix). The thumb is large enough for a finger. */
function Slider({ className, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn('relative flex h-8 w-full touch-none items-center select-none data-[disabled]:opacity-50', className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 grow overflow-hidden rounded-full bg-foreground/10">
        <SliderPrimitive.Range className="absolute h-full bg-gradient-to-r from-[#ffc83d] to-[#e09b0c]" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={props['aria-label']}
        className="block size-6 rounded-full border-2 border-[#e09b0c] bg-white shadow-md transition-transform focus-visible:ring-4 focus-visible:ring-gold/40 focus-visible:outline-none active:scale-110"
      />
    </SliderPrimitive.Root>
  )
}

export { Slider }

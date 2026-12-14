import heroBanner from '@/assets/images/hero-banner.webp'
import { LearnView } from '@/features/learn'

export default function LearnPage() {
  return (
    <div className="relative">
      {/* Chess pieces at the top right (wide screens), fading into the page on the left and bottom. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 hidden h-48 overflow-hidden lg:block">
        <img
          src={heroBanner}
          alt=""
          className="absolute top-0 right-0 h-full w-[42rem] object-cover object-right [mask-image:linear-gradient(to_right,transparent,black_45%),linear-gradient(to_bottom,black_60%,transparent)] [mask-composite:intersect]"
        />
      </div>

      <div className="relative w-full space-y-5 p-4 lg:space-y-6 lg:px-10 lg:py-8">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground lg:max-w-2xl lg:text-base">
            Lộ trình học cờ vua từ cơ bản đến nâng cao, giúp bạn nắm vững kiến thức và cải thiện kỹ năng từng bước.
          </p>
        </div>
        <LearnView />
      </div>
    </div>
  )
}

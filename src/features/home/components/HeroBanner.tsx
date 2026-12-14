import { Play } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import heroBanner from '@/assets/images/hero-banner.webp'
import { ROUTES } from '@/constants/routes'

export function HeroBanner() {
  const navigate = useNavigate()

  return (
    <section className="relative min-h-[190px] overflow-hidden rounded-2xl border sm:min-h-[220px] bg-[#0b1120] text-white">
      {/* Background image: pieces sit on the right, dark empty area on the left holds the text */}
      <img
        src={heroBanner}
        alt=""
        aria-hidden
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover object-right"
      />
      {/* Darken the left side so text stays readable when the image is cropped on narrow screens */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b1120]/90 via-[#0b1120]/50 to-transparent md:via-transparent" />

      <div className="relative z-10 max-w-[62%] p-5 sm:max-w-[460px] sm:p-8">
        <h2 className="text-[1.75rem] leading-tight font-extrabold sm:text-4xl">
          Chơi cờ
          <br />
          cùng{' '}
          <span className="bg-gradient-to-b from-[#ffd36b] to-[#d9940f] bg-clip-text pr-1 italic text-transparent">AI</span>
        </h2>
        <p className="mt-2 text-sm leading-snug text-gray-300 sm:mt-3">
          Luyện tập, nâng cao kỹ năng với đối thủ AI thông minh
        </p>
        <Button
          onClick={() => navigate(ROUTES.PLAY)}
          className="mt-4 h-10 gap-2 rounded-full bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] px-5 text-sm font-bold text-[#1b1203] shadow-lg shadow-gold/20 hover:brightness-110 sm:mt-5 [&_svg]:size-4!"
        >
          <Play className="fill-current" strokeWidth={2} /> Chơi ngay
        </Button>
      </div>
    </section>
  )
}

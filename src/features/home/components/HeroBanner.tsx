import { Download, Play } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import heroBanner from '@/assets/images/hero-banner.webp'
import { ROUTES } from '@/constants/routes'

const RELEASES_URL = 'https://evphidkmqtytfnzpurqy.supabase.co/storage/v1/object/public/releases'

/** Android APKs in the public "releases" bucket of Supabase Storage; `download` makes them save as a file. */
const APP_DOWNLOADS = [
  { label: 'Tải app', url: `${RELEASES_URL}/app-covua.apk?download=CoVua.apk` },
  { label: 'Tải app Biển Đồng', url: `${RELEASES_URL}/biendong.apk?download=BienDong.apk` },
]

export function HeroBanner() {
  const navigate = useNavigate()

  return (
    <section className="relative min-h-[220px] overflow-hidden rounded-xl border bg-[#0b1120] text-white">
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

      <div className="relative z-10 max-w-[460px] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Chào mừng đến với</h2>
        <p className="mt-1 bg-gradient-to-b from-[#ffd36b] to-[#d9940f] bg-clip-text text-4xl font-extrabold text-transparent">
          Cờ Vua
        </p>
        <p className="mt-3 text-sm leading-relaxed text-gray-300">
          Chơi cờ với AI, luyện tập chiến thuật, học khai cuộc và nâng cao trình độ cờ vua mỗi ngày.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            onClick={() => navigate(ROUTES.PLAY)}
            className="h-10 gap-2 rounded-lg bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] px-6 text-sm font-semibold text-[#1b1203] shadow-lg shadow-gold/20 hover:brightness-110 [&_svg]:size-4!"
          >
            <Play strokeWidth={2} /> Bắt đầu chơi
          </Button>
          {APP_DOWNLOADS.map(({ label, url }) => (
            <Button
              key={url}
              asChild
              variant="outline"
              className="h-10 gap-2 rounded-lg border-white/30 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:text-white [&_svg]:size-4!"
            >
              <a href={url}>
                <Download strokeWidth={2} /> {label}
              </a>
            </Button>
          ))}
        </div>
      </div>
    </section>
  )
}

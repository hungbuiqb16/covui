import { CloudUpload, History, LogIn, MonitorSmartphone, Trophy, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '../store/useAuth'
import { LoginDialog } from './LoginDialog'

/** "Later" hides the prompt for this long. */
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000
const STORAGE_KEY = 'chessmaster-login-prompt-snoozed-until'

const BENEFITS = [
  { icon: Trophy, text: 'Giữ rating và lịch sử giải câu đố' },
  { icon: History, text: 'Lưu lại mọi ván đấu với AI' },
  { icon: MonitorSmartphone, text: 'Tiếp tục trên mọi thiết bị' },
]

const isSnoozed = () => Number(localStorage.getItem(STORAGE_KEY) ?? 0) > Date.now()

/** Banner asking guests to sign in so their progress is saved to their account. */
export function LoginPrompt() {
  const status = useAuth((s) => s.status)
  const [hidden, setHidden] = useState(isSnoozed)
  const [loginOpen, setLoginOpen] = useState(false)

  if (status !== 'signed-out' || hidden) return null

  const snooze = () => {
    localStorage.setItem(STORAGE_KEY, String(Date.now() + SNOOZE_MS))
    setHidden(true)
  }

  return (
    <section className="relative flex flex-col gap-4 rounded-xl border border-gold/30 bg-gold/5 p-4 pr-10 sm:flex-row sm:items-center sm:p-5 sm:pr-12">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
        <CloudUpload className="size-6" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">Đăng nhập để không mất tiến trình</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Bạn đang chơi với tư cách khách, dữ liệu chỉ lưu trên trình duyệt này và sẽ mất khi xoá dữ liệu hoặc đổi máy.
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {BENEFITS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-1.5">
              <Icon className="size-3.5 text-gold" strokeWidth={2.25} /> {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex shrink-0 gap-2">
        <Button variant="ghost" size="sm" onClick={snooze}>
          Để sau
        </Button>
        <Button
          size="sm"
          onClick={() => setLoginOpen(true)}
          className="gap-1.5 bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-semibold text-[#1b1203] hover:brightness-110"
        >
          <LogIn /> Đăng nhập
        </Button>
      </div>

      <button
        type="button"
        aria-label="Ẩn thông báo"
        onClick={snooze}
        className="absolute top-2.5 right-2.5 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" />
      </button>

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </section>
  )
}

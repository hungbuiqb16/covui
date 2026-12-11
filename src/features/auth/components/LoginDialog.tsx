import { Loader2, Mail, MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../store/useAuth'

type Props = { open: boolean; onOpenChange: (open: boolean) => void }

const errorMessage = (err: unknown) =>
  err instanceof Error && err.message ? `Đăng nhập thất bại: ${err.message}` : 'Đăng nhập thất bại, hãy thử lại.'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  )
}

/** Sign in with Google or an email magic link. */
export function LoginDialog({ open, onOpenChange }: Props) {
  const signInWithGoogle = useAuth((s) => s.signInWithGoogle)
  const signInWithEmail = useAuth((s) => s.signInWithEmail)
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState<'google' | 'email' | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSentTo(null)
      setError(null)
    }
    onOpenChange(next)
  }

  const google = async () => {
    setPending('google')
    setError(null)
    try {
      // Navigates away to Google on success.
      await signInWithGoogle()
    } catch (err) {
      setError(errorMessage(err))
      setPending(null)
    }
  }

  const sendLink = async (e: FormEvent) => {
    e.preventDefault()
    const address = email.trim()
    if (!address) return
    setPending('email')
    setError(null)
    try {
      await signInWithEmail(address)
      setSentTo(address)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Đăng nhập</DialogTitle>
          <DialogDescription>Lưu rating, lịch sử câu đố và ván đấu lên tài khoản để dùng trên mọi thiết bị.</DialogDescription>
        </DialogHeader>

        {sentTo ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <MailCheck className="size-10 text-green-500" />
            <p className="text-sm">
              Đã gửi link đăng nhập tới <span className="font-semibold">{sentTo}</span>.
            </p>
            <p className="text-xs text-muted-foreground">Mở email và bấm vào link để hoàn tất.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Button variant="outline" className="w-full gap-2" disabled={pending !== null} onClick={google}>
              {pending === 'google' ? <Loader2 className="animate-spin" /> : <GoogleIcon />}
              Tiếp tục với Google
            </Button>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              hoặc
              <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={sendLink} className="space-y-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="ban@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" className="w-full gap-2" disabled={pending !== null}>
                {pending === 'email' ? <Loader2 className="animate-spin" /> : <Mail />}
                Gửi link đăng nhập
              </Button>
            </form>
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  )
}

import { ArrowRight, Check, Crown, User } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { cn } from '@/utils/cn'
import { SKILL_LEVELS } from '../constants'
import { NICKNAME_MAX, useProfile, validateNickname, type SkillLevel } from '../store/useProfile'
import { applySkillLevel } from '../utils/skillLevel'

/** Splash artwork from public/, used as background. */
const BACKGROUND = '/splash.webp'

/**
 * Renders the app only once the player has a nickname and a level. On first launch it shows a
 * full-screen welcome page (no way around it): the nickname, then the level. Players who chose
 * their nickname before the level question existed only see the second step.
 */
export function NicknameGate({ children }: { children: ReactNode }) {
  const nickname = useProfile((s) => s.nickname)
  const level = useProfile((s) => s.level)
  if (nickname && level) return children
  return nickname ? <LevelScreen /> : <WelcomeScreen />
}

const GOLD_BUTTON =
  'flex h-14 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-lg font-bold text-[#1b1203] shadow-lg shadow-gold/25 transition hover:brightness-110 active:brightness-95 disabled:opacity-50'

function LevelScreen() {
  const nickname = useProfile((s) => s.nickname)
  const [picked, setPicked] = useState<SkillLevel | null>(null)

  return (
    <Frame compact>
      <h1 className="text-center text-2xl leading-tight font-bold">
        Chào <span className="text-gold">{nickname}</span>!
      </h1>
      <p className="mt-2 text-center text-sm text-white/70">
        Bạn chơi cờ ở mức nào? Cờ Vua sẽ chọn đối thủ và câu đố vừa sức. Elo sẽ tự điều chỉnh khi bạn chơi.
      </p>
      <div className="mt-5 grid gap-2" role="radiogroup" aria-label="Trình độ">
        {SKILL_LEVELS.map((l) => {
          const active = picked === l.id
          return (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setPicked(l.id)}
              className={cn(
                'flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors',
                active ? 'border-gold bg-gold/15' : 'border-white/15 bg-white/5 hover:bg-white/10',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{l.label}</span>
                <span className="block text-xs text-white/60">{l.description}</span>
              </span>
              <span className={cn('shrink-0 text-xs font-semibold tabular-nums', active ? 'text-gold' : 'text-white/50')}>{l.elo}</span>
              <span
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded-full border-2',
                  active ? 'border-gold bg-gold text-[#1b1203]' : 'border-white/40',
                )}
              >
                {active && <Check className="size-3.5" strokeWidth={3.5} />}
              </span>
            </button>
          )
        })}
      </div>
      <button type="button" disabled={!picked} onClick={() => picked && applySkillLevel(picked)} className={cn('mt-5 w-full', GOLD_BUTTON)}>
        Bắt đầu <ArrowRight className="size-5" strokeWidth={2.4} />
      </button>
    </Frame>
  )
}

function WelcomeScreen() {
  const setNickname = useProfile((s) => s.setNickname)
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const error = validateNickname(value)
  const showError = touched && !!error

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!error) setNickname(value)
  }

  return (
    <Frame>
      <NicknameContent value={value} setValue={setValue} submit={submit} showError={showError} error={error} />
    </Frame>
  )
}

/** Splash artwork with a dark card in the middle. `compact`: less room above, for a taller card. */
function Frame({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    // Always dark, whatever the app theme: it sits on the splash artwork.
    <main
      className={cn(
        'relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#08172b] px-6 pb-[calc(6dvh+env(safe-area-inset-bottom))] text-white',
        compact ? 'pt-[calc(14dvh+env(safe-area-inset-top))]' : 'pt-[calc(33dvh+env(safe-area-inset-top))]',
      )}
      // The artwork twice: its pieces raised to the top third, and its lower part (board, gold wave) at the bottom.
      style={{
        background: `url('${BACKGROUND}') center -36vw / 100% auto no-repeat, url('${BACKGROUND}') center bottom / 100% auto no-repeat, #08172b`,
      }}
    >
      {/* Darkens the artwork behind the card so the text stays readable. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, transparent 0%, transparent 30%, rgba(8,23,43,0.88) 44%, rgba(8,23,43,0.88) 72%, rgba(8,23,43,0.15) 100%)',
        }}
      />

      <section className="relative w-full max-w-sm rounded-[28px] border border-gold/45 bg-[#0b1426]/75 px-6 pt-7 pb-6 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-md">
        {children}
        <div aria-hidden className="mt-6 flex items-center justify-center gap-3">
          <span className="h-px w-24 bg-gradient-to-r from-transparent to-gold/70" />
          <Crown className="size-4 fill-gold text-gold" />
          <span className="h-px w-24 bg-gradient-to-l from-transparent to-gold/70" />
        </div>
      </section>
    </main>
  )
}

type NicknameContentProps = {
  value: string
  setValue: (v: string) => void
  submit: (e: FormEvent) => void
  showError: boolean
  error: string | null
}

function NicknameContent({ value, setValue, submit, showError, error }: NicknameContentProps) {
  return (
    <>
      <h1 className="text-center leading-tight font-bold">
        <span className="block text-[28px]">Chào mừng đến</span>
        <span className="block text-4xl text-gold">Cờ Vua!</span>
      </h1>
      <p className="mt-3 text-center text-white/70">
        Nhập nickname để bắt đầu
        <br />
        hành trình cờ vua của bạn.
      </p>

      <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
        <div className="grid gap-1.5">
          <div className="relative">
            <User
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-white/60"
              strokeWidth={1.8}
            />
            <input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Nickname của bạn"
              aria-label="Nickname"
              aria-invalid={showError}
              aria-describedby={showError ? 'nickname-error' : undefined}
              maxLength={NICKNAME_MAX}
              autoComplete="nickname"
              enterKeyHint="done"
              className={cn(
                'h-14 w-full rounded-2xl border bg-white/5 pr-4 pl-12 text-base text-white outline-none placeholder:text-white/45',
                'transition-[border-color,box-shadow] focus:border-gold focus:shadow-[0_0_0_3px_rgba(255,200,61,0.2)]',
                showError ? 'border-red-400/80' : 'border-gold/55',
              )}
            />
          </div>
          {showError && (
            <p id="nickname-error" className="px-1 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>

        <button type="submit" className={GOLD_BUTTON}>
          Xác nhận <ArrowRight className="size-5" strokeWidth={2.4} />
        </button>
      </form>
    </>
  )
}

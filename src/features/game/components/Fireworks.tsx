import { useEffect, useRef } from 'react'

export type FireworksVariant = 'full' | 'light'

type ShowConfig = {
  /** Total length of the show. */
  durationMs: number
  /** New rockets stop launching after this, so the last ones can fade. 0 = confetti only. */
  launchUntilMs: number
  /** Confetti pieces per corner jet. */
  confettiPerSide: number
  /** Sparks per firework burst. */
  sparksPerBurst: number
}

const SHOWS: Record<FireworksVariant, ShowConfig> = {
  // Game won, new record.
  full: { durationMs: 4500, launchUntilMs: 3000, confettiPerSide: 80, sparksPerBurst: 70 },
  // Puzzle solved: a short confetti pop with a couple of fireworks.
  light: { durationMs: 1800, launchUntilMs: 600, confettiPerSide: 35, sparksPerBurst: 45 },
}

const COLORS = ['#f5b82e', '#ffd36b', '#ff6b6b', '#4ade80', '#60a5fa', '#c084fc', '#f472b6', '#ffffff']
const GRAVITY = 0.12

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  /** Remaining life, 1 → 0. */
  life: number
  decay: number
  size: number
  /** Confetti: a spinning rectangle; sparks: a fading dot. */
  kind: 'spark' | 'confetti' | 'rocket'
  spin: number
  angle: number
  /** Rockets burst when they slow down to this vertical speed. */
  burstAt?: number
}

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]
const rand = (min: number, max: number) => min + Math.random() * (max - min)

function burst(particles: Particle[], x: number, y: number, count: number) {
  const color = pick(COLORS)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    const speed = rand(2, 6)
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      // Mostly the burst color, with a few white glints.
      color: Math.random() < 0.15 ? '#ffffff' : color,
      life: 1,
      decay: rand(0.012, 0.02),
      size: rand(1.5, 2.8),
      kind: 'spark',
      spin: 0,
      angle: 0,
    })
  }
}

function launchRocket(particles: Particle[], width: number, height: number) {
  particles.push({
    x: rand(width * 0.15, width * 0.85),
    y: height,
    vx: rand(-1, 1),
    vy: -rand(height / 70, height / 55),
    color: '#ffe6a3',
    life: 1,
    decay: 0,
    size: 2.5,
    kind: 'rocket',
    spin: 0,
    angle: 0,
    burstAt: rand(-3, -1),
  })
}

/** Two confetti jets from the bottom corners. */
function confetti(particles: Particle[], width: number, height: number, perSide: number) {
  for (const side of [0, 1]) {
    for (let i = 0; i < perSide; i++) {
      const dir = side === 0 ? 1 : -1
      particles.push({
        x: side === 0 ? 0 : width,
        y: height,
        vx: dir * rand(3, 11),
        vy: -rand(9, 17),
        color: pick(COLORS),
        life: 1,
        decay: rand(0.004, 0.008),
        size: rand(5, 9),
        kind: 'confetti',
        spin: rand(-0.3, 0.3),
        angle: rand(0, Math.PI),
      })
    }
  }
}

/** Full-screen fireworks and confetti (does not block clicks); calls `onDone` when the show is over. */
export function Fireworks({ variant = 'full', onDone }: { variant?: FireworksVariant; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    let width = 0
    let height = 0
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: Particle[] = []
    const show = SHOWS[variant]
    confetti(particles, width, height, show.confettiPerSide)
    const started = performance.now()
    let nextLaunch = started
    let frame = 0

    const tick = (now: number) => {
      const elapsed = now - started
      if (elapsed < show.launchUntilMs && now >= nextLaunch) {
        launchRocket(particles, width, height)
        nextLaunch = now + rand(180, 420)
      }

      ctx.clearRect(0, 0, width, height)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy

        if (p.kind === 'rocket') {
          p.vy += GRAVITY
          if (p.vy >= p.burstAt!) {
            burst(particles, p.x, p.y, show.sparksPerBurst)
            particles.splice(i, 1)
            continue
          }
          ctx.globalAlpha = 1
          ctx.fillStyle = p.color
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
          continue
        }

        if (p.kind === 'spark') {
          p.vx *= 0.97
          p.vy = p.vy * 0.97 + GRAVITY * 0.5
        } else {
          // Confetti flutters down slowly.
          p.vx *= 0.98
          p.vy = Math.min(p.vy + GRAVITY * 1.5, 3.5)
          p.angle += p.spin
        }
        p.life -= p.decay
        if (p.life <= 0 || p.y > height + 20) {
          particles.splice(i, 1)
          continue
        }

        ctx.globalAlpha = Math.min(1, p.life * 1.5)
        ctx.fillStyle = p.color
        if (p.kind === 'spark') {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.angle)
          // Squash on one axis to fake the paper turning over.
          ctx.fillRect(-p.size / 2, (-p.size / 4) * Math.abs(Math.cos(p.angle * 2)), p.size, (p.size / 2) * Math.abs(Math.cos(p.angle * 2)) + 1)
          ctx.restore()
        }
      }
      ctx.globalAlpha = 1

      if (elapsed < show.durationMs || particles.length) frame = requestAnimationFrame(tick)
      else onDone()
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [variant, onDone])

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-50 size-full" />
}

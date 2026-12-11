/**
 * Game sounds.
 *
 * By default they are synthesized with Web Audio to imitate a wooden piece knocking on a
 * wooden board (no audio assets or licenses needed). Recorded samples can override any of
 * them: drop a file named after the sound kind (e.g. `move.mp3`, `.ogg` or `.wav`, lower case)
 * into src/assets/sounds/.
 */
import { useBoardAppearance } from '../appearance/useBoardAppearance'
import type { Move } from '../types'

/**
 * - moves: `move`, `capture`, `castle`, `check`, `promote`, `illegal` (dropped on a square it cannot go to)
 * - game: `start`, `end` (loss / draw), `win`, `lowtime` (player's clock under 10 s)
 * - help & puzzles: `hint`, `success`, `wrong`
 */
export type SoundKind =
  | 'start'
  | 'move'
  | 'capture'
  | 'castle'
  | 'check'
  | 'promote'
  | 'illegal'
  | 'end'
  | 'win'
  | 'lowtime'
  | 'hint'
  | 'success'
  | 'wrong'

/** Sound matching a move (a check wins over a promotion, which wins over a capture). */
export function moveSoundKind(move: Move): SoundKind {
  if (move.san.endsWith('+') || move.san.endsWith('#')) return 'check'
  if (move.promotion) return 'promote'
  if (move.captured) return 'capture'
  if (move.isKingsideCastle() || move.isQueensideCastle()) return 'castle'
  return 'move'
}

const samples: Partial<Record<SoundKind, string>> = {}
for (const [path, url] of Object.entries(
  import.meta.glob<string>('/src/assets/sounds/*.{mp3,ogg,wav}', { eager: true, query: '?url', import: 'default' }),
)) {
  const name = /\/([a-z]+)\.\w+$/.exec(path)?.[1]
  if (name) samples[name as SoundKind] = url
}

let ctx: AudioContext | undefined
let noise: AudioBuffer | undefined

function audio(): AudioContext | undefined {
  if (typeof AudioContext === 'undefined') return undefined
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Short white-noise buffer, reused for every knock. */
function noiseBuffer(ac: AudioContext): AudioBuffer {
  if (!noise) {
    noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.05), ac.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

/** Gain node with a percussive envelope (≈1 ms attack, exponential decay). */
function envelope(ac: AudioContext, start: number, peak: number, decay: number): GainNode {
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(peak, start + 0.001)
  g.gain.exponentialRampToValueAtTime(0.0001, start + decay)
  g.connect(ac.destination)
  return g
}

type KnockOptions = {
  at?: number
  /** Overall loudness. */
  gain?: number
  /** Pitch of the board's body resonance (lower = heavier piece / thicker board). */
  body?: number
  /** Centre frequency of the contact click (higher = harder, sharper). */
  click?: number
}

/**
 * A wooden knock: a filtered noise "click" for the contact, plus two damped resonant
 * modes for the board body.
 */
function knock(ac: AudioContext, { at = 0, gain = 1, body = 190, click = 2200 }: KnockOptions = {}) {
  const t = ac.currentTime + at

  // Contact click
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac)
  const band = ac.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = click
  band.Q.value = 1.4
  src.connect(band).connect(envelope(ac, t, 0.55 * gain, 0.035))
  src.start(t)
  src.stop(t + 0.05)

  // Body resonance (fundamental + an inharmonic overtone, as in wood)
  for (const [ratio, level, decay] of [
    [1, 0.5, 0.09],
    [2.7, 0.18, 0.05],
  ] as const) {
    const osc = ac.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(body * ratio * 1.08, t)
    osc.frequency.exponentialRampToValueAtTime(body * ratio, t + 0.03)
    osc.connect(envelope(ac, t, level * gain, decay))
    osc.start(t)
    osc.stop(t + decay + 0.02)
  }
}

/** Soft sine tone, used for game start/end and the check signal. */
function chime(ac: AudioContext, freq: number, at: number, duration = 0.25, gain = 0.15) {
  const t = ac.currentTime + at
  const osc = ac.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = freq
  osc.connect(envelope(ac, t, gain, duration))
  osc.start(t)
  osc.stop(t + duration + 0.02)
}

export function playSound(kind: SoundKind) {
  const sample = samples[kind]
  if (sample) {
    void new Audio(sample).play().catch(() => undefined)
    return
  }

  const ac = audio()
  if (!ac) return
  switch (kind) {
    case 'move':
      knock(ac)
      break
    case 'capture':
      // Two pieces colliding: a sharper, louder clack and a heavier thud.
      knock(ac, { gain: 1.3, click: 3200, body: 160 })
      knock(ac, { at: 0.018, gain: 0.7, click: 1800, body: 210 })
      break
    case 'castle':
      knock(ac)
      knock(ac, { at: 0.11, gain: 0.85, body: 205 })
      break
    case 'check':
      knock(ac)
      chime(ac, 880, 0.04, 0.18, 0.1)
      break
    case 'start':
    case 'end':
      for (const [i, f] of (kind === 'start' ? [523, 784] : [784, 659, 523]).entries()) chime(ac, f, i * 0.12)
      break
    case 'success':
      // Rising major arpeggio.
      for (const [i, f] of [523, 659, 784, 1047].entries()) chime(ac, f, i * 0.07, 0.22, 0.12)
      break
    case 'win':
      for (const [i, f] of [523, 659, 784, 1047, 1319].entries()) chime(ac, f, i * 0.1, 0.35, 0.13)
      break
    case 'promote':
      knock(ac)
      chime(ac, 660, 0.04, 0.12, 0.1)
      chime(ac, 990, 0.12, 0.2, 0.1)
      break
    case 'illegal':
      chime(ac, 180, 0, 0.12, 0.16)
      break
    case 'lowtime':
      chime(ac, 1000, 0, 0.08, 0.12)
      chime(ac, 1000, 0.15, 0.08, 0.12)
      break
    case 'hint':
      chime(ac, 784, 0, 0.18, 0.1)
      chime(ac, 1175, 0.09, 0.25, 0.1)
      break
    case 'wrong':
      // Two low, slightly dissonant notes going down.
      chime(ac, 311, 0, 0.16, 0.14)
      chime(ac, 233, 0.12, 0.28, 0.14)
      break
  }
}

/** Play a sound unless the player turned sounds off (board appearance settings). */
export function playSoundIfOn(kind: SoundKind) {
  if (useBoardAppearance.getState().sound) playSound(kind)
}

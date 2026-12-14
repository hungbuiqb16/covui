import type { Color } from '@/features/game'

/** Bumped on incompatible changes; phones on different versions refuse to play together. */
export const PROTOCOL_VERSION = 1

/**
 * Messages between the two phones (JSON). The room's creator (host) decides the game settings:
 *
 * guest → host: hello (once connected, with the guest's nickname)
 * host → guest: start (with the host's nickname) (the guest's color and the time control), again for each rematch
 * both ways during a game: move, resign, draw-offer, draw-answer, flag, then rematch
 */
export type Message =
  | { t: 'hello'; v: number; name?: string }
  | { t: 'start'; v: number; color: Color; minutes: number; increment: number; name?: string }
  | { t: 'move'; uci: string; ply: number; clock: number }
  | { t: 'resign' }
  | { t: 'draw-offer' }
  | { t: 'draw-answer'; accept: boolean }
  | { t: 'flag' }
  | { t: 'rematch' }

/** Optional nickname: a short string, or nothing. */
const nameOf = (v: unknown) => (typeof v === 'string' && v.trim() ? { name: v.trim().slice(0, 40) } : {})

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Parses a received message; null when it is not one we understand. */
export function parseMessage(data: string): Message | null {
  let m: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(data)
    if (typeof parsed !== 'object' || parsed === null) return null
    m = parsed as Record<string, unknown>
  } catch {
    return null
  }
  switch (m.t) {
    case 'hello':
      return isNum(m.v) ? { t: 'hello', v: m.v, ...nameOf(m.name) } : null
    case 'start':
      return isNum(m.v) && (m.color === 'w' || m.color === 'b') && isNum(m.minutes) && isNum(m.increment)
        ? { t: 'start', v: m.v, color: m.color, minutes: m.minutes, increment: m.increment, ...nameOf(m.name) }
        : null
    case 'move':
      return typeof m.uci === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m.uci) && isNum(m.ply) && isNum(m.clock)
        ? { t: 'move', uci: m.uci, ply: m.ply, clock: m.clock }
        : null
    case 'draw-answer':
      return typeof m.accept === 'boolean' ? { t: 'draw-answer', accept: m.accept } : null
    case 'resign':
    case 'draw-offer':
    case 'flag':
    case 'rematch':
      return { t: m.t }
    default:
      return null
  }
}

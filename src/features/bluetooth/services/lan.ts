import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

/**
 * Native link over the local network (android/app/src/main/java/com/neko/covui/LanPlugin.java):
 * one phone opens a room on a TCP port, the other types its IP address. Both on the same Wi-Fi
 * (or one phone's hotspot); no internet needed.
 */
export type LanEvents = {
  connected: Record<string, never>
  disconnected: Record<string, never>
  message: { data: string }
}

type LanPlugin = {
  getInfo(): Promise<{ ip: string | null }>
  /** Opens a room; `ip` is null when the phone is on no local network. */
  host(options: { port: number }): Promise<{ ip: string | null; port: number }>
  join(options: { host: string; port: number }): Promise<void>
  send(options: { data: string }): Promise<void>
  close(): Promise<void>
  addListener<E extends keyof LanEvents>(event: E, listener: (data: LanEvents[E]) => void): Promise<PluginListenerHandle>
}

export const Lan = registerPlugin<LanPlugin>('Lan')

export const isLanSupported = () => Capacitor.getPlatform() === 'android'

/** Port a room opens on; shown to the friend only when another one had to be used. */
export const LAN_PORT = 47800

export function formatAddress(ip: string, port: number) {
  return port === LAN_PORT ? ip : `${ip}:${port}`
}

/** "192.168.1.23" or "192.168.1.23:47801" → host and port; null if it isn't an IPv4 address. */
export function parseAddress(text: string): { host: string; port: number } | null {
  const m = /^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?$/.exec(text.trim().replace(/,/g, '.'))
  if (!m) return null
  if (m[1].split('.').some((part) => Number(part) > 255)) return null
  const port = m[2] ? Number(m[2]) : LAN_PORT
  if (port < 1 || port > 65535) return null
  return { host: m[1], port }
}

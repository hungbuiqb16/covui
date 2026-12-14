import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

/**
 * Native two-player link (android/app/src/main/java/com/neko/covui/NearbyPlugin.java), built on
 * Google Nearby Connections: Bluetooth + Wi-Fi between phones close to each other, no internet.
 */
export type NearbyEvents = {
  endpointFound: { endpointId: string; name: string }
  endpointLost: { endpointId: string }
  connected: { endpointId: string; name: string }
  connectionFailed: { endpointId: string; code: string }
  disconnected: { endpointId: string }
  message: { endpointId: string; data: string }
}

type NearbyPlugin = {
  /** Asks for the permissions this Android version needs; also tells whether Bluetooth and location are on. */
  ensurePermissions(): Promise<{ granted: boolean; bluetoothOn?: boolean; locationOn?: boolean }>
  /** Opens a room other phones can find, named after the player. */
  startAdvertising(options: { name: string }): Promise<void>
  startDiscovery(): Promise<void>
  stopSearching(): Promise<void>
  stopAll(): Promise<void>
  connect(options: { endpointId: string; name: string }): Promise<void>
  disconnect(options: { endpointId: string }): Promise<void>
  send(options: { endpointId: string; data: string }): Promise<void>
  addListener<E extends keyof NearbyEvents>(event: E, listener: (data: NearbyEvents[E]) => void): Promise<PluginListenerHandle>
}

export const Nearby = registerPlugin<NearbyPlugin>('Nearby')

/** Only the Android app has the native side. */
export const isNearbySupported = () => Capacitor.getPlatform() === 'android'

/** Error code from the plugin (a Nearby status name such as "STATUS_BLUETOOTH_ERROR"), if any. */
export function nearbyErrorCode(err: unknown): string {
  return typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : ''
}

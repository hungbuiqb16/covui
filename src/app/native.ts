import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'

/** Android hardware back button: go back in history, or exit the app on the first page. */
export function setupNativeBackButton() {
  if (!Capacitor.isNativePlatform()) return
  void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else void CapacitorApp.exitApp()
  })
}

const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || !!target.closest('input, textarea, [contenteditable="true"]'))

/**
 * Blocks the browser's long-press behaviours that make the app feel like a web page: dragging a
 * link or image (Android shows its URL) and the context menu. Text fields keep theirs (paste…).
 */
export function disableWebLongPress() {
  document.addEventListener('dragstart', (e) => {
    if (!editable(e.target)) e.preventDefault()
  })
  document.addEventListener('contextmenu', (e) => {
    if (!editable(e.target)) e.preventDefault()
  })
}

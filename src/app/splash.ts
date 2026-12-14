import { Capacitor } from '@capacitor/core'

/** How long the splash stays at least in the Android app (ms since launch); the web hides it as soon as it can. */
const MIN_NATIVE_MS = 1500
/** Time for the progress bar to fill up, then for the splash to fade out (ms). */
const FILL_MS = 300
const FADE_MS = 400

/** Fill the progress bar, then fade out and remove the splash of index.html once the app is up. */
export function hideSplash() {
  const splash = document.getElementById('splash')
  if (!splash) return
  const fill = document.getElementById('splash-fill')
  const wait = Capacitor.isNativePlatform() ? Math.max(0, MIN_NATIVE_MS - performance.now()) : 0

  setTimeout(() => {
    if (fill) {
      // Continue from where the loading animation is, up to 100%.
      fill.style.width = getComputedStyle(fill).width
      fill.style.animation = 'none'
      fill.style.transition = `width ${FILL_MS}ms ease-out`
      requestAnimationFrame(() => (fill.style.width = '100%'))
    }
    setTimeout(
      () => {
        splash.style.opacity = '0'
        setTimeout(() => splash.remove(), FADE_MS)
      },
      fill ? FILL_MS : 0,
    )
  }, wait)
}

/** Every key the app saves in localStorage starts with this. */
const STORAGE_PREFIX = 'chessmaster-'

function wipeStorage() {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(STORAGE_PREFIX)) keys.push(key)
  }
  for (const key of keys) localStorage.removeItem(key)
}

/**
 * Deletes the local account: the nickname and everything saved on this device (games, puzzle
 * rating and history, custom puzzles, analysis board, settings), then restarts the app on the
 * welcome screen.
 *
 * Some stores flush pending saves when the page is hidden; the wipe is repeated on `pagehide`,
 * after those listeners, so nothing is written back during the reload.
 */
export function deleteAccount() {
  wipeStorage()
  window.addEventListener('pagehide', wipeStorage)
  window.location.replace('/')
}

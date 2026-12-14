import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'

/** Installed app version on Android (versionName + versionCode); null on the web. */
export function useAppVersion() {
  const [version, setVersion] = useState<string | null>(null)

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let active = true
    void CapacitorApp.getInfo().then((info) => {
      if (active) setVersion(`${info.version} (${info.build})`)
    })
    return () => {
      active = false
    }
  }, [])

  return version
}

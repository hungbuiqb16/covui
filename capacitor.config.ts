import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.neko.covui',
  appName: 'Cờ Vua',
  webDir: 'dist',
  android: {
    // Transparent WebView: the native splash image (window background) shows until the page paints.
    backgroundColor: '#00000000',
  },
}

export default config

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/app/App'
// Bundled so text looks (and measures) the same on every phone, whatever its system font.
import '@fontsource-variable/inter/wght.css'
import '@/styles/global.css'
import { disableWebLongPress, setupNativeBackButton } from '@/app/native'
import { hideSplash } from '@/app/splash'

setupNativeBackButton()
disableWebLongPress()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

hideSplash()

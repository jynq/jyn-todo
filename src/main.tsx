import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { startAccount } from './account/account-store'
import { App } from './App'
import { receiveFromTab, saveNow } from './store/data-store'
import { applyThemeColor } from './theme/theme'

applyThemeColor()
startAccount()
window.addEventListener('storage', receiveFromTab)
window.addEventListener('pagehide', saveNow)
document.addEventListener('visibilitychange', saveNow)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

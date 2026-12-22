import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/host-grotesk'
import './index.css'
import App from './App.tsx'
import { readInitialLocale } from './i18n/locale'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// O build entrega a página já montada em português; só quem escolheu inglês (e o
// servidor de desenvolvimento, que não a monta) começa do zero.
if (root.hasChildNodes() && readInitialLocale() === 'pt') hydrateRoot(root, app)
else createRoot(root).render(app)

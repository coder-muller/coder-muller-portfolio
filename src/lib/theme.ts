import { flushSync } from 'react-dom'
import { spread } from './spread'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const PAGE: Record<Theme, string> = { light: '#ffffff', dark: '#111111' }
const DARK_QUERY = '(prefers-color-scheme: dark)'

// Sem escolha salva, o tema segue o sistema. O script inline no index.html
// aplica a escolha salva antes da primeira pintura.
export function resolvedTheme(): Theme {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'light' || chosen === 'dark') return chosen
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

export function subscribeTheme(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY)
  mq.addEventListener('change', onChange)
  window.addEventListener('themechange', onChange)
  return () => {
    mq.removeEventListener('change', onChange)
    window.removeEventListener('themechange', onChange)
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute('content', PAGE[theme])
  }
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // sem storage, a escolha vale só para esta visita
  }
  window.dispatchEvent(new Event('themechange'))
}

// O calendário embutido guarda o tema na mesma chave: trocar lá dentro, pelo
// menu dele, troca aqui também.
function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY) return
  if (e.newValue === 'light' || e.newValue === 'dark') apply(e.newValue)
  else {
    delete document.documentElement.dataset.theme
    window.dispatchEvent(new Event('themechange'))
  }
}
if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)

/** Troca o tema; o novo se espalha em pontinhos a partir de `from`. */
export function setTheme(theme: Theme, from: HTMLElement) {
  if (!document.startViewTransition) return apply(theme)
  spread(from)
  const change = document.startViewTransition(() => flushSync(() => apply(theme)))

  // durante a onda, o navegador entrega os cliques à página, não ao botão
  const again = (e: MouseEvent) => {
    const box = from.getBoundingClientRect()
    const inside =
      e.clientX >= box.left &&
      e.clientX <= box.right &&
      e.clientY >= box.top &&
      e.clientY <= box.bottom
    if (inside && e.target === document.documentElement) from.click()
  }
  document.addEventListener('click', again)
  change.finished.finally(() => document.removeEventListener('click', again))
}

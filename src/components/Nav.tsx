import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useSection } from '../hooks/useSection'
import { useLocale } from '../i18n/locale'
import ThemeIcon from './ThemeIcon'
import { resolvedTheme, setTheme, subscribeTheme } from '../lib/theme'

const SECTIONS = ['work', 'services', 'about', 'contact'] as const
/** quanto a rolagem precisa andar para o menu sair ou voltar, em px */
const NUDGE = 6

export default function Nav() {
  const { locale, t, setLocale } = useLocale()
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, () => 'light')
  const current = useSection(SECTIONS)
  const bar = useRef<HTMLElement>(null)

  // O menu acompanha a página: some ao descer, para não cobrir o trabalho, e
  // volta assim que a pessoa sobe. Só atributos mudam, nada é renderizado de novo.
  useEffect(() => {
    const el = bar.current!
    let last = window.scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const y = Math.max(window.scrollY, 0)
      el.toggleAttribute('data-stuck', y > 8)
      if (y <= el.offsetHeight) el.removeAttribute('data-away')
      else if (y > last + NUDGE) el.setAttribute('data-away', '')
      else if (y < last - NUDGE) el.removeAttribute('data-away')
      else return
      last = y
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <header ref={bar} className="bar">
      <div className="nav wrap">
        <a href="#content" className="skip">
          {t.nav.skip}
        </a>
        <a href="#top">Guilherme Müller</a>
        <nav aria-label={t.nav.menu}>
          {SECTIONS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              className={id === 'contact' ? undefined : 'wide'}
              aria-current={current === id ? 'location' : undefined}
            >
              {t.nav[id]}
            </a>
          ))}
          <button
            type="button"
            aria-label={t.nav.language}
            lang={locale === 'pt' ? 'en' : 'pt-BR'}
            onClick={() => setLocale(locale === 'pt' ? 'en' : 'pt')}
          >
            {locale === 'pt' ? 'EN' : 'PT'}
          </button>
          <button
            type="button"
            aria-label={theme === 'dark' ? t.nav.themeLight : t.nav.themeDark}
            title={theme === 'dark' ? t.nav.themeLight : t.nav.themeDark}
            onClick={(e) => setTheme(theme === 'dark' ? 'light' : 'dark', e.currentTarget)}
          >
            <ThemeIcon />
          </button>
        </nav>
      </div>
    </header>
  )
}

import { useSyncExternalStore } from 'react'
import { useLocale } from '../i18n/locale'
import ThemeIcon from './ThemeIcon'
import { resolvedTheme, setTheme, subscribeTheme } from '../lib/theme'

export default function Nav() {
  const { locale, t, setLocale } = useLocale()
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, () => 'light')

  return (
    <header className="nav wrap">
      <a href="#content" className="skip">
        {t.nav.skip}
      </a>
      <a href="#top">Guilherme Müller</a>
      <nav aria-label={t.nav.menu}>
        <a href="#work" className="wide">
          {t.nav.work}
        </a>
        <a href="#services" className="wide">
          {t.nav.services}
        </a>
        <a href="#contact">{t.nav.contact}</a>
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
    </header>
  )
}

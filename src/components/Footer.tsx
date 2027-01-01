import { usePaused } from '../hooks/useReduced'
import { socials } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import { setPaused } from '../lib/motion'
import Out from './Out'

export default function Footer() {
  const { t } = useLocale()
  const paused = usePaused()
  return (
    <footer className="footer wrap">
      <ul>
        {socials.map((s) => (
          <li key={s.label}>
            <Out href={s.href}>
              {s.label}
              <span className="handle">{s.handle}</span>
            </Out>
          </li>
        ))}
      </ul>
      {/* as demonstrações andam sozinhas: quem quiser, para todas daqui */}
      <button type="button" className="pause" onClick={() => setPaused(!paused)}>
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          {paused ? (
            <path d="M4.500 2.900v10.200a.7.7 0 0 0 1.070.6l8-5.100a.7.7 0 0 0 0-1.200l-8-5.100a.7.7 0 0 0-1.070.6Z" />
          ) : (
            <path d="M3.500 3.200c0-.4.300-.7.700-.7h1.800c.4 0 .7.300.7.700v9.600c0 .4-.3.700-.7.700H4.200a.7.700 0 0 1-.7-.7Zm5.800 0c0-.4.300-.7.700-.7h1.800c.4 0 .7.300.7.700v9.600c0 .4-.3.700-.7.700H10a.7.700 0 0 1-.7-.7Z" />
          )}
        </svg>
        {paused ? t.footer.play : t.footer.pause}
      </button>
    </footer>
  )
}

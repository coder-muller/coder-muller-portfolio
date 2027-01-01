import { socials } from '../i18n/content'
import Out from './Out'

export default function Footer() {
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
    </footer>
  )
}

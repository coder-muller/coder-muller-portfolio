import { socials } from '../i18n/content'

export default function Footer() {
  return (
    <footer className="footer wrap">
      <ul>
        {socials.map((s) => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noopener noreferrer">
              {s.label}
              <span>{s.handle}</span>
            </a>
          </li>
        ))}
      </ul>
    </footer>
  )
}

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { EMAIL, socials } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import Picture from './Picture'

export default function Contact() {
  const { t } = useLocale()
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL)
    } catch {
      return
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  // a luz do pôr do sol acompanha o cursor e, sem ele, volta para o sol
  function light(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`)
    e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`)
  }
  function rest(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.removeProperty('--x')
    e.currentTarget.style.removeProperty('--y')
  }

  return (
    <section id="contact" className="contact">
      <div className="canvas dusk" onPointerMove={light} onPointerLeave={rest}>
        <Picture
          name="/work/turner-dusk"
          widths={[1200, 1760, 2400]}
          phone={912}
          sizes="max(100vw, 1750px)"
          alt=""
          loading="lazy"
          className="art"
        />
        <span className="glow" aria-hidden />
        <div className="dusk-text">
          <h2>{t.contact.title[0]}</h2>
          <p className="medium">{t.contact.title[1]}</p>
          <p className="actions">
            <a href={`mailto:${EMAIL}`} className="call">
              {t.contact.write}
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path
                  d="M3.500 10h13M11 4.500l5.500 5.500-5.500 5.500"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
            <button type="button" onClick={copy} aria-live="polite" className="link">
              {copied ? t.contact.copied : EMAIL}
            </button>
          </p>
        </div>
      </div>
      <footer className="wrap">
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
        <p className="soft">{t.credit}</p>
      </footer>
    </section>
  )
}

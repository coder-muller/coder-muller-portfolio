import { useEffect, useRef, useState } from 'react'
import { EMAIL } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import Sky from './Sky'

export default function Contact() {
  const { t } = useLocale()
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL)
    } catch {
      // sem acesso à área de transferência, o clique ainda leva a algum lugar
      window.location.href = `mailto:${EMAIL}`
      return
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section id="contact" className="contact">
      <div className="dusk">
        <Sky mode="dusk" x={0.72} horizon={0.78} size={124} reach={600} bleed={[160, 0]} />
        <div className="dusk-text" data-reveal="">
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
            <button
              type="button"
              onClick={copy}
              className="link copy"
              data-copied={copied || undefined}
              aria-label={`${t.contact.copy}: ${EMAIL}`}
            >
              <span className="copy-text">
                <span>{EMAIL}</span>
                <span aria-hidden>{t.contact.copied}</span>
              </span>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <g className="copy-sheets">
                  <rect x="7" y="7" width="9.500" height="9.500" rx="2.200" />
                  <path d="M13 4.500H5.700A2.200 2.200 0 0 0 3.500 6.700V13" />
                </g>
                <path className="copy-done" d="m4.500 10.500 3.600 3.600 7.400-8" pathLength={1} />
              </svg>
            </button>
            <span role="status" className="sr-only">
              {copied ? t.contact.copied : ''}
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}

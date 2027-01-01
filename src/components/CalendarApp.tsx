import { useEffect, useRef, useState } from 'react'
import { useMedia } from '../hooks/useMedia'
import { usePaused } from '../hooks/useReduced'
import { useLocale } from '../i18n/locale'

const PAGE = '/calendar/index.html'

// Largura em que o layout de computador respira; abaixo dela, ele encolhe.
const COMFORT = 1040

// O próprio Müller Calendar, com dados de exemplo e um cursor que o usa sozinho
// (ver calendar/README.md). É só para assistir.
export default function CalendarApp() {
  const { t } = useLocale()
  // no celular, o app aparece dentro de um
  const phone = useMedia('(max-width: 767px)')
  const root = useRef<HTMLDivElement>(null)
  const app = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const paused = usePaused()
  const [load, setLoad] = useState(false)
  const [ready, setReady] = useState(false)

  // o portfólio aparece primeiro; o app começa a carregar em seguida
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        const start = () => setTimeout(() => setLoad(true), 200)
        if (document.readyState === 'complete') start()
        else window.addEventListener('load', start, { once: true })
      },
      { rootMargin: '600px' },
    )
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    // a origem basta: o Safari não informa a janela de onde a mensagem veio
    const listen = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data === 'calendar-ready') setReady(true)
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [])

  // a pausa do rodapé chega ao cursor lá dentro (ver calendar/demo.ts)
  useEffect(() => {
    if (!ready) return
    frame.current?.contentWindow?.postMessage(
      paused ? 'calendar-pause' : 'calendar-play',
      location.origin,
    )
  }, [paused, ready])

  useEffect(() => {
    if (phone) return
    const box = root.current!
    const el = app.current!
    const observer = new ResizeObserver(() => {
      const scale = Math.min(box.clientWidth / COMFORT, 1)
      el.style.width = `${100 / scale}%`
      el.style.height = `${100 / scale}%`
      el.style.transform = scale < 1 ? `scale(${scale})` : ''
    })
    observer.observe(box)
    return () => {
      observer.disconnect()
      el.removeAttribute('style')
    }
  }, [phone])

  return (
    <div
      ref={root}
      className="window"
      data-ready={ready || undefined}
      role="img"
      aria-label={t.work.calendar.alt}
    >
      <div ref={app} className="window-app">
        <div className="window-screen">
          <p className="phone-status" aria-hidden>
            <span>9:41</span>
            <i />
            <svg viewBox="0 0 27 13">
              <rect
                x="0.5"
                y="0.5"
                width="22"
                height="12"
                rx="3.8"
                fill="none"
                stroke="currentColor"
                opacity="0.4"
              />
              <rect x="2" y="2" width="19" height="9" rx="2.4" fill="currentColor" />
              <path
                d="M24 4.500v4c.9-.3 1.500-1.100 1.500-2s-.6-1.700-1.500-2Z"
                fill="currentColor"
                opacity="0.5"
              />
            </svg>
          </p>
          {load && <iframe ref={frame} src={PAGE} title={t.work.calendar.alt} tabIndex={-1} />}
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, type ReactNode } from 'react'
import { useReduced } from '../hooks/useReduced'
import { useLocale } from '../i18n/locale'
import Dither from './Dither'

// Medidas em pontos do macOS (--u), as mesmas do notch: a tela tem 1512 por 982.
// O estado do CSS é o final, com a câmera junto do notch; a abertura parte do Mac
// fechado e chega nele, então ao terminar não sobra nenhuma transformação.
const PANEL = 452
const HINGE = 1046
const FAR = 0.215
const CLOSED = -89
const OPEN = 18

const TOTAL = 3000
const LID = [100, 1500]
const LIGHT = [700, 500]
const CAMERA = [1250, 1750]
/** o notch acorda um pouco antes de a câmera parar */
const WAKE = TOTAL - 350

const STEPS = 90

const part = (ms: number, [start, length]: number[]) =>
  Math.min(Math.max((ms - start) / length, 0), 1)
const glide = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2)

export default function Macbook({ children, onOpen }: { children: ReactNode; onOpen: () => void }) {
  const { locale } = useLocale()
  const reduced = useReduced()
  const root = useRef<HTMLDivElement>(null)
  const camera = useRef<HTMLDivElement>(null)
  const lid = useRef<HTMLDivElement>(null)
  const night = useRef<HTMLSpanElement>(null)
  const opened = useRef(onOpen)

  useEffect(() => {
    if (reduced) return opened.current()
    const el = root.current!
    // onde a dobradiça fica no começo, em pontos a partir do alto do painel
    const rest = (0.66 * el.clientHeight * PANEL) / el.clientWidth
    const steps = Array.from({ length: STEPS + 1 }, (_, i) => {
      const ms = (i / STEPS) * TOTAL
      const near = glide(part(ms, CAMERA))
      const lift = CLOSED + (OPEN - CLOSED) * glide(part(ms, LID))
      // zoom em proporção, não em soma: a aproximação parece ter velocidade constante
      const scale = FAR ** (1 - near)
      const y = ((rest - HINGE) * (1 - scale)) / (1 - FAR)
      return {
        camera: `translateY(calc(${y} * var(--u))) scale3d(${scale}, ${scale}, ${scale}) rotateX(${-OPEN * (1 - near)}deg)`,
        lid: `rotateX(${lift * (1 - near)}deg)`,
      }
    })
    const timing = { duration: TOTAL, fill: 'backwards' as const }
    const moves = [
      camera.current!.animate({ transform: steps.map((s) => s.camera) }, timing),
      lid.current!.animate({ transform: steps.map((s) => s.lid) }, timing),
      night.current!.animate(
        { opacity: [1, 0] },
        { duration: LIGHT[1], delay: LIGHT[0], fill: 'backwards', easing: 'ease-out' },
      ),
    ]
    moves.forEach((move) => move.pause())
    el.dataset.moving = ''

    let wake = 0
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        moves.forEach((move) => move.play())
        wake = window.setTimeout(() => opened.current(), WAKE)
        moves[0].onfinish = () => delete el.dataset.moving
      },
      // ao cruzar o meio da tela: num celular deitado, o painel é mais alto que ela
      { rootMargin: '-45% 0px' },
    )
    seen.observe(el)
    return () => {
      seen.disconnect()
      clearTimeout(wake)
      moves.forEach((move) => move.cancel())
      delete el.dataset.moving
    }
  }, [reduced])

  return (
    <div ref={root} className="mac">
      <div ref={camera} className="mac-camera">
        <div className="mac-base" aria-hidden>
          <span className="mac-keys" />
          <span className="mac-pad" />
          <span className="mac-front" />
        </div>
        <div ref={lid} className="mac-lid">
          <span className="mac-back" aria-hidden />
          <div className="mac-face">
            <div className="mac-screen">
              <Dither scene="desktop" dot="#ffffff" ground="#c3c6cd" />
              <p className="mac-menu" aria-hidden>
                <span>{locale === 'pt' ? 'Ajuda' : 'Help'}</span>
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 18.500 8.600 15a4.800 4.800 0 0 1 6.800 0ZM5.400 11.800a9.300 9.300 0 0 1 13.200 0l-1.500 1.500a7.200 7.200 0 0 0-10.200 0ZM2.200 8.600a13.900 13.900 0 0 1 19.600 0l-1.500 1.500a11.700 11.700 0 0 0-16.600 0Z" />
                </svg>
                <svg viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="2" y="6.500" width="22" height="11" rx="3.400" />
                  <rect
                    x="4.300"
                    y="8.800"
                    width="15"
                    height="6.400"
                    rx="1.500"
                    fill="currentColor"
                    stroke="none"
                  />
                  <path d="M26.500 10.300v3.400" strokeLinecap="round" />
                </svg>
              </p>
              <span ref={night} className="mac-night" aria-hidden />
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

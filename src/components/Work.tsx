import type { ReactNode } from 'react'
import { LINKS, type Duo as DuoText } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import CalendarApp from './CalendarApp'
import Duo from './Duo'
import Notch from './Notch'
import Sale from './Sale'

function Caption({ text, href, link }: { text: DuoText; href: string; link: string }) {
  return (
    <figcaption>
      <p className="body">
        <Duo>{text}</Duo>
      </p>
      <a href={href} target="_blank" rel="noopener noreferrer" className="link">
        {link}
      </a>
    </figcaption>
  )
}

/** Painel com a pintura ao fundo; ela anda um pouco menos que a página. */
function Canvas({
  art,
  className,
  children,
}: {
  art: string
  className: string
  children: ReactNode
}) {
  return (
    <div className={`canvas ${className}`}>
      <img
        src={`/work/${art}.webp`}
        alt=""
        loading={art === 'turner' ? 'eager' : 'lazy'}
        className="art"
      />
      {children}
    </div>
  )
}

export function Calendar() {
  const { t } = useLocale()
  const text = t.work.calendar
  return (
    <figure id="work" className="calendar">
      <Canvas art="turner" className="canvas-wide">
        <CalendarApp />
      </Canvas>
      <Caption text={text.text} href={LINKS.calendar} link={text.link} />
    </figure>
  )
}

function Checkout() {
  const { t } = useLocale()
  const text = t.work.checkout
  return (
    <figure>
      <Canvas art="turner-right" className="canvas-tall">
        <Sale />
      </Canvas>
      <Caption text={text.text} href={LINKS.checkout} link={text.link} />
    </figure>
  )
}

function LightNotch() {
  const { t } = useLocale()
  const text = t.work.notch
  return (
    <figure>
      <Notch>
        {(notch) => (
          <Canvas art="turner-sun" className="canvas-tall">
            {notch}
          </Canvas>
        )}
      </Notch>
      <Caption text={text.text} href={LINKS.notch} link={text.link} />
    </figure>
  )
}

export default function Work() {
  return (
    <div className="pair wrap">
      <Checkout />
      <LightNotch />
    </div>
  )
}

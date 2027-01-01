import { useState, type CSSProperties } from 'react'
import { LINKS, type Duo as DuoText } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import CalendarApp from './CalendarApp'
import Dither from './Dither'
import Macbook from './Macbook'
import Named from './Named'
import Notch from './Notch'
import Sale from './Sale'

function Caption({ text, href, link }: { text: DuoText; href: string; link: string }) {
  return (
    <figcaption>
      <Named className="body">{text}</Named>
      <a href={href} target="_blank" rel="noopener noreferrer" className="link">
        {link}
      </a>
    </figcaption>
  )
}

export function Calendar() {
  const { t } = useLocale()
  const text = t.work.calendar
  return (
    <figure className="calendar">
      <div className="canvas canvas-wide">
        <Dither scene="calendar" />
        <CalendarApp />
      </div>
      <Caption text={text.text} href={LINKS.calendar} link={text.link} />
    </figure>
  )
}

function Checkout() {
  const { t } = useLocale()
  const text = t.work.checkout
  return (
    <figure data-reveal="">
      <div className="canvas canvas-tall">
        <Dither scene="checkout" />
        <Sale />
      </div>
      <Caption text={text.text} href={LINKS.checkout} link={text.link} />
    </figure>
  )
}

function LightNotch() {
  const { t } = useLocale()
  const [awake, setAwake] = useState(false)
  const text = t.work.notch
  return (
    <figure data-reveal="" style={{ '--order': 1 } as CSSProperties}>
      <Notch awake={awake}>
        {(notch) => (
          <div className="canvas canvas-tall">
            <Dither scene="notch" />
            <Macbook onOpen={() => setAwake(true)}>{notch}</Macbook>
          </div>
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

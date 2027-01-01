import { useState, type CSSProperties } from 'react'
import { LINKS, type Duo as DuoText } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import CalendarApp from './CalendarApp'
import Macbook from './Macbook'
import Named from './Named'
import Notch from './Notch'
import Out from './Out'
import Sale from './Sale'
import Sky from './Sky'

function Caption({ text, href, link }: { text: DuoText; href: string; link: string }) {
  return (
    <figcaption>
      <Named className="body">{text}</Named>
      <Out href={href} className="link" arrow>
        {link}
      </Out>
    </figcaption>
  )
}

export function Calendar() {
  const { t } = useLocale()
  const text = t.work.calendar
  return (
    <figure className="calendar">
      <Sky mode="behind" over=".window" size={96} reach={330} bleed={[360, 0]} />
      <div className="stand stand-wide" data-reveal="">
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
    <figure>
      <Sky mode="behind" over=".sale-card" size={64} reach={230} bleed={[300, 0]} />
      <div className="stand stand-tall" data-reveal="">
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
          <div className="stand stand-tall">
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

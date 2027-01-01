import type { CSSProperties } from 'react'
import { useLocale } from '../i18n/locale'
import Picture from './Picture'

export default function About() {
  const { t } = useLocale()

  return (
    <section id="about" className="about wrap">
      <div className="portrait" data-reveal="">
        <Picture
          name="/me"
          widths={[600, 768]}
          sizes="(max-width: 767px) 92vw, 490px"
          alt={t.about.photo}
          width="768"
          height="960"
          loading="lazy"
        />
      </div>
      <div className="about-text" data-reveal="" style={{ '--order': 1 } as CSSProperties}>
        <div>
          <h2 className="display">
            {t.about.text[0]}
            <br />
            <span className="soft">{t.about.text[1]}</span>
          </h2>
          <p className="medium">{t.about.body}</p>
        </div>
        <dl>
          {t.about.facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

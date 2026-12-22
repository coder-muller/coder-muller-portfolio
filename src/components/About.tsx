import { useLocale } from '../i18n/locale'

export default function About() {
  const { t } = useLocale()

  return (
    <section id="about" className="about wrap">
      <div className="portrait">
        <img src="/me.webp" alt={t.about.photo} width="1000" height="1250" loading="lazy" />
      </div>
      <div className="about-text">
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

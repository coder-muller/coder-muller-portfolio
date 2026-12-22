import About from './components/About'
import Contact from './components/Contact'
import Duo from './components/Duo'
import Nav from './components/Nav'
import Services from './components/Services'
import Work, { Calendar } from './components/Work'
import { LocaleProvider } from './i18n/LocaleProvider'
import { useLocale } from './i18n/locale'

function Page() {
  const { t } = useLocale()
  return (
    <>
      <Nav />
      <main id="content">
        <section id="top" className="hero wrap">
          <h1 className="display">
            <Duo>{t.hero.title}</Duo>
          </h1>
          <p className="actions">
            <a href="#contact" className="button">
              {t.hero.cta}
            </a>
            <a href="#work" className="link">
              {t.hero.work}
            </a>
          </p>
        </section>

        <Calendar />
        <Work />

        <Services />

        <About />

        <Contact />
      </main>
    </>
  )
}

export default function App() {
  return (
    <LocaleProvider>
      <Page />
    </LocaleProvider>
  )
}

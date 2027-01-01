import About from './components/About'
import Contact from './components/Contact'
import Duo from './components/Duo'
import Footer from './components/Footer'
import Nav from './components/Nav'
import Services from './components/Services'
import Sky from './components/Sky'
import Work, { Calendar } from './components/Work'
import { useReveal } from './hooks/useReveal'
import { LocaleProvider } from './i18n/LocaleProvider'
import { useLocale } from './i18n/locale'

function Page() {
  const { t } = useLocale()
  useReveal()
  return (
    <>
      <Nav />
      <main id="content">
        <section id="top" className="hero">
          <Sky mode="dawn" x={0.5} horizon={0.93} size={118} reach={400} bleed={[84, 0]} />
          <div className="wrap">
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
          </div>
        </section>

        <section id="work" aria-labelledby="work-title">
          <h2 id="work-title" className="sr-only">
            {t.nav.work}
          </h2>
          <Calendar />
          <Work />
        </section>

        <Services />

        <About />

        <Contact />
      </main>
      <Footer />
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

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useBeat } from '../hooks/useBeat'
import { useInView } from '../hooks/useInView'
import { useReduced } from '../hooks/useReduced'
import type { Duo as DuoText } from '../i18n/content'
import { useLocale } from '../i18n/locale'
import Digit from './Digit'
import Duo from './Duo'
import Dither from './Dither'
import Named from './Named'

/** `seen`: a peça está na tela; `active`: e pode andar sozinha; `still`: não pode. */
type Demo = { active: boolean; still: boolean; seen: boolean }

function Tile({
  area,
  text,
  children,
}: {
  area: string
  text: DuoText
  children: (demo: Demo) => ReactNode
}) {
  const root = useRef<HTMLLIElement>(null)
  const inView = useInView(root, 0.35)
  const reduced = useReduced()
  return (
    <li ref={root} className={`tile tile-${area}`} data-in={inView || reduced || undefined}>
      <div className="tile-demo">
        {children({ active: inView && !reduced, still: reduced, seen: inView })}
      </div>
      <Named className="medium">{text}</Named>
    </li>
  )
}

const CARD = 76

// A noite passa e o trabalho aparece feito, um aviso por vez.
function Automation({ active, still }: Pick<Demo, 'active' | 'still'>) {
  const { t } = useLocale()
  const { label, events } = t.services.night
  const beat = useBeat(active, 1900) + 2
  const at = (n: number) => events[((n % events.length) + events.length) % events.length]
  const [h1, h2, , m1, m2] = [...at(beat)[0]].map(Number)
  return (
    <div className="night" data-still={still || undefined} aria-hidden>
      <div>
        <p className="clock">
          <Digit value={h1} delay={0} />
          <Digit value={h2} delay={60} />
          <b>:</b>
          <Digit value={m1} delay={120} />
          <Digit value={m2} delay={180} />
        </p>
        <p className="night-label">{label}</p>
      </div>
      <ul>
        {Array.from({ length: 6 }, (_, k) => {
          // a próxima já espera acima, invisível; as antigas descem e somem
          const n = beat + 1 - k
          const [hour, title, detail] = at(n)
          return (
            <li
              key={n}
              data-place={k === 0 ? 'next' : k === 1 ? 'new' : k > 4 ? 'gone' : undefined}
              style={{
                transform: `translateY(${(k - 1) * CARD}px)${k === 0 ? ' scale(0.9)' : ''}`,
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path
                  d="m6.500 12.500 3.600 3.600 7.400-8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>
                <strong>{title}</strong>
                <span>{detail}</span>
              </p>
              <time>{hour}</time>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const RESULT = 64

// Alguém procura, e a padaria sobe do fim da lista para o topo.
function Site({ active, still }: Pick<Demo, 'active' | 'still'>) {
  const { t } = useLocale()
  const d = t.services.search
  const typingBeats = d.query.length + 4
  const beat = useBeat(active, 85) % (typingBeats + 62)
  const typed = still ? d.query : d.query.slice(0, beat)
  const listed = still || beat > typingBeats
  const first = still || beat > typingBeats + 14
  const order = first ? [2, 0, 1] : [0, 1, 2]
  return (
    <div className="search" aria-hidden>
      <p className="search-field">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="8.500" cy="8.500" r="5.500" />
          <path d="m13 13 4 4" strokeLinecap="round" />
        </svg>
        <span>{typed}</span>
        {!still && <i className="caret" />}
      </p>
      <ul data-listed={listed || undefined}>
        {d.results.map(([name, address], i) => (
          <li
            key={name}
            data-ours={i === 2 || undefined}
            data-first={(i === 2 && first) || undefined}
            style={{ transform: `translateY(${order.indexOf(i) * RESULT}px)` }}
          >
            <strong>{name}</strong>
            <span>{address}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const SALES = [2140, 2480, 2310, 2960, 3420, 4180, 3890]
const W = 400
const H = 150
const POINTS = SALES.map((v, i) => [(i / (SALES.length - 1)) * W, H - ((v - 1800) / 2600) * H])
// curva suave que passa por todos os pontos
const LINE = POINTS.slice(1).reduce(
  (path, [x, y], i) => {
    const [px, py] = POINTS[i]
    const middle = (px + x) / 2
    return `${path} C${middle} ${py} ${middle} ${y} ${x} ${y}`
  },
  `M${POINTS[0].join(' ')}`,
)

// O dia em foco anda sozinho; com o cursor em cima, quem escolhe é a pessoa.
function Dashboard({ active, still }: Pick<Demo, 'active' | 'still'>) {
  const { locale, t } = useLocale()
  const [picked, setPicked] = useState<number | null>(null)
  const beat = useBeat(active && picked === null, 1500)
  const day = picked ?? (still ? 5 : (beat + 3) % SALES.length)
  const [x, y] = POINTS[day]
  const money = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })
  function pick(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const at = Math.round(((e.clientX - box.left) / box.width) * (SALES.length - 1))
    setPicked(Math.min(Math.max(at, 0), SALES.length - 1))
  }
  return (
    <div className="sales" aria-hidden>
      <p>
        <span>{t.services.sales.label}</span>
        <strong>{money.format(SALES[day])}</strong>
      </p>
      <div className="sales-plot" onPointerMove={pick} onPointerLeave={() => setPicked(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <path d={LINE} pathLength={1} />
        </svg>
        <i className="sales-day" style={{ translate: `${(x / W) * 100}cqw` }} />
        <i className="sales-dot" style={{ translate: `${(x / W) * 100}cqw ${(y / H) * 100}cqh` }} />
      </div>
      <p className="sales-days">
        {t.services.sales.days.map((name, i) => (
          <span key={name} data-on={i === day || undefined}>
            {name}
          </span>
        ))}
      </p>
    </div>
  )
}

/** Retângulo traçado à mão: cada lado treme um pouco e passa da quina. */
function sketch(w: number, h: number, seed: number) {
  let n = seed
  const shake = () => {
    n = (n * 16807) % 2147483647
    return (n / 2147483647 - 0.5) * 3
  }
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const parts = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 70))
    let path = `M${(x1 + shake()).toFixed(1)} ${(y1 + shake()).toFixed(1)}`
    for (let k = 1; k <= parts; k++) {
      const at = (t: number) =>
        `${(x1 + (x2 - x1) * t + shake()).toFixed(1)} ${(y1 + (y2 - y1) * t + shake()).toFixed(1)}`
      path += `Q${at((k - 0.5) / parts)} ${at(k / parts)}`
    }
    return path
  }
  return {
    frame:
      line(-1, 2, w + 2, 2) +
      line(w - 2, -1, w - 2, h + 2) +
      line(w + 1, h - 2, -2, h - 2) +
      line(2, h + 1, 2, -2),
    cross: line(4, 4, w - 4, h - 4) + line(w - 4, 4, 4, h - 4),
  }
}

const PHOTO = sketch(270, 264, 11)
const CHIPS = [23, 37, 58].map((seed) => sketch(96, 44, seed).frame)
const BUTTON = sketch(118, 48, 71).frame

function Stroke({ w, h, d, light }: { w: number; h: number; d: string; light?: string }) {
  return (
    <svg className="stroke" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      {light && <path className="stroke-light" d={light} />}
      <path d={d} />
    </svg>
  )
}

const SWEEP = 8 // segundos para ir e voltar
const REACH = 36 // quanto a divisa se afasta do meio, em %

// O mesmo produto, do rabisco à tela pronta. Uma mola só conduz a divisa: ela
// persegue um vaivém contínuo e, com o cursor ou o dedo em cima, a pessoa. Só
// `transform` muda, então nada é redesenhado no caminho. Sem movimento
// automático, a divisa fica onde a pessoa a deixou, mas continua na mão dela.
function Product({ seen, still }: Pick<Demo, 'seen' | 'still'>) {
  const { t } = useLocale()
  const { notes, ...app } = t.services.craft
  const root = useRef<HTMLDivElement>(null)
  const draft = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const edge = useRef<HTMLElement>(null)
  const move = useRef({
    at: 50,
    speed: 0,
    phase: Math.PI / 2,
    held: null as number | null,
    rest: 50,
  })

  useEffect(() => {
    if (!seen) return
    move.current.rest = move.current.at
    let width = root.current!.clientWidth
    const observer = new ResizeObserver(() => {
      width = root.current!.clientWidth
    })
    observer.observe(root.current!)
    let last = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      raf = requestAnimationFrame(step)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const m = move.current
      if (m.held === null && !still) m.phase += (dt * 2 * Math.PI) / SWEEP
      const goal = m.held ?? (still ? m.rest : 50 - REACH * Math.cos(m.phase))
      // na mão a mola é firme; sozinha, macia
      const [stiffness, damping] = m.held === null ? [90, 19] : [520, 44]
      for (let k = 0; k < 4; k++) {
        m.speed += ((goal - m.at) * stiffness - m.speed * damping) * (dt / 4)
        m.at += m.speed * (dt / 4)
      }
      const x = (m.at / 100) * width
      draft.current!.style.transform = `translate3d(${x - width}px, 0, 0)`
      paper.current!.style.transform = `translate3d(${width - x}px, 0, 0)`
      edge.current!.style.transform = `translate3d(${x}px, 0, 0)`
    })
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [seen, still])

  function hold(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    move.current.held = Math.min(Math.max(((e.clientX - box.left) / box.width) * 100, 2), 98)
  }
  function release() {
    // o vaivém recomeça do ponto e no sentido em que a pessoa largou
    const m = move.current
    const angle = Math.acos(Math.min(Math.max((50 - m.at) / REACH, -1), 1))
    m.phase = m.speed < 0 ? -angle : angle
    m.rest = m.at
    m.held = null
  }

  return (
    <div
      ref={root}
      className="craft"
      onPointerMove={hold}
      onPointerDown={hold}
      onPointerLeave={release}
      onPointerCancel={release}
      aria-hidden
    >
      <div className="craft-app">
        <span className="craft-image">
          <Dither scene="product" cell={2} />
        </span>
        <div>
          <strong>{app.name}</strong>
          <p>{app.line}</p>
          <ul>
            {app.plans.map((plan, i) => (
              <li key={plan} data-on={i === 0 || undefined}>
                {plan}
              </li>
            ))}
          </ul>
          <p className="craft-buy">
            <b>
              {app.price} <small>{app.per}</small>
            </b>
            <span>{app.action}</span>
          </p>
        </div>
      </div>

      <div ref={draft} className="craft-draft">
        <div ref={paper} className="craft-app">
          <span className="craft-photo">
            <Stroke w={270} h={264} d={PHOTO.frame} light={PHOTO.cross} />
            <em>{notes.photo}</em>
          </span>
          <div>
            <strong>{notes.name}</strong>
            <p>
              <svg className="scribble" viewBox="0 0 260 34" preserveAspectRatio="none">
                <path d="M2 10Q60 7 120 11T246 8M3 25Q50 22 90 26T152 24" />
              </svg>
            </p>
            <ul>
              {notes.plans.map((plan, i) => (
                <li key={plan}>
                  <Stroke w={96} h={44} d={CHIPS[i]} />
                  {plan}
                </li>
              ))}
            </ul>
            <p className="craft-buy">
              <b>{notes.price}</b>
              <span>
                <Stroke w={118} h={48} d={BUTTON} />
                {notes.action}
              </span>
            </p>
          </div>
        </div>
      </div>
      <i ref={edge} className="craft-cut" />
    </div>
  )
}

export default function Services() {
  const { t } = useLocale()
  const [automation, product, site, dashboard] = t.services.items
  return (
    <section id="services" className="services wrap">
      <h2 className="display" data-reveal="">
        <Duo>{t.services.title}</Duo>
      </h2>
      <ul className="bento">
        <Tile area="wide" text={automation}>
          {(demo) => <Automation {...demo} />}
        </Tile>
        <Tile area="slim" text={site}>
          {(demo) => <Site {...demo} />}
        </Tile>
        <Tile area="slim" text={dashboard}>
          {(demo) => <Dashboard {...demo} />}
        </Tile>
        <Tile area="wide" text={product}>
          {(demo) => <Product {...demo} />}
        </Tile>
      </ul>
    </section>
  )
}

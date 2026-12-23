import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { useInView } from '../hooks/useInView'
import { useReduced } from '../hooks/useReduced'
import { useLocale } from '../i18n/locale'
import { spring } from '../lib/spring'
import Roll from './Roll'

// O Light Notch refeito para a web. Medidas, molas e tempos são os do app
// (NotchController, CompactView, PlayerView, ProgressBar e TrackTransition).
// Aqui ele não emite som.
type Track = { title: string; artist: string; length: number; accent: string }
type Mode = 'compact' | 'peek' | 'open'
type Song = { index: number; back: boolean; from: Mode }
type Position = { at: number; how: 'tick' | 'jump' | 'drag' }

const TRACKS: Track[] = [
  { title: 'Clair de lune', artist: 'Claude Debussy', length: 302, accent: '#ee8140' },
  { title: 'Gymnopédie n.º 1', artist: 'Erik Satie', length: 185, accent: '#a9b4cf' },
  { title: 'Noturno n.º 2', artist: 'Frédéric Chopin', length: 270, accent: '#d6a04c' },
]

const TICK = 250
const CLOSE_DELAY = 250
const PEEK_DELAY = 2500
const SWIPE = 50

const MOVE: Record<Mode, ReturnType<typeof spring>> = {
  open: spring(260, 24),
  peek: spring(260, 26),
  compact: spring(260, 34),
}
const FLIP = spring(320, 17)
const STATUS = spring(320, 16)
const DOT = spring(380, 14)

const FLIP_OUT = 160
const BAR_FULL = 14
const BAR_MIN = 3
const BAR_MAX = [12, 14, 11, 13]
const BAR_TIME = [450, 600, 380, 520]
const BAR_PHASE = [0, 210, 110, 320]
const units = (n: number) => `calc(${n} * var(--u))`
// a barra tem sempre a altura máxima e só mostra o miolo: nada muda de tamanho,
// então a página não é recalculada a cada quadro
const bar = (h: number) => `inset(${units((BAR_FULL - h) / 2)} 0px round ${units(1.5)})`

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const ICONS = {
  shuffle: (
    <path
      d="M3 7h3.2c1.2 0 2.3.6 3 1.6l5.6 6.8c.7 1 1.8 1.6 3 1.6H21M3 17h3.2c1.2 0 2.3-.6 3-1.6l.9-1.1M13.900 9.700l.9-1.100c.7-1 1.800-1.600 3-1.600H21M18.500 4 21.500 7l-3 3M18.500 14l3 3-3 3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  repeat: (
    <path
      d="M4 11.500V10a3 3 0 0 1 3-3h12M16 4l3 3-3 3M20 12.500V14a3 3 0 0 1-3 3H5M8 20l-3-3 3-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  back: (
    <path d="M11.500 6.300v11.400c0 .8-.9 1.300-1.600.8l-8-5.700a1 1 0 0 1 0-1.600l8-5.700c.7-.5 1.600 0 1.600.8Zm11 0v11.400c0 .8-.9 1.300-1.600.8l-8-5.700a1 1 0 0 1 0-1.600l8-5.700c.7-.5 1.600 0 1.600.8Z" />
  ),
  next: (
    <path d="M12.500 6.300v11.400c0 .8.9 1.300 1.600.8l8-5.700a1 1 0 0 0 0-1.600l-8-5.700c-.7-.5-1.600 0-1.600.8Zm-11 0v11.400c0 .8.9 1.300 1.600.8l8-5.700a1 1 0 0 0 0-1.600l-8-5.700c-.7-.5-1.600 0-1.600.8Z" />
  ),
  play: (
    <path d="M6 4.300v15.400c0 1 1.100 1.600 2 1.100l12.400-7.700c.8-.5.8-1.700 0-2.200L8 3.200c-.9-.5-2 .1-2 1.100Z" />
  ),
  pause: (
    <path d="M6.500 3h2.600C9.900 3 10.500 3.600 10.500 4.400v15.200c0 .8-.6 1.400-1.400 1.400H6.500c-.8 0-1.400-.6-1.400-1.400V4.400C5.100 3.600 5.700 3 6.500 3Zm8.400 0h2.600c.8 0 1.400.6 1.400 1.400v15.200c0 .8-.6 1.400-1.400 1.400h-2.600c-.8 0-1.400-.6-1.400-1.400V4.400c0-.8.6-1.400 1.400-1.400Z" />
  ),
}

function TapButton({
  icon,
  label,
  onClick,
}: {
  icon: 'back' | 'next' | 'play' | 'pause'
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`tap tap-${icon === 'pause' ? 'play' : icon}`}
      aria-label={label}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        {ICONS[icon]}
      </svg>
    </button>
  )
}

function ModeButton({
  icon,
  label,
  on,
  onToggle,
}: {
  icon: 'shuffle' | 'repeat'
  label: string
  on: boolean
  onToggle: () => void
}) {
  const glyph = useRef<SVGSVGElement>(null)
  function toggle() {
    onToggle()
    glyph.current!.animate(
      on
        ? { scale: [1, 0.86, 1], offset: [0, 0.4, 1] }
        : { scale: [1, 0.78, 1.12, 1], offset: [0, 0.3, 0.65, 1] },
      { duration: on ? 220 : 360, easing: 'ease-in-out' },
    )
  }
  return (
    <button
      type="button"
      className={`mode mode-${icon}`}
      aria-label={label}
      aria-pressed={on}
      onClick={toggle}
    >
      <svg ref={glyph} viewBox="0 0 24 24" aria-hidden>
        {ICONS[icon]}
      </svg>
    </button>
  )
}

export default function Notch({
  awake,
  children,
}: {
  /** dormindo, é só o recorte da tela, sem o app */
  awake: boolean
  children: (notch: ReactNode) => ReactNode
}) {
  const { t } = useLocale()
  const label = t.work.notch.player
  const reduced = useReduced()
  const root = useRef<HTMLDivElement>(null)
  const shape = useRef<HTMLSpanElement>(null)
  const cover = useRef<HTMLSpanElement>(null)
  const bars = useRef<HTMLSpanElement>(null)
  const visible = useInView(root, 0.6)
  const inView = visible && awake

  const [mode, setMode] = useState<Mode>('compact')
  const [playing, setPlaying] = useState(true)
  const [song, setSong] = useState<Song>({ index: 0, back: false, from: 'compact' })
  const [position, setPosition] = useState<Position>({ at: 96, how: 'tick' })
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [seeking, setSeeking] = useState(false)
  const [touched, setTouched] = useState(false)
  const [step, setStep] = useState(0)
  const closing = useRef(0)
  const peeking = useRef(0)
  const pressed = useRef(false)
  const open = mode === 'open'
  const track = TRACKS[song.index]

  useEffect(
    () => () => {
      clearTimeout(closing.current)
      clearTimeout(peeking.current)
    },
    [],
  )

  function skip(way: 1 | -1) {
    // como no Spotify: voltar no meio da música recomeça a mesma
    if (way === -1 && position.at > 3) return setPosition({ at: 0, how: 'jump' })
    const jump = shuffle && way === 1 ? 1 + Math.floor(Math.random() * (TRACKS.length - 1)) : way
    setSong({
      index: (song.index + jump + TRACKS.length) % TRACKS.length,
      back: way < 0,
      from: mode,
    })
    setPosition({ at: 0, how: 'jump' })
    if (open) return
    // fechado, a faixa desce para dizer o que começou a tocar
    setMode('peek')
    clearTimeout(peeking.current)
    peeking.current = window.setTimeout(
      () => setMode((now) => (now === 'peek' ? 'compact' : now)),
      PEEK_DELAY,
    )
  }

  function show(on: boolean) {
    clearTimeout(closing.current)
    clearTimeout(peeking.current)
    setMode(on ? 'open' : 'compact')
  }

  const actions = useRef({ skip, show, end: () => {} })
  useEffect(() => {
    actions.current = {
      skip,
      show,
      end: () => (repeat ? setPosition({ at: 0, how: 'jump' }) : skip(1)),
    }
  })

  useEffect(() => {
    if (!playing || !inView || seeking) return
    const id = setInterval(
      () => setPosition((p) => ({ at: p.at + TICK / 1000, how: 'tick' })),
      TICK,
    )
    return () => clearInterval(id)
  }, [playing, inView, seeking])

  const over = position.at >= track.length
  useEffect(() => {
    if (over && !seeking) actions.current.end()
  }, [over, seeking])

  // sozinho, mostra o que sabe fazer; no primeiro toque, passa o controle
  useEffect(() => {
    if (!inView || touched || reduced) return
    const script: [number, () => void][] = [
      [1500, () => actions.current.skip(1)],
      [1500, () => actions.current.skip(1)],
      [PEEK_DELAY + 1300, () => actions.current.show(true)],
      [1700, () => actions.current.skip(1)],
      [2600, () => actions.current.show(false)],
    ]
    const [wait, act] = script[step % script.length]
    const id = setTimeout(() => {
      act()
      setStep(step + 1)
    }, wait)
    return () => clearTimeout(id)
  }, [inView, touched, reduced, step])

  // a capa gira como uma carta e a cor nova passa pelas barras, uma a uma
  const shown = useRef(song.index)
  useLayoutEffect(() => {
    const before = shown.current
    if (before === song.index) return
    shown.current = song.index
    if (reduced) return
    const side = song.back ? -1 : 1
    const cards = cover.current!.querySelectorAll('img')
    for (const card of cards) for (const running of card.getAnimations()) running.cancel()
    cards[before].animate(
      { transform: ['rotateY(0deg)', `rotateY(${-90 * side}deg)`], opacity: [1, 0.4] },
      { duration: FLIP_OUT, easing: 'cubic-bezier(0.42, 0, 1, 1)' },
    )
    cards[song.index].animate(
      { transform: [`rotateY(${90 * side}deg)`, 'rotateY(0deg)'] },
      { ...FLIP, delay: FLIP_OUT, fill: 'backwards' },
    )
    const list = [...bars.current!.children]
    if (song.back) list.reverse()
    list.forEach((bar, i) => {
      const delay = FLIP_OUT + i * 70
      bar.animate(
        { backgroundColor: [TRACKS[before].accent, TRACKS[song.index].accent] },
        { duration: 220, delay, easing: 'ease-out', fill: 'backwards' },
      )
      bar.animate(
        [
          { transform: 'scale(1)', easing: 'ease-out' },
          { transform: 'scale(1.35)', offset: 0.4, easing: 'ease-in' },
          { transform: 'scale(1)' },
        ],
        { duration: 300, delay },
      )
    })
  }, [song, reduced])

  // equalizador: cada barra no seu ritmo; ao parar, assentam em sequência
  const moving = playing && !open && inView && !reduced
  const loops = useRef<Animation[]>([])
  useEffect(() => {
    const list = [...bars.current!.children] as HTMLElement[]
    const shown = list.map((el) => getComputedStyle(el).clipPath)
    loops.current.forEach((loop) => loop.cancel())
    loops.current = list.flatMap((el, i) => {
      const settle = el.animate(
        { clipPath: [shown[i], bar(BAR_MIN)] },
        {
          duration: moving ? 120 : 280,
          delay: moving ? 0 : i * 35,
          easing: 'ease-out',
          fill: 'backwards',
        },
      )
      if (!moving) return [settle]
      const loop = el.animate(
        { clipPath: [bar(BAR_MIN), bar(BAR_MAX[i])] },
        {
          duration: BAR_TIME[i],
          delay: 120 + BAR_PHASE[i],
          iterations: Infinity,
          direction: 'alternate',
          easing: 'ease-in-out',
        },
      )
      return [settle, loop]
    })
  }, [moving])

  // o pulinho de quando o cursor encosta
  function bounce() {
    if (reduced || mode !== 'compact') return
    const play = (el: Element, at: (k: number) => string) =>
      el.animate(
        [
          { transform: at(0), offset: 0, easing: 'ease-out' },
          { transform: at(1), offset: 0.24, easing: 'ease-in' },
          { transform: at(0), offset: 0.55, easing: 'ease-out' },
          { transform: at(0.3), offset: 0.76, easing: 'ease-in' },
          { transform: at(0), offset: 1 },
        ],
        { duration: 420 },
      )
    play(shape.current!, (k) => `scale(${1 + (6 / 298) * k}, ${1 + (3 / 37) * k})`)
    play(cover.current!, (k) => `translate(${units(-3 * k)}, ${units(1.5 * k)})`)
    play(bars.current!, (k) => `translate(${units(3 * k)}, ${units(1.5 * k)})`)
  }

  function swipe(way: 1 | -1) {
    setTouched(true)
    if (!reduced) {
      root.current!.animate(
        [
          { translate: '0', easing: 'ease-out' },
          { translate: units(-6 * way), offset: 0.35, easing: 'ease-in-out' },
          { translate: '0' },
        ],
        { duration: 320 },
      )
    }
    actions.current.skip(way)
  }
  const onSwipe = useRef(swipe)
  useEffect(() => {
    onSwipe.current = swipe
  })

  // dois dedos para o lado no trackpad trocam de música, uma vez por gesto
  useEffect(() => {
    const el = root.current!
    let distance = 0
    let done = false
    let quiet = 0
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return
      e.preventDefault()
      clearTimeout(quiet)
      quiet = window.setTimeout(() => {
        distance = 0
        done = false
      }, 140)
      distance += e.deltaX
      if (done || Math.abs(distance) < SWIPE) return
      done = true
      onSwipe.current(distance > 0 ? 1 : -1)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      clearTimeout(quiet)
      el.removeEventListener('wheel', onWheel)
    }
  }, [])

  // no toque, o mesmo gesto com um dedo
  const finger = useRef<{ x: number; swiped: boolean } | null>(null)
  function onPointerDown(e: ReactPointerEvent) {
    setTouched(true)
    const onBar = e.target instanceof HTMLInputElement
    finger.current = e.pointerType === 'touch' && !onBar ? { x: e.clientX, swiped: false } : null
  }
  function onPointerMove(e: ReactPointerEvent) {
    const start = finger.current
    if (!start || start.swiped || Math.abs(e.clientX - start.x) < SWIPE) return
    start.swiped = true
    swipe(e.clientX < start.x ? 1 : -1)
  }

  // clicar no notch abre; clicar no preto do player fecha, como no app
  function onClick(e: MouseEvent) {
    if (finger.current?.swiped) return
    if ((e.target as Element).closest('.player button, .player input, a, .status')) return
    show(!open)
  }

  // o que perde a vez fica inerte: o foco do teclado passa para o que entrou
  useLayoutEffect(() => {
    const lost = document.activeElement?.closest('[inert]')
    if (!lost || !root.current!.contains(lost)) return
    const next = root.current!.querySelector<HTMLElement>(open ? '.player button' : '.notch-open')
    next!.focus({ preventScroll: true })
  }, [open, playing])

  useEffect(() => {
    if (!open || !touched) return
    const outside = (e: PointerEvent) => {
      if (!root.current!.contains(e.target as Node)) actions.current.show(false)
    }
    window.addEventListener('pointerdown', outside)
    return () => window.removeEventListener('pointerdown', outside)
  }, [open, touched])

  const leave = () => {
    clearTimeout(closing.current)
    closing.current = window.setTimeout(() => {
      if (root.current && !root.current.matches(':hover'))
        setMode((now) => (now === 'open' ? 'compact' : now))
    }, CLOSE_DELAY)
  }

  const elapsed = Math.min(position.at, track.length)
  const search = `https://open.spotify.com/search/${encodeURIComponent(`${track.title} ${track.artist}`)}`

  return children(
    <div
      ref={root}
      className="notch"
      data-mode={mode}
      data-paused={!playing || undefined}
      data-asleep={!awake || undefined}
      inert={!awake}
      style={
        {
          '--accent': track.accent,
          '--move': `${MOVE[mode].duration}ms ${MOVE[mode].easing}`,
          '--status': `${STATUS.duration}ms ${STATUS.easing}`,
          '--dot': `${DOT.duration}ms ${DOT.easing}`,
        } as CSSProperties
      }
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        setTouched(true)
        clearTimeout(closing.current)
        bounce()
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && !seeking && leave()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onFocus={() => setTouched(true)}
      onKeyDown={(e) => e.key === 'Escape' && show(false)}
      onClick={onClick}
    >
      <span ref={shape} className="notch-shape" />
      <div className="notch-clip">
        <div className="notch-stage">
          <button
            type="button"
            className="notch-open"
            aria-label={label.open}
            aria-expanded={open}
            inert={open}
          />

          <span ref={cover} className="notch-cover">
            {TRACKS.map((item, i) => (
              <img
                key={item.title}
                src={`/work/cover-${i + 1}.webp`}
                alt=""
                data-on={i === song.index || undefined}
              />
            ))}
            <a
              href={search}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label.spotify}
              inert={!open}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
                <path d="M6.500 17.500 17 7M8.500 6.500H17.500V15.500" />
              </svg>
            </a>
          </span>

          <div className="notch-wing">
            <span ref={bars} className="notch-bars" aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </span>
            <button
              type="button"
              className="status"
              aria-label={label.play}
              inert={playing || open}
              onClick={() => setPlaying(true)}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                {ICONS.pause}
              </svg>
            </button>
          </div>

          <p className="peek" aria-hidden>
            <Roll
              text={track.title}
              back={song.back}
              animate={song.from === 'peek'}
              duration={0.42}
              className="peek-title"
            />
            <Roll
              text={track.artist}
              back={song.back}
              animate={song.from === 'peek'}
              duration={0.52}
              className="peek-artist"
            />
          </p>

          <div className="player" inert={!open} role="group" aria-label="Light Notch">
            <Roll
              text={track.title}
              back={song.back}
              animate={song.from === 'open'}
              duration={0.42}
              className="player-title"
            />
            <Roll
              text={track.artist}
              back={song.back}
              animate={song.from === 'open'}
              duration={0.52}
              className="player-artist"
            />
            <ModeButton
              icon="shuffle"
              label={label.shuffle}
              on={shuffle}
              onToggle={() => setShuffle(!shuffle)}
            />
            <TapButton icon="back" label={label.back} onClick={() => skip(-1)} />
            <TapButton
              icon={playing ? 'pause' : 'play'}
              label={playing ? label.pause : label.play}
              onClick={() => setPlaying(!playing)}
            />
            <TapButton icon="next" label={label.next} onClick={() => skip(1)} />
            <ModeButton
              icon="repeat"
              label={label.repeat}
              on={repeat}
              onToggle={() => setRepeat(!repeat)}
            />
            <div className="player-time" data-seeking={seeking || undefined}>
              <span>{time(elapsed)}</span>
              <div className="player-track">
                <i
                  data-how={position.how}
                  style={{ transform: `translateX(${(elapsed / track.length) * 100 - 100}%)` }}
                />
              </div>
              <span>{time(track.length)}</span>
              <input
                type="range"
                min={0}
                max={track.length}
                step={1}
                value={Math.floor(elapsed)}
                aria-label={label.seek}
                aria-valuetext={time(elapsed)}
                onChange={(e) => {
                  setPosition({
                    at: Number(e.target.value),
                    how: pressed.current ? 'drag' : 'jump',
                  })
                  pressed.current = seeking
                }}
                onPointerDown={() => {
                  pressed.current = false
                  setSeeking(true)
                }}
                onPointerUp={() => {
                  setSeeking(false)
                  leave()
                }}
                onPointerCancel={() => setSeeking(false)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>,
  )
}

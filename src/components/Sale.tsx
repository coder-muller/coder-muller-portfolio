import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useInView } from '../hooks/useInView'
import { useReduced } from '../hooks/useReduced'
import { useLocale } from '../i18n/locale'
import Digit from './Digit'
import Roll from './Roll'

/** x, y, largura, altura e os quatro cantos: cima, direita, baixo, esquerda. */
type Piece = number[]

// códigos de uso interno (começam com 2), como os que uma loja imprime
const ITEMS = [
  { code: '2004810038909', price: '38,90', stock: 24, sold: 1 },
  { code: '2007730021006', price: '21,00', stock: 80, sold: 6 },
  { code: '2001950027800', price: '27,80', stock: 31, sold: 2 },
]
const TOTALS = [' 0,00', '38,90', '59,90', '87,70']

// O caminho da venda: três leituras, o Pix, o pagamento e a nota.
const PIX = ITEMS.length
const PAID = PIX + 1
const NOTE = PAID + 1
const HOLD = [2150, 2150, 2150, 3100, 2000, 5200]
const SWEEP = [700, 1250] // o leitor passa entre estes instantes de cada produto
const FOCUS = [1500, 2300] // e a câmera do cliente enquadra o Pix entre estes

// Não é uma cobrança: a câmera do celular lê https://cgmcheckout.com
const QR = [
  '1111111001101001001111111',
  '1000001010110111101000001',
  '1011101000111001001011101',
  '1011101001111010001011101',
  '1011101010100001001011101',
  '1000001001100111101000001',
  '1111111010101010101111111',
  '0000000001000100000000000',
  '1010101001110111100010010',
  '0111110000110000111000001',
  '0111101111101100011100111',
  '1010100000010100001100010',
  '0100101001101100111001011',
  '0111000010111100111001001',
  '1011001000111110010100111',
  '0111100100001111100010010',
  '1010111101010100111111000',
  '0000000010110001100011011',
  '1111111001100101101011011',
  '1000001001110110100011001',
  '1011101011001100111111011',
  '1011101000111001000111100',
  '1011101010011000000010001',
  '1000001000001111110011010',
  '1111111010111011110100011',
]
const dark = (x: number, y: number) => QR[y]?.[x] === '1'
const MODULES = QR.flatMap((row, y) => [...row].flatMap((bit, x) => (bit === '1' ? [[x, y]] : [])))
  // da esquerda para a direita: cada pedaço viaja para perto de onde saiu
  .sort((a, b) => a[0] - b[0] || a[1] - b[1])

const L = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
]
const PARITY = [
  'LLLLLL',
  'LLGLGG',
  'LLGGLG',
  'LLGGGL',
  'LGLLGG',
  'LGGLLG',
  'LGGGLL',
  'LGLGLG',
  'LGLGGL',
  'LGGLGL',
]
const flip = (bits: string) => [...bits].map((b) => (b === '1' ? '0' : '1')).join('')

/** As barras de um EAN-13, em módulos: onde começa e a largura. */
function bars(code: string) {
  const digits = [...code].map(Number)
  const left = digits
    .slice(1, 7)
    .map((d, i) => (PARITY[digits[0]][i] === 'L' ? L[d] : [...flip(L[d])].reverse().join('')))
  const right = digits.slice(7).map((d) => flip(L[d]))
  const bits = `101${left.join('')}01010${right.join('')}101`
  return [...bits.matchAll(/1+/g)].map((m) => [m.index, m[0].length] as const)
}

/** As barras divididas em tantos pedaços quantos o QR code precisa. */
function barcode(code: string, width: number, height: number): Piece[] {
  const list = bars(code)
  const unit = width / 95
  let left = MODULES.length
  let ink = list.reduce((sum, [, w]) => sum + w, 0)
  return list.flatMap(([x, w]) => {
    const count = Math.max(1, Math.round((left * w) / ink))
    left -= count
    ink -= w
    const h = height / count
    // um fio de sobra, para os pedaços juntos parecerem uma barra só
    return Array.from({ length: count }, (_, i) => [x * unit, i * h, w * unit, h + 0.6, 0, 0, 0, 0])
  })
}

/** O QR code com as quinas soltas arredondadas, como se fosse uma peça só. */
function qrcode(x0: number, y0: number, unit: number, plain = false): Piece[] {
  const soft = plain ? 0 : unit * 0.5
  const over = plain ? 0 : 0.25
  return MODULES.map(([x, y]) => {
    const corner = (dx: number, dy: number) => (dark(x + dx, y) || dark(x, y + dy) ? 0 : soft)
    return [
      x0 + x * unit,
      y0 + y * unit,
      unit + over,
      unit + over,
      corner(-1, -1),
      corner(1, -1),
      corner(1, 1),
      corner(-1, 1),
    ]
  })
}

/** Os mesmos pedaços, redondos e enfileirados, traçam o sinal de pago. */
function check(cx: number, cy: number, size: number, stroke: number): Piece[] {
  const path = [
    [-0.5, 0.06],
    [-0.14, 0.4],
    [0.52, -0.36],
  ]
  const legs = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]))
  const whole = legs[0] + legs[1]
  const r = stroke / 2
  return MODULES.map((_, i) => {
    let at = (i / (MODULES.length - 1)) * whole
    const leg = at <= legs[0] ? 0 : 1
    if (leg) at -= legs[0]
    const k = at / legs[leg]
    const x = path[leg][0] + (path[leg + 1][0] - path[leg][0]) * k
    const y = path[leg][1] + (path[leg + 1][1] - path[leg][1]) * k
    return [cx + x * size - r, cy + y * size - r, stroke, stroke, r, r, r, r]
  })
}

const clamp = (x: number) => Math.min(Math.max(x, 0), 1)
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2)
const INK = '#171717'
const ORANGE = '#f0701f'

export default function Sale() {
  const { locale, t } = useLocale()
  const text = t.work.checkout
  const reduced = useReduced()
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const inView = useInView(root, 0.4)
  const [step, setStep] = useState(0)
  const [scanned, setScanned] = useState(0)
  const at = reduced ? NOTE : step
  const read = reduced ? ITEMS.length : scanned

  useEffect(() => {
    if (!inView || reduced) return
    const next = setTimeout(() => {
      if (step === NOTE) setScanned(0)
      setStep((step + 1) % HOLD.length)
    }, HOLD[step])
    const beep = step < PIX ? setTimeout(() => setScanned(step + 1), SWEEP[1]) : 0
    return () => {
      clearTimeout(next)
      clearTimeout(beep)
    }
  }, [inView, reduced, step])

  // cada passo leva os mesmos pedaços de um desenho para o outro
  const now = useRef<Piece[]>([])
  useEffect(() => {
    if (!inView) return
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const width = el.clientWidth
    const height = el.clientHeight
    const ratio = Math.min(devicePixelRatio, 3)
    el.width = width * ratio
    el.height = height * ratio
    ctx.scale(ratio, ratio)

    const tall = height - 24 // sobra para os números sob as barras
    const unit = Math.floor((height - 16) / 25)
    // miniatura em pixels inteiros da tela, para continuar nítida
    const small = Math.round(2.4 * ratio) / ratio
    const snap = (v: number) => Math.round(v * ratio) / ratio
    const goal =
      at < PIX
        ? barcode(ITEMS[at].code, width, tall)
        : at === PIX
          ? qrcode((width - unit * 25) / 2, (height - unit * 25) / 2, unit)
          : at === PAID
            ? check(width / 2, height / 2 - 6, height * 0.56, height * 0.085)
            : width < 262
              ? // sem espaço para a miniatura: tudo entra na última confirmação
                MODULES.map(() => [17, (height * 5) / 6, 0, 0, 0, 0, 0, 0])
              : qrcode(snap(width - small * 25), snap((height * 5) / 6 - small * 12.5), small, true)
    const from = now.current.length ? now.current : goal
    const travel = at < PIX ? 620 : 860
    const scatter = at < PIX ? 0.6 : 2.6
    const start = performance.now()
    let raf = 0

    const draw = (time: number) => {
      const elapsed = reduced ? 1e6 : time - start
      ctx.clearRect(0, 0, width, height)
      const sweep = clamp((elapsed - SWEEP[0]) / (SWEEP[1] - SWEEP[0]))
      const laser = at < PIX && sweep > 0 && sweep < 1 ? ease(sweep) * tall : null

      ctx.fillStyle = INK
      now.current = goal.map((to, i) => {
        const a = from[i]
        const delay = (i / goal.length) * 240 + ((i * 7919) % 97) * scatter
        const k = ease(clamp((elapsed - delay) / travel))
        const piece = a.map((v, n) => v + (to[n] - v) * k)
        const [x, y, w, h, ...corners] = piece
        if (corners.every((c) => c < 0.05)) ctx.fillRect(x, y, w, h)
        else {
          ctx.beginPath()
          ctx.roundRect(x, y, w, h, corners)
          ctx.fill()
        }
        return piece
      })

      // sob o leitor, a tinta acende
      if (laser !== null) {
        ctx.save()
        ctx.globalCompositeOperation = 'source-atop'
        const glow = ctx.createLinearGradient(0, laser - 26, 0, laser + 26)
        glow.addColorStop(0, `${ORANGE}00`)
        glow.addColorStop(0.5, ORANGE)
        glow.addColorStop(1, `${ORANGE}00`)
        ctx.fillStyle = glow
        ctx.fillRect(0, laser - 26, width, 52)
        ctx.restore()
        ctx.globalAlpha = Math.min(sweep * 8, (1 - sweep) * 8, 1)
        ctx.fillStyle = ORANGE
        ctx.fillRect(0, laser - 1.25, width, 2.5)
        ctx.globalAlpha = 1
      }

      if (at < PIX) {
        ctx.globalAlpha = clamp((elapsed - 350) / 350)
        ctx.fillStyle = '#6f6c68'
        ctx.font = '500 13px "Geist Mono Variable", monospace'
        ;[...ITEMS[at].code].forEach((d, i) => ctx.fillText(d, (i / 12) * (width - 9), height - 2))
        ctx.globalAlpha = 1
      }

      // o celular do cliente procura o código e fecha o foco nele
      if (at === PIX && elapsed > FOCUS[0]) {
        const k = ease(clamp((elapsed - FOCUS[0]) / (FOCUS[1] - FOCUS[0])))
        const half = (unit * 25) / 2 + 7 + (1 - k) * 30
        const arm = 24
        ctx.globalAlpha = clamp((elapsed - FOCUS[0]) / 250)
        ctx.strokeStyle = ORANGE
        ctx.lineWidth = 4
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.beginPath()
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const x = width / 2 + sx * half
          const y = Math.min(Math.max(height / 2 + sy * half, 2), height - 2)
          ctx.moveTo(x, y - sy * arm)
          ctx.arcTo(x, y, x - sx * arm, y, 9)
          ctx.lineTo(x - sx * arm, y)
        }
        ctx.stroke()
        ctx.globalAlpha = 1
      }
      if (elapsed < 2600) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [at, inView, reduced])

  const money = (value: string) => (locale === 'pt' ? value : value.replace(',', '.'))
  const item = ITEMS[Math.min(at, PIX - 1)]
  const digits = TOTALS[read]
  const roll = { back: false, animate: !reduced, duration: 0.5 }
  const [title, detail] =
    at < PIX
      ? [text.items[at], text.stock(read > at ? item.stock - item.sold : item.stock)]
      : [text.pix, text.paid, text.note][at - PIX]

  return (
    <div ref={root} className="sale" role="img" aria-label={text.alt}>
      <div
        className="sale-card"
        data-step={at < PIX ? 'scan' : ['pix', 'paid', 'note'][at - PIX]}
        aria-hidden
      >
        <span className="sale-flood" />
        <div className="sale-head">
          <Roll {...roll} className="sale-name" text={title} />
          <Roll {...roll} className="sale-detail" text={detail} />
          <Roll {...roll} className="sale-price" text={at < PIX ? money(item.price) : ''} />
        </div>
        <div className="sale-stage">
          <canvas ref={canvas} />
          <ol>
            {text.settled.map(([what, how], i) => (
              <li key={what} style={{ '--i': i } as CSSProperties}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                  <path
                    d="m7 12.500 3.500 3.500 6.700-7.500"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <p>
                  <strong>{what}</strong>
                  <span>{how}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
        <p className="sale-foot">
          {text.total}
          <strong>
            <small>R$</small>
            <span className="sale-tens" data-empty={digits[0] === ' ' || undefined}>
              <Digit value={Number(digits[0])} />
            </span>
            <Digit value={Number(digits[1])} delay={50} />
            <span>{money(',')}</span>
            <Digit value={Number(digits[3])} delay={100} />
            <Digit value={Number(digits[4])} delay={150} />
          </strong>
        </p>
      </div>
    </div>
  )
}

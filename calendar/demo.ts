import { queryClient } from '@/lib/query-client'
import { reset } from './server'

// Um cursor que usa o app de verdade: cada gesto vira os mesmos eventos de
// ponteiro que um mouse geraria, e quem responde é o código do calendário.

const PROJECT_EVENTS = [
  'Protótipo do app',
  'Revisão de design',
  'Arquitetura da API',
  'Testes com usuários',
]
const TITLE = 'Reunião com Casa Verde'

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

// O portfólio pode pausar o roteiro: ele para na próxima espera e segue dali.
let paused = false
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin) return
  if (e.data === 'calendar-pause') paused = true
  if (e.data === 'calendar-play') paused = false
})
const wait = async (ms: number) => {
  await sleep(ms)
  while (paused) await sleep(200)
}
const frame = () => new Promise<number>((done) => requestAnimationFrame(done))
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

export function startDemo() {
  // o foco fica com a página de fora: abrir um formulário aqui não o rouba
  HTMLElement.prototype.focus = () => {}
  // rolar até um elemento aqui dentro rolaria também a página de fora
  Element.prototype.scrollIntoView = () => {}
  HTMLInputElement.prototype.select = () => {}
  HTMLTextAreaElement.prototype.select = () => {}
  // o ponteiro do roteiro não existe para o navegador, então não há o que capturar
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  // na tela de celular quem mexe é um dedo: um toque translúcido, sem seta
  const phone = innerWidth < 768
  const size = phone ? 44 : 26
  const tip = phone ? { x: 22, y: 22 } : { x: 4, y: 3 }

  const cursor = document.createElement('div')
  cursor.style.cssText = `position:fixed;top:0;left:0;z-index:2147483647;width:${size}px;height:${size}px;opacity:0;pointer-events:none;transition:opacity .4s`
  cursor.innerHTML = phone
    ? '<div style="height:100%;border-radius:50%;background:rgb(140 140 140/.4);border:2px solid rgb(255 255 255/.85);box-shadow:0 2px 12px rgb(0 0 0/.3);transition:transform .16s"></div>'
    : '<svg viewBox="0 0 24 24" style="display:block;transform-origin:4px 3px;transition:transform .16s;filter:drop-shadow(0 3px 5px rgb(0 0 0/.35))"><path d="M4 2.500 20 11l-7 2-3.500 7Z" style="fill:var(--foreground);stroke:var(--background)" stroke-width="1.600" stroke-linejoin="round"/></svg>'
  document.documentElement.append(cursor)
  const arrow = cursor.firstElementChild as HTMLElement | SVGElement

  let onScreen = false
  new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting), {
    threshold: 0.15,
  }).observe(document.documentElement)
  const watched = async () => {
    while (!onScreen || document.hidden) await wait(250)
  }

  // --- o mouse ---------------------------------------------------------------

  const at = { x: innerWidth * 0.6, y: innerHeight * 0.75 }
  let over: Element | null = null
  let pressed: Element | null = null

  function send(type: string, target: Element, extra: PointerEventInit = {}) {
    const init: PointerEventInit = {
      bubbles: !/enter|leave/.test(type),
      cancelable: true,
      composed: true,
      view: window,
      clientX: at.x,
      clientY: at.y,
      button: /move|over|out|enter|leave/.test(type) && type.startsWith('pointer') ? -1 : 0,
      buttons: pressed ? 1 : 0,
      detail: /click|mouse(down|up)/.test(type) ? 1 : 0,
      ...extra,
    }
    target.dispatchEvent(
      type.startsWith('pointer')
        ? new PointerEvent(type, { ...init, pointerId: 1, pointerType: 'mouse', isPrimary: true })
        : new MouseEvent(type, init),
    )
  }

  function place() {
    cursor.style.transform = `translate3d(${at.x - tip.x}px, ${at.y - tip.y}px, 0)`
    const target = document.elementFromPoint(at.x, at.y) ?? document.body
    // um dedo não paira: nada de dicas nem realces de passagem
    if (target !== over && !pressed && !phone) {
      if (over?.isConnected) {
        send('pointerout', over, { relatedTarget: target })
        send('mouseout', over, { relatedTarget: target })
      }
      send('pointerover', target, { relatedTarget: over })
      send('mouseover', target, { relatedTarget: over })
      over = target
    }
    const receiver = pressed?.isConnected ? pressed : target
    send('pointermove', receiver)
    send('mousemove', receiver)
  }

  async function move(x: number, y: number, pace = 1) {
    const from = { ...at }
    const distance = Math.hypot(x - from.x, y - from.y)
    const time = Math.min(Math.max(distance * 1.5, 380), 1050) * pace
    // a mão não anda em linha reta
    const bend = Math.min(distance * 0.08, 26)
    const start = await frame()
    for (let t = 0; t < 1; ) {
      t = Math.min(((await frame()) - start) / time, 1)
      const k = ease(t)
      at.x = from.x + (x - from.x) * k
      at.y = from.y + (y - from.y) * k - Math.sin(k * Math.PI) * bend
      place()
    }
  }

  function press() {
    arrow.style.transform = 'scale(.84)'
    pressed = document.elementFromPoint(at.x, at.y) ?? document.body
    send('pointerdown', pressed)
    send('mousedown', pressed)
  }

  function release() {
    arrow.style.transform = ''
    const target = pressed ?? document.body
    pressed = null
    send('pointerup', target.isConnected ? target : document.body)
    send('mouseup', target.isConnected ? target : document.body)
    return target
  }

  async function click(element: Element, x = 0.5, y = 0.5) {
    const box = element.getBoundingClientRect()
    await move(box.x + box.width * x, box.y + box.height * y)
    await wait(140)
    press()
    await wait(90)
    const target = release()
    if (!target.isConnected) return
    // clicar num rótulo faz o navegador focar o campo dele, e a página pula até
    // aqui; acionar o campo direto tem o mesmo efeito, sem o foco
    const control = target.closest('label')?.control
    if (control) control.click()
    else send('click', target)
  }

  // --- a tela ----------------------------------------------------------------

  const shown = (element: Element) => {
    const { width, height, x, y } = element.getBoundingClientRect()
    return width > 4 && height > 4 && x < innerWidth && y < innerHeight && x > -width
  }
  function find(selector: string, text: string) {
    return [...document.querySelectorAll(selector)].find(
      (element) => element.textContent?.includes(text) && shown(element),
    )
  }
  async function need(selector: string, text: string) {
    for (let tries = 0; tries < 30; tries++) {
      const found = find(selector, text)
      if (found) return found
      await wait(100)
    }
    throw new Error(`demo: ${text}`)
  }

  const columns = () =>
    [...document.querySelectorAll('[role=gridcell][data-day], [data-day]')].filter(
      (element) => element.getBoundingClientRect().height > innerHeight,
    )
  const scroller = () => {
    let element = columns()[0]?.parentElement
    while (element && !/auto|scroll/.test(getComputedStyle(element).overflowY)) {
      element = element.parentElement
    }
    return element
  }
  const hourHeight = () => (columns()[0]?.getBoundingClientRect().height ?? 0) / 24

  /** Rola a grade até o expediente, seja qual for a hora de quem visita. */
  function toWorkday(behavior: ScrollBehavior) {
    scroller()?.scrollTo({ top: hourHeight() * 8.2, behavior })
  }

  /** Um vão livre na parte visível da grade, o mais perto possível de `near`. */
  function gap(hours: number, near: number) {
    const view = scroller()!.getBoundingClientRect()
    const hour = hourHeight()
    const events = [...document.querySelectorAll('[data-event-id]')].map((e) =>
      e.getBoundingClientRect(),
    )
    const options = columns().flatMap((column) => {
      const box = column.getBoundingClientRect()
      const date = new Date(`${(column as HTMLElement).dataset.day}T12:00:00`)
      if (date.getDay() % 6 === 0) return []
      const starts = Array.from({ length: 18 }, (_, i) => 8.5 + i * 0.5)
      return starts.flatMap((start) => {
        const top = box.top + start * hour
        const bottom = top + hours * hour
        if (top < view.top + 70 || bottom > Math.min(view.bottom, innerHeight) - 20) return []
        const busy = events.some(
          (e) =>
            e.left < box.right - 6 &&
            e.right > box.left + 6 &&
            e.top < bottom - 2 &&
            e.bottom > top + 2,
        )
        return busy ? [] : [{ x: box.left, width: box.width, top, bottom }]
      })
    })
    options.sort(
      (a, b) =>
        Math.abs(a.x + a.width / 2 - near) - Math.abs(b.x + b.width / 2 - near) || a.top - b.top,
    )
    return options.find((option) => near < option.x || near > option.x + option.width) ?? options[0]
  }

  // --- o roteiro -------------------------------------------------------------

  async function drag() {
    const title = PROJECT_EVENTS.find((name) => find('[data-event-id]', name))
    const event = title && find('[data-event-id]', title)
    if (!event) return null
    const box = event.getBoundingClientRect()
    const slot = gap(box.height / hourHeight(), box.x + box.width / 2)
    if (!slot) return title
    const grip = { x: box.width * 0.6, y: Math.min(box.height * 0.55, 40) }
    await move(box.x + grip.x, box.y + grip.y)
    await wait(220)
    press()
    await wait(160)
    await move(slot.x + grip.x, slot.top + grip.y, 1.25)
    await wait(260)
    release()
    await wait(1100)
    return title
  }

  async function recolor(title: string) {
    await click(await need('[data-event-id]', title), 0.45, 0.4)
    await wait(500)
    await click(await need('button, [role=menuitem], [role=option]', 'Mover para'))
    await wait(500)
    await click(
      await need(
        '[role=dialog] button, [role=menuitem], [role=menuitemradio], [role=option], [role=radio]',
        'Clientes',
      ),
    )
    await wait(700)
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wait(500)
  }

  async function create() {
    const slot = gap(1.5, at.x)
    if (!slot) return
    const x = slot.x + slot.width * 0.5
    await move(x, slot.top + 3)
    await wait(200)
    press()
    await wait(120)
    await move(x, slot.bottom - 3, 1.3)
    await wait(200)
    release()
    await wait(900)

    const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      '[role=dialog] input:not([type=checkbox]), [role=dialog] textarea',
    )
    if (!field) throw new Error('demo: título')
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
    const write = Object.getOwnPropertyDescriptor(prototype.prototype, 'value')!.set!
    for (let i = 1; i <= TITLE.length; i++) {
      write.call(field, TITLE.slice(0, i))
      field.dispatchEvent(new InputEvent('input', { bubbles: true, data: TITLE[i - 1] }))
      await wait(TITLE[i - 1] === ' ' ? 95 : 48)
    }
    await wait(350)
    await click(await need('[role=dialog] button', 'Criar evento'))
    await wait(1500)
  }

  async function month() {
    const tabs = 'button, label, [role=radio], [role=tab]'
    const pick = async (name: string) =>
      [...document.querySelectorAll(tabs)].find(
        (e) => e.textContent?.trim() === name && shown(e),
      ) ?? need(tabs, name)
    await click(await pick('Mês'))
    await wait(1500)
    // com o mês na tela, a semana volta ao começo sem ninguém ver
    reset()
    await queryClient.invalidateQueries({ queryKey: ['space'] })
    await wait(900)
    await click(await pick(phone ? '3 dias' : 'Semana'))
    toWorkday('instant')
    await wait(900)
  }

  void (async () => {
    while (columns().length === 0 || !find('[data-event-id]', '')) await wait(100)
    toWorkday('instant')
    place()
    for (;;) {
      await watched()
      cursor.style.opacity = '1'
      try {
        await wait(700)
        const title = await drag()
        await watched()
        if (title) await recolor(title)
        await watched()
        // o formulário toma a tela inteira do celular: lá, o roteiro pula essa parte
        if (!phone) await create()
        await watched()
        await month()
      } catch (error) {
        // a tela não estava como o roteiro esperava: recomeça do zero
        console.warn(error)
        pressed = null
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        reset()
        await queryClient.invalidateQueries({ queryKey: ['space'] })
        await wait(1500)
      }
    }
  })()
}

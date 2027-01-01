import { useEffect, useRef } from 'react'

/**
 * O céu da página: um sol em pontinhos, sem caixa em volta, desenhado por cima do
 * fundo. Cada seção tem o seu, e a rolagem o conduz:
 *
 * - `dawn`: nasce no horizonte ao abrir a página e se põe quando ela desce, como
 *   se descesse junto com quem lê para reaparecer atrás do próximo objeto;
 * - `behind`: nasce por trás de um objeto (a janela, o cupom) quando ele chega;
 * - `dusk`: desce até o horizonte no fim da página, e fica laranja.
 *
 * O desenho é calculado na placa de vídeo, um pixel por ponto, e só roda enquanto
 * a luz se move. Os pontos acendem aos poucos, não de uma vez: é isso que deixa o
 * pontilhado suave.
 */
type Mode = 'dawn' | 'behind' | 'dusk'

type Props = {
  mode: Mode
  /** o objeto atrás do qual o sol nasce: um seletor, procurado dentro da seção */
  over?: string
  /** sem objeto: a posição do sol ao longo da seção, de 0 a 1 */
  x?: number
  /** a altura do horizonte na seção, de 0 a 1; sem ela, não há chão */
  horizon?: number
  /** raio do sol e alcance da claridade, em px (encolhem em telas estreitas) */
  size: number
  reach: number
  /** quanto o desenho passa da seção, acima e abaixo, em px */
  bleed?: [number, number]
}

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`

const FRAGMENT = `
precision highp float;
uniform vec2 grid;      // desenho, em pontos
uniform float cell;     // tamanho do ponto, em px
uniform vec2 sun;       // centro do sol, em px
uniform float horizon;  // altura do chão, em px
uniform float size;
uniform float reach;
uniform float light;    // 0 apagado, 1 com o sol no lugar
uniform float warm;     // 0 cor dos pontos, 1 laranja
uniform vec3 dot_;
uniform vec3 disc_;
uniform vec3 orange;

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float bayer4(vec2 a) { return bayer2(.5 * a) * .25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(.5 * a) * .25 + bayer2(a); }
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, grid.y - gl_FragCoord.y);
  vec2 p = at * cell;
  float height = horizon - p.y;   // > 0 no céu, < 0 no chão
  float far = length(p - sun);
  float near = exp(-far / reach);
  float sky = step(0., height);

  float disc = smoothstep(size + 4., size - 4., far) * sky;
  float halo = .5 * exp(-max(far - size, 0.) / (reach * .26)) + .2 * near;
  float air = exp(-max(height, 0.) / (reach * .07)) * (.1 + .5 * near);
  // no chão, a claridade rasante morre logo depois do horizonte
  float below = exp(min(height, 0.) / 5.) * (.08 + .7 * near);

  // o céu distante apaga por completo, em vez de virar uma grade
  float lum = max(mix(below, halo + air, sky) - .022, 0.) / .978 * light;
  // no alto do desenho a claridade some aos poucos, sem deixar uma borda
  lum *= smoothstep(0., 170., p.y);
  // cada ponto acende aos poucos conforme a luz passa do seu limiar
  float level = bayer8(at) + .012;
  float on = smoothstep(level, level + .07, lum);
  float tone = .34 + .66 * smoothstep(.0, .6, lum);

  float star = step(.9996, hash(floor(at) + 7.)) * sky * step(lum, .05);
  float alpha = max(max(on * tone, disc * min(light * 1.6, 1.)), star * (.2 + .4 * hash(at + 3.)) * light);

  vec3 sunny = mix(disc_, orange, warm);
  vec3 color = mix(dot_, sunny, max(disc, warm * near * near));
  gl_FragColor = vec4(color * alpha, alpha);
}`

function program(gl: WebGLRenderingContext) {
  const it = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(it, shader)
  }
  gl.linkProgram(it)
  gl.useProgram(it)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(it, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  return it
}

/** qualquer cor do CSS, em três números de 0 a 1 */
function rgb(color: string) {
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}

const CELL = 3
const clamp = (n: number) => Math.min(Math.max(n, 0), 1)
const ease = (n: number) => 1 - (1 - n) ** 3

function start(
  canvas: HTMLCanvasElement,
  props: Required<Omit<Props, 'over'>> & Pick<Props, 'over'>,
) {
  const section = canvas.parentElement!
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true })
  if (!gl || gl.isContextLost()) return
  const it = program(gl)
  const at = (name: string) => gl.getUniformLocation(it, name)
  const u = {
    grid: at('grid'),
    cell: at('cell'),
    sun: at('sun'),
    horizon: at('horizon'),
    size: at('size'),
    reach: at('reach'),
    light: at('light'),
    warm: at('warm'),
    dot: at('dot_'),
    disc: at('disc_'),
    orange: at('orange'),
  }
  gl.clearColor(0, 0, 0, 0)

  const { mode, over, x, horizon, size, reach, bleed } = props
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  let point = CELL
  let width = 0
  let height = 0
  /** onde o sol repousa, em px do desenho: no horizonte ou na borda do objeto */
  let rest = { x: 0, y: 0 }
  let ground = 1e6
  let small = 1
  let frame = 0
  let last = 0
  let seen = false
  /** a luz chega de mansinho na primeira vez que o desenho aparece */
  let intro = still ? 1 : 0
  // o que a rolagem pede, e o que está na tela: um persegue o outro
  const goal = { rise: 0, light: 0, warm: 0, drift: 0 }
  const now = { rise: 0, light: 0, warm: 0, drift: 0 }
  let first = true

  function colors() {
    const style = getComputedStyle(canvas)
    gl!.uniform3fv(u.dot, rgb(style.getPropertyValue('--sky-dot')))
    gl!.uniform3fv(u.disc, rgb(style.getPropertyValue('--sky-sun')))
    gl!.uniform3fv(u.orange, rgb(style.getPropertyValue('--orange')))
  }

  function measure() {
    const dpr = window.devicePixelRatio || 1
    point = Math.max(1, Math.round(CELL * dpr)) / dpr
    const box = section.getBoundingClientRect()
    width = document.documentElement.clientWidth
    height = box.height + bleed[0] + bleed[1]
    canvas.width = Math.ceil(width / point)
    canvas.height = Math.ceil(height / point)
    canvas.style.left = `${-box.left}px`
    canvas.style.top = `${-bleed[0]}px`
    canvas.style.width = `${canvas.width * point}px`
    canvas.style.height = `${canvas.height * point}px`
    small = Math.min(1, 0.55 + width / 1600)

    const target = over ? section.querySelector(over) : null
    if (target) {
      const edge = target.getBoundingClientRect()
      rest = { x: edge.left + edge.width * x, y: edge.top - box.top + bleed[0] }
      ground = 1e6
    } else {
      ground = bleed[0] + box.height * horizon
      rest = { x: width * x, y: ground }
    }
    aim()
    draw()
  }

  /** lê a rolagem e decide onde o sol deve estar */
  function aim() {
    const view = window.innerHeight
    const top = canvas.getBoundingClientRect().top
    if (mode === 'dawn') {
      const gone = still ? 0 : clamp(window.scrollY / (view * 0.7))
      goal.rise = 0.55 - 0.7 * gone
      goal.light = 1 - 0.85 * gone
    } else if (mode === 'behind') {
      // de quando a borda do objeto entra por baixo até ela passar do meio da tela
      const come = still ? 1 : clamp((view * 0.85 - (top + rest.y)) / (view * 0.5))
      goal.rise = 0.56 * ease(come)
      goal.light = ease(come)
    } else {
      const left = document.documentElement.scrollHeight - window.scrollY - view
      const come = still ? 1 : clamp(1 - left / (view * 0.7))
      goal.rise = 1.25 - 0.78 * ease(come)
      goal.light = 0.55 + 0.45 * come
      goal.warm = come
    }
    if (!first) return
    first = false
    Object.assign(now, goal)
    // ao abrir a página, o sol da abertura ainda está atrás do horizonte
    if (mode === 'dawn' && !still) now.rise = 0.08
  }

  function draw() {
    const radius = size * small
    gl!.viewport(0, 0, canvas.width, canvas.height)
    gl!.clear(gl!.COLOR_BUFFER_BIT)
    gl!.uniform2f(u.grid, canvas.width, canvas.height)
    gl!.uniform1f(u.cell, point)
    gl!.uniform2f(u.sun, rest.x + now.drift, rest.y + radius * (1 - 2 * now.rise))
    gl!.uniform1f(u.horizon, ground)
    gl!.uniform1f(u.size, radius)
    gl!.uniform1f(u.reach, reach * small)
    gl!.uniform1f(u.light, now.light * ease(intro))
    gl!.uniform1f(u.warm, now.warm)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }

  function tick(time: number) {
    const passed = Math.min(Math.max(time - last, 0) / 1000, 1 / 20)
    last = time
    if (seen) intro = Math.min(intro + passed / 2.4, 1)
    const pull = 1 - Math.exp(-passed * 7)
    let apart = 0
    for (const key of ['rise', 'light', 'warm'] as const) {
      now[key] += (goal[key] - now[key]) * pull
      apart += Math.abs(goal[key] - now[key])
    }
    // atrás do cursor o sol anda mais devagar, e a distância é em px
    now.drift += (goal.drift - now.drift) * (1 - Math.exp(-passed * 3))
    apart += Math.abs(goal.drift - now.drift) / 400
    draw()
    frame = (seen && intro < 1) || apart > 0.0015 ? requestAnimationFrame(tick) : 0
  }
  function wake() {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  colors()
  const resize = new ResizeObserver(measure)
  resize.observe(section)
  const target = over ? section.querySelector(over) : null
  if (target) resize.observe(target)
  window.addEventListener('resize', measure)

  const onScroll = () => {
    aim()
    wake()
  }
  // só acompanha a rolagem quem está perto da tela
  const near = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        seen = true
        window.addEventListener('scroll', onScroll, { passive: true })
        onScroll()
      } else window.removeEventListener('scroll', onScroll)
    },
    { rootMargin: '200px' },
  )
  near.observe(canvas)

  // nos dois horizontes, o sol acompanha o cursor de longe
  const follow = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    goal.drift = (e.clientX - rest.x) * 0.22
    wake()
  }
  const settle = () => {
    goal.drift = 0
    wake()
  }
  if (mode !== 'behind' && !still) {
    section.addEventListener('pointermove', follow)
    section.addEventListener('pointerleave', settle)
  }

  const repaint = () => {
    colors()
    draw()
  }
  window.addEventListener('themechange', repaint)
  const scheme = matchMedia('(prefers-color-scheme: dark)')
  scheme.addEventListener('change', repaint)

  return () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    near.disconnect()
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', onScroll)
    section.removeEventListener('pointermove', follow)
    section.removeEventListener('pointerleave', settle)
    window.removeEventListener('themechange', repaint)
    scheme.removeEventListener('change', repaint)
  }
}

export default function Sky({
  mode,
  over,
  x = 0.5,
  horizon = 1,
  size,
  reach,
  bleed = [0, 0],
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [up, down] = bleed

  useEffect(() => {
    const canvas = ref.current!
    let stop: (() => void) | undefined
    const begin = () => {
      stop?.()
      stop = start(canvas, { mode, over, x, horizon, size, reach, bleed: [up, down] })
    }
    begin()
    // o celular pode descartar o desenho com a aba em segundo plano
    const lost = (e: Event) => e.preventDefault()
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', begin)
    return () => {
      stop?.()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', begin)
    }
  }, [mode, over, x, horizon, size, reach, up, down])

  return <canvas ref={ref} className="sky" aria-hidden />
}

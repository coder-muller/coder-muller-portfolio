import { useEffect, useRef } from 'react'

/**
 * Um nascer do sol visto do espaço, em pontinhos: o mesmo horizonte serve a página
 * inteira, e cada painel mostra um pedaço dele. O desenho é calculado na placa de
 * vídeo, um pixel por ponto, e só roda enquanto a luz se move.
 */
type Scene = {
  /** o ponto do horizonte onde o sol nasce, em fração do painel */
  sun: [number, number]
  /** raio do planeta, em larguras do painel (e o mínimo, em px) */
  radius: [number, number]
  /** inclinação do horizonte no sol, em graus: positivo desce para a direita */
  tilt: number
  /** tamanho do sol, em px */
  size: number
  /** alcance da claridade, em px */
  reach: number
}

const SCENES = {
  calendar: { sun: [0.8, 0.965], radius: [2.4, 900], tilt: 5, size: 54, reach: 460 },
  checkout: { sun: [0.86, 0.17], radius: [1.5, 600], tilt: -24, size: 40, reach: 230 },
  desktop: { sun: [0.5, 0.37], radius: [0.62, 700], tilt: 0, size: 62, reach: 460 },
  notch: { sun: [0.5, 0.66], radius: [1.7, 700], tilt: 0, size: 46, reach: 400 },
  contact: { sun: [0.76, 0.4], radius: [1.05, 900], tilt: 13, size: 58, reach: 420 },
  product: { sun: [0.62, 0.42], radius: [1.3, 260], tilt: 12, size: 30, reach: 150 },
} satisfies Record<string, Scene>

const DOT = '#eceef2'
const GROUND = '#0b0c0e'

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`

const FRAGMENT = `
precision highp float;
uniform vec2 grid;     // painel, em pontos
uniform float cell;    // tamanho do ponto, em px
uniform vec2 center;   // centro do planeta, em px
uniform float radius;
uniform vec2 sun;
uniform float size;
uniform float reach;
uniform float light;   // 0 antes do amanhecer, 1 com o sol no lugar
uniform vec3 dot_;
uniform vec3 ground;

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
  float height = length(p - center) - radius;   // > 0 no céu, < 0 no planeta
  float far = length(p - sun);
  float near = exp(-far / reach);

  float sky = step(0., height);
  float disc = smoothstep(size + 5., size - 5., far);
  float halo = .5 * exp(-max(far - size, 0.) / (reach * .26)) + .2 * near;
  float air = exp(-max(height, 0.) / (reach * .07)) * (.1 + .5 * near);
  float above = max(disc, halo + air);

  // no planeta, a claridade rasante morre logo depois do horizonte
  float depth = min(height, 0.);
  float below = exp(depth / (reach * .2)) * near * .5 + exp(depth / 5.) * (.08 + .7 * near);

  // o céu distante apaga por completo, em vez de virar uma grade
  float lum = max(mix(below, above, sky) - .022, 0.) / .978 * light;
  lum = max(lum, disc * sky);
  float on = step(bayer8(at) + .012, lum);
  float tone = .34 + .66 * smoothstep(.0, .6, lum);

  float star = step(.9994, hash(floor(at) + 7.)) * sky * step(lum, .05);
  tone = mix(tone, .25 + .5 * hash(at + 3.), star);
  on = max(on, star);

  gl_FragColor = vec4(mix(ground, dot_, on * tone), 1.);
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

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

/** Desenha a cena no canvas e devolve como parar. */
function start(
  canvas: HTMLCanvasElement,
  scene: keyof typeof SCENES,
  cell: number,
  follow: boolean,
  dot: string,
  ground: string,
  up: boolean,
) {
  const panel = canvas.parentElement!
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  if (!gl || gl.isContextLost()) return
  const it = program(gl)
  const at = (name: string) => gl.getUniformLocation(it, name)
  const u = {
    grid: at('grid'),
    cell: at('cell'),
    center: at('center'),
    radius: at('radius'),
    sun: at('sun'),
    size: at('size'),
    reach: at('reach'),
    light: at('light'),
  }
  gl.uniform3fv(at('dot_'), rgb(dot))
  gl.uniform3fv(at('ground'), rgb(ground))

  const s: Scene = SCENES[scene]
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let width = 0
  let height = 0
  let point = cell
  let frame = 0
  let last = 0
  let rise = still || up ? 1 : 0
  let risen = still || up
  // desvio do sol ao longo do horizonte, em radianos
  let turn = 0
  let speed = 0
  let goal = 0

  function draw() {
    const small = Math.min(1, 0.55 + width / 1600)
    const radius = Math.max(s.radius[0] * width, s.radius[1])
    const tilt = (s.tilt * Math.PI) / 180
    const x = s.sun[0] * width - Math.sin(tilt) * radius
    const y = s.sun[1] * height + Math.cos(tilt) * radius
    // nasce: sai de trás do planeta até ficar meio para fora
    const ease = 1 - (1 - rise) ** 3
    const size = s.size * small
    const lift = radius + size * (-1.6 + 2.1 * ease)
    gl!.viewport(0, 0, canvas.width, canvas.height)
    gl!.uniform2f(u.grid, canvas.width, canvas.height)
    gl!.uniform1f(u.cell, point)
    gl!.uniform2f(u.center, x, y)
    gl!.uniform1f(u.radius, radius)
    gl!.uniform2f(u.sun, x + Math.sin(tilt + turn) * lift, y - Math.cos(tilt + turn) * lift)
    gl!.uniform1f(u.size, size)
    gl!.uniform1f(u.reach, s.reach * small)
    gl!.uniform1f(u.light, 0.15 + 0.85 * ease)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }

  function tick(now: number) {
    const passed = Math.max(now - last, 0) / 1000
    const dt = Math.min(passed, 1 / 30)
    last = now
    if (risen) rise = Math.min(rise + passed / 2.6, 1)
    speed += ((goal - turn) * 26 - speed * 10) * dt
    turn += speed * dt
    draw()
    const moving = (risen && rise < 1) || Math.abs(goal - turn) + Math.abs(speed) > 0.0002
    frame = moving ? requestAnimationFrame(tick) : 0
  }
  function wake() {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // cada ponto ocupa um número inteiro de pixels da tela: a grade fica nítida
  const resize = new ResizeObserver(() => {
    const dpr = window.devicePixelRatio || 1
    point = Math.max(1, Math.round(cell * dpr)) / dpr
    width = panel.clientWidth
    height = panel.clientHeight
    canvas.width = Math.ceil(width / point)
    canvas.height = Math.ceil(height / point)
    canvas.style.width = `${canvas.width * point}px`
    canvas.style.height = `${canvas.height * point}px`
    draw()
  })
  resize.observe(panel)

  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      risen = true
      seen.disconnect()
      wake()
    },
    { threshold: 0.25 },
  )
  if (!risen) seen.observe(panel)

  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return
    const box = panel.getBoundingClientRect()
    const radius = Math.max(s.radius[0] * width, s.radius[1])
    const x = Math.min(Math.max(e.clientX - box.left, width * 0.3), width * 0.95)
    goal = ((x - s.sun[0] * width) / radius) * 0.9
    wake()
  }
  function rest() {
    goal = 0
    wake()
  }
  if (follow && !still) {
    panel.addEventListener('pointermove', move)
    panel.addEventListener('pointerleave', rest)
  }

  return () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    seen.disconnect()
    panel.removeEventListener('pointermove', move)
    panel.removeEventListener('pointerleave', rest)
  }
}

type Props = {
  scene: keyof typeof SCENES
  /** tamanho de cada ponto, em px */
  cell?: number
  /** o sol anda pelo horizonte atrás do cursor */
  follow?: boolean
  dot?: string
  ground?: string
}

export default function Dither({
  scene,
  cell = 3,
  follow = false,
  dot = DOT,
  ground = GROUND,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    let stop: (() => void) | undefined
    function begin(up: boolean) {
      stop?.()
      stop = start(canvas, scene, cell, follow, dot, ground, up)
    }
    const restart = () => begin(true)

    // cada painel só prepara o desenho quando está perto de aparecer
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        begin(false)
      },
      { rootMargin: '800px' },
    )
    near.observe(canvas.parentElement!)

    // o celular pode descartar o desenho com a aba em segundo plano
    const lost = (e: Event) => e.preventDefault()
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restart)

    return () => {
      near.disconnect()
      stop?.()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restart)
    }
  }, [scene, cell, follow, dot, ground])

  return <canvas ref={ref} className="dither" aria-hidden />
}

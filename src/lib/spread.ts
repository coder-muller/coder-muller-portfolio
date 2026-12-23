/**
 * A máscara da troca de tema: um círculo que cresce e cuja borda se desfaz nos
 * mesmos pontinhos dos painéis (ver components/Dither.tsx).
 *
 * São 16 círculos, cada um um pouco menor que o anterior, e cada um acende um dos
 * 16 pontos de um ladrilho de 4 por 4. Como cada círculo contém os seguintes, basta
 * alternar interseção e soma: c1 ∩ (p1 ∪ (c2 ∩ (p2 ∪ …))).
 */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** tamanho de cada ponto, em px */
const CELL = 3
/** largura máxima da borda que se desfaz, em px */
const EDGE = 320

function dot(level: number, cell: number) {
  const at = ORDER.indexOf(level)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'><path shape-rendering='crispEdges' d='M${at % 4} ${at >> 2}h1v1h-1z'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${cell * 4}px ${cell * 4}px`
}

let sheet: HTMLStyleElement | undefined

export function spread(from: Element) {
  const box = from.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const edge = Math.min(EDGE, far * 0.24)
  const cell = Math.max(1, Math.round(CELL * devicePixelRatio)) / devicePixelRatio

  const layers = ORDER.flatMap((_, level) => {
    const radius = `calc(var(--wave) - ${(level * edge) / 15}px)`
    const circle = `radial-gradient(circle at ${x}px ${y}px, #000 ${radius}, transparent ${radius})`
    return level < 15 ? [`${circle} intersect`, `${dot(level, cell)} add`] : [circle]
  })

  sheet ??= document.head.appendChild(document.createElement('style'))
  sheet.textContent = `
    :root { --wave-end: ${Math.ceil(far + edge)}px }
    @media (prefers-reduced-motion: no-preference) {
      ::view-transition-new(root) { mask: ${layers.join(', ')} }
    }`
}

export type Spring = { easing: string; duration: number }

/**
 * A mesma mola do Core Animation (massa 1, partindo do repouso) escrita como
 * curva `linear()`, para valer em transições CSS e na Web Animations API.
 */
export function spring(stiffness: number, damping: number): Spring {
  const omega = Math.sqrt(stiffness)
  const zeta = damping / (2 * omega)
  let left: (t: number) => number
  let slowest: number
  if (zeta < 1) {
    const wd = omega * Math.sqrt(1 - zeta * zeta)
    slowest = zeta * omega
    left = (t) => Math.exp(-slowest * t) * (Math.cos(wd * t) + (slowest / wd) * Math.sin(wd * t))
  } else {
    const root = Math.sqrt(damping * damping - 4 * stiffness)
    const a = (-damping + root) / 2
    const b = (-damping - root) / 2
    slowest = -a
    left = (t) => (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a)
  }
  const seconds = Math.log(1000) / slowest
  const points = Array.from({ length: 49 }, (_, i) => (1 - left((i / 48) * seconds)).toFixed(4))
  points[48] = '1'
  return { easing: `linear(${points.join(', ')})`, duration: Math.round(seconds * 1000) }
}

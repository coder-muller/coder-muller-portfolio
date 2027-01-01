/**
 * A pausa pedida no rodapé. Para as demonstrações, vale o mesmo que o pedido de
 * menos movimento do sistema: cada uma para no seu estado de repouso.
 */
let paused = false
const listeners = new Set<() => void>()

export const isPaused = () => paused

export function setPaused(next: boolean) {
  paused = next
  for (const fn of listeners) fn()
}

export function subscribePaused(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

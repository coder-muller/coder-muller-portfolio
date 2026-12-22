import { useEffect, useState } from 'react'

/** Batida das demonstrações: só anda com a peça na tela e a aba visível. */
export function useBeat(active: boolean, interval: number) {
  const [beat, setBeat] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      if (!document.hidden) setBeat((n) => n + 1)
    }, interval)
    return () => clearInterval(id)
  }, [active, interval])
  return beat
}

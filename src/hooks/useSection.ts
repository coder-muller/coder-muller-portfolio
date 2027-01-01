import { useEffect, useState } from 'react'

/** A seção que cruza o meio da tela, para o menu marcar onde a pessoa está. */
export function useSection(ids: readonly string[]) {
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id
          if (entry.isIntersecting) setCurrent(id)
          else setCurrent((now) => (now === id ? null : now))
        }
      },
      // uma linha a 45% da altura: só uma seção a toca por vez
      { rootMargin: '-45% 0px -55% 0px' },
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [ids])
  return current
}

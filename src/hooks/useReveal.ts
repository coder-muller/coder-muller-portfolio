import { useEffect } from 'react'

/**
 * Os blocos marcados com `data-reveal` assentam quando chegam à tela, no ritmo da
 * abertura. Só quem ainda está abaixo da tela espera escondido, e só depois de o
 * JavaScript chegar: sem ele, a página continua inteira à mostra.
 */
export function useReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          observer.unobserve(entry.target)
          ;(entry.target as HTMLElement).dataset.reveal = 'in'
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    for (const el of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue
      el.dataset.reveal = 'wait'
      observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])
}

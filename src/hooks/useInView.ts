import { useEffect, useState, type RefObject } from 'react'

export function useInView(ref: RefObject<Element | null>, threshold = 0.4) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold,
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [ref, threshold])
  return inView
}

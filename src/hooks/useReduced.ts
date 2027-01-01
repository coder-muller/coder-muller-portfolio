import { useSyncExternalStore } from 'react'
import { isPaused, subscribePaused } from '../lib/motion'
import { useMedia } from './useMedia'

export const usePaused = () => useSyncExternalStore(subscribePaused, isPaused, () => false)

/** Sem movimento automático: o sistema pediu, ou a pessoa pausou no rodapé. */
export function useReduced() {
  const asked = useMedia('(prefers-reduced-motion: reduce)')
  const paused = usePaused()
  return asked || paused
}

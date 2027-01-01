import type { ReactNode } from 'react'
import { useLocale } from '../i18n/locale'

/** Link que sai do site: abre em outra aba e avisa disso, com a seta e por escrito
    para quem usa leitor de tela. */
export default function Out({
  href,
  className,
  arrow = false,
  children,
}: {
  href: string
  className?: string
  arrow?: boolean
  children: ReactNode
}) {
  const { t } = useLocale()
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      {arrow && (
        <svg
          className="out"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 9 9 3M4.200 3H9v4.800" />
        </svg>
      )}
      <span className="sr-only"> ({t.nav.newTab})</span>
    </a>
  )
}

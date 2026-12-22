import { useState, type CSSProperties } from 'react'

/** Texto que rola: o novo empurra o antigo, para cima ao avançar e para baixo ao voltar. */
export default function Roll({
  text,
  back,
  animate,
  duration,
  className,
}: {
  text: string
  back: boolean
  animate: boolean
  duration: number
  className: string
}) {
  const [now, setNow] = useState({ text, old: null as string | null, turn: 0 })
  if (now.text !== text) setNow({ text, old: animate ? now.text : null, turn: now.turn + 1 })

  return (
    <span
      className={`roll ${className}`}
      style={{ '--roll': `${duration}s`, '--way': back ? -1 : 1 } as CSSProperties}
    >
      {now.old !== null && (
        <span key={`old${now.turn}`} className="roll-out" aria-hidden>
          {now.old}
        </span>
      )}
      <span key={now.turn} className={now.old !== null ? 'roll-in' : undefined}>
        {now.text}
      </span>
    </span>
  )
}

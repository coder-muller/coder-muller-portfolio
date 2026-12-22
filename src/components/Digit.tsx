/** Um dígito de relógio mecânico: a coluna de 0 a 9 desliza até o número. */
export default function Digit({ value, delay = 0 }: { value: number; delay?: number }) {
  return (
    <span className="digit">
      <span style={{ transform: `translateY(${value * -10}%)`, transitionDelay: `${delay}ms` }}>
        {Array.from({ length: 10 }, (_, n) => (
          <i key={n}>{n}</i>
        ))}
      </span>
    </span>
  )
}

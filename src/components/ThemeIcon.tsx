/** Mostra para onde o botão leva: lua no claro, sol no escuro. */
export default function ThemeIcon({ to }: { to: 'sun' | 'moon' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="theme-icon"
      data-to={to}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <g className="icon-sun">
        <circle cx="12" cy="12" r="4.2" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M12 2.6v2" transform={`rotate(${i * 45} 12 12)`} />
        ))}
      </g>
      <path
        className="icon-moon"
        d="M20.200 14.300A8.500 8.500 0 1 1 9.700 3.800a6.700 6.700 0 0 0 10.500 10.500Z"
      />
    </svg>
  )
}

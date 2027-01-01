import type { Duo as DuoText } from '../i18n/content'

/** Nome em preto e descrição em cinza na mesma linha. O nome é um título: quem
    navega pelos títulos da página chega a cada trabalho e a cada serviço. */
export default function Named({
  children: [name, rest],
  className,
}: {
  children: DuoText
  className: string
}) {
  return (
    <div className={`named ${className}`}>
      <h3>{name}</h3> <p className="soft">{rest}</p>
    </div>
  )
}

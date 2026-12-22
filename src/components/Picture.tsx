import type { ImgHTMLAttributes } from 'react'

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  /** caminho em public/, sem a largura nem a extensão */
  name: string
  widths: number[]
  sizes: string
  /** largura do recorte só com a faixa que uma tela estreita mostra */
  phone?: number
}

/** A imagem no tamanho que a tela pede, em AVIF; o WebP fica para navegadores antigos. */
export default function Picture({ name, widths, sizes, phone, ...img }: Props) {
  return (
    <picture>
      {phone && (
        <source
          media="(max-width: 480px)"
          type="image/avif"
          srcSet={`${name}-phone-${phone}.avif`}
        />
      )}
      <source
        type="image/avif"
        srcSet={widths.map((w) => `${name}-${w}.avif ${w}w`).join(', ')}
        sizes={sizes}
      />
      <img {...img} src={`${name}.webp`} decoding="async" />
    </picture>
  )
}

import type { ImgHTMLAttributes } from 'react'

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  /** caminho em public/, sem a largura nem a extensão */
  name: string
  widths: number[]
  sizes: string
}

/** A imagem no tamanho que a tela pede, em AVIF; o WebP fica para navegadores antigos. */
export default function Picture({ name, widths, sizes, ...img }: Props) {
  return (
    <picture>
      <source
        type="image/avif"
        srcSet={widths.map((w) => `${name}-${w}.avif ${w}w`).join(', ')}
        sizes={sizes}
      />
      <img {...img} src={`${name}.webp`} decoding="async" />
    </picture>
  )
}

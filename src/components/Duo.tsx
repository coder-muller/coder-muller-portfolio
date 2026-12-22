import type { Duo as DuoText } from '../i18n/content'

export default function Duo({ children: [strong, soft] }: { children: DuoText }) {
  return (
    <>
      {strong} <span className="soft">{soft}</span>
    </>
  )
}

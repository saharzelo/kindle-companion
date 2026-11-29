import { splitAround } from '../../lib/text'

/** A usage sentence with the looked-up word emphasised. */
export function Usage({ text, word }: { text: string | null; word: string }) {
  if (!text) {
    return <span aria-label="No usage">—</span>
  }
  const parts = splitAround(text, word)
  if (!parts) {
    return <>{text}</>
  }
  return (
    <>
      {parts.before}
      <mark>{parts.match}</mark>
      {parts.after}
    </>
  )
}

/**
 * Splits `text` around the first occurrence of `term` (case-insensitive), so the term can be
 * emphasised. Returns null when it doesn't occur.
 */
export function splitAround(
  text: string,
  term: string,
): { before: string; match: string; after: string } | null {
  if (!term) {
    return null
  }
  const lower = text.toLocaleLowerCase()
  const index = lower.indexOf(term.toLocaleLowerCase())
  // Lowercasing can change the length of some characters; give up rather than mis-slice.
  if (index < 0 || lower.length !== text.length) {
    return null
  }
  return {
    before: text.slice(0, index),
    match: text.slice(index, index + term.length),
    after: text.slice(index + term.length),
  }
}

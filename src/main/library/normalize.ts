/** Case- and form-insensitive key for a word or stem. SQLite's lower() only folds ASCII. */
export function normalizeTerm(term: string): string {
  return term.normalize('NFC').trim().toLocaleLowerCase()
}

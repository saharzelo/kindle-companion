// Every timestamp is integer ms; these format them in the user's locale and time zone.
// `locale` is only passed by tests.

const DAY_MS = 24 * 60 * 60 * 1000

export function formatDate(ms: number | null, locale?: string): string {
  return ms === null ? '—' : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(ms)
}

export function formatDateTime(ms: number | null, locale?: string): string {
  return ms === null
    ? '—'
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(ms)
}

export function formatTime(ms: number, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(ms)
}

export function formatNumber(n: number, locale?: string): string {
  return new Intl.NumberFormat(locale).format(n)
}

/** "1 word", "3 words". */
export function plural(n: number, one: string, many: string, locale?: string): string {
  return `${formatNumber(n, locale)} ${n === 1 ? one : many}`
}

/** "English" for "en"; falls back to the code itself. */
export function languageName(code: string | null, locale?: string): string {
  if (!code) {
    return 'Unknown'
  }
  try {
    return new Intl.DisplayNames(locale, { type: 'language' }).of(code) ?? code
  } catch {
    return code
  }
}

/** The local calendar day containing `ms`, as `[from, to)`. */
export function localDay(ms: number): { from: number; to: number } {
  const start = new Date(ms)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { from: start.getTime(), to: end.getTime() }
}

/** `yyyy-mm-dd` in local time, as used by `<input type="date">`. */
export function toDateInput(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Local midnight of a `yyyy-mm-dd` string, or null when it isn't a valid date. */
export function fromDateInput(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) {
    return null
  }
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) || toDateInput(d.getTime()) !== value ? null : d.getTime()
}

export { DAY_MS }

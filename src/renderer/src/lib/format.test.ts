import { describe, expect, it } from 'vitest'
import { fromDateInput, languageName, localDay, plural, toDateInput } from './format'
import { splitAround } from './text'

describe('format helpers', () => {
  it('finds the local day around a timestamp', () => {
    const ms = new Date(2024, 2, 10, 15, 30).getTime()
    const { from, to } = localDay(ms)
    expect(from).toBe(new Date(2024, 2, 10).getTime())
    expect(to).toBe(new Date(2024, 2, 11).getTime())
    expect(from <= ms && ms < to).toBe(true)
  })

  it('round-trips date input values in local time', () => {
    const ms = new Date(2023, 0, 5).getTime()
    expect(toDateInput(ms)).toBe('2023-01-05')
    expect(fromDateInput('2023-01-05')).toBe(ms)
    expect(fromDateInput('2023-02-30')).toBeNull()
    expect(fromDateInput('')).toBeNull()
    expect(fromDateInput('yesterday')).toBeNull()
  })

  it('names languages and pluralises', () => {
    expect(languageName('en', 'en')).toBe('English')
    expect(languageName(null, 'en')).toBe('Unknown')
    expect(plural(1, 'word', 'words', 'en')).toBe('1 word')
    expect(plural(1200, 'word', 'words', 'en')).toBe('1,200 words')
  })

  it('splits text around a term, ignoring case', () => {
    expect(splitAround('He Shakes it.', 'shakes')).toEqual({
      before: 'He ',
      match: 'Shakes',
      after: ' it.',
    })
    expect(splitAround('Nothing here', 'word')).toBeNull()
    expect(splitAround('Anything', '')).toBeNull()
  })
})

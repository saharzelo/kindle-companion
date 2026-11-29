import { describe, expect, it } from 'vitest'
import { entitlements, type Feature } from './entitlements'

const features: Feature[] = [
  'unlimitedLibraries',
  'clippings',
  'export',
  'dictionary',
  'blockedWords',
  'autoSync',
]

describe('entitlements', () => {
  it.each(features)('unlocks %s', (feature) => {
    expect(entitlements.has(feature)).toBe(true)
  })
})

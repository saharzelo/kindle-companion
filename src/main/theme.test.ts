import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setSetting } from './library/settings'
import { makeEnv, type TestEnv } from './library/testUtils'
import { getTheme, setTheme } from './theme'

let env: TestEnv
beforeEach(() => {
  env = makeEnv()
})
afterEach(() => env.cleanup())

describe('theme setting', () => {
  it('follows the system until a theme is chosen', () => {
    expect(getTheme(env.lib)).toBe('system')
    setTheme(env.lib, 'dark')
    expect(getTheme(env.lib)).toBe('dark')
    setTheme(env.lib, 'light')
    expect(getTheme(env.lib)).toBe('light')
  })

  it('ignores an unknown stored value', () => {
    setSetting(env.lib, 'theme', 'sepia')
    expect(getTheme(env.lib)).toBe('system')
  })
})

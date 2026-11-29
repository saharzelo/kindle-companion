import path from 'node:path'
import os from 'node:os'
import { describe, expect, it, vi } from 'vitest'

const profileDir = path.join(os.tmpdir(), 'kc-test', 'profiles')

vi.mock('./config', () => ({ getConfig: () => ({ profileDir }) }))

const { resolveProfilePath } = await import('./profilePaths')

describe('resolveProfilePath', () => {
  it('resolves a plain name directly inside profileDir', () => {
    expect(resolveProfilePath('Kindle Paperwhite')).toBe(path.join(profileDir, 'Kindle Paperwhite'))
  })

  it('trims surrounding whitespace', () => {
    expect(resolveProfilePath('  mine  ')).toBe(path.join(profileDir, 'mine'))
  })

  it.each([undefined, null, 42, {}])('rejects a non-string (%s)', (value) => {
    expect(() => resolveProfilePath(value)).toThrow('missing')
  })

  it.each(['', '   ', '.', '..'])('rejects %j', (name) => {
    expect(() => resolveProfilePath(name)).toThrow('valid profile name')
  })

  it.each(['../evil', 'a/b', 'a\\b', '..\\..', '/etc', 'nul\0byte'])('rejects %j', (name) => {
    expect(() => resolveProfilePath(name)).toThrow("can't contain slashes")
  })

  it.each(['guest', 'GUEST', 'Guest'])('rejects the reserved name %j', (name) => {
    expect(() => resolveProfilePath(name)).toThrow('reserved')
  })
})

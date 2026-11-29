import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { copyLegacyProfiles } from './legacyData'

let root: string
let legacy: string
let appDir: string
let profiles: string

function writeProfile(dir: string, name: string, content: string): void {
  fs.mkdirSync(path.join(dir, name, 'thumbnails'), { recursive: true })
  fs.writeFileSync(path.join(dir, name, 'vocab.db'), content)
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-test-'))
  legacy = path.join(root, 'old', 'profiles')
  appDir = path.join(root, 'new')
  profiles = path.join(appDir, 'profiles')
  fs.mkdirSync(appDir, { recursive: true })
})

afterEach(() => fs.rmSync(root, { recursive: true, force: true }))

describe('copyLegacyProfiles', () => {
  it('does nothing when there is no old folder', () => {
    expect(copyLegacyProfiles(legacy, profiles, appDir)).toEqual([])
  })

  it('copies old profiles and keeps the originals', () => {
    writeProfile(legacy, 'mine', 'old')
    expect(copyLegacyProfiles(legacy, profiles, appDir)).toEqual(['mine'])
    expect(fs.readFileSync(path.join(profiles, 'mine', 'vocab.db'), 'utf8')).toBe('old')
    expect(fs.existsSync(path.join(legacy, 'mine', 'vocab.db'))).toBe(true)
  })

  it('never overwrites a profile that already exists', () => {
    writeProfile(legacy, 'mine', 'old')
    writeProfile(profiles, 'mine', 'new')
    expect(copyLegacyProfiles(legacy, profiles, appDir)).toEqual([])
    expect(fs.readFileSync(path.join(profiles, 'mine', 'vocab.db'), 'utf8')).toBe('new')
  })

  it('runs only once', () => {
    writeProfile(legacy, 'a', '1')
    copyLegacyProfiles(legacy, profiles, appDir)
    fs.rmSync(path.join(profiles, 'a'), { recursive: true })
    expect(copyLegacyProfiles(legacy, profiles, appDir)).toEqual([])
  })
})

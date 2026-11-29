import type { Theme } from '../shared/ipc-contract'
import type { LibraryDb } from './library/db'
import { getSetting, setSetting } from './library/settings'

const THEMES: readonly Theme[] = ['system', 'light', 'dark']

/** The stored theme choice; anything unknown falls back to following the system. */
export function getTheme(db: LibraryDb): Theme {
  const value = getSetting<unknown>(db, 'theme')
  return THEMES.find((t) => t === value) ?? 'system'
}

export function setTheme(db: LibraryDb, theme: Theme): void {
  setSetting(db, 'theme', theme)
}

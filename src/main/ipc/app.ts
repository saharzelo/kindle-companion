import { nativeTheme } from 'electron'
import { z } from 'zod'
import { getLibraryDb } from '../library/instance'
import { getTheme, setTheme } from '../theme'
import { handle, noArgs } from './register'
import { theme } from './schemas'

/** Applies the stored theme, which also drives `prefers-color-scheme` in the renderer. */
export function applyStoredTheme(): void {
  nativeTheme.themeSource = getTheme(getLibraryDb())
}

export function registerAppHandlers(): void {
  handle('app:theme', noArgs, () => getTheme(getLibraryDb()))
  handle('app:setTheme', z.tuple([theme]), (value) => {
    setTheme(getLibraryDb(), value)
    nativeTheme.themeSource = value
    return null
  })
}

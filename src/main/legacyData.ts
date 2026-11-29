import fs from 'node:fs'
import path from 'node:path'

const MARKER = '.legacy-profiles-copied'

/**
 * Copies profiles from the 1.0.x data folder into the current one, once.
 * The old folder is left as it was, as a backup. Returns the names that were copied.
 */
export function copyLegacyProfiles(
  legacyProfileDir: string,
  profileDir: string,
  appDir: string,
): string[] {
  const marker = path.join(appDir, MARKER)
  if (fs.existsSync(marker) || !fs.existsSync(legacyProfileDir)) {
    return []
  }
  fs.mkdirSync(profileDir, { recursive: true })
  const copied: string[] = []
  for (const entry of fs.readdirSync(legacyProfileDir, { withFileTypes: true })) {
    const destination = path.join(profileDir, entry.name)
    if (!entry.isDirectory() || fs.existsSync(destination)) {
      continue
    }
    fs.cpSync(path.join(legacyProfileDir, entry.name), destination, { recursive: true })
    copied.push(entry.name)
  }
  fs.writeFileSync(marker, new Date().toISOString())
  return copied
}

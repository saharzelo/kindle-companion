import { createHash } from 'node:crypto'
import fsp from 'node:fs/promises'
import path from 'node:path'

// Pure helpers for finding Kindles on disk. No Electron import, so they're tested with fake mounts.

export const VOCAB_FILE = path.join('system', 'vocabulary', 'vocab.db')
export const CLIPPINGS_FILE = path.join('documents', 'My Clippings.txt')

export interface KindleContents {
  hasVocab: boolean
  hasClippings: boolean
}

async function isFile(file: string): Promise<boolean> {
  try {
    return (await fsp.stat(file)).isFile()
  } catch {
    return false
  }
}

/** What a folder holds of a Kindle's data, or null when it holds neither file (not a Kindle root). */
export async function inspectKindleRoot(root: string): Promise<KindleContents | null> {
  const [hasVocab, hasClippings] = await Promise.all([
    isFile(path.join(root, VOCAB_FILE)),
    isFile(path.join(root, CLIPPINGS_FILE)),
  ])
  return hasVocab || hasClippings ? { hasVocab, hasClippings } : null
}

/** A name for a device at `root`: the volume name, or `Kindle (E:)` for a bare drive letter. */
export function deviceLabel(root: string): string {
  const drive = /^([A-Za-z]):[\\/]?$/.exec(root)
  if (drive) {
    return `Kindle (${drive[1]!.toUpperCase()}:)`
  }
  return path.basename(path.resolve(root)) || 'Kindle'
}

/** An opaque id for a detected folder, so the renderer never sees the path. */
export function rootKey(root: string): string {
  return createHash('sha256').update(path.resolve(root)).digest('hex').slice(0, 16)
}

export interface MountOptions {
  platform: NodeJS.Platform
  username: string
  /** Overrides the filesystem root, for tests. */
  base?: string
}

async function children(dir: string): Promise<string[]> {
  try {
    const entries = await fsp.readdir(dir, { withFileTypes: true })
    return entries
      .filter((e) => e.isDirectory() || e.isSymbolicLink())
      .map((e) => path.join(dir, e.name))
  } catch {
    return []
  }
}

/**
 * Folders where a mass-storage Kindle can be mounted: `/Volumes/*` on macOS, the udisks folders on
 * Linux, and drive letters D–Z on Windows. Only the direct build may look here.
 */
export async function mountRoots(options: MountOptions): Promise<string[]> {
  const base = options.base ?? (options.platform === 'win32' ? '' : '/')
  const at = (...parts: string[]) => path.join(base, ...parts)
  switch (options.platform) {
    case 'darwin':
      return children(at('Volumes'))
    case 'win32':
      return 'DEFGHIJKLMNOPQRSTUVWXYZ'
        .split('')
        .map((letter) => (base ? at(letter) : `${letter}:\\`))
    default: {
      const lists = await Promise.all([
        children(at('media', options.username)),
        children(at('run', 'media', options.username)),
        children(at('media')),
        children(at('mnt')),
      ])
      return [...new Set(lists.flat())]
    }
  }
}

export interface FoundKindle extends KindleContents {
  root: string
}

/** The folders among `roots` that are Kindle roots. */
export async function findKindles(roots: readonly string[]): Promise<FoundKindle[]> {
  const found = await Promise.all(
    roots.map(async (root) => {
      const contents = await inspectKindleRoot(root)
      return contents ? { root, ...contents } : null
    }),
  )
  return found.filter((k): k is FoundKindle => k !== null)
}

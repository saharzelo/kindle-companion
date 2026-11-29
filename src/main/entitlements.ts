export type Feature =
  'unlimitedLibraries' | 'clippings' | 'export' | 'dictionary' | 'blockedWords' | 'autoSync'

/** The only place that decides whether a feature is unlocked. Everything is free for now. */
export function has(feature: Feature): boolean {
  void feature
  return true
}

export const entitlements = { has }

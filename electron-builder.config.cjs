const fs = require('node:fs')
const path = require('node:path')
const { productName } = require('./package.json')

// The working identity. Change the bundle ID here and productName in package.json.
const appId = 'io.saharzelo.lookback'

// Provisioning profiles are personal and gitignored; use them when present.
function profile(name) {
  const file = path.join(__dirname, 'buildResources', name)
  return fs.existsSync(file) ? file : undefined
}

const masShared = {
  entitlements: 'buildResources/entitlements.mas.plist',
  entitlementsInherit: 'buildResources/entitlements.mas.inherit.plist',
  hardenedRuntime: false,
}

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId,
  productName,
  artifactName: '${productName}-${version}.${ext}',
  directories: {
    output: 'dist',
    buildResources: 'buildResources',
  },
  files: ['out/**', 'package.json'],
  extraResources: [{ from: 'buildResources/demo_profile', to: 'demo_profile' }],
  afterPack: 'buildResources/afterPack.cjs',
  publish: { provider: 'github', owner: 'saharzelo', repo: 'kindle-companion' },
  win: {
    icon: 'icon.png',
  },
  mac: {
    icon: 'icon.png',
    category: 'public.app-category.education',
    target: ['dmg', 'zip'],
    hardenedRuntime: true,
    // Notarizes only when App Store Connect API credentials are in the environment.
    notarize: Boolean(process.env.APPLE_API_KEY),
    extendInfo: { ITSAppUsesNonExemptEncryption: false },
  },
  mas: { ...masShared, provisioningProfile: profile('mas.provisionprofile') },
  masDev: { ...masShared, provisioningProfile: profile('mas-dev.provisionprofile') },
  linux: {
    synopsis: 'Clippings and Lookups Manager',
    icon: 'icon.icns',
    category: 'Education',
    target: ['deb', 'snap'],
  },
}

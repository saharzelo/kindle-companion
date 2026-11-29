/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: 'io.saharzelo.github.kindle-companion',
  directories: {
    output: 'dist',
    buildResources: 'buildResources',
  },
  files: ['out/**', 'package.json'],
  extraFiles: ['buildResources/demo_profile/'],
  win: {
    icon: 'icon.png',
  },
  mac: {
    icon: 'icon.png',
  },
  linux: {
    synopsis: 'Clippings and Lookups Manager',
    icon: 'icon.icns',
    category: 'Education',
    target: ['deb', 'snap'],
  },
}

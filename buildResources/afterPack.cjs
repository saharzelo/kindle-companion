// Drops better-sqlite3 prebuilds for other platforms, so packages are smaller
// and code signing only sees binaries for the target.
const fs = require('node:fs')
const path = require('node:path')
const { Arch } = require('electron-builder')

module.exports = async function afterPack(context) {
  const platform = context.electronPlatformName === 'mas' ? 'darwin' : context.electronPlatformName
  const keep = `${platform}-${Arch[context.arch]}.node`
  const resources =
    platform === 'darwin'
      ? path.join(
          context.appOutDir,
          `${context.packager.appInfo.productFilename}.app`,
          'Contents',
          'Resources',
        )
      : path.join(context.appOutDir, 'resources')
  const dir = path.join(
    resources,
    'app.asar.unpacked',
    'node_modules',
    'better-sqlite3',
    'prebuilds',
  )
  if (!fs.existsSync(dir)) {
    return
  }
  for (const file of fs.readdirSync(dir)) {
    if (file !== keep) {
      fs.rmSync(path.join(dir, file))
    }
  }
}

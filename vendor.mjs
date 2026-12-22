import { mkdir, copyFile } from 'node:fs/promises'
const target = new URL('./public/vendor/', import.meta.url)
await mkdir(target, { recursive: true })
const files = {
  'three.module.js': 'three/build/three.module.min.js',
  'three.core.min.js': 'three/build/three.core.min.js',
  'three-LICENSE.txt': 'three/LICENSE',
  'manrope-LICENSE.txt': '@fontsource-variable/manrope/LICENSE',
  'latin.woff2': '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  'cyrillic.woff2': '@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2',
}
for (const [name, source] of Object.entries(files))
  await copyFile(new URL('./node_modules/' + source, import.meta.url), new URL(name, target))

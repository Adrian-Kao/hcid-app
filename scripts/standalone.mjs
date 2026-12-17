import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'vite'

const mime = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg' }
const images = Object.fromEntries(
  readdirSync('public/assets').map((name) => {
    const type = mime[name.split('.').at(-1)]
    if (!type) throw new Error('Unknown image type for ' + name)
    const data = readFileSync(join('public/assets', name)).toString('base64')
    return ['./assets/' + name, 'data:' + type + ';base64,' + data]
  }),
)

// Build in memory so the offline preview never clears an existing web build.
const { output } = await build({
  mode: 'standalone',
  logLevel: 'error',
  define: { __HCID_IMAGES__: JSON.stringify(images) },
  build: { write: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER, cssCodeSplit: false },
})
const html = output.find((file) => file.fileName === 'index.html').source
const script = output.find((file) => file.type === 'chunk' && file.isEntry).code
const css = output
  .find((file) => file.fileName.endsWith('.css'))
  .source.replace(/url\(\s*["']?([^)'"]+)["']?\s*\)/g, (rule, url) => {
    if (url.startsWith('data:')) return rule
    const embedded = images['./assets/' + url.split('/').pop()]
    if (!embedded) throw new Error('Missing offline asset ' + url)
    return 'url("' + embedded + '")'
  })
const license = readFileSync('node_modules/@fontsource-variable/noto-sans-tc/LICENSE', 'utf8')
const doc = html
  .replace(/<link [^>]*stylesheet[^>]*>/, () => '<style>' + css + '</style>\n<!-- ' + license + ' -->')
  .replace(
    /<script [^>]*><\/script>/,
    () => '<script type="module">' + script.replaceAll('</script', '<\\/script') + '</script>',
  )
if (doc.includes('<script type="module" crossorigin src=') || doc.includes('<link rel="stylesheet"')) {
  throw new Error('The offline preview still has external dependencies')
}
mkdirSync('dist', { recursive: true })
writeFileSync('dist/HCID-interactive.html', doc)
console.log('dist/HCID-interactive.html', Object.keys(images).length, 'images')

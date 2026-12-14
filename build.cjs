const fs = require('fs'),
  es = require('esbuild')
const read = (f) => fs.readFileSync(f, 'utf8')
let fonts = ''
for (let font of ['oswald', 'manrope'])
  for (let lang of ['latin', 'cyrillic']) {
    let data = fs
      .readFileSync(
        'node_modules/@fontsource/' +
          font +
          '/files/' +
          font +
          '-' +
          lang +
          '-700-normal.woff2',
      )
      .toString('base64')
    fonts +=
      '@font-face{font-family:' +
      font +
      ';font-weight:700;src:url(data:font/woff2;base64,' +
      data +
      ');unicode-range:' +
      (lang == 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0400-052F') +
      '}'
  }
let js = es.buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  define: { TEST: process.argv.includes('--test') ? 'true' : 'false' },
}).outputFiles[0].text
const licenses = [
  'three',
  '@fontsource/manrope',
  '@fontsource/oswald',
  'playwright-core',
]
  .map(
    (name) =>
      (name === 'playwright-core'
        ? 'Rapier 3D / Dimforge — Apache 2.0'
        : name) +
      '\n' +
      read('node_modules/' + name + '/LICENSE'),
  )
  .join('\n\n')
fs.writeFileSync(
  process.argv.includes('--test') ? 'test.html' : 'index.html',
  read('template.html')
    .replace(
      '</body>',
      () =>
        '<pre hidden>' +
        licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
        '</pre></body>',
    )
    .replace('/*CSS*/', () => fonts + read('styles.css'))
    .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script')),
)

const { chromium } = require('playwright-core')
const { pathToFileURL } = require('url')
;(async () => {
  let br = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--allow-file-access-from-files'],
  })
  try {
    let page = await br.newPage({ viewport: { width: 1280, height: 720 } })
    page.on('pageerror', (e) =>
      console.log('ERROR', e.message, e.stack?.slice(-500)),
    )
    page.on('console', (e) => {
      if (!e.text().includes('GPU stall')) console.log(e.text().slice(0, 260))
    })
    await page.goto(pathToFileURL(process.argv[2] || 'test.html').toString())
    await page.waitForTimeout(1050)
    await page.screenshot({
      path: process.argv[3] ? 'home-' + process.argv[3] + '.jpg' : 'home.jpg',
      quality: 90,
    })
    if (process.argv[3]) await require('./' + process.argv[3])(page)
  } finally {
    await br.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

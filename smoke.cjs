module.exports = async (page) => {
  await page.click('#duo', { timeout: 5000 })
  await page.waitForTimeout(800)
  console.log(
    await page.evaluate(() => [
      s.running,
      s.players.map((p) => p.b.translation()),
      s.w.bodies.len(),
    ]),
  )
  await page.screenshot({ path: 'duo.jpg' })
  await page.keyboard.down('w')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(800)
  await page.keyboard.up('w')
  await page.keyboard.up('ArrowRight')
  console.log(
    await page.evaluate(() => s.players.map((p) => p.b.translation())),
  )
  await page.keyboard.press('q')
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'cat.jpg' })
}

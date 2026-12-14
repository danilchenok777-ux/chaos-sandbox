module.exports = async (page) => {
  await page.click('#setup')
  await page
    .locator('label')
    .filter({ hasText: 'Разделение экрана' })
    .locator('select')
    .selectOption('1')
  await page.click('#back')
  await page.click('#duo')
  await page.waitForTimeout(550)
  await page.mouse.click(644, 350)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => [...document.querySelectorAll('.gun')].every(e=>e.textContent.includes('11 / 12')))
  console.log(await page.locator('.gun').allTextContents())
  if (
    !(await page.locator('.gun').allTextContents()).every((a) =>
      a.includes('11 / 12'),
    )
  )
    throw Error('no response')
  await page.keyboard.press('7')
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'play.jpg' })
  await page.keyboard.press('Escape')
  await page
    .getByText('Перезапустить карту', { exact: true })
    .click({ timeout: 12000 })
  await page.waitForTimeout(500)
  console.log(await page.locator('.gun').allTextContents())
}

module.exports = async (page) => {
  await page.click('#duo')
  await page.waitForTimeout(400)
  await page.evaluate(() => {
    let check = (k, v) => {
      if (!v) throw Error('failed ' + k)
      console.log('OK ' + k)
    }
    s.running = true
    let [p, p2] = s.players,
      v = (...a) => p.dir.clone().set(...a),
      tick = (n) => {
        while (n--) s.step()
      },
      key = (code, pressed = true) =>
        window.dispatchEvent(
          new KeyboardEvent(pressed ? 'keydown' : 'keyup', {
            code,
            cancelable: true,
          }),
        )
    tick(3)
    key('Space')
    tick(17)
    key('Space', false)
    check('jump', p.b.translation().y > 1.65)
    tick(60)
    key('ControlLeft')
    tick(10)
    check('crouch', p.b.translation().y < 0.7)
    key('ControlLeft', false)
    tick(3)
    check('stand', p.b.translation().y > 0.84)
    p.b.setTranslation(v(7.5, 1, -9), true)
    tick(5)
    key('KeyW')
    tick(60)
    key('KeyW', false)
    console.log('z', p.b.translation().z)
    check('wall collision', p.b.translation().z > -11)
    p.yaw = 0
    p.pitch = 0
    tick(1)
    let crate = s.create('crate', v(7.5, 1, -14))
    tick(2)
    let hp = crate.hp
    s.fire(p)
    check(
      'wall blocks',
      Math.abs(crate.b.linvel().z) < 0.01 && crate.hp === hp && !s.target(p),
    )
    let pad = {
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 18 }, () => ({ pressed: false })),
    }
    let pads = [pad]
    Object.defineProperty(navigator, 'getGamepads', { value: () => pads })
    let before = p2.b.translation().z
    pad.axes[1] = -1
    s.poll()
    tick(12)
    check('one controller P2', p2.b.translation().z < before - 0.4)
    pads = [pad, structuredClone(pad)]
    pads[1].axes[1] = 0
    pads[1].buttons[5].pressed = true
    s.poll()
    tick(5)
    check('two controllers', p2.slot === 1 && p.slot === 0)
    pads = []
    s.poll()
    tick(2)
    s.start(1)
    p = s.players[0]
    tick(3)
    key('KeyQ')
    tick(1)
    key('KeyQ', false)
    key('KeyD')
    tick(1)
    key('KeyD', false)
    key('KeyE')
    tick(1)
    key('KeyE', false)
    tick(1)
    check('catalog', p.build === 'crate')
    key('Mouse0')
    tick(1)
    key('Mouse0', false)
    tick(1)
    check('spawn', s.props().length === 14)
    s.cancel(p)
    s.select(p, 4)
    tick(14)
    s.fire(p)
    tick(150)
    check('grenade', !s.props().some((e) => e.k === 'grenade'))
    for (let i = 0; i < 5; i++) {
      s.start(1 + (i % 2))
      tick(8)
    }
    check('restart', s.w.bodies.len() === 80)
    s.running = true
  })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  console.log(
    'pause',
    await page.locator('h2').textContent(),
    await page.evaluate(() => s.running),
  )
  await page
    .getByText('В главное меню', { exact: true })
    .click({ timeout: 12000 })
  await page.click('#solo', { timeout: 12000 })
  await page.waitForTimeout(300)
  console.log(
    await page.evaluate(() => [
      s.running,
      s.w.bodies.len(),
      !!document.pointerLockElement,
    ]),
  )
}

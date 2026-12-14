module.exports = async (page) => {
  await page.click('#solo')
  await page.waitForTimeout(450)
  await page.screenshot({ path: 'solo.jpg' })
  await page.evaluate(() => {
    let test = (k, v) => {
      if (!v) throw Error('failed ' + k)
      console.log('OK ' + k)
    }
    s.running = false
    let p = s.players[0],
      v = (...a) => p.dir.clone().set(...a),
      tick = (n) => {
        while (n--) s.step()
      },
      n = [...s.npcs][0],
      arm = n.parts[3],
      hand = n.parts[4]
    let aim = (e) => {
      p.dir.copy(e.b.translation()).sub(p.cam.position).normalize()
      p.cam.quaternion.setFromUnitVectors(v(0, 0, -1), p.dir)
    }
    let shot = (i, e) => {
      s.select(p, i)
      p.cool = 0
      aim(e)
      s.fire(p)
    }
    test('solo target', s.target(p)?.npc === n)
    let count = s.w.impulseJoints.len()
    shot(8, arm)
    test(
      'arm cut',
      arm.cut &&
        hand.detached &&
        !hand.cut &&
        s.w.impulseJoints.len() === count - 1,
    )
    tick(1)
    s.hit(arm, 99, arm.m.position, v(0, 0, -1), 0, 'cut', p)
    test('no duplicate removal', s.w.impulseJoints.len() === count - 1)
    tick(75)
    console.log('arm pos', JSON.stringify(arm.b.translation()))
    test('hinge', arm.m.position.distanceTo(hand.m.position) < 0.55)
    aim(arm)
    s.grab(p)
    test('grab', p.grab === arm || p.grab === hand)
    tick(8)
    s.drop(p)
    test(
      'blood',
      s.fx.marks.some((m) => m.blood && m.visible),
    )
    s.cfg.blood = 0
    s.fx.clear(true)
    shot(3, n.parts[2])
    tick(80)
    test('ragdoll', n.fallen && n.dead && n.parts[2].cut)
    test('blood off', !s.fx.marks.some((m) => m.blood && m.visible))
    s.cfg.blood = 2
    s.clear()
    tick(5)
    test('clear', s.w.bodies.len() === 1 && s.w.impulseJoints.len() === 0)
    s.plan(p, 'crate')
    s.place(p, true)
    test('place', s.props().length === 1)
    s.cancel(p)
    let obj = s.props()[0]
    tick(80)
    shot(0, obj)
    test('impulse', obj.b.linvel().z < -0.01)
    let other = s.create('metal', v(-2.5, 1, 6))
    s.freeze(other)
    test('weld', s.link(obj, other))
    tick(5)
    s.create('dummy', v(8, 0.01, 0))
    tick(2)
    s.draw()
  })
  await page.evaluate(() => s.pause())
  await page.getByText('Сохранить сцену', { exact: true }).click()
  await page.getByText('Очистить сцену', { exact: true }).click()
  await page.getByText('Загрузить сцену', { exact: true }).click()
  await page.evaluate(() => {
    console.log('loaded', s.props().length, s.npcs.size, s.links.length)
    if (s.links.length !== 1) throw Error('load')
    let p = s.players[0],
      v = (...a) => p.dir.clone().set(...a),
      tick = (n) => {
        while (n--) s.step()
      }
    s.clear()
    let a = s.create('fuel', v(0, 0.65, 6)),
      b = s.create('fuel', v(2, 0.65, 6))
    s.hit(a, 100, a.m.position, v(0, 0, 1), 0, 'bullet', p)
    tick(3)
    if (!b.gone) throw Error('chain')
    s.start(2)
    tick(4)
    s.cfg.split = 1
    document.getElementById('hud').className = 'horizontal'
    s.draw()
  })
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.evaluate(() => (document.getElementById('modal').hidden = true))
  await page.screenshot({ path: 'horizontal.jpg' })
}

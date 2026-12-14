import { effects } from './effects.js'
import { input } from './input.js'
import { combat } from './combat.js'
import { building } from './build.js'
import { addPlayer, removePlayer, move, render } from './player.js'
import { ui } from './ui.js'
import { updateNpc, pos, down, fall } from './physics.js'
import { vec, V } from './art.js'
export function game(s) {
  effects(s)
  input(s)
  combat(s)
  building(s)
  let time = performance.now(),
    acc = 0,
    fps = 0,
    frames = 0,
    last = time,
    dt = 1 / 60
  const stats = document.getElementById('stats')
  s.start = (n) => {
    for (let p of s.players) removePlayer(s, p)
    s.players = []
    stats.hidden = true
    if (!n) {
      s.clear()
      return
    }
    s.layout()
    for (let i = 0; i < n; i++) addPlayer(s, i)
    s.w.step()
    acc = 0
  }
  function step() {
    for (let p of s.players) move(s, p, dt)
    s.endStep()
    for (let n of s.npcs) {
      updateNpc(s, n, dt)
      if (n.pool > 0 && (n.pool -= dt) <= 0)
        s.fx.mark(s.staticRay(pos(n.parts[0]), down, 2), true, 0.48)
    }
    s.combatTick(dt)
    let moving = s
      .props()
      .filter((e) => e.b.isDynamic() && vec(e.b.linvel()).length() > 6)
    s.w.step()
    let impacts = []
    for (let e of moving)
      s.w.contactPairsWith(e.col, (c) => {
        let part = s.all.get(c.handle)
        if (part?.npc && !part.npc.fallen) impacts.push(part)
      })
    for (let a of impacts) {
      fall(a.npc)
      s.hit(a, 32, pos(a), V(0, 0, -1), 6, 'blunt')
    }
    for (let e of s.all.values()) {
      e.m.position.copy(e.b.translation())
      e.m.quaternion.copy(e.b.rotation())
      if (!e.player && (e.m.position.y < -12 || e.m.position.length() > 110))
        s.remove(e.npc && !e.detached ? e.npc : e)
    }
    s.fx.update(dt)
  }
  function draw() {
    let w = innerWidth,
      h = innerHeight,
      vert = !s.cfg.split,
      duo = s.players.length === 2
    s.renderer.setScissorTest(true)
    let x = Math.floor(w / 2),
      y = Math.floor(h / 2)
    if (!duo) render(s, s.players[0], 0, 0, w, h)
    else if (vert) {
      render(s, s.players[0], 0, 0, x, h)
      render(s, s.players[1], x, 0, w - x, h)
    } else {
      render(s, s.players[0], 0, y, w, h - y)
      render(s, s.players[1], 0, 0, w, y)
    }
    stats.hidden = !s.cfg.stats && !!s.cfg.speed
    if (!stats.hidden)
      stats.textContent = !s.cfg.speed
        ? 'Время остановлено · Esc → Настройки'
        : fps +
          ' FPS · Тел ' +
          s.w.bodies.len() +
          ' · NPC ' +
          s.npcs.size +
          ' · Частиц ' +
          s.fx.pool.filter((m) => m.visible).length +
          ' · Следов ' +
          s.fx.marks.filter((m) => m.visible).length
  }
  s.resize = () => (s.players.length ? draw() : s.menu())
  if (TEST) {
    s.step = step
    s.draw = draw
  }
  ui(s)
  function loop(now) {
    let elapsed = Math.min(0.12, (now - time) * 0.001)
    time = now
    if (s.running) {
      s.poll()
      if (s.running) {
        acc = Math.min(0.14, acc + elapsed * s.cfg.speed)
        while (acc >= dt) {
          step()
          acc -= dt
        }
        draw()
        frames++
        if (now - last > 600) {
          fps = Math.round((frames * 1000) / (now - last))
          frames = 0
          last = now
        }
      }
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}

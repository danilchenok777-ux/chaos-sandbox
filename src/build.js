import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { V, Q, vec, group, box, bones } from './art.js'
import {
  model,
  types,
  bots,
  dims,
  pos,
  rot,
  up,
  fall,
  down,
} from './physics.js'
import { arsenal } from './combat.js'
const actions = {
  fix: 'Фиксация',
  copy: 'Копировать',
  link: 'Соединить',
  unlink: 'Разъединить',
  del: 'Удалить',
  undo: 'Отменить',
}
export const categories = [
  ['Персонажи', Object.keys(bots)],
  ['Предметы', ['crate', 'metal', 'barrel', 'ball', 'table']],
  [
    'Строительство',
    ['block', 'board', 'panel', 'ramp', ...Object.keys(actions)],
  ],
  ['Оружие', [0, 1, 2, 3, 5, 6]],
  ['Взрывчатка', ['fuel', 4]],
  ['Инструменты', [7, 8]],
]
function label(k) {
  return bots[k] || types[k]?.[0] || actions[k] || arsenal[k][0]
}
export function catalog(s, p) {
  let [name, list] = categories[p.cat]
  p.list.innerHTML =
    '<h3><button>‹</button>' +
    name +
    '<button>›</button></h3><div class="grid">' +
    list
      .map(
        (k, i) =>
          '<button class="' +
          (p.cursor === i ? 'primary' : '') +
          '">' +
          label(k) +
          '</button>',
      )
      .join('') +
    '</div><small>' +
    (p.i
      ? '← → Категория · ↑ ↓ Выбор · Enter — принять'
      : 'A / D Категория · W / S Выбор · ЛКМ — принять') +
    '</small>'
  let buttons = p.list.querySelectorAll('button')
  buttons.forEach(
    (b, i) => (b.onclick = () => s.choose(p, i < 2 ? i * 2 - 1 : 0, 0, i - 2)),
  )
}
export function building(s) {
  s.drop = (p) => {
    p.grab = null
  }
  s.release = (e) => {
    for (let p of s.players) {
      if (p.grab === e) s.drop(p)
      if (p.anchor === e) p.anchor = null
    }
  }
  s.cancel = (p) => {
    p.preview?.removeFromParent()
    p.preview = null
    p.build = null
    p.anchor = null
  }
  s.choose = (p, cat, step, pick) => {
    p.cat = (p.cat + cat + categories.length) % categories.length
    let list = categories[p.cat][1]
    p.cursor = cat ? 0 : (p.cursor + step + list.length) % list.length
    if (pick === undefined || pick < 0) {
      catalog(s, p)
      return
    }
    let k = list[pick]
    p.menu = false
    p.list.hidden = true
    if (typeof k === 'number') s.select(p, k)
    else if (actions[k]) s.tool(p, k)
    else s.plan(p, k)
  }
  s.plan = (p, k) => {
    s.cancel(p)
    s.drop(p)
    p.build = k
    p.angle = 0
    p.dist = 4
    let g = group()
    if (bots[k])
      for (let [, x, y, w, h, d] of bones)
        box(g, p.tint, x, y - 1.07, 0, w, h, d)
    else g = model(k)
    g.traverse((m) => {
      if (m.isMesh) {
        m.material = p.tint
        m.castShadow = false
      }
    })
    s.scene.add(g)
    p.preview = g
  }
  s.place = (p, click) => {
    let g = p.preview,
      k = p.build,
      [x, y, z] = dims(k),
      q = g.quaternion
    q.setFromAxisAngle(up, p.angle)
    if (k === 'ramp') q.multiply(Q().setFromAxisAngle(V(1, 0, 0), 0.36))
    let shape = new R.Cuboid(x / 2, y / 2, z / 2),
      o = p.cam.position,
      d = p.dir
    let h = s.w.castShape(
      o,
      q,
      d,
      shape,
      0.028,
      p.dist,
      true,
      undefined,
      undefined,
      p.col,
    )
    let t = h ? Math.max(0, h.time_of_impact ?? h.timeOfImpact) : p.dist
    g.position.copy(o).addScaledVector(d, t)
    let clear = t > 0.62 && !s.w.intersectionWithShape(g.position, q, shape)
    p.tint.color.set(clear ? 0x50ffac : 0xff3636)
    if (click) {
      if (!clear) return p.note('Место занято')
      if (bots[k] ? s.npcs.size >= s.cfg.npcs : s.props().length >= s.cfg.limit)
        return p.note('Достигнут лимит')
      let loc = g.position.clone()
      if (bots[k]) loc.y -= 1.05
      s.history.push(s.create(k, loc, q.clone(), k === 'ramp'))
      if (s.history.length > 200) s.history.shift()
      s.sound()
    }
  }
  s.target = (p) => s.ray(p.cam.position, p.dir, 18, p)?.e
  s.grab = (p, throwIt = false) => {
    if (p.grab) {
      if (throwIt)
        p.grab.b.applyImpulse(
          p.dir.clone().multiplyScalar(p.grab.b.mass() * 17),
          true,
        )
      s.drop(p)
      return
    }
    let e = s.target(p)
    if (!e || e.player) return
    if (e.b.isFixed()) s.freeze(e)
    if (e.npc && !e.detached) fall(e.npc)
    p.grab = e
    p.dist = Math.max(1.55, pos(e).distanceTo(p.cam.position))
    s.sound()
  }
  s.hold = (p, turn) => {
    let e = p.grab
    if (!e) return
    let delta = p.cam.position
      .clone()
      .addScaledVector(p.dir, p.dist)
      .sub(pos(e))
    if (delta.length() > 7) return s.drop(p)
    let f = delta
      .multiplyScalar(105)
      .addScaledVector(e.b.linvel(), -17)
      .add(V(0, s.cfg.gravity, 0))
      .clampLength(0, 165)
    e.b.applyImpulse(f.multiplyScalar(e.b.mass() / 60), true)
    e.b.setAngvel(
      turn ? V(0, 2, 0) : vec(e.b.angvel()).multiplyScalar(0.83),
      true,
    )
  }
  s.tool = (p, k) => {
    let e = p.grab || s.target(p)
    if (k === 'undo') {
      let a
      do {
        a = s.history.pop()
      } while (a?.gone)
      s.remove(a)
      return
    }
    if (!e || e.player) return p.note('Выберите предмет')
    if (k === 'fix') s.freeze(e)
    if (k === 'del') {
      if (!e.npc || !e.detached) s.remove(e.npc || e)
      else
        for (let segment of e.npc.parts) {
          let root = segment
          while (root !== e && !root.cut && root.parent) root = root.parent
          if (root === e) s.remove(segment)
        }
    }
    if (k === 'copy') s.plan(p, e.npc?.k || e.k)
    if (k === 'unlink') s.unlink(e)
    if (k === 'link' && !e.npc) {
      if (!p.anchor) {
        p.anchor = e
        p.note('Выберите второй предмет')
      } else {
        p.note(s.link(p.anchor, e) ? 'Соединено' : 'Соединение невозможно')
        p.anchor = null
      }
    }
    s.sound()
  }
}

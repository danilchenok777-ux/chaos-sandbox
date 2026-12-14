import * as T from 'three'
import { V, vec, Q, weapon, group, box, sphere } from './art.js'
import { pos, rot, fall, sever, down, up } from './physics.js'
// title, clip, delay, power, spread, pellets, impulse, range, reload
export const arsenal = [
  ['Пистолет', 12, 0.24, 39, 0.004, 1, 5, 70, 1.05],
  ['Автомат', 30, 0.092, 24, 0.023, 1, 3, 80, 1.52],
  ['Дробовик', 6, 0.78, 22, 0.087, 10, 2.7, 32, 1.85],
  ['Винтовка', 5, 1.12, 166, 0.001, 1, 19, 110, 2.05],
  ['Граната', 3, 0.75, 0, 0, 1, 0, 0, 1.2],
  ['Молот', 0, 0.61, 52, 0, 1, 26, 2.7],
  ['Топор', 0, 0.49, 93, 0, 1, 9, 2.75],
  ['Захват', 0, 0.2, 0, 0, 1, 0, 18],
  ['Резак', 0, 0.23, 110, 0, 1, 5, 16],
]
export function combat(s) {
  const light = new T.PointLight(0xff9429, 0, 12)
  s.scene.add(light)
  s.hit = (e, amount, pt, d, force, type, owner) => {
    if (!e || e.gone) return
    let n = e.npc
    if (e.player) {
      if (
        s.cfg['god' + e.i] ||
        (owner && e !== owner && !s.cfg.pvp) ||
        e.hp <= 0
      )
        return
      e.hp = Math.max(0, e.hp - Math.round(amount))
      e.hurt = 0.34
      e.push.addScaledVector(d, force * 0.4)
      if (!e.hp) {
        e.respawn = s.cfg.instant ? 0.04 : 2
        s.drop(e)
        e.menu = false
        e.list.hidden = true
        s.cancel(e)
      }
    } else if (n) {
      s.fx.burst(pt, d, true, type === 'bullet' ? 5 : 10)
      let mult = e.k === 'head' ? 2 : e.index < 2 ? 1 : 0.63
      e.hp -= amount / s.cfg.strength
      if (!e.detached) {
        n.hp -= amount * mult
        n.stun = 0.45
      }
      let cut =
        type === 'cut' ||
        type === 'explosion' ||
        (s.cfg.strong && type === 'bullet')
      if (s.cfg.sever && cut && e.hp <= 0 && e.index > 1) sever(s, e)
      if (n.hp <= 0 || (e.index === 0 && e.hp <= 0)) n.dead = true
      if (
        !e.detached &&
        (n.dead || force >= 14 || n.hp < 50 || type === 'explosion')
      )
        fall(n)
      if (n.fallen && e.k === 'head' && e.cut && !n.tipped) {
        n.tipped = true
        n.parts[0].b.applyImpulse(V(0, 1, -10), true)
      }
      if (n.fallen && !n.pool) n.pool = 1.15
    } else if (e.k === 'fuel') {
      e.hp -= amount
      if (e.hp <= 0 && !e.queued) {
        e.queued = true
        s.blasts.push({ e, owner })
      }
    }
    if (e.b.isDynamic())
      e.b.applyImpulseAtPoint(d.clone().multiplyScalar(force), pt, true)
  }
  s.explode = ({ e, owner }) => {
    if (e.gone) return
    let p = pos(e)
    s.remove(e)
    s.fx.burst(p, up, false, 68, true)
    light.position.copy(p)
    light.intensity = 145
    s.sound(420, 0.95, 3)
    for (let a of s.all.values()) {
      let v = pos(a).sub(p),
        l = v.length()
      if (l > 7.5) continue
      v.normalize()
      if (s.staticRay(p, v, Math.max(0, l - 0.22))) continue
      let f = (1 - l / 7.5) * s.cfg.power
      if (a.player && s.cfg.shake) a.shake = f * 0.16
      if (a.k === 'grenade') a.fuse = Math.min(a.fuse, 0.12)
      s.hit(
        a,
        145 * f,
        pos(a),
        v.addScaledVector(up, 0.32).normalize(),
        34 * f,
        'explosion',
        owner,
      )
    }
  }
  s.clearLight = () => (light.intensity = 0)
  s.combatTick = (dt) => {
    light.intensity *= 0.72
    for (let i = 0; i < 3 && s.blasts.length; i++) s.explode(s.blasts.shift())
    for (let e of s.all.values()) {
      if (e.fuse && (e.fuse -= dt) <= 0) {
        s.blasts.push({ e, owner: e.owner })
        e.fuse = 0
      }
      if (e.life && (e.life -= dt) <= 0) s.remove(e)
    }
  }
  s.select = (p, i) => {
    s.drop(p)
    s.cancel(p)
    p.slot = (i + arsenal.length) % arsenal.length
    p.reload = 0
    p.cool = 0.14
    p.recoil = 0
    p.models.forEach((m, j) => (m.visible = j === p.slot))
  }
  s.reload = (p) => {
    let a = arsenal[p.slot]
    if (!p.reload && p.ammo[p.slot] < a[1]) {
      p.reload = a[8]
      s.sound(2400, 0.2, 0.31)
    }
  }
  s.fire = (p) => {
    let i = p.slot,
      [name, clip, delay, dmg, spread, pellets, force, range] = arsenal[i]
    if (p.cool > 0 || p.reload > 0) return
    if (clip && !p.ammo[i] && !s.cfg.infinite) {
      s.reload(p)
      return
    }
    if (clip && !s.cfg.infinite) p.ammo[i]--
    p.cool = delay
    p.recoil = 1
    let d = p.dir.clone(),
      o = p.cam.position.clone()
    if (i === 4) {
      if (s.props().length >= s.cfg.limit) {
        p.note('Достигнут лимит предметов')
        if (!s.cfg.infinite) p.ammo[i] = Math.min(clip, p.ammo[i] + 1)
        return
      }
      if (s.ray(o, d, 0.78, p)) {
        p.note('Недостаточно места')
        if (!s.cfg.infinite) p.ammo[i]++
        return
      }
      let e = s.create('grenade', o.addScaledVector(d, 0.61))
      e.b.setLinvel(d.multiplyScalar(15).add(V(0, 3, 0)), true)
      e.owner = p
      s.sound()
      return
    }
    if (i === 7) {
      s.grab(p, true)
      return
    }
    s.sound(
      [1800, 1400, 880, 1100, 0, 470, 1600, 0, 4200][i],
      i === 2 || i === 3 ? 0.58 : 0.24,
      i < 4 ? 1.34 : 0.64,
    )
    if (i < 4) {
      p.pitch += s.cfg.shake ? [0.013, 0.009, 0.033, 0.025][i] : 0
      p.flash = 0.06
    }
    for (let j = 0; j < pellets; j++) {
      let dir = d
        .clone()
        .addScaledVector(V().randomDirection(), spread * (p.zoom ? 0.32 : 1))
        .normalize()
      let h = s.ray(o, dir, range, p)
      if (i < 4) {
        let muzzle = V(0.17, -0.15, -0.55).applyQuaternion(p.cam.quaternion),
          barrier = s.ray(o, muzzle.clone().normalize(), muzzle.length(), p)
        if (barrier) h = barrier
        else {
          let start = o.clone().add(muzzle),
            line = (
              h ? h.p.clone() : o.clone().addScaledVector(dir, range)
            ).sub(start)
          let check = s.ray(
            start,
            line.clone().normalize(),
            line.length() + 0.002,
            p,
          )
          if (check && check.dist < line.length() - 0.01) h = check
        }
      }
      if (!h) continue
      if (h.e?.npc || h.e?.player) p.marker = 0.16
      else {
        s.fx.burst(h.p, h.n, false, 3)
        if (!h.e) s.fx.mark(h, false, 0.043)
      }
      s.hit(
        h.e,
        dmg * (i === 2 ? Math.max(0.24, 1 - h.dist / 38) : 1),
        h.p,
        dir,
        force,
        i === 6 || i === 8 ? 'cut' : i === 5 ? 'blunt' : 'bullet',
        p,
      )
    }
  }
}
export function viewModel(p) {
  p.vm = new T.Scene()
  p.vcam = new T.PerspectiveCamera(63, 1, 0.015, 4)
  p.vm.add(new T.HemisphereLight(0xfff7ee, 0xafa5a8, 2))
  let key = new T.DirectionalLight(0xffebca, 2)
  key.position.set(-3, 4, 2)
  p.vm.add(key)
  p.hand = group()
  p.vm.add(p.hand)
  p.models = arsenal.map((_, i) => {
    let m = weapon(i)
    m.visible = !i
    p.hand.add(m)
    return m
  })
  p.flare = box(
    p.hand,
    new T.MeshBasicMaterial({ color: 0xffe08a }),
    0,
    0.01,
    -0.4,
    0.17,
    0.17,
    0.24,
    sphere,
  )
  p.ammo = arsenal.map((a) => a[1])
}
export function animate(p) {
  let i = p.slot,
    r = p.recoil,
    hand = p.hand,
    a = p.reload ? Math.sin((Math.PI * p.reload) / arsenal[i][8]) : 0,
    melee = i === 5 || i === 6
  let scale = Math.min(1, p.vcam.aspect * 1.32)
  hand.scale.setScalar((melee ? 0.67 : 0.83) * scale)
  hand.position.set(
    (p.zoom ? 0.065 : 0.209) * scale * Math.max(.78, Math.min(1.7,p.vcam.aspect/1.7)),
    0.006 * Math.sin(p.bob) - 0.203 - a * 0.19,
    -0.406 + r * 0.07,
  )
  hand.rotation.set(
    r * (melee ? -1.38 : 0.155) - a * 0.64,
    melee ? -0.23 : r * 0.03 + 0.08,
    a * 0.72 + (melee ? -0.28 + r * 0.81 : 0),
  )
  p.flare.visible = p.flash > 0
  p.flare.position.z = [-0.26, -0.79, -0.74, -0.9][i] || -0.42
}

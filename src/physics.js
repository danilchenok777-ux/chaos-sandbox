import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { V, Q, vec, prop, bones, suit, orange, box, group } from './art.js'
export const types = {
  crate: ['Деревянный ящик', 0xcb955c, 1, 1, 1],
  metal: ['Стальной ящик', 0x64758a, 1, 1, 1],
  barrel: ['Бочка', 0x346d8a, 0.84, 1.25, 0.84],
  fuel: ['Взрывная бочка', 0xcb3023, 0.84, 1.25, 0.84],
  ball: ['Мяч', 0xf38022, 0.72, 0.72, 0.72],
  block: ['Бетонный блок', 0x969391, 1.8, 0.64, 0.73],
  board: ['Доска', 0xb17643, 2.8, 0.145, 0.48],
  panel: ['Панель', 0x8495a5, 3, 2, 0.17],
  ramp: ['Рампа', 0x495766, 2.4, 0.19, 4],
  table: ['Стол', 0x96643a, 1.8, 0.93, 1],
  grenade: ['Заряд', 0x516043, 0.25, 0.25, 0.25],
}
export const bots = {
  dummy: 'Манекен',
  idle: 'Мирный',
  walk: 'Патруль',
  enemy: 'Противник',
}
export const dims = (k) =>
  Object.hasOwn(bots, k) ? [1, 2.14, 0.6] : types[k].slice(2)
export const model = (k) => prop(k, ...types[k].slice(1))
export const down = V(0, -1, 0),
  up = V(0, 1, 0)
export const pos = (e) => vec(e.b.translation()),
  rot = (e) => Q().copy(e.b.rotation())
export function physics(s) {
  const w = (s.w = new R.World(V(0, -16, 0))),
    all = (s.all = new Map()),
    npcs = (s.npcs = new Set()),
    links = (s.links = [])
  w.timestep = 1 / 60
  w.numSolverIterations = 7
  let id = 0
  s.solid = (p, q, x, y, z) =>
    w.createCollider(
      R.ColliderDesc.cuboid(x / 2, y / 2, z / 2)
        .setTranslation(p.x, p.y, p.z)
        .setRotation(q),
    )
  s.ray = (p, d, l, skip, filter) => {
    let h = w.castRayAndGetNormal(
      new R.Ray(p, d),
      l,
      true,
      undefined,
      undefined,
      skip?.col,
      undefined,
      filter,
    )
    if (h)
      return {
        p: p.clone().addScaledVector(d, h.timeOfImpact),
        n: vec(h.normal),
        e: all.get(h.collider.handle),
        dist: h.timeOfImpact,
      }
  }
  s.staticRay = (p, d, l) =>
    s.ray(p, d, l, null, (c) => !c.parent() || c.parent().isFixed())
  s.entity = (k, m, p, q, shape, kin = false, extra = {}) => {
    let desc = kin
      ? R.RigidBodyDesc.kinematicPositionBased()
      : R.RigidBodyDesc.dynamic().setCcdEnabled(true).setAngularDamping(0.32)
    let b = w.createRigidBody(desc.setTranslation(p.x, p.y, p.z).setRotation(q))
    let col = w.createCollider(shape.setFriction(0.72), b)
    let e = { k, m, b, col, id: id++, hp: 45, ...extra }
    all.set(col.handle, e)
    m.position.copy(p)
    m.quaternion.copy(q)
    s.scene.add(m)
    return e
  }
  s.create = (k, p, q = Q(), fixed = false) => {
    if (Object.hasOwn(bots, k)) return npc(s, k, p, q)
    let [x, y, z] = dims(k),
      shape =
        k === 'grenade' || k === 'ball'
          ? R.ColliderDesc.ball(x / 2)
          : ['fuel', 'barrel'].includes(k)
            ? R.ColliderDesc.cylinder(y / 2, x / 2)
            : R.ColliderDesc.cuboid(x / 2, y / 2, z / 2)
    let e = s.entity(
      k,
      model(k),
      p,
      q,
      shape
        .setRestitution(k === 'ball' ? 0.77 : 0.12)
        .setMass(
          k === 'grenade' ? 1 : k === 'ball' ? 2 : k === 'metal' ? 22 : 9,
        ),
    )
    if (k === 'grenade') e.fuse = 2
    if (fixed) s.freeze(e)
    return e
  }
  s.freeze = (e) => {
    if (e.npc) fall(e.npc)
    e.b.setBodyType(e.b.isFixed() ? 0 : 1, true)
    e.b.setLinvel(V(), true)
    e.b.setAngvel(V(), true)
    s.release(e)
  }
  s.unlink = (e) => {
    for (let j of [...links])
      if (j.a === e || j.b === e) {
        w.removeImpulseJoint(j.joint, true)
        links.splice(links.indexOf(j), 1)
      }
  }
  s.link = (a, b) => {
    if (
      !a ||
      !b ||
      a === b ||
      a.npc ||
      b.npc ||
      a.player ||
      b.player ||
      links.length >= 60 ||
      links.some((j) => [j.a, j.b].includes(a) && [j.a, j.b].includes(b))
    )
      return false
    let inv = rot(a).invert(),
      joint = w.createImpulseJoint(
        R.JointData.fixed(
          pos(b).sub(pos(a)).applyQuaternion(inv),
          inv.multiply(rot(b)),
          V(),
          Q(),
        ),
        a.b,
        b.b,
        true,
      )
    joint.setContactsEnabled(false)
    links.push({ a, b, joint })
    return true
  }
  s.remove = (e) => {
    if (!e || e.gone) return
    e.gone = true
    if (e.parts) {
      npcs.delete(e)
      e.parts.forEach(s.remove)
      return
    }
    s.release(e)
    s.unlink(e)
    all.delete(e.col.handle)
    e.m.removeFromParent()
    w.removeRigidBody(e.b)
    if (e.ctrl) w.removeCharacterController(e.ctrl)
  }
  s.props = () => Array.from(all.values()).filter((e) => !e.npc && !e.player)
  s.clear = () => {
    ;[...npcs].forEach(s.remove)
    s.props().forEach(s.remove)
    s.fx.clear()
    s.clearLight()
    s.blasts.length = 0
    s.history.length = 0
  }
  s.layout = () => {
    s.clear()
    for (let [k, x, z] of [
      ['dummy', -1, 5],
      ['idle', 2, 4],
      ['dummy', 0.65, -2],
      ['walk', -6, 3],
      ['enemy', 21, 5],
      ['dummy', -3, -19],
    ])
      s.create(k, V(x, 0.02, z))
    for (let [k, x, z, y = 0] of [
      ['crate', -3, 4],
      ['crate', -4.03, 4],
      ['crate', -3.52, 4, 1.02],
      ['fuel', 3.7, 3],
      ['fuel', 5.8, 1],
      ['metal', -3, -4],
      ['barrel', -5, 6],
      ['ball', 2.3, 7],
      ['table', -7, 10],
      ['crate', -9, 11],
      ['board', 7, 7],
      ['fuel', -3, -6],
      ['ball', -6.95, -3, 5.6],
    ])
      s.create(k, V(x, dims(k)[1] / 2 + y + 0.025, z))
    w.step()
  }
}
function npc(s, k, p, q) {
  let n = {
    k,
    parts: [],
    p: p.clone(),
    q,
    start: p.clone(),
    hp: 130,
    stun: 0,
    t: 0,
    cool: 0,
    v: V(),
  }
  s.npcs.add(n)
  let c = { dummy: orange, idle: 0x2c9ca8, walk: 0xe6b938, enemy: 0xd03529 }[k]
  bones.forEach(([key, x, y, w, h, d, parent, ax, ay], i) => {
    let e = s.entity(
      key,
      suit(i, c),
      V(x, y, 0).applyQuaternion(q).add(p),
      q,
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setMass(i === 0 ? 12 : i === 1 ? 7 : 3)
        .setCollisionGroups(0x0002fffd),
      true,
      { npc: n, index: i, hp: i === 0 ? 140 : 70, offset: V(x, y, 0) },
    )
    n.parts.push(e)
    if (parent >= 0) {
      let a = (e.parent = n.parts[parent]),
        pt = V(ax, ay, 0)
      e.from = pt.clone().sub(a.offset)
      e.to = pt.sub(e.offset)
      let data = R.JointData.revolute(e.from, e.to, V(1, 0, 0))
      e.joint = s.w.createImpulseJoint(data, a.b, e.b, true)
      e.joint.setContactsEnabled(false)
      e.joint.setLimits(
        key === 'hand' ? -2.3 : key === 'foot' ? -0.1 : -1.1,
        key === 'foot' ? 2.1 : key === 'hand' ? 0.1 : 1.1,
      )
    }
  })
  return n
}
export function fall(n) {
  if (n.fallen) return
  n.fallen = true
  for (let e of n.parts)
    if (!e.gone && !e.detached) {
      e.b.setBodyType(0, true)
      e.b.enableCcd(true)
      e.b.setAngularDamping(0.6)
      e.b.setLinvel(n.v, true)
    }
}
export function sever(s, e) {
  if (!e.parent || e.gone || e.parent.gone || e.cut) return
  let n = e.npc
  s.w.removeImpulseJoint(e.joint, true)
  e.cut = true
  for (let a of n.parts) {
    if (a.gone) continue
    let root = a
    while (root !== e && root.parent && !root.cut) root = root.parent
    if (root !== e) continue
    a.detached = true
    a.life = s.cfg.life || Infinity
    if (a.b.isKinematic()) {
      a.b.setBodyType(0, true)
      a.b.setLinvel(n.v, true)
      a.b.enableCcd(true)
    }
  }
  for (let [part, pt] of [
    [e, e.to],
    [e.parent, e.from],
  ]) {
    let m = box(part.m, 0x98101b, pt.x, pt.y, pt.z, 0.18, 0.085, 0.19)
    m.userData.blood = true
    m.visible = !!s.cfg.blood
  }
  if (e.index === 2) n.dead = true
  if (!['hand', 'arm'].includes(e.k)) fall(n)
}
export function updateNpc(s, n, dt) {
  if (n.fallen) return
  let a = n.parts[0]
  if (n.k === 'dummy') return
  n.stun -= dt
  n.cool -= dt
  n.t += dt
  let target = s.players
    .filter((p) => p.hp > 0)
    .sort((a, b) => pos(a).distanceTo(n.p) - pos(b).distanceTo(n.p))[0]
  let v = V(),
    x = n.p
  if (s.cfg.ai && n.stun <= 0 && target && n.k !== 'idle') {
    let delta =
      n.k === 'walk'
        ? n.start
            .clone()
            .add(V(Math.sin(n.t * 0.72) * 3, 0, Math.cos(n.t * 0.72) * 2))
            .sub(x)
        : pos(target).sub(x)
    delta.y = 0
    let d = delta.length()
    delta.normalize()
    if (n.k === 'enemy' && d > 15) {
      delta.set(0, 0, 0)
    } else if (d > (n.k === 'walk' ? 0.15 : 1.1)) {
      let blocked = [-0.43, 0, 0.43].some((dx) =>
        s.ray(
          x.clone().add(V(delta.z * dx, 1.15, -delta.x * dx)),
          delta,
          0.44,
          a,
          (c) => s.all.get(c.handle)?.npc !== n,
        ),
      )
      if (!blocked) v.copy(delta).multiplyScalar(n.k === 'walk' ? 1.45 : 2.25)
    } else if (
      n.k === 'enemy' &&
      n.cool <= 0 &&
      Math.abs(pos(target).y - x.y) < 2 &&
      n.parts.some((e) => e.k === 'hand' && !e.detached) &&
      !s.staticRay(pos(a), delta, d)
    ) {
      s.hit(target, 14, pos(target), delta, 0, 'blunt')
      n.cool = 0.82
    }
    if (delta.lengthSq() && d > 0.08)
      n.q.setFromAxisAngle(up, Math.atan2(delta.x, delta.z))
  }
  let floor = s.staticRay(x.clone().add(V(0, 0.31, 0)), down, 1)
  if (!floor) {
    fall(n)
    return
  }
  n.v.copy(v)
  x.addScaledVector(v, dt)
  x.y = floor.p.y + 0.017
  for (let e of n.parts)
    if (!e.detached && !e.gone) {
      let p = e.offset.clone()
      if (e.index >= 3)
        p.z =
          (e.index < 7 ? 1 : -1) *
          (e.index % 4 < 1 || e.index % 4 === 3 ? -1 : 1) *
          0.052 *
          v.length() *
          Math.sin(n.t * 7)
      e.b.setNextKinematicTranslation(p.applyQuaternion(n.q).add(x))
      e.b.setNextKinematicRotation(n.q)
    }
}

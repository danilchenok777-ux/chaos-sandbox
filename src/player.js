import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { V, vec, Q, group, bones, suit } from './art.js'
import { pos, rot, up } from './physics.js'
import { arsenal, viewModel, animate } from './combat.js'
import { catalog } from './build.js'
const spawn = (i) => V(i ? 1 : -1, 1.01, 10)
export function addPlayer(s, i) {
  let avatar = group()
  bones.forEach(([, x, y], j) => {
    let m = suit(j, i ? 0x36a6cf : 0xff6021)
    m.position.set(x, y - 0.9, 0)
    avatar.add(m)
  })
  let p = s.entity(
    'player',
    avatar,
    spawn(i),
    Q(),
    R.ColliderDesc.capsule(0.57, 0.33),
    true,
    {
      player: true,
      i,
      hp: 100,
      yaw: 0,
      pitch: -0.052,
      slot: 0,
      vy: 0,
      bob: 0,
      cool: 0,
      reload: 0,
      flash: 0,
      hurt: 0,
      shake: 0,
      marker: 0,
      recoil: 0,
      cat: 0,
      cursor: 0,
      tip: 5,
      dir: V(),
      push: V(),
      dist: 3,
    },
  )
  p.ctrl = s.w.createCharacterController(0.018)
  p.ctrl.enableAutostep(0.29, 0.13, false)
  p.ctrl.enableSnapToGround(0.25)
  p.ctrl.setApplyImpulsesToDynamicBodies(true)
  p.ctrl.setCharacterMass(65)
  p.cam = new T.PerspectiveCamera(72, 1, 0.035, 210)
  p.tint = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  })
  p.highlight = new T.BoxHelper(avatar, 0x5fffd4)
  p.anchorBox = new T.BoxHelper(avatar, 0xff7b2b)
  s.scene.add(p.highlight, p.anchorBox)
  p.view = document.createElement('div')
  p.view.className = 'view'
  document.getElementById('hud').append(p.view)
  p.view.innerHTML =
    '<svg class="cross" viewBox="-15 -15 30 30"><path stroke="currentColor" stroke-width="2" d="M-12 0H-5 M5 0H12 M0 -12V-5 M0 5V12 M-1 0H1"/></svg><div class="bar hp"></div><div class="bar gun"></div><div class="hint"></div><div class="catalog" hidden></div>'
  ;[p.ret, p.health, p.label, p.hint, p.list] = p.view.children
  p.note = (t) => {
    p.msg = t
    p.msgTime = 1.6
  }
  p.msgTime = 0
  viewModel(p)
  s.players.push(p)
  camera(p)
  return p
}
export function removePlayer(s, p) {
  s.cancel(p)
  p.view.remove()
  p.tint.dispose()
  for (let m of [p.highlight, p.anchorBox]) {
    m.removeFromParent()
    m.geometry.dispose()
    m.material.dispose()
  }
  s.remove(p)
}
function camera(p) {
  p.cam.position.copy(pos(p)).y += p.low ? 0.27 : 0.67
  p.cam.rotation.set(p.pitch + Math.sin(p.bob + 1) * p.shake, p.yaw, 0, 'YXZ')
  p.cam.getWorldDirection(p.dir)
}
export function move(s, p, dt) {
  for (let k of ['cool', 'flash', 'hurt', 'shake', 'marker', 'msgTime', 'tip'])
    p[k] = Math.max(0, p[k] - dt)
  p.recoil = Math.max(0, p.recoil - dt * 4.9)
  if (p.reload > 0 && (p.reload = Math.max(0, p.reload - dt)) === 0)
    p.ammo[p.slot] = arsenal[p.slot][1]
  if (!p.hp) {
    p.respawn -= dt
    if (p.respawn <= 0) {
      p.list.hidden = true
      p.hp = 100
      p.b.setTranslation(spawn(p.i), true)
      p.push.setScalar(0)
      p.vy = 0
    }
    return
  }
  let [c, key] = s.read(p)
  if (key.menu) {
    p.menu = !p.menu
    if (p.menu) {
      s.cancel(p)
      s.drop(p)
      catalog(s, p)
    }
    p.list.hidden = !p.menu
    return
  }
  if (p.menu) {
    if (key.aim) {
      p.menu = false
      p.list.hidden = true
    } else if (key.fire || key.use) s.choose(p, 0, 0, p.cursor)
    else if (key.left || key.right || key.back || key.forward || c.cycle)
      s.choose(p, +key.right - key.left, +key.back - key.forward + c.cycle)
    return
  }
  let sensitivity = s.cfg['sens' + p.i] * (p.zoom ? 0.015 : 0.039)
  p.yaw -= c.rx * sensitivity
  p.pitch = Math.min(1.5, Math.max(-1.5, p.pitch - c.ry * sensitivity))
  p.zoom = c.aim && !p.build && p.slot < 4
  let old = pos(p),
    fly = s.cfg.fly
  if (p.low !== c.duck && !fly) {
    let h = c.duck ? 0.23 : 0.57,
      loc = old.clone().add(V(0, c.duck ? -0.34 : 0.34, 0))
    if (
      c.duck ||
      !p.low ||
      !s.w.intersectionWithShape(
        loc,
        Q(),
        new R.Capsule(h, 0.33),
        undefined,
        undefined,
        p.col,
      )
    ) {
      if (p.low !== undefined) {
        old.copy(loc)
        p.b.setTranslation(old, true)
      }
      p.col.setHalfHeight(h)
      p.low = c.duck
    }
  }
  let delta = V(c.x, 0, c.z)
    .clampLength(0, 1)
    .applyAxisAngle(up, p.yaw)
    .multiplyScalar(dt * (p.low ? 2.3 : c.run ? 8.1 : 4.6))
  if (delta.lengthSq()) {
    let before = p.bob
    p.bob += delta.length() * 2.4
    if (
      p.grounded &&
      Math.floor(before / Math.PI) !== Math.floor(p.bob / Math.PI)
    )
      s.sound(470, 0.115, 0.21)
  }
  if (key.jump && p.grounded) p.vy = 6.7
  p.vy -= dt * s.cfg.gravity
  delta.y = dt * p.vy
  if (fly) {
    delta.y = (c.jump - c.duck) * dt * 6
    p.vy = 0
    p.grounded = false
  } else {
    delta.addScaledVector(p.push, dt)
    p.push.multiplyScalar(0.89)
    p.ctrl.computeColliderMovement(p.col, delta)
    delta.copy(p.ctrl.computedMovement())
    p.grounded = p.ctrl.computedGrounded()
    if ((p.grounded && p.vy < 0) || (p.vy > 0 && delta.y < 0.0001)) p.vy = 0
  }
  let next = old.add(delta)
  if (
    Math.abs(next.x) > 34 ||
    Math.abs(next.z) > 34 ||
    next.y < -8 ||
    next.y > 38
  ) {
    next.copy(spawn(p.i))
    p.vy = 0
  }
  p.b.setNextKinematicTranslation(next)
  p.b.setNextKinematicRotation(Q().setFromAxisAngle(up, p.yaw + Math.PI))
  camera(p)
  if (c.slot !== undefined) s.select(p, c.slot)
  if (p.build || p.grab)
    p.dist = T.MathUtils.clamp(
      p.dist + c.dist * 0.065 - c.cycle * 0.45,
      1.3,
      14,
    )
  else if (c.cycle) s.select(p, p.slot + c.cycle)
  if (p.build) {
    if (key.aim || key.use) s.cancel(p)
    else {
      if (key.reload) p.angle += Math.PI / 4
      s.place(p, key.fire)
    }
    return
  }
  if (key.use) s.grab(p)
  if (p.grab) {
    if (key.fire) s.grab(p, true)
    else if (key.aim) s.drop(p)
    else s.hold(p, c.reload)
  } else {
    if (key.reload) s.reload(p)
    if (key.fire || (c.fire && p.slot === 1)) s.fire(p)
  }
  for (let k of ['fix', 'copy', 'link', 'unlink', 'del', 'undo'])
    if (key[k]) s.tool(p, k)
}
export function render(s, p, x, y, w, h) {
  camera(p)
  const r = s.renderer
  for (let a of s.players) {
    a.m.visible = a !== p && a.hp > 0
    a.m.scale.y = a.low ? 0.64 : 1
    if (a.preview) a.preview.visible = a === p
    a.highlight.visible = a.anchorBox.visible = false
  }
  let target = p.grab || (p.slot === 7 ? s.target(p) : null)
  if (target && !target.player) {
    p.highlight.visible = true
    p.highlight.setFromObject(target.m)
  }
  if (p.anchor) {
    p.anchorBox.visible = true
    p.anchorBox.setFromObject(p.anchor.m)
  }
  p.cam.aspect = p.vcam.aspect = w / h
  const wide = Math.min(1, 2.15 / p.cam.aspect)
  p.cam.fov = (p.zoom ? (p.slot === 3 ? 22 : 50) : 72) * Math.sqrt(wide)
  p.cam.updateProjectionMatrix()
  p.vcam.updateProjectionMatrix()
  r.setViewport(x, y, w, h)
  r.setScissor(x, y, w, h)
  r.clear()
  r.render(s.scene, p.cam)
  if (p.hp && !p.build && !p.menu && !(p.zoom && p.slot === 3)) {
    animate(p)
    r.clearDepth()
    r.render(p.vm, p.vcam)
  }
  let [name, clip] = arsenal[p.slot]
  p.ret.style.color = p.marker ? '#ff532b' : 'white'
  p.health.textContent = 'P' + (p.i + 1) + '   ✚ ' + p.hp
  p.label.textContent = p.build
    ? 'Размещение'
    : name +
      '  ' +
      (p.reload
        ? '···'
        : clip
          ? s.cfg.infinite
            ? '∞'
            : p.ammo[p.slot] + ' / ' + clip
          : '')
  p.hint.textContent = !p.hp
    ? 'Возрождение…'
    : p.menu
      ? ''
      : p.msgTime
        ? p.msg
        : p.build
          ? 'Огонь — создать · Перезарядка — поворот · Прицел — отмена'
          : p.grab
            ? 'Огонь — бросить · Перезарядка — вращать'
            : p.tip
              ? p.i
                ? 'Y  Каталог    ·    N / M  Слот    ·    O  Поднять'
                : 'Q  Каталог    ·    1–9  Слот    ·    E  Поднять    ·    Esc  Пауза'
              : p.slot === 7
                ? 'Захват · Огонь — поднять или бросить'
                : ''
  if (p.slot === 3 && p.zoom && !p.menu)
    p.view.style.boxShadow = 'inset 0 0 0 1px black,inset 0 0 11vh 4vh #000c'
  else p.view.style.boxShadow = ''
  p.view.style.background = p.hurt
    ? 'radial-gradient(transparent 45%,rgba(200,15,15,' + p.hurt + '))'
    : ''
}

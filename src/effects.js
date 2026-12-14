import * as T from 'three'
import { V, vec, box, group, sphere } from './art.js'
import { down } from './physics.js'
let ctx, noise
export function initAudio() {
  if (!ctx) {
    ctx = new AudioContext()
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    let d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  ctx.resume()
}
export function effects(s) {
  s.sound = (freq = 600, time = 0.09, gain = 0.2) => {
    if (!ctx || !s.cfg.volume || s.cfg.muted) return
    let t = ctx.currentTime,
      a = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      vol = ctx.createGain()
    a.buffer = noise
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(freq * 0.18, t + time)
    vol.gain.setValueAtTime((gain * s.cfg.volume) / 100, t)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + time)
    a.connect(filter).connect(vol).connect(ctx.destination)
    a.start(t)
    a.stop(t + time)
  }
  const pool = [],
    marks = [],
    disc = new T.CircleGeometry(1, 10),
    spark = new T.MeshBasicMaterial({ color: 0xffba3c }),
    smoke = new T.MeshBasicMaterial({ color: 0x4d4a4a })
  const fx = (s.fx = { pool, marks })
  fx.mark = (h, blood, r) => {
    if (!h || !h.n.lengthSq() || (blood && !s.cfg.blood)) return
    let m = marks.find((m) => !m.visible)
    if (!m && marks.length < s.cfg.decals) {
      m = new T.Mesh(
        disc,
        new T.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      )
      marks.push(m)
      s.scene.add(m)
    }
    if (!m) m = marks.reduce((a, b) => (a.ttl < b.ttl ? a : b))
    m.visible = true
    m.blood = blood
    m.ttl = s.cfg.fade
    m.material.opacity = 1
    m.material.color.set(blood ? 0x910a15 : 0x423936)
    m.position.copy(h.p).addScaledVector(h.n, 0.009)
    m.quaternion.setFromUnitVectors(V(0, 0, 1), h.n)
    m.rotateZ(Math.random() * 6)
    m.scale.set(r, r * (0.58 + Math.random() * 0.46), 1)
  }
  fx.burst = (p, d, blood = false, count = 6, boom = false) => {
    if (blood && !s.cfg.blood) return
    if (blood) {
      count *= s.cfg.blood
      let h = s.staticRay(p, d, 5)
      if (h) fx.mark(h, true, 0.15 + Math.random() * 0.16)
    }
    for (let i = 0; i < count; i++) {
      let m = pool.find((m) => !m.visible)
      if (!m && pool.length < 340) {
        m = box(s.scene, 0x99051a, 0, 0, 0, 1, 1, 1, sphere)
        m.red = m.material
        m.castShadow = false
        pool.push(m)
      }
      if (!m) break
      m.visible = true
      m.blood = blood
      m.smoke = boom && i % 3 === 0
      m.material = blood ? m.red : m.smoke ? smoke : spark
      m.position.copy(p)
      m.v = V()
        .randomDirection()
        .multiplyScalar((boom ? 9 : 3) * Math.random())
        .addScaledVector(d, blood ? 3 : 1)
      m.v.y += 1
      m.ttl = m.smoke ? 0.95 : blood ? 1.35 : 0.29
      m.scale.setScalar(
        (0.5 + Math.random()) * (boom ? 0.28 : blood ? 0.052 : 0.026),
      )
    }
  }
  fx.update = (dt) => {
    for (let m of marks)
      if (m.visible) {
        m.ttl -= dt
        m.material.opacity = Math.min(1, Math.max(0, m.ttl))
        if (m.ttl <= 0) m.visible = false
      }
    for (let m of pool)
      if (m.visible) {
        m.ttl -= dt
        if (m.ttl <= 0) {
          m.visible = false
          continue
        }
        if (m.smoke) {
          m.v.multiplyScalar(0.91)
          m.v.y += 0.15
          m.scale.multiplyScalar(1.027)
        } else m.v.y -= dt * s.cfg.gravity
        if (m.blood) {
          let h = s.staticRay(
            m.position,
            m.v.clone().normalize(),
            m.v.length() * dt + 0.01,
          )
          if (h) {
            fx.mark(h, true, 0.035 + Math.random() * 0.08)
            m.visible = false
            continue
          }
        }
        m.position.addScaledVector(m.v, dt)
      }
  }
  fx.clear = (onlyBlood = false) => {
    for (let m of [...pool, ...marks])
      if (!onlyBlood || m.blood) m.visible = false
  }
}

import * as T from 'three'
import {
  V,
  Q,
  group,
  box,
  sign,
  prop,
  batch,
  suit,
  bones,
  weapon,
  orange,
  dark,
  black,
  white,
  steel,
  cylinder,
} from './art.js'
export function map(scene, solid) {
  let g = group(),
    hero = group()
  scene.add(g, hero)
  let sun = new T.DirectionalLight(0xffebcf, 2.65)
  sun.position.set(-18, 28, 16)
  scene.add(sun, new T.HemisphereLight(0xfff7ef, 0xb9b3ba, 1.64))
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -30,
    right: 30,
    bottom: -30,
    top: 30,
    near: 0.5,
    far: 86,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.025
  sun.shadow.bias = -0.00018
  scene.fog = new T.FogExp2(0xffdcc0, 0.013)
  let sky = new T.Mesh(
    new T.SphereGeometry(175, 32, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;void main(){vec3 d=normalize(dir);vec3 c=mix(vec3(1.,.75,.49),vec3(.10,.42,.79),smoothstep(-.06,.46,d.y)); c+=vec3(.7,.45,.22)*pow(max(dot(d,normalize(vec3(.12,.23,-1.))),0.),48.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(sky)
  let seed = 279,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let rock = new T.CylinderGeometry(0.65, 1.12, 1, 7)
  for (let i = 0; i < 89; i++) {
    let a = i * 2.4,
      l = 49 + r() * 30,
      x = l * Math.cos(a),
      z = l * Math.sin(a),
      h = 6 + r() * 17
    box(
      g,
      [0xa76049, 0xb97352, 0xa76049, 0x945f51][i % 4],
      x,
      h / 2 - 3,
      z,
      9 + r() * 10,
      h,
      9 + r() * 10,
      rock,
    ).rotation.y = a
    if (i % 3 === 0) box(g, 0xd18054, x, h - 4, z, 7, 6, 7, rock)
  }
  const b = (...a) => box(g, ...a)
  const wall = (c, x, y, z, w, h, d, rx = 0) => {
    let m = b(c, x, y, z, w, h, d)
    m.rotation.x = rx
    solid(m.position, m.quaternion, w, h, d)
    return m
  }
  let concrete = 0xb6b0a5,
    base = 0x858993,
    gold = 0xf6ad36,
    red = 0xc34222,
    blue = 0x31536a
  // The pit occupies x=10..20, z=10..20.
  for (let [x, z, w, d] of [
    [-10, 0, 40, 60],
    [25, 0, 10, 60],
    [15, -10, 10, 40],
    [15, 25, 10, 10],
  ])
    wall(concrete, x, -2.1, z, w, 4.2, d)
  wall(base, 15, -4.2, 15, 10, 0.4, 10)
  wall(base, 15, -2, 15, 3, 0.18, 10.74, -Math.atan(0.4))
  for (let j = -30; j <= 30; j += 3) {
    for (let [center, len] of j > 10 && j < 20
      ? [
          [-10, 40],
          [25, 10],
        ]
      : [[0, 60]]) {
      b(0x95938d, j, 0.002, center, 0.017, 0.002, len)
      b(0x95938d, center, 0.002, j, len, 0.002, 0.017)
    }
  }
  for (let i of [-1, 1]) {
    wall(base, 30 * i, 1.7, 0, 0.6, 3.4, 60)
    wall(base, 0, 1.7, 30 * i, 60, 3.4, 0.6)
    for (let j = -28; j < 30; j += 4) {
      b(dark, j, 2.1, 29.65 * i, 0.12, 4.2, 0.21)
      b(dark, 29.65 * i, 2.1, j, 0.21, 4.2, 0.12)
    }
    for (let y of [3.58, 3.94, 4.16]) {
      b(dark, 0, y, 29.65 * i, 60, 0.024, 0.024)
      b(dark, 29.65 * i, y, 0, 0.024, 0.024, 60)
    }
    b(gold, i * 5, 0.008, 0, 0.12, 0.012, 58)
    for (let z = -27; z < 30; z += 2)
      b(white, i * 4.7, 0.009, z, 0.12, 0.015, 0.95)
  }
  for (let i = 0; i < 320; i++) {
    let x = r() * 59 - 29.5,
      z = r() * 59 - 29.5
    if (x > 10 && x < 20 && z > 10 && z < 20) continue
    b(
      i % 2 ? 0xa9a49a : 0xc4bcad,
      x,
      0.004,
      z,
      r() * 0.42,
      0.004,
      r() * 0.28,
    ).rotation.y = r() * 4
  }
  function shed(x, z, n) {
    wall(base, x, 2, z - 4, 10, 4, 0.35)
    for (let s of [-1, 1]) {
      wall(concrete, x + 4.85 * s, 2, z, 0.3, 4, 8)
      wall(concrete, x + 3.2 * s, 2, z + 4, 3.6, 4, 0.4)
      b(red, x + 3.2 * s, 0.47, z + 4.21, 3.6, 0.94, 0.025)
      b(dark, x + 1.43 * s, 1.52, z + 4.22, 0.14, 3.04, 0.1)
    }
    wall(concrete, x, 3.55, z + 4, 3, 1, 0.4)
    wall(dark, x, 4.14, z, 10.6, 0.31, 8.7)
    sign(g, n, x + 3.23, 2.39, z + 4.23, 3.6, 2.63, '#383f46')
    for (let j = 0; j < 22; j++)
      wall(
        base,
        x - 6.32,
        (j + 1) * 0.0975,
        z + 5.3 - j * 0.42,
        2.25,
        (j + 1) * 0.195,
        0.43,
      )
    for (let j = 0; j < 5; j++)
      b(steel, x - 4 + j * 2, 4.8, z - 4, 0.065, 1.1, 0.065)
    b(steel, x, 5.27, z - 4, 10, 0.08, 0.08)
  }
  shed(5, -15, '07')
  shed(-17, 5, '02')
  shed(19, -20, '03')
  function container(x, y, z, c) {
    wall(c, x, y + 1.38, z, 6, 2.76, 2.65)
    for (let i = -2.89; i < 3; i += 0.29)
      b(c, x + i, y + 1.38, z + 1.337, 0.115, 2.54, 0.085)
    for (let j of [0.08, 2.69]) b(dark, x, y + j, z + 1.34, 6.05, 0.14, 0.11)
    for (let j of [-2.94, 2.94])
      b(dark, x + j, y + 1.36, z + 1.34, 0.12, 2.76, 0.11)
    sign(g, 'C // 07', x + 1.5, y + 1.74, z + 1.39, 2.08, 0.78)
  }
  container(-7, 0, -4, blue)
  container(-7, 2.77, -4, red)
  container(11, 0, 2, red)
  container(10, 0, -4, blue)
  container(-9, 0, 18, red)
  container(-20, 0, -14, blue)
  wall(base, -7, 1.39, 1.41, 3, 0.18, 8.59, 0.33)
  // Observation tower and floodlights
  for (let x of [-1.8, 1.8])
    for (let z of [-1.8, 1.8]) wall(dark, 14 + x, 4, -9 + z, 0.28, 8, 0.28)
  wall(dark, 14, 7.8, -9, 5, 0.4, 5)
  wall(red, 14, 8.6, -9, 4, 1.25, 4)
  wall(blue, 14, 9.85, -9, 3.88, 1.3, 3.88)
  wall(dark, 14, 10.6, -9, 4.6, 0.25, 4.6)
  wall(base, 16.9, 4, -0.6, 2.4, 0.22, 18.47, 0.45)
  for (let [x, z] of [
    [-9, -15],
    [9, -14],
    [21, 8],
    [-21, 21],
    [2, -25],
  ]) {
    wall(dark, x, 6, z, 0.19, 12, 0.19)
    b(dark, x, 12, z, 2.5, 1.32, 0.22)
    for (let i = -2; i < 3; i++)
      for (let j of [-0.3, 0.3])
        b(white, x + i * 0.47, 12 + j, z + 0.13, 0.36, 0.42, 0.09)
  }
  // Overhead gantry
  for (let x of [-16, -13]) {
    wall(gold, x, 6, -21, 0.32, 12, 0.32)
    for (let j = 0; j < 6; j++)
      b(gold, -14.5, 1 + j * 2, -21, 3.64, 0.15, 0.18).rotation.z =
        (j % 2 ? 1 : -1) * 0.59
  }
  for (let j of [12, 13.5]) b(gold, -6, j, -21, 28, 0.22, 0.55)
  for (let j = 0; j < 18; j++)
    b(gold, -19 + j * 1.51, 12.75, -21, 2.2, 0.14, 0.27).rotation.z =
      (j % 2 ? 1 : -1) * 0.785
  b(dark, 4, 9, -21, 0.066, 6, 0.066)
  b(gold, 4, 6, -21, 0.55, 0.6, 0.48)
  for (let i = 0; i < 5; i++) {
    wall(dark, -9 + i * 3, 1.24, -26, 0.14, 2.48, 0.18)
    for (let j = 0; j < 3; j++)
      b(
        j === 1 ? white : red,
        -9 + i * 3,
        1.67,
        -25.86 + j * 0.05,
        1.5 - j * 0.5,
        0.08,
        1.5 - j * 0.5,
        cylinder,
      ).rotation.x = Math.PI / 2
  }
  // Menu scene
  let actor = group()
  hero.add(actor)
  bones.forEach(([k, x, y], i) => {
    let m = suit(i),
      s = Math.sign(x)
    actor.add(m)
    m.position.set(x, y, 0)
    if (k === 'head') {
      m.rotation.y = -0.27
      m.rotation.x = 0.08
    }
    if (k === 'arm') {
      m.rotation.x = -0.43
      m.rotation.z = s * 0.19
      m.position.z = 0.075
    }
    if (k === 'hand') {
      m.rotation.x = -1.15
      m.rotation.z = -s * 0.38
      m.position.set(s * 0.38, 1.154, 0.347)
    }
    if (k === 'leg' || k === 'foot') {
      m.position.x += s * (k === 'leg' ? 0.05 : 0.115)
      m.position.z = s * (k === 'leg' ? 0.081 : 0.17)
      m.rotation.z = k === 'leg' ? s * 0.24 : 0
      m.rotation.x = k === 'leg' ? -s * 0.3 : 0
    }
  })
  let gun = weapon(1)
  gun.children.slice(-4).forEach((m) => m.removeFromParent())
  gun.scale.setScalar(1.22)
  gun.position.set(0.29, 1.24, 0.485)
  gun.rotation.order = 'YXZ'
  gun.rotation.y = 2.31
  gun.rotation.x = -0.24
  actor.add(gun)
  actor.rotation.y = -0.48
  actor.position.set(0.9, 0, 9)
  let crate = prop('crate', 0xba8751, 1.16, 1.16, 1.16)
  crate.position.set(-0.69, 0.58, 8.3)
  crate.rotation.y = 0.26
  hero.add(crate)
  let barrel = prop('fuel', 0xbe311d, 0.84, 1.28, 0.84)
  barrel.position.set(2.16, 0.64, 9.2)
  barrel.rotation.y = -0.58
  hero.add(barrel)
  let cam = new T.PerspectiveCamera(35, 1, 0.03, 220)
  cam.position.set(0, 1.05, 13.55)
  cam.lookAt(0, 1.01, 9)
  batch(g)
  batch(hero)
  return { hero, cam, sun, actor }
}

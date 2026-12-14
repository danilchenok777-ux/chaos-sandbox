import * as T from 'three'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  vec = (a) => V().copy(a),
  group = () => new T.Group()
export const cube = new T.BoxGeometry(),
  cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  sphere = new T.IcosahedronGeometry(0.5, 1)
const mats = new Map()
export function mat(color) {
  if (color.isMaterial) return color
  if (!mats.has(color))
    mats.set(
      color,
      new T.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true }),
    )
  return mats.get(color)
}
export function box(g, c, x, y, z, w, h, d, geo = cube) {
  let m = new T.Mesh(geo, mat(c))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
export function batch(g) {
  let batches = new Map()
  g.updateMatrixWorld(true)
  g.traverse((m) => {
    if (m.isMesh) {
      let k = m.geometry.uuid + m.material.uuid
      if (!batches.has(k)) batches.set(k, [])
      batches.get(k).push(m)
    }
  })
  for (let a of batches.values()) {
    if (a.length < 3) continue
    let t = new T.InstancedMesh(a[0].geometry, a[0].material, a.length)
    a.forEach((m, i) => {
      t.setMatrixAt(i, m.matrixWorld)
      m.removeFromParent()
    })
    t.castShadow = t.receiveShadow = true
    g.add(t)
  }
}
export function sign(g, s, x, y, z, w, h, color = '#f9edcf', angle = 0) {
  let can = document.createElement('canvas')
  can.width = 512
  can.height = 256
  let ctx = can.getContext('2d')
  ctx.font = '900 190px Arial'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.fillText(s, 256, 194, 490)
  let map = new T.CanvasTexture(can)
  map.colorSpace = T.SRGBColorSpace
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  m.position.set(x, y, z)
  m.rotation.y = angle
  g.add(m)
  return m
}
export const dark = 0x253040,
  black = 0x141c26,
  steel = 0x596574,
  orange = 0xff6418,
  white = 0xf3e3c9
export function prop(k, c, w, h, d) {
  let g = group(),
    b = (...args) => box(g, ...args)
  if (k === 'barrel' || k === 'fuel') {
    b(c, 0, 0, 0, w, h, d, cylinder)
    for (let i of [-0.48, -0.25, 0.25, 0.48])
      b(black, 0, i * h, 0, w + 0.025, 0.04, d + 0.025, cylinder)
    b(white, 0, 0, 0, w + 0.01, 0.32, d + 0.01, cylinder)
    b(black, 0, 0, d / 2 + 0.01, 0.19, 0.19, 0.01).rotation.z = 0.785
    b(orange, 0, 0, d / 2 + 0.02, 0.115, 0.115, 0.012).rotation.z = 0.785
    b(black, 0.14, h / 2, 0.08, 0.105, 0.04, 0.105, cylinder)
  } else if (k === 'table') {
    b(c, 0, h / 2 - 0.065, 0, w, 0.13, d)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        b(
          dark,
          i * (w / 2 - 0.09),
          -0.05,
          j * (d / 2 - 0.09),
          0.11,
          h - 0.1,
          0.11,
        )
  } else if (k === 'crate' || k === 'metal') {
    b(c, 0, 0, 0, w - 0.055, h - 0.055, d - 0.055)
    let col = k === 'metal' ? dark : 0x905332
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        b(col, (i * (w - 0.11)) / 2, (j * (h - 0.11)) / 2, 0, 0.11, 0.11, d)
        b(col, 0, (j * (h - 0.11)) / 2, (i * (d - 0.11)) / 2, w, 0.11, 0.11)
        b(col, (i * (w - 0.11)) / 2, 0, (j * (d - 0.11)) / 2, 0.11, h, 0.11)
      }
    for (let i of [-1, 1])
      b(col, 0, 0, i * (d / 2 - 0.01), w * 1.19, 0.105, 0.03).rotation.z = 0.785
  } else b(c, 0, 0, 0, w, h, d, k === 'ball' || k === 'grenade' ? sphere : cube)
  return g
}
export function weapon(i) {
  let g = group(),
    b = (...a) => box(g, ...a)
  if (i === 4) {
    b(0x506946, 0, 0, 0, 0.145, 0.18, 0.145, sphere)
    b(dark, 0, 0.09, 0, 0.07, 0.06, 0.07)
    b(orange, 0.036, 0.07, 0, 0.04, 0.1, 0.03)
  } else if (i === 5 || i === 6) {
    b(0x915531, 0, 0.08, 0, 0.054, 0.86, 0.055)
    b(black, 0, -0.13, 0, 0.061, 0.33, 0.061)
    b(dark, 0, 0.46, -0.045, 0.108, 0.145, 0.26)
    b(
      i === 6 ? 0xe3e4e0 : steel,
      0,
      0.46,
      -0.21,
      0.095,
      i === 6 ? 0.28 : 0.16,
      0.1,
    )
    b(orange, 0, 0.37, 0, 0.07, 0.04, 0.07)
  } else {
    let l = [0.22, 0.45, 0.43, 0.52, 0, 0, 0, 0.32, 0.34][i],
      tip = i === 7 ? 0x48fafa : i === 8 ? 0xff3444 : orange
    b(black, 0, -0.085, 0.02, 0.074, 0.22, 0.11).rotation.x = -0.24
    b(dark, 0, 0, -l * 0.35, 0.11, 0.13, l)
    b(steel, 0, 0.065, -l * 0.35, 0.105, 0.04, l)
    b(tip, 0, 0.02, 0.127 * l, 0.115, 0.034, 0.04)
    b(black, 0, 0.095, 0.02, 0.052, 0.025, 0.048)
    b(black, 0, 0.097, -l * 0.76, 0.016, 0.032, 0.022)
    if (i) {
      b(black, 0, -0.095, -0.14, 0.084, 0.23, 0.105).rotation.x = 0.14
      b(i === 2 ? 0x8d4520 : black, 0, -0.014, -l, 0.124, 0.12, l * 0.52)
      b(dark, 0, -0.033, 0.18, 0.088, 0.13, 0.26)
      for (let j = 0; j < 6; j++)
        b(steel, 0, 0.05, -l * 0.77 - j * 0.029, 0.13, 0.045, 0.012)
      if (i === 3) {
        b(black, 0, 0.14, -0.08, 0.095, 0.095, 0.28, cylinder).rotation.x =
          Math.PI / 2
        b(0x489594, 0, 0.14, 0.064, 0.079, 0.079, 0.015, cylinder).rotation.x =
          Math.PI / 2
      }
      if (i >= 7)
        for (let j of [-1, 1]) {
          b(tip, j * 0.082, 0.01, -0.29, 0.032, 0.08, 0.31)
          b(black, j * 0.085, 0.01, -0.43, 0.06, 0.12, 0.14)
        }
    }
    b(
      black,
      0,
      0.01,
      -l * (i ? 1.34 : 0.9),
      0.069,
      0.069,
      i ? 0.28 : 0.075,
      cylinder,
    ).rotation.x = Math.PI / 2
  }
  b(0x252733, 0, -0.13, 0.05, 0.126, 0.127, 0.16)
  b(orange, 0, -0.17, 0.23, 0.14, 0.145, 0.28).rotation.x = 0.21
  if (i && i < 4) {
    b(black, -0.035, -0.076, -0.32, 0.14, 0.12, 0.14)
    b(orange, -0.14, -0.145, -0.23, 0.14, 0.14, 0.26).rotation.y = -0.72
  }
  return g
}
// Common segmented suit, local offsets measured from the floor.
export const bones = [
  ['chest', 0, 1.345, 0.55, 0.55, 0.34, -1],
  ['hips', 0, 0.952, 0.48, 0.22, 0.32, 0, 0, 1.065],
  ['head', 0, 1.847, 0.445, 0.43, 0.43, 0, 0, 1.625],
  ...[-1, 1].flatMap((s, i) => [
    ['arm', s * 0.392, 1.415, 0.21, 0.36, 0.3, 0, s * 0.32, 1.56],
    ['hand', s * 0.397, 1.025, 0.21, 0.395, 0.27, 3 + i * 4, s * 0.397, 1.23],
    ['leg', s * 0.143, 0.645, 0.249, 0.38, 0.31, 1, s * 0.143, 0.842],
    ['foot', s * 0.143, 0.216, 0.245, 0.45, 0.32, 5 + i * 4, s * 0.143, 0.45],
  ]),
]
export function suit(n, c = orange) {
  let g = group(),
    b = (...a) => box(g, ...a),
    [key, , , w, h, d] = bones[n]
  b(key === 'hips' ? dark : c, 0, 0, 0, w, h, d)
  if (key === 'head') {
    b(black, 0, 0, 0.184, 0.467, 0.254, 0.128)
    b(0x26394c, 0, 0.019, 0.25, 0.389, 0.136, 0.014)
    b(0x64859e, -0.064, 0.063, 0.259, 0.235, 0.024, 0.008)
    b(0xb3d6db, -0.143, 0.064, 0.266, 0.053, 0.018, 0.007)
    b(c, 0, 0.16, 0.055, 0.49, 0.13, 0.457)
    b(black, 0, 0.112, 0.27, 0.49, 0.035, 0.064)
    b(dark, 0, -0.16, 0.215, 0.247, 0.1, 0.099)
    for (let s of [-1, 1]) {
      b(dark, s * 0.236, -0.022, 0, 0.061, 0.205, 0.184)
      b(black, s * 0.073, -0.16, 0.268, 0.026, 0.062, 0.013)
    }
  } else if (key === 'chest') {
    b(dark, 0, 0.008, 0.012, 0.579, 0.448, 0.393)
    b(black, 0, 0.23, 0, 0.392, 0.111, 0.368)
    for (let s of [-1, 1]) {
      b(black, s * 0.196, 0.164, 0.098, 0.086, 0.21, 0.275)
      b(steel, s * 0.195, 0.116, 0.24, 0.064, 0.048, 0.019)
    }
    b(0x374151, 0, 0.047, 0.215, 0.325, 0.126, 0.04)
    for (let j = -1; j < 2; j++) {
      b(black, j * 0.151, -0.114, 0.224, 0.133, 0.16, 0.084)
      b(dark, j * 0.151, -0.076, 0.269, 0.126, 0.056, 0.018)
    }
    for (let j = -1; j <= 1; j++)
      b(white, 0.057 * j, 0.052, 0.238, 0.028, 0.062, 0.012).rotation.z = -0.29
  } else if (key === 'arm') {
    b(black, 0, 0.119, 0, 0.25, 0.15, 0.324)
    b(white, 0, -0.044, 0, 0.218, 0.049, 0.305)
  } else if (key === 'hand') {
    b(black, 0, -0.13, 0.012, 0.24, 0.19, 0.292)
    b(steel, 0, -0.047, 0.02, 0.247, 0.042, 0.283)
  } else if (key === 'leg') {
    b(dark, 0, 0.04, 0, 0.26, 0.082, 0.326)
    b(black, 0, -0.165, 0.143, 0.195, 0.155, 0.078)
  } else if (key === 'foot') {
    b(black, 0, -0.135, 0.048, 0.264, 0.203, 0.442)
    b(steel, 0, -0.02, 0, 0.261, 0.048, 0.345)
  } else {
    b(black, 0, 0.034, 0, 0.512, 0.093, 0.364)
    b(steel, 0, 0.04, 0.19, 0.135, 0.076, 0.034)
  }
  return g
}

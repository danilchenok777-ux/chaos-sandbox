import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { map } from './world.js'
import { game } from './game.js'
import { physics } from './physics.js'
const canvas = document.querySelector('canvas'),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.autoClear = false
const s = {
  scene: new T.Scene(),
  renderer,
  canvas,
  players: [],
  history: [],
  blasts: [],
  release() {},
  fx: { clear() {} },
}
async function launch() {
  await R.init()
  physics(s)
  Object.assign(s, map(s.scene, s.solid))
  if (TEST) window.s = s
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight)
    s.cam.aspect = innerWidth / innerHeight
    s.cam.position.x = 0.9 - s.cam.aspect * 0.52
    s.cam.updateProjectionMatrix()
    if (s.resize) s.resize()
  }
  addEventListener('resize', resize)
  resize()
  s.menu = () => {
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, innerWidth, innerHeight)
    renderer.clear()
    renderer.render(s.scene, s.cam)
  }
  s.menu()
  game(s)
}
launch().catch((e) => {
  console.error(e)
  document.getElementById('solo').textContent = 'Ошибка запуска • ' + e.message
})

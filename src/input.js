export const names = {
  forward: 'Вперёд',
  back: 'Назад',
  left: 'Влево',
  right: 'Вправо',
  up: 'Смотреть вверх',
  down: 'Смотреть вниз',
  yawL: 'Обзор влево',
  yawR: 'Обзор вправо',
  jump: 'Прыжок',
  run: 'Бег',
  duck: 'Присесть',
  fire: 'Атака',
  aim: 'Прицел / отмена',
  use: 'Поднять / отпустить',
  reload: 'Перезарядка / поворот',
  prev: 'Предыдущий слот',
  next: 'Следующий слот',
  menu: 'Каталог',
  fix: 'Фиксация',
  copy: 'Копировать',
  link: 'Соединить',
  unlink: 'Разъединить',
  del: 'Удалить',
  undo: 'Отменить',
  near: 'Ближе',
  far: 'Дальше',
}
const maps = [
  [
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    '',
    '',
    '',
    '',
    'Space',
    'ShiftLeft',
    'ControlLeft',
    'Mouse0',
    'Mouse2',
    'KeyE',
    'KeyR',
    'BracketLeft',
    'BracketRight',
    'KeyQ',
    'KeyF',
    'KeyC',
    'KeyV',
    'KeyB',
    'KeyX',
    'KeyZ',
    'Minus',
    'Equal',
  ],
  [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyI',
    'KeyK',
    'KeyJ',
    'KeyL',
    'ShiftRight',
    'ControlRight',
    'Period',
    'Enter',
    'KeyP',
    'KeyO',
    'KeyU',
    'KeyN',
    'KeyM',
    'KeyY',
    'KeyH',
    'Digit0',
    'Numpad1',
    'Numpad2',
    'Delete',
    'Backspace',
    'Comma',
    'Slash',
  ],
]
export const defaults = () =>
  maps.map((keys) =>
    Object.fromEntries(Object.keys(names).map((k, i) => [k, keys[i]])),
  )
export function input(s) {
  let held = new Set(),
    tap = new Set(),
    pads = [],
    prev = [{}, {}],
    wheel = 0
  const clear = (s.resetKeys = () => {
    held.clear()
    tap.clear()
    wheel = 0
  })
  const lock = (s.lock = () => {
    try {
      s.canvas.requestPointerLock()?.catch(() => {})
    } catch {}
  })
  function key(k, down, e) {
    if (s.capture && down) {
      e.preventDefault()
      s.capture(k)
      return
    }
    if (!s.running) return
    e.preventDefault()
    if (!down) {
      held.delete(k)
      return
    }
    if (held.has(k) || e.repeat) return
    if (k === 'Escape') {
      s.pause()
      return
    }
    if (k === 'F3') {
      s.cfg.stats = !s.cfg.stats
      return
    }
    held.add(k)
    tap.add(k)
  }
  addEventListener('keydown', (e) => key(e.code, true, e))
  addEventListener('keyup', (e) => key(e.code, false, e))
  s.canvas.onmousedown = (e) => {
    if (document.pointerLockElement !== s.canvas) lock()
    key('Mouse' + e.button, true, e)
  }
  addEventListener('mouseup', (e) => key('Mouse' + e.button, false, e))
  addEventListener('contextmenu', (e) => e.preventDefault())
  addEventListener(
    'wheel',
    (e) => {
      if (s.running) wheel = Math.sign(e.deltaY)
    },
    { passive: true },
  )
  addEventListener('mousemove', (e) => {
    if (
      s.running &&
      (document.pointerLockElement === s.canvas || e.buttons === 2)
    ) {
      let p = s.players[0]
      if (p.menu) return
      let a = s.cfg.sens0 * 0.002 * (p.zoom ? 0.36 : 1)
      p.yaw -= e.movementX * a
      p.pitch = Math.max(-1.5, Math.min(1.5, p.pitch - e.movementY * a))
    }
  })
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && s.running) s.pause()
  })
  addEventListener('blur', () => {
    clear()
    if (s.running) s.pause()
  })
  for (let k of ['gamepadconnected', 'gamepaddisconnected'])
    addEventListener(k, () =>
      s.toast(
        k === 'gamepadconnected' ? 'Геймпад подключён' : 'Геймпад отключён',
      ),
    )
  s.poll = () => {
    pads = Array.from(navigator.getGamepads?.() || []).filter(Boolean)
    if (pads.some((g) => g.buttons[9]?.pressed) && !prev.start) s.pause()
    prev.start = pads.some((g) => g.buttons[9]?.pressed)
  }
  s.read = (p) => {
    let i = p.i,
      g =
        pads.length === 1 && s.players.length === 2
          ? i
            ? pads[0]
            : null
          : pads[i]
    let keys = s.keys[i],
      cur = {},
      press = {},
      pad = {
        jump: 0,
        aim: 6,
        fire: 7,
        run: 10,
        duck: 11,
        use: 2,
        reload: 3,
        prev: 4,
        next: 5,
        menu: 8,
        fix: 1,
        left: 14,
        right: 15,
        forward: 12,
        back: 13,
      }
    for (let k in keys) {
      cur[k] = held.has(keys[k]) || !!g?.buttons[pad[k]]?.pressed
      press[k] = tap.has(keys[k]) || (cur[k] && !prev[i][k])
    }
    prev[i] = cur
    let stick = (j) => {
      let a = g?.axes[j] || 0
      return (Math.sign(a) * Math.max(0, Math.abs(a) - 0.17)) / 0.83
    }
    cur.x = cur.right - cur.left + stick(0)
    cur.z = cur.back - cur.forward + stick(1)
    cur.rx = cur.yawR - cur.yawL + stick(2)
    cur.ry = cur.down - cur.up + stick(3)
    cur.cycle = +press.next - press.prev + (i ? 0 : wheel)
    cur.dist = +cur.far - cur.near
    if (g && !p.menu && (p.grab || p.preview))
      cur.dist += +!!g.buttons[12]?.pressed - !!g.buttons[13]?.pressed
    if (!i)
      for (let j = 1; j <= 9; j++) if (tap.has('Digit' + j)) cur.slot = j - 1
    return [cur, press]
  }
  s.endStep = () => {
    tap.clear()
    wheel = 0
  }
}

import { read, store, save, load } from './save.js'
import { defaults, names } from './input.js'
import { initAudio } from './effects.js'
const $ = (id) => document.getElementById(id)
const icons = {
  play: '<path d="M5 3L21 12L5 21Z" fill="currentColor"/>',
  arrow: '<path d="m9 6 6 6-6 6"/>',
  duo: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21v-2q0-5 7-5t7 5v2M16 5q6 3 0 6m2 4q4 0 4 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-.4 2 3.5-2 2v2l2 2-2 3.5-3-.4-2 1-1 3h-4l-1-3-2-1-3 .4-2-3.5 2-2v-2l-2-2 2-3.5L7 6l2-1Z"/>',
  pad: '<path d="M7 6h10q4 0 5 12-1 4-6-1H8q-5 5-6 1Q3 6 7 6Zm1 4v4m-2-2h4m5 1h.2m2-2h.2"/>',
  full: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  pin: '<path d="M12 22Q-3 5 12 2q15 3 0 20Z"/><circle cx="12" cy="10" r="2.5"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/>',
  vol: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12"/>',
}
const svg = (k) =>
  '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">' +
  icons[k] +
  '</svg>'
const options = [
  'Правила',
  ['god0', 'Бессмертие P1', false],
  ['god1', 'Бессмертие P2', false],
  ['instant', 'Мгновенное возрождение', false],
  ['pvp', 'Урон между игроками', false],
  ['infinite', 'Бесконечные патроны', false],
  ['ai', 'Активность NPC', true],
  ['fly', 'Свободный полёт', false],
  ['gravity', 'Гравитация', 16, 0, 32, 1],
  ['speed', 'Скорость времени', 1, 0, 1.5, 0.05],
  ['power', 'Сила взрыва', 1, 0.1, 3, 0.1],
  ['npcs', 'Лимит NPC', 14, 6, 30, 1],
  ['limit', 'Лимит предметов', 100, 15, 300, 5],
  'Повреждения',
  ['sever', 'Отделение частей тела', true],
  ['strong', 'Отделение при попаданиях', true],
  ['strength', 'Прочность частей тела', 1, 0.25, 4, 0.25],
  ['life', 'Срок жизни частей, с (0 — без лимита)', 90, 0, 300, 5],
  ['blood', 'Кровь', 2, ['Выкл.', 'Мало', 'Средне', 'Много']],
  ['fade', 'Время следов, с', 55, 2, 180, 1],
  ['decals', 'Лимит следов', 180, 10, 500, 10],
  'Экран и звук',
  ['split', 'Разделение экрана', 0, ['Слева и справа', 'Сверху и снизу']],
  ['sens0', 'Чувствительность P1', 1, 0.2, 3, 0.1],
  ['sens1', 'Чувствительность P2', 1, 0.2, 3, 0.1],
  ['shake', 'Тряска и отдача камеры', true],
  ['shadows', 'Тени', 1, ['Выкл.', 'Обычные', 'Чёткие']],
  ['stats', 'Статистика · F3', false],
  ['muted', 'Отключить звук', false],
  ['volume', 'Громкость', 55, 0, 100, 1],
]
export function ui(s) {
  let modal = $('modal'),
    content = $('content'),
    home = $('home'),
    timer,
    page,
    old = read('settings') || {}
  s.keys = read('keys') || defaults()
  s.cfg = {}
  for (let row of options)
    if (Array.isArray(row)) {
      let [k, , v] = row
      s.cfg[k] = typeof old[k] === typeof v ? old[k] : v
    }
  s.toast = (t) => {
    clearTimeout(timer)
    $('toast').textContent = t
    $('toast').hidden = false
    timer = setTimeout(() => ($('toast').hidden = true), 2300)
  }
  function update() {
    let c = s.cfg
    s.renderer.shadowMap.enabled = !!c.shadows
    let shadow = s.sun.shadow,
      res = c.shadows === 2 ? 4096 : 2048
    if (shadow.mapSize.x !== res) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.set(res, res)
    }
    s.w.gravity.y = -c.gravity
    $('mute').innerHTML = svg(c.muted ? 'mute' : 'vol')
    $('hud').className = c.split ? 'horizontal' : ''
    if (!c.blood) s.fx.clear(true)
    for (let e of s.all.values())
      if (e.npc)
        for (let m of e.m.children) if (m.userData.blood) m.visible = !!c.blood
    while (s.fx.marks.length > c.decals) {
      let m = s.fx.marks.pop()
      m.removeFromParent()
      m.material.dispose()
    }
    if (!s.players.length) s.menu()
  }
  function open(title, k) {
    page = k
    modal.hidden = false
    s.capture = null
    content.replaceChildren()
    modal.querySelector('article').scrollTop = 0
    modal.querySelector('h2').textContent = title
  }
  function settings() {
    open('Настройки', 'settings')
    for (let row of options) {
      if (typeof row === 'string') {
        content.insertAdjacentHTML('beforeend', '<h3>' + row + '</h3>')
        continue
      }
      let [k, label, v, min, max, step] = row,
        l = document.createElement('label')
      l.innerHTML = '<span>' + label + '</span>'
      let el = document.createElement(Array.isArray(min) ? 'select' : 'input')
      if (typeof v === 'boolean') {
        el.type = 'checkbox'
        el.checked = s.cfg[k]
      } else if (Array.isArray(min)) {
        min.forEach((text, i) => el.add(new Option(text, i)))
        el.value = s.cfg[k]
      } else {
        l.style.display = 'grid'
        l.style.gridTemplateColumns = '1fr auto auto'
        Object.assign(el, { type: 'range', min, max, step, value: s.cfg[k] })
      }
      l.append(el)
      if (step) {
        let o = document.createElement('output')
        o.textContent = s.cfg[k]
        l.append(o)
      }
      el.oninput = () => {
        s.cfg[k] = el.type === 'checkbox' ? el.checked : +el.value
        if (step) l.lastChild.textContent = el.value
        store('settings', s.cfg)
        update()
      }
      content.append(l)
    }
  }
  function help() {
    open('Управление', 'help')
    content.innerHTML =
      '<p>P1 использует мышь и клавиши 1–9. Колесо меняет слот или расстояние до предмета. В каталоге используйте клавиши движения и атаку. Повторное нажатие клавиши каталога закрывает его.</p><p>Один геймпад управляет P2 в игре вдвоём. Два геймпада назначаются по порядку. Стики — движение и обзор, RT / LT — огонь и прицел, A — прыжок, X — захват, Y — перезарядка, B — фиксация, LB / RB — слоты, View — каталог, крестовина — выбор, Start — пауза.</p><p>Нажмите на клавишу в таблице для замены. Esc отменяет ввод.</p><div class="line"><span>Действие</span><button disabled>P1</button><button disabled>P2</button></div>'
    for (let k in names) {
      let l = document.createElement('div')
      l.className = 'line'
      l.innerHTML = '<span>' + names[k] + '</span>'
      s.keys.forEach((m, i) => {
        let b = document.createElement('button')
        const refresh = () => (b.textContent = m[k]?.replace(/^Key/, '') || '—')
        refresh()
        b.onclick = () => {
          if (s.capture) s.capture('Escape')
          b.textContent = '…'
          s.capture = (key) => {
            if (key !== 'Escape') {
              m[k] = key
              store('keys', s.keys)
            }
            refresh()
            s.capture = null
          }
        }
        l.append(b)
      })
      content.append(l)
    }
    let reset = document.createElement('button')
    reset.textContent = 'Сбросить клавиши'
    reset.onclick = () => {
      s.keys = defaults()
      store('keys', s.keys)
      help()
    }
    content.append(reset)
  }
  function resume() {
    s.resetKeys()
    modal.hidden = home.hidden = true
    s.hero.visible = false
    s.running = true
    initAudio()
    s.lock()
  }
  function start(n) {
    s.start(n)
    resume()
  }
  function pause() {
    s.running = false
    s.resetKeys()
    document.exitPointerLock?.()
    open('Пауза', 'pause')
    let grid = document.createElement('div')
    grid.className = 'grid'
    content.append(grid)
    for (let [t, f] of [
      ['Продолжить', resume],
      ['Настройки', settings],
      ['Управление', help],
      ['Перезапустить карту', () => start(s.players.length)],
      [
        'Сохранить сцену',
        () =>
          s.toast(
            store('scene', save(s))
              ? 'Сцена сохранена'
              : 'Не удалось сохранить',
          ),
      ],
      [
        'Загрузить сцену',
        () => {
          load(s, read('scene'))
          s.toast('Сцена загружена')
        },
      ],
      [
        'Экспорт JSON',
        () => {
          let a = document.createElement('a')
          a.download = 'chaos-07.json'
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify(save(s))], { type: 'application/json' }),
          )
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 2000)
        },
      ],
      ['Импорт JSON', () => $('import').click()],
      ['Очистить предметы', () => s.props().forEach(s.remove)],
      ['Очистить кровь', () => s.fx.clear(true)],
      ['Удалить NPC', () => [...s.npcs].forEach(s.remove)],
      ['Очистить сцену', s.clear],
      [
        'В главное меню',
        () => {
          s.start(0)
          s.hero.visible = true
          home.hidden = false
          modal.hidden = true
          s.menu()
        },
      ],
    ]) {
      let b = document.createElement('button')
      b.textContent = t
      if (t === 'Продолжить') b.className = 'primary'
      b.onclick = () => {
        try {
          f()
          if (/^(Очистить|Удалить)/.test(t)) s.toast('Готово')
        } catch (e) {
          s.toast(e.message)
        }
      }
      grid.append(b)
    }
  }
  $('import').onchange = async (e) => {
    let file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    try {
      if (file.size > 500000) throw Error()
      load(s, JSON.parse(await file.text()))
      s.toast('Сцена загружена')
    } catch {
      s.toast('Файл повреждён или не поддерживается')
    }
  }
  s.pause = pause
  $('back').onclick = () => {
    if (s.capture) s.capture('Escape')
    if (page === 'pause') resume()
    else if (s.players.length) pause()
    else modal.hidden = true
  }
  addEventListener('keydown', (e) => {
    if (!e.defaultPrevented && e.code === 'Escape' && !modal.hidden)
      $('back').click()
  })
  addEventListener('mousedown', (e) => {
    if (s.capture && e.target !== $('back')) {
      s.capture('Mouse' + e.button)
      e.preventDefault()
    }
  })
  $('solo').innerHTML = svg('play') + 'Играть одному' + svg('arrow')
  $('duo').innerHTML = svg('duo') + 'Играть вдвоём' + svg('arrow')
  $('setup').innerHTML = svg('gear') + 'Настройки'
  $('help').innerHTML = svg('pad') + 'Управление'
  $('mapicon').innerHTML = svg('pin')
  $('solo').disabled = $('duo').disabled = false
  $('solo').onclick = () => start(1)
  $('duo').onclick = () => start(2)
  $('setup').onclick = settings
  $('help').onclick = help
  $('mute').onclick = () => {
    s.cfg.muted = !s.cfg.muted
    store('settings', s.cfg)
    update()
  }
  $('full').innerHTML = svg('full')
  $('full').onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement
          .requestFullscreen()
          .catch(() => s.toast('Полноэкранный режим недоступен'))
  update()
}

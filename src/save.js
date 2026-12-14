import { V, Q } from './art.js'
import { types, bots, pos, rot } from './physics.js'
export function store(key, value) {
  try {
    localStorage.setItem('chaos1.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function read(key) {
  try {
    return JSON.parse(localStorage.getItem('chaos1.' + key))
  } catch {
    return null
  }
}
export function save(s) {
  const objects = s.props().filter((e) => e.k !== 'grenade')
  return {
    version: 1,
    objects: objects.map((e) => [
      e.k,
      pos(e).toArray(),
      rot(e).toArray(),
      e.b.isFixed(),
    ]),
    bots: [...s.npcs].map((n) => [n.k, n.p.toArray(), n.q.toArray()]),
    links: s.links
      .filter((j) => objects.includes(j.a) && objects.includes(j.b))
      .map((j) => [objects.indexOf(j.a), objects.indexOf(j.b)]),
  }
}
export function load(s, data) {
  function check(cond) {
    if (!cond) throw Error('Файл повреждён или не поддерживается')
  }
  function array(a, n) {
    check(Array.isArray(a) && a.length <= n)
  }
  function validate(list, dict, len) {
    for (let row of list) {
      array(row, len)
      check(row.length === len)
      let [k, p, q, f] = row
      check(typeof k === 'string' && Object.hasOwn(dict, k) && k !== 'grenade')
      array(p, 3)
      array(q, 4)
      check(
        p.length === 3 &&
          q.length === 4 &&
          p.every((x) => Number.isFinite(x) && Math.abs(x) <= 120) &&
          q.every(Number.isFinite) &&
          Math.abs(Math.hypot(...q) - 1) < 0.001 &&
          (len === 3 || typeof f === 'boolean'),
      )
    }
  }
  check(data?.version === 1)
  let { objects, bots: people, links } = data
  array(objects, 300)
  array(people, 30)
  array(links, 60)
  validate(objects, types, 4)
  validate(people, bots, 3)
  for (let pair of links) {
    array(pair, 2)
    check(
      pair.length === 2 &&
        pair[0] !== pair[1] &&
        pair.every((i) => Number.isInteger(i) && i >= 0 && i < objects.length),
    )
  }
  s.players.forEach((p) => s.cancel(p))
  s.clear()
  let make = ([k, p, q, f]) =>
    s.create(k, V().fromArray(p), Q().fromArray(q).normalize(), f)
  let entities = objects.map(make)
  people.forEach(make)
  for (let [a, b] of links) s.link(entities[a], entities[b])
  s.w.step()
}

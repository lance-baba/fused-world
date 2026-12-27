import { seaRun } from './first-sea.js'
import { havenRun } from './first-haven.js'
import { arkRun, act } from './first-ark.js'
import { gridRun } from './first-grid.js'
import { ironRun } from './first-iron.js'
import { windRun } from './first-wind.js'
import { moveRun } from './first-homes.js'
import { surgeRun } from './second-flood.js'
// A fast geometry regression for ten worlds. Count the actual colour and
// shadow submissions together. This measures neither frame time nor VRAM.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CREST, CLEAR } from '../src/landing/tide.js'
import { flight, TOUCHDOWN } from '../src/landing/flight.js'
import { valeRun } from './first-vale.js'
import { trip, complete, approach, wait } from './first-night.js'
import { terrainBuilder, waterBuilder, atmosphere } from '../src/land/art.js'
import { cross } from '../src/view/mesh.js'
const limits = JSON.parse(readFileSync('plan.json')).opening
globalThis.document = { querySelector: () => ({ style: {} }) }
const sky = atmosphere()
const seaOnly = process.argv.includes('--sea-only')
for (const seed of seaOnly ? [42, 53, 84] : [42, 1, 2, 3, 12, 25, 76, 88, 246, 971]) {
  let g = trip(seed, process.argv.includes('--wide'))
  const land = terrainBuilder()(g.map),
    metrics = {}
  const assets = new Map()
  let peak = 0,
    calls = 0
  const dev = {
    set(k, m) {
      if (k === 'wanderer' || k === 'gardener') assert(!assets.has(k), 'rig should only be uploaded once')
      assert.equal(m.v.length % 30, 0, k)
      assets.set(k, m.v.length / 30)
    },
    drop(k) {
      assets.delete(k)
    },
    draw(u, layers, cast) {
      assert(u.every(Number.isFinite))
      const list = [...layers, ...cast].filter((k) => (typeof k === 'string' ? assets.get(k) : k.count))
      const triangles = list.reduce((sum, k) => {
        if (typeof k === 'string') return sum + assets.get(k)
        assert(
          k.first >= 0 &&
            k.first % 3 === 0 &&
            k.count % 3 === 0 &&
            k.first + k.count <= 3 * assets.get(k.key),
        )
        return sum + k.count / 3
      }, 0)
      peak = Math.max(peak, triangles)
      calls = Math.max(calls, list.length)
      assert(peak <= limits.maxTriangles && calls <= limits.maxCalls, JSON.stringify({ seed, peak, calls }))
      return { triangles, calls: list.length }
    },
  }
  for (const [k, v] of Object.entries({
    ...sky,
    ...land.vegetation(0),
    sea: waterBuilder()(g.map, 0),
    terrain: land.ground,
  }))
    dev.set(k, v)
  const draw = flight(
    dev,
    g.site,
    g.map,
    land,
    { n: g.site.n, east: cross(g.site.f, g.site.n), zoom: 1 },
    metrics,
  )
  const frame = (t) => draw(g.p, g.input, Math.min(TOUCHDOWN, t), t, ...limits.size)
  for (const t of [0, 1.5, 2.74, 2.76, 2.8, 3.16, 3.17, 3.95, 4.1, 4.3, 4.8, 5.16, 5.45, 5.73, TOUCHDOWN])
    frame(t)
  const first = metrics.triangles
  const pan = process.argv.includes('--pan')
  // Turn in place without injecting a new game position. Keep all camera
  // samples and all draw calls under the existing two geometry limits.
  function sweep(label, from, w, h, pitch, range) {
    const count = 120
    let sum = 0,
      maximum = 0,
      batches = 0
    for (let j = 0; j < count; j++) {
      draw(g.p, { ...g.input, yaw: (j * Math.PI * 2) / count, pitch, range }, TOUCHDOWN, from + j / 60, w, h)
      sum += metrics.triangles
      maximum = Math.max(maximum, metrics.triangles)
      batches = Math.max(batches, metrics.calls)
    }
    console.log(seed, label, Math.round(sum / count), maximum, batches)
  }
  if (seed === 42 && g.site.groves) {
    for (const key of [
      'gate',
      'departure',
      'flight',
      'arrival',
      'city1',
      'calf',
      'rescue',
      'garden',
      'reunion',
      'city2',
      'city3',
      'city4',
      'return',
    ]) {
      g = seaRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      frame(recorded)
      if (pan) sweep('sea-' + key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
    g = trip(seed, true)
  }
  if (seaOnly) {
    g.upgrade(true, true, true, true, true, true)
    g.seaAt = 0
    wait(g, 72, g.input)
    frame(8)
    if (pan) sweep('shore', 8, 1056, 604, 0.22, 5.2)
    console.log({ seed, first, peak, calls })
    continue
  }
  if (pan) {
    sweep('portrait', 6, ...limits.size, 0.25, 4.65)
    sweep('wide', 9, 1056, 604, 0.25, 4.65)
  }
  complete(g, 'camp')
  approach(g, 'visitor')
  const yaw = g.input.yaw
  for (let i = 0; i < 14; i++) frame(40 + i / 60)
  wait(g, 1, { yaw, use: true })
  for (let j = 0; j < 7; j++) {
    wait(g, 15, { yaw })
    frame(40.25 + (j + 1) * 0.25)
  }
  assert.equal(g.p.night.flower, 'blue')
  if (pan) sweep('overhead', 45, 1056, 604, 0.93, 8)
  const tide = g.p.night.tide
  wait(g, CREST - tide.age)
  assert.equal(tide.level, tide.peak)
  frame(120)
  assert(assets.has('surge'))
  if (pan) sweep('crest', 122, 1056, 604, 0.68, 7)
  wait(g, CLEAR - tide.age)
  frame(163)
  if (seed === 42 && g.site.groves) {
    for (const key of ['preview', 'village', 'caravan', 'delivery', 'lodge', 'mill']) {
      g = valeRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep(key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  }
  if (seed === 42 && g.site.groves) {
    for (const key of [
      'warning',
      'floats',
      'signal',
      'meal',
      'rope',
      'hold',
      'all',
      'ready',
      'overtop',
      'after',
      'retreat',
    ]) {
      g = surgeRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep(key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  }
  if (seed === 42 && g.site.groves) {
    for (const key of [
      'pack',
      'walk',
      'rescue',
      'rafts',
      'refuge',
      'build',
      'home',
      'timber',
      'cloth',
      'loom',
    ]) {
      g = moveRun(key)
      g.upgrade(true, true, true, true, true, true)
      g.seaAt = g.p.tick
      wait(g, 1, g.input)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep(key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  }
  if (seed === 42 && g.site.groves) {
    for (const key of [
      'saw',
      'loom',
      'carry',
      'hand',
      'launch',
      'water',
      'stream',
      'stone',
      'sprout',
      'gold',
      'harvest',
      'barn',
      'grind',
      'mill',
      'fold',
      'meal',
      'full',
    ]) {
      g = windRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep('wind-' + key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  }
  if (seed === 42 && g.site.groves)
    for (const key of [
      'trail',
      'vein',
      'flame',
      'choice',
      'empty',
      'tree',
      'gear',
      'wheel',
      'mill',
      'stock',
    ]) {
      g = ironRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep('iron-' + key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  if (seed === 42 && g.site.groves)
    for (const key of [
      'rotor',
      'wire',
      'generator',
      'line',
      'cell',
      'switch',
      'tower',
      'basket',
      'cloth',
      'watch',
      'ridge',
      'calm',
      'dark',
      'return',
      'shore',
      'wet',
      'fixed',
      'win',
      'order',
      'parcel',
      'duty',
      'relay',
    ]) {
      g = gridRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep('grid-' + key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  if (seed === 42 && g.site.groves)
    for (const key of [
      'chart',
      'pod',
      'seed',
      'drive',
      'frame',
      'weld',
      'ready',
      'alarm',
      'rescue',
      'adrift',
      'surge',
      'fast',
      'window',
      'fire',
      'orbit',
      'safe',
      'lost',
    ]) {
      g = arkRun(key)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep('ark-' + key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
      if (key === 'adrift' || key === 'drive' || key === 'seed') {
        const neutral = g.input
        for (let visit = 0; visit < (key === 'drive' ? 2 : 1); visit++) {
          wait(g, 1, { ...neutral, use: true })
          assert(g.p.night.work)
          while (g.p.night.work) {
            frame(TOUCHDOWN + g.p.tick / 60)
            wait(g, 4, neutral)
          }
        }
      }
      if (key === 'fast' || key === 'window') {
        act(g, 'ignite')
        for (let i = 0; i < 250; i++) {
          wait(g, 3, g.input)
          frame(TOUCHDOWN + g.p.tick / 60)
        }
      }
    }
  if (seed === 42 && g.site.groves) {
    for (const key of ['chart', 'plot', 'rain', 'post', 'forge', 'ready', 'flag', 'storm', 'window']) {
      g = havenRun(key)
      g.seaAt = g.p.tick
      wait(g, 1, g.input)
      const recorded = g.p.tick / 60 + TOUCHDOWN
      for (let j = 0; j < 15; j++) frame(recorded + j / 60)
      if (pan) sweep('haven-' + key, recorded + 0.5, 1056, 604, g.input.pitch, g.input.range)
    }
  }
  console.log({ seed, first, peak, calls })
}

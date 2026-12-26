import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session.js'
import { simulate } from '../studio/simulate.js'

export async function checkPilot(page, gpu, path, tap, wait, shot, js) {
  const profile = gpu === 'WebGPU' ? 'scout' : 'keeper'
  const homes = await js('tp.state().homes')
  await tap('movie')
  await shot('cast')
  await tap(profile)
  await wait('!document.querySelector("#pilotBar").hidden||document.querySelector("#watchError")')
  assert.equal(await js('document.querySelector("#watchError")?.textContent'), undefined)
  await tap('pace')
  await wait('document.querySelector("#pace").textContent==="2×"')
  const download = page.waitForEvent('download')
  await tap('storeRun')
  const file = path + '/' + gpu + '-rookie.take.json'
  await (await download).saveAs(file)
  const take = JSON.parse(fs.readFileSync(file))
  const { decisions, variation, width, height } = take.pilot
  assert.equal(take.pilot.profile, profile)
  Session.read(take)
  const replayed = await simulate({ seed: take.seed, profile, variation, width, height })
  assert.deepEqual(take.actions, replayed.actions)
  assert.deepEqual(
    take.pilot.decisions.map((d) => d.reply),
    replayed.pilot.decisions.map((d) => d.reply),
  )
  const seek = async (tick) => {
    await page.locator('#seek').evaluate((el, t) => {
      el.value = t
      el.dispatchEvent(new Event('input'))
    }, tick)
    await wait('tp.state().tick===' + tick)
  }
  const plot = decisions.find((d) => d.selected >= 0)
  await seek(plot.tick + 8)
  await wait('document.querySelector("#line").textContent.includes("木材")')
  await shot('try')
  await tap('thoughts')
  await wait('document.querySelector("#line").hidden')
  await tap('thoughts')
  const follow = decisions.find((x) => x.follow >= 0)
  if (follow) {
    await seek(follow.tick + 18)
    await shot('trail')
  }
  await seek(take.end)
  await tap('play')
  await wait('tp.state().tick<120')
  await tap('leave')
  await wait('document.querySelector("#scrub").hidden')
  assert.deepEqual(await js('tp.state().homes'), homes)
  await tap('movie')
  await page.locator('#file').setInputFiles(file)
  await wait('!document.querySelector("#pilotBar").hidden')
  await seek(plot.tick + 9)
  await tap('leave')
  await wait('document.querySelector("#scrub").hidden')
  assert.deepEqual(await js('tp.state().homes'), homes)
  console.log('OK', gpu, 'local player, Node comparison, camera, preview, replay, return')
}

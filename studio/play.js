// Desktop source of takes. No network service or API key.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { simulate } from './simulate.js'
import { Session } from '../src/core/session.js'
import { RATE } from '../src/core/basin.js'

const [op, file, ...args] = process.argv.slice(2)
const get = (key, d) => {
  const i = args.indexOf('--' + key)
  return i < 0 ? d : Number(args[i + 1])
}
async function main() {
  if (op === 'audit') {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    Session.read(raw)
    if (!raw.pilot) throw Error('请指定 AI 试玩录制包')
    const { profile, variation, width, height } = raw.pilot
    const replay = await simulate({
      profile,
      variation,
      width,
      height,
      seed: raw.seed,
      version: raw.version,
      end: raw.end,
    })
    assert.deepEqual(raw, JSON.parse(JSON.stringify(replay)), '同一环境复算不一致，请核对版本和原始文件')
    console.log('世界、全部观察、操作和镜头复算一致')
    return
  }
  if (!['scout', 'keeper', 'both'].includes(op) || !file)
    throw Error('node studio/play.js scout | keeper | both 新目录 [--seed 42 --variation 17] 或 audit 录制包')
  for (let i = 0; i < args.length; i += 2) {
    if (
      !['--seed', '--variation', '--width', '--height', '--seconds'].includes(args[i]) ||
      !Number.isInteger(Number(args[i + 1]))
    )
      throw Error('检查参数名称与整数取值')
  }
  const opts = {
    seed: get('seed', 42),
    variation: get('variation', 17),
    width: get('width', 960),
    height: get('height', 540),
    end: get('seconds', 190) * RATE,
  }
  if (fs.existsSync(file)) throw Error('请使用新目录，以免覆盖旧片')
  for (const profile of op === 'both' ? ['scout', 'keeper'] : [op]) {
    const take = await simulate({ ...opts, profile })
    Session.read(take)
    fs.mkdirSync(file, { recursive: true })
    const dest = join(file, profile + '.take.json')
    fs.writeFileSync(dest, JSON.stringify(take), { flag: 'wx' })
    console.log(
      dest,
      take.pilot.decisions.length,
      '次观察',
      take.actions.length,
      '次确认',
      take.events.filter((e) => e.type === 'flood').length,
      '次房屋进水',
    )
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})

// Spatial contract: map coordinates are metres on the north cube face.
// Logical positions are integer centimetres. The renderer alone curves the map.
export const LEGACY = 'river-1',
  FAMILY = 'river-2',
  VERSION = 'river-3',
  RATE = 10,
  CYCLE = 2400
export const depot = [2, 0],
  pier = [-6, 0]
export const plots = [
  [-4, 6],
  [3, 6],
  [10, 5],
  [-5, -5],
  [2, -6],
  [10, -5],
  [-5, 12],
  [4, 12],
  [12, 11],
  [12, -12],
  [3, -12],
]
export const names =
  '阿禾 青棠 岚生 小榆 鹿鸣 岩松 麦穗 澄月 叶秋 远川 白梨 西岭 苏木 冬青 朝露 南星 桔梗 竹溪 糯米 砚山 枝枝 木棉 小满 松果'.split(
    ' ',
  )
export const woods = Array.from({ length: 12 }, (_, i) => [15 + (i % 3) * 1.55, Math.floor(i / 3) * 2 - 3])
export const river = (z) => -10 + 2.2 * Math.sin(z * 0.19 + 0.3)
export const risk = (id) => plots[id][0] < 0
export const cost = (id) => (risk(id) ? 3 : plots[id][0] > 8 ? 6 : 4)
export const place = (id) =>
  ['浅滩', '风草地', '高坡'][cost(id) === 3 ? 0 : cost(id) === 4 ? 1 : 2] + (id + 1)
export const wet = (s) => s.level >= 4
export const raining = (s) => s.tick % CYCLE >= 700 && s.tick % CYCLE < 1300

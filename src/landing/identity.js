// Visual families are separate from terrain, loot and play rules. Select once
// per landing, also when replaying an old recording with the same planet id.
const sun = {
  name: '日葵岸',
  hat: 'brim',
  roof: 'copper',
  petal: 'open',
  skin: 0xe29a70,
  hair: 0x55252c,
  eye: 0xe79332,
  tunic: 0xffde9b,
  mantle: 0x1b6b61,
  band: 0xcf572b,
  apron: 0xffedc5,
  reed: 0xe5ad51,
  stone: 0xe7bd85,
  flowers: [0xff6846, 0xffcb3e, 0xfff6df, 0x89a2ff, 0xffedcc],
}
const rain = {
  name: '雨铃岸',
  hat: 'peak',
  roof: 'bell',
  petal: 'pendant',
  skin: 0xb47051,
  hair: 0x201c38,
  eye: 0x56d9c8,
  tunic: 0x75afb3,
  mantle: 0x45396f,
  band: 0x48dcca,
  apron: 0x738bba,
  reed: 0x355777,
  stone: 0x9baaba,
  flowers: [0x62e6d9, 0x8aa6ff, 0xe7ccff, 0xd378da, 0xfff5c8],
}
export function identity(seed = 42) {
  return seed & 1 ? rain : sun
}

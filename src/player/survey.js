// Small deterministic contract probe, not the P5 personality model.
// Uses the exact same local observations and commands available to a human.
export function surveyor() {
  return ({ here, adjacent, wood, gauge }) => {
    if (!gauge && !here.wet) {
      if (wood) return { type: 'mark' }
      if (here.timber) return { type: 'take' }
    }
    const edge = adjacent.findIndex((p) => !p.wet && (gauge ? p.height > here.height : p.timber))
    return edge < 0 ? null : { type: 'hop', edge }
  }
}

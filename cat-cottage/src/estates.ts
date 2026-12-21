// One entry per available form. Never combine incompatible habitats.
export type Resident = { key: string; family: string; habitat: string };
export function allocate(roster: readonly Resident[]) {
  const families = new Map<string, Resident[]>(),
    keys = new Set<string>();
  for (const animal of roster) {
    if (keys.has(animal.key)) throw new Error("重复居民 " + animal.key);
    keys.add(animal.key);
    const id = animal.habitat + "/" + animal.family;
    const group = families.get(id) ?? [];
    group.push(animal);
    families.set(id, group);
  }
  const homes = new Map<string, Resident[]>();
  for (const [id, group] of families) {
    const lot = group.length >= 3 ? id : group[0].habitat + "/shared";
    homes.set(lot, [...(homes.get(lot) ?? []), ...group]);
  }
  return Array.from(homes, ([id, residents]) => ({
    id,
    residents,
    shared: id.endsWith("/shared"),
  }));
}

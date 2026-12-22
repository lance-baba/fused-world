import { validNotes } from "./catos.ts";
import { validBook } from "./bloom.ts";
import { stamps } from "./journal.ts";
import { touches } from "./acting.ts";
import { fresh, titles, type State } from "./game.ts";

export const fileLimit = 32 * 1024 * 1024;
const isText = (v: unknown) => typeof v === "string" && v.length <= 200;
const isPhoto = (v: string) =>
  typeof v === "string" &&
  v.length <= 6 * 1024 * 1024 &&
  /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(v);
const triplet = (a: unknown, valid: (v: any) => boolean) =>
  Array.isArray(a) && a.length === 3 && a.every(valid);
function pictures(o: Record<string, string>, key: RegExp) {
  return (
    o &&
    typeof o === "object" &&
    !Array.isArray(o) &&
    Object.entries(o).every(([k, v]) => key.test(k) && isPhoto(v))
  );
}
// v0.1 shares the v1 storage key but has no expression collection.
export function readState(raw: unknown): State {
  const bad = () => {
    throw new Error("存档格式不正确，当前进度已保留。");
  };
  if (!raw || typeof raw !== "object") return bad();
  const s = raw as State;
  if (
    s.daydreams !== undefined &&
    (!Number.isInteger(s.daydreams) || s.daydreams < 0 || s.daydreams > 15)
  )
    return bad();
  if (s.quirks !== undefined && !validNotes(s.quirks)) return bad();
  if (
    s.bloom !== undefined &&
    (!validBook(s.bloom) || !pictures(s.bloom.photos, /^[0-4]$/))
  )
    return bad();
  if (
    s.work !== undefined &&
    (!Array.isArray(s.work) ||
      s.work.length > 4 ||
      new Set(s.work).size !== s.work.length ||
      s.work.some((i) => !Number.isInteger(i) || i < 0 || i >= 4))
  )
    return bad();
  if (
    s.dayTime !== undefined &&
    (!Number.isFinite(s.dayTime) || s.dayTime < 0 || s.dayTime >= 1800000)
  )
    return bad();
  if (
    s.bonds !== undefined &&
    (!Array.isArray(s.bonds) ||
      s.bonds.length !== 5 ||
      s.bonds.some((n) => !Number.isInteger(n) || n < 0 || n > 99))
  )
    return bad();
  if (
    s.valleySeed !== undefined &&
    (!Number.isSafeInteger(s.valleySeed) ||
      s.valleySeed < 0 ||
      s.valleySeed > 2147483647)
  )
    return bad();
  const records = s.stamps === undefined ? [] : s.stamps;
  if (
    !Array.isArray(records) ||
    records.length > stamps.length ||
    records.some((v) => !Number.isInteger(v) || !stamps[v]) ||
    new Set(records).size !== records.length
  )
    return bad();
  if (
    s.memories !== undefined &&
    (!pictures(s.memories, /^(?:[0-9]|1[01])$/) ||
      Object.keys(s.memories).some((k) => !records.includes(+k)))
  )
    return bad();
  if (
    s.quilt !== undefined &&
    (!Number.isInteger(s.quilt) ||
      s.quilt < 0 ||
      s.quilt > 3 ||
      s.quilt * 3 > records.length)
  )
    return bad();
  if (
    s.lanterns !== undefined &&
    (typeof s.lanterns !== "boolean" ||
      (s.lanterns && records.length !== stamps.length))
  )
    return bad();
  const breed = (n: number) => Number.isInteger(n) && n >= 0 && n < 5;
  if (s.breeds !== undefined && !triplet(s.breeds, breed)) return bad();
  if (
    s.collected !== undefined &&
    (!Array.isArray(s.collected) ||
      !s.collected.every(breed) ||
      new Set(s.collected).size !== s.collected.length)
  )
    return bad();
  if (
    s.version !== 1 ||
    !Number.isInteger(s.selected) ||
    s.selected < 0 ||
    s.selected > 2 ||
    !triplet(s.met, (x) => typeof x === "boolean") ||
    !s.met[0] ||
    !triplet(s.names, (v) => isText(v) && v.length > 0 && v.length <= 6) ||
    !triplet(
      s.likes,
      (v) => Array.isArray(v) && v.length <= 60 && v.every(isText),
    ) ||
    !triplet(s.slept, (v) => typeof v === "boolean") ||
    !Array.isArray(s.found) ||
    !s.found.every((n) => Number.isInteger(n) && n >= 0 && n < titles.length) ||
    new Set(s.found).size !== s.found.length ||
    !Array.isArray(s.notes) ||
    s.notes.length !== titles.length ||
    !s.notes.every(
      (a) => Array.isArray(a) && a.length <= 12 && a.every(isText),
    ) ||
    !Array.isArray(s.diary) ||
    s.diary.length > 3 ||
    !s.diary.every(isText) ||
    !Number.isSafeInteger(s.last) ||
    s.last < 0 ||
    typeof s.sound !== "boolean" ||
    (s.music !== undefined && typeof s.music !== "boolean") ||
    typeof s.calm !== "boolean" ||
    !Number.isInteger(s.fabric) ||
    s.fabric < 0 ||
    s.fabric > Math.floor(s.found.length / 3) ||
    ![
      "",
      "box",
      "lid",
      "water",
      "mirror",
      "sleep",
      "pair",
      "sun",
      "mail",
      "tunnel",
    ].includes(s.decor) ||
    !Array.isArray(s.shots) ||
    s.shots.length > 12 ||
    !s.shots.every(isPhoto) ||
    !pictures(s.photos, /^(?:[0-9]|1[01])$/)
  )
    return bad();
  if (
    s.expressions !== undefined &&
    !triplet(
      s.expressions,
      (v) =>
        Array.isArray(v) &&
        new Set(v).size === v.length &&
        v.every((k) => touches.includes(k)),
    )
  )
    return bad();
  if (
    s.portraits !== undefined &&
    !pictures(s.portraits, /^[012]-(pet|cheek|nose)$/)
  )
    return bad();
  // In v0.1 the page could be hidden mid-invitation, before finish() marked the guest met.
  const defaults = fresh();
  if (s.music === undefined) defaults.music = s.sound;
  if (!s.met[s.selected]) return readState({ ...s, selected: 0 });
  return Object.fromEntries(
    Object.entries(defaults).map(([key, v]) => [
      key,
      s[key as keyof State] ?? v,
    ]),
  ) as State;
}
export function parseBackup(json: string) {
  if (json.length > fileLimit) throw new Error("文件过大");
  return readState(JSON.parse(json));
}

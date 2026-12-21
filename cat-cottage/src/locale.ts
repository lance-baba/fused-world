import { english } from "./english.ts";
export type Language = "zh" | "en";
const preference = "cat-cottage.language";
export function languageOf(query: string, saved: string | null): Language {
  const lang = new URLSearchParams(query).get("lang");
  return lang === "zh" || lang === "en" ? lang : saved === "en" ? "en" : "zh";
}
let stored = null;
try {
  stored = localStorage.getItem(preference);
} catch {
  /* private browsing */
}
export let language = languageOf(
  typeof location === "undefined" ? "" : location.search,
  stored,
);
const phrases = new RegExp(
  Object.keys(english)
    .sort((a, b) => b.length - a.length)
    .join("|"),
  "gu",
);
// Only the three built-in names have localized equivalents. Preserve the
// player-authored portion of a greeting even if it contains a UI word.
export const isDefaultName = (value: string) =>
  ["年糕", "墨点", "栗子"].includes(value);
function displayName(value: string) {
  return isDefaultName(value) ? english[value] : value;
}
export function translate(raw: string, lang: Language = language) {
  if (lang !== "en" || !/[\u4e00-\u9fff]/.test(raw)) return raw;
  const play = /^陪 (.+) 玩$/.exec(raw);
  if (play) return "Play with " + displayName(play[1]);
  const welcome = /^欢迎回来，(.+)在等你$/.exec(raw);
  if (welcome)
    return "Welcome back, " + displayName(welcome[1]) + " is waiting!";
  for (const suffix of [
    "，过来呀",
    "，过来玩吧！",
    "在窗边蹲了好久，最后只洗了半边脸。",
    "把羽毛放回了你的坐垫。",
    "从纸箱里露出了一只耳朵。",
  ]) {
    if (raw.endsWith(suffix))
      return displayName(raw.slice(0, -suffix.length)) + english[suffix];
  }
  return raw
    .replace(phrases, (key) => english[key])
    .replaceAll("　", " ")
    .replaceAll("、", ", ")
    .replaceAll("？", "?")
    .replaceAll("」", "”")
    .replaceAll("）", ")")
    .replace(/(\d+) House$/, "House $1")
    .replace(
      /\b(1) (rounds|days)\b/g,
      (_, n, unit) => n + " " + unit.slice(0, -1),
    )
    .replace(/Day (\d+) days?/g, "Day $1")
    .replace(/(\d+) ×/g, "$1×")
    .replaceAll("  ", " ");
}

// Keep original copy per DOM leaf. Re-rendering never parses player text as
// markup and never replaces buttons, input values or pending event handlers.
const originals = new WeakMap<Node, string>();
function refresh(node: Node) {
  const source = originals.get(node) ?? node.nodeValue;
  if (!source || !/[\u4e00-\u9fff]/.test(source)) return;
  originals.set(node, source);
  const next = translate(source);
  if (next !== node.nodeValue) node.nodeValue = next;
}
function render(root: Element) {
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
  );
  for (let node: Node | null = root; node; node = walker.nextNode()) {
    if (node instanceof Element) {
      for (const key of [
        "aria-label",
        "placeholder",
        "title",
        "alt",
        "download",
      ]) {
        const attribute = node.getAttributeNode(key);
        if (attribute) refresh(attribute);
      }
    } else if (node.parentElement?.getAttribute("translate") !== "no")
      refresh(node);
  }
}
export function writeText(el: Element, raw: string) {
  if (
    el.childNodes.length === 1 &&
    el.firstChild?.nodeType === Node.TEXT_NODE &&
    (originals.get(el.firstChild) ?? el.firstChild.nodeValue) === raw
  )
    return;
  el.textContent = raw;
  if (el.firstChild) refresh(el.firstChild);
}
export function markup(el: Element, html: string) {
  el.innerHTML = html;
  render(el);
}
const signs = new Set<() => void>();
export function onLanguageChange(draw: () => void) {
  signs.add(draw);
  return () => signs.delete(draw);
}
export function localizePage() {
  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  );
  if (meta) {
    const value = meta.getAttributeNode("content");
    if (value) refresh(value);
  }
  document.title = translate("猫猫又忘了 · 杏子湾");
  render(document.body);
  for (const draw of signs) draw();
}
export function selectLanguage(next: Language) {
  language = next;
  localizePage();
  try {
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", next);
      history.replaceState(history.state, "", url);
    }
    localStorage.setItem(preference, next);
    return true;
  } catch {
    return false;
  }
}

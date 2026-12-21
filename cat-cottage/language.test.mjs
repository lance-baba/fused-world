import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { languageOf, translate } from "./src/locale.ts";
import { fresh } from "./src/game.ts";
import { readState } from "./src/save.ts";
import { cycle, notes } from "./src/music.ts";

test("an explicit language link takes precedence over the local preference", () => {
  assert.equal(languageOf("", null), "zh");
  assert.equal(languageOf("?lang=en", "zh"), "en");
  assert.equal(languageOf("?lang=zh", "en"), "zh");
  assert.equal(languageOf("?lang=other", "en"), "en");
  assert.equal(languageOf("?roam=1", "other"), "zh");
});
test("all UI source phrases have English copy, including canvas exports", () => {
  const files = [
    "index.html",
    ...readdirSync("src")
      .filter(
        (f) => f.endsWith(".ts") && !["locale.ts", "english.ts"].includes(f),
      )
      .map((f) => "src/" + f),
  ];
  for (const f of files) {
    const lines = readFileSync(f, "utf8").split("\n");
    for (const line of lines) {
      if (line.trim().startsWith("//")) continue;
      const en = translate(line, "en").replaceAll("中文", "");
      assert.doesNotMatch(en, /[一-鿿]/, f + " " + en);
      assert.equal(translate(line, "zh"), line);
    }
  }
});
test("room and village actions keep their meaning in compound messages", () => {
  assert.equal(translate("跟上虎斑猫", "en"), "Following Tabby");
  assert.equal(translate("手帐 2/12", "en"), "Journal 2/12");
  assert.equal(
    translate("已收进猫册 · 我的照片", "en"),
    "Saved to album · My photos",
  );
  assert.equal(translate("分享苹果", "en"), "Share an apple");
  assert.equal(
    translate("一起扑蝶的第 3 天　·　五位小伙伴留爪", "en"),
    "Day 3 · With love from five friends",
  );
  assert.equal(
    translate("欢迎回来，年糕在等你", "en"),
    "Welcome back, Mochi is waiting!",
  );
  assert.equal(translate("陪 开心 玩", "en"), "Play with 开心");
  assert.equal(
    translate("欢迎回来，关关在等你", "en"),
    "Welcome back, 关关 is waiting!",
  );
});
test("legacy mute is respected and new audio settings are independent", () => {
  const s = fresh();
  delete s.music;
  s.sound = false;
  assert.equal(readState(s).music, false);
  s.sound = true;
  assert.equal(readState(s).music, true);
  s.music = false;
  assert.equal(readState(s).music, false);
  assert.throws(() => readState({ ...s, music: "yes" }));
});
test("melody repeats after 16 bars, with rests and bounded pitches", () => {
  assert.equal(cycle, 96);
  const arrangement = Array.from({ length: cycle }, (_, i) => notes(i));
  assert.ok(arrangement.some(([, lead]) => lead === 0));
  arrangement.forEach(([bass, lead], i) => {
    assert.ok(bass >= 36 && bass <= 72);
    assert.ok(lead === 0 || (lead >= 60 && lead <= 84));
    assert.deepEqual(notes(i + cycle), [bass, lead]);
  });
});

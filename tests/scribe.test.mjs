import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('scribe is wired into every machine guard chain next to carvers', () => {
  const crvChains = (js.match(/!?carvers\.has\(/g) || []).length;
  const scbChains = (js.match(/!?scribes\.has\(/g) || []).length;
  // кожен ланцюжок, що знає про різьбярів, має знати і про писарів
  // (власні секції машин дають кожній кілька додаткових згадок)
  assert.ok(scbChains >= crvChains - 8,
    `scribes.has: ${scbChains}, carvers.has: ${crvChains}`);
});

test('scribe ticks with the other machines after the carvers', () => {
  assert.match(js, /updateCarvers\(dt\);[\s\S]{0,300}updateScribes\(dt\);/);
});

test('scribe writes through the very same signWriteCore as the hand', () => {
  // спільне серце письма: текст, перемальовка дошки, звук і досягнення
  assert.match(js,
    /function signWriteCore\(sign, text\) \{\s*\n\s*sign\.text = String\(text\)\.slice\(0, SIGN_TEXT_MAX\);\s*\n\s*renderSignTexture\(sign\);\s*\n\s*Sound\.place\(PLANK\);\s*\n\s*unlockAch\('sign'\);/);
  // рука з редактора пише тим самим серцем
  assert.match(js, /if \(sign\) \{\s*\n\s*signWriteCore\(sign, text\);/);
  // і перо писаря пише тим самим серцем
  assert.match(js,
    /function scribeFinish\(c\) \{[\s\S]{0,500}signWriteCore\(s, scribeEntry\(c\)\);/);
  // напис лягає на дошку лише в серці та при створенні таблички:
  // визначення + addSign + signWriteCore
  const uses = (js.match(/renderSignTexture\(/g) || []).length;
  assert.equal(uses, 3, `renderSignTexture згадок: ${uses}`);
});

test('scribe picks the nearest sign within reach', () => {
  assert.match(js, /const SCRIBE_REACH = 6;/);
  assert.match(js,
    /function scribeSignSpot\(c\) \{[\s\S]{0,500}if \(d2 > r2 \|\| d2 >= bestD2\) continue;/);
});

test('writing is atomic: a sign that vanished on the way is skipped and the day is kept', () => {
  // дошка перевіряється знову в мить письма; день лічиться лише
  // після перевірки — зникла дошка не з'їдає дня
  assert.match(js,
    /const t = c\.sign;\s*\n\s*c\.sign = null;\s*\n\s*if \(!t\) return;\s*\n\s*const s = signs\.get\(signKey\(t\.x, t\.y, t\.z\)\);\s*\n\s*if \(!s\) return;\s*\n\s*c\.day = \(c\.day \| 0\) \+ 1;/);
  // знайдена табличка, що зникла, чесно скидається щотику
  assert.match(js,
    /if \(c\.sign && !signs\.has\(signKey\(c\.sign\.x, c\.sign\.y, c\.sign\.z\)\)\) \{\s*\n\s*c\.sign = null;/);
});

test('scribe waits idle without power or signs and rests at night', () => {
  assert.match(js,
    /if \(!on\) \{\s*\n\s*c\.workT = 0;\s*\n\s*c\.scanT = 0;\s*\n\s*c\.sign = null;/);
  assert.match(js,
    /if \(!c\.sign\) \{ {2}\/\/ табличок у сягу нема — перо спочиває/);
  // вночі перо спочиває й гортає сторінку: written скидається
  assert.match(js,
    /if \(dayNightSun <= SCRIBE_NIGHT_T\) \{\s*\n\s*c\.written = false;\s*\n\s*c\.workT = 0;/);
  // поріг ночі — той самий, що й сну
  assert.match(js, /const SCRIBE_NIGHT_T = -0\.05;/);
  assert.match(js, /const canSleepNow = \(\) => dayNightSun <= -0\.05;/);
});

test('scribe writes one line per day: written gates the quill until dusk', () => {
  assert.match(js,
    /if \(c\.written\) \{ {2}\/\/ сьогоднішній день уже вписано — перо чекає ранку/);
  assert.match(js, /c\.written = true;\s*\n\s*unlockAch\('autoscribe'\);/);
});

test('the chronicle line carries the day count and the morning weather', () => {
  assert.match(js,
    /function scribeEntry\(c\) \{[\s\S]{0,300}weatherState === 'rain'[\s\S]{0,200}'День ' \+ \(c\.day \| 0\) \+ '\\n' \+ wx;/);
});

test('scribe achievements are registered', () => {
  assert.match(js, /id: 'autoscribe'/);
  assert.match(js, /id: 'chronicle'/);
  assert.match(js, /const SCRIBE_WEEK_N = 7;/);
  assert.match(js, /if \(c\.day >= SCRIBE_WEEK_N\) unlockAch\('chronicle'\);/);
});

test('scribe is saved and restored with the world, day count and all', () => {
  assert.match(js,
    /scribes: \[\.\.\.scribes\.values\(\)\]\.map\(\(c\) =>\s*\n\s*\[c\.x, c\.y, c\.z, c\.day \| 0, c\.written \? 1 : 0\]\),/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.scribes\)\) \{[\s\S]{0,300}addScribe\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0, !!\(e\[4\] \| 0\)\);/);
});

test('the mechanic remembers the scribe among its kinds', () => {
  assert.match(js,
    /scribe: +\{ map: \(\) => scribes, +args: \(e\) => \[e\.day \| 0, e\.written \? 1 : 0\],\s*\n\s*make: \(x, y, z, a\) => addScribe\(x, y, z, a\[0\] \| 0, !!\(a\[1\] \| 0\)\) \},/);
});

test('scribe is in the build menu with a name and an icon', () => {
  assert.match(js, /const SCRIBE = 149;/);
  assert.match(js, /\[SCRIBE\]: 'Писар',/);
  assert.match(js, /CHEESEMAKER, CARVER, SCRIBE, PIGEONPOST, LOADER, OBSERVER/);
  assert.match(js, /if \(id === SCRIBE\) \{\s*\n\s*\/\/ Процедурна іконка писаря/);
});

test('scribe help rows exist in both control guides', () => {
  assert.match(html, /📜 Писар \(меню\) —/);
  assert.match(html, /📜 Писар \(меню ▤\) —/);
});

test('scribe debug helpers are exposed for QA', () => {
  for (const name of ['giveScribe', 'placeScribeAt', 'placeSignAt',
    'scribeFast', 'scribeInfo', 'signTextAt']) {
    assert.ok(js.includes(name), `MCDebug.${name} відсутній`);
  }
});

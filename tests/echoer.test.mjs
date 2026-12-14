import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('echoer is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const ECHOER = 164;/);
  assert.match(js, /BRIDGE, RAINCALLER, ECHOER, PHOTOGRAPHER, HARVESTER,/);
  assert.match(js, /\[ECHOER\]: 'Відлунник',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === ECHOER\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок ECHOER (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === ECHOER\) \{\s*\n\s*placeEchoer\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('recording starts from the first front and writes beats and pauses', () => {
  assert.match(js, /const ECHO_RECORD_MAX = 8;/);
  assert.match(js, /const ECHO_SEGS_MAX = 32;/);
  // запис чекає першого фронту — тиша перед ритмом не пишеться
  assert.match(js, /if \(!e\.recStarted\) \{\s*\n\s*if \(on\) \{ e\.recStarted = true; e\.recOn = true; e\.recT = 0; \}/);
  // коліно росте, поки стан входу той самий; зміна стану — нове коліно
  assert.match(js, /\} else if \(on === e\.recOn\) \{\s*\n\s*e\.recT \+= dt;/);
  assert.match(js, /e\.recTotal \+= e\.recT;\s*\n\s*e\.recSegs\.push\(e\.recT\);/);
  // повна пам'ять (час чи коліна) чесно спиняє запис сама
  assert.match(js, /if \(e\.recTotal \+ e\.recT >= ECHO_RECORD_MAX\) finishEchoRecording\(e\);/);
  assert.match(js, /if \(e\.recSegs\.length >= ECHO_SEGS_MAX\) \{\s*\n\s*finishEchoRecording\(e\);/);
  // вхід як у дощоклика: сусідні клітинки з чотирьох боків, ±1 по висоті
  assert.match(js, /function echoerInputPowered\(e\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
});

test('trailing silence is trimmed and an empty take keeps the old rhythm', () => {
  // тиша в кінці обрізається — ритм закінчується ударом
  assert.match(js, /while \(segs\.length && segs\.length % 2 === 0\) segs\.pop\(\);\s+\/\/ тиша в кінці/);
  // порожній запис (жодного фронту) старого ритму не стирає
  assert.match(js, /if \(q\.length === 0\) \{/);
  assert.match(js, /тиші не запамʼятати — ритм не змінився/);
  // коліна квантуються чесно, не коротші за крок
  assert.match(js, /Math\.max\(ECHO_QUANT, Math\.round\(d \/ ECHO_QUANT\) \* ECHO_QUANT\)/);
});

test('a front wakes the echo and mid-echo there is no restart', () => {
  // фронт будить відлуння лише з вивченим ритмом і після подиху
  assert.match(js, /if \(on && !e\.inPrev && e\.cool <= 0 && e\.pattern\.length\) startEcho\(e\);/);
  // посеред відлуння нового запуску нема — хід ритму йде своєю чергою
  assert.match(js, /if \(e\.play >= 0\) \{/);
  assert.match(js, /e\.play \+= dt;/);
  // відлуння скінчилось — подих, щоб власний хвіст не став фронтом
  assert.match(js, /const ECHO_COOLDOWN = 0\.35;/);
  assert.match(js, /e\.play = -1;\s*\n\s*e\.out = false;\s*\n\s*e\.cool = ECHO_COOLDOWN;\s*\n\s*e\.inPrev = null;/);
  // кожен удар ритму чують ноти й ґніт, як клац важеля
  assert.match(js, /if \(e\.out\) \{\s*\n\s*\/\/ Новий удар ритму — ноти й ґніт чують його, як клац важеля\s*\n\s*for \(const n of powerNotesAround\(e\.x, e\.y, e\.z\)\) strikeNote\(n\);\s*\n\s*igniteTntAround\(e\.x, e\.y, e\.z\);/);
});

test('the echoer feeds the network like a lever while the rhythm sounds', () => {
  // джерело-стан у BFS мережі
  assert.match(js, /\/\/ Відлунник — джерело-стан, як важіль: живить мережу, поки звучить ритм\s*\n\s*for \(const ec of echoers\.values\(\)\) \{\s*\n\s*if \(ec\.out\) queue\.push\(\[ec\.x, ec\.y, ec\.z, 0, false, false, false, null\]\);/);
  // кожен читач входів чує відлунник поруч з дзиґарем
  const readers = (js.match(/const ec = echoers\.get\(k\);\s*\n\s*if \(ec && ec\.out\) return true;/g) || []).length;
  assert.ok(readers >= 18, `читачів входу з відлунником: ${readers}`);
  // лампи світяться і двері тримаються, поки ритм каже «звук»
  assert.match(js, /if \(ec\.out\) live\.add\(lampKey\(ec\.x, ec\.y, ec\.z\)\);/);
  assert.match(js, /if \(!ec\.out\) continue;\s*\n\s*for \(const n of powerNeighbours\(ec\.x, ec\.y, ec\.z\)\) need\.set\(n\.tag, n\);/);
  // у власний вхід своє відлуння не повертається
  assert.match(js, /if \(ec && ec !== e && ec\.out\) return true;/);
});

test('position and rhythm ride into the save, the take and the echo do not', () => {
  assert.match(js, /echoers: \[\.\.\.echoers\.values\(\)\]\.map\(\(e\) =>\s*\n\s*\[e\.x, e\.y, e\.z, \.\.\.e\.pattern\.map\(\(d\) => Math\.round\(d \* 100\)\)\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.echoers\)\) \{/);
  // зіпсований ритм із правленого сейву — порожня пам'ять
  assert.match(js, /function sanitizeEchoPattern\(cs\) \{/);
  assert.match(js, /if \(!Array\.isArray\(cs\) \|\| cs\.length === 0 \|\| cs\.length > ECHO_SEGS_MAX\) return \[\];/);
  // запис і відлуння народжуються, не відновлюються: перший тик тихий
  assert.match(js, /rec: false, recStarted: false, recOn: false, recT: 0,/);
  assert.match(js, /play: -1, playIdx: 0, out: false, cool: 0, inPrev: null \}/);
  assert.match(js, /if \(e\.inPrev === null\) \{\s+\/\/ перший замір — тихо, без фронту/);
});

test('the mechanic rebuilds the echoer with the same rhythm, the cell rules know it', () => {
  assert.match(js, /echoer:\s+\{ map: \(\) => echoers,\s*\n\s*args: \(e\) => \[e\.pattern\.map\(\(d\) => Math\.round\(d \* 100\)\)\],\s*\n\s*make: \(x, y, z, a\) => addEchoer\(x, y, z, a\[0\]\) \},/);
  // клітинка відлунника зайнята всюди, де зайнята клітинка дзиґаря
  const guards = (js.match(/clocks\.has\(k\) \|\| echoers\.has\(k\)/g) || []).length;
  assert.ok(guards >= 15, `спільних гардів зайнятости: ${guards}`);
  // міцна опора: без неї чи під зайнятою клітинкою — розсипається
  assert.match(js, /if \(isSolid\(blockAt\(e\.x, e\.y, e\.z\)\) \|\| !isSolid\(blockAt\(e\.x, e\.y - 1, e\.z\)\)\) \{\s*\n\s*breakEchoer\(key\);/);
});

test('two achievements, help in both control schemes and the debug console', () => {
  assert.match(js, /\{ id: 'echotaught',/);
  assert.match(js, /\{ id: 'echoed',/);
  assert.match(js, /unlockAch\('echotaught'\);/);
  assert.match(js, /unlockAch\('echoed'\);/);
  assert.match(html, /Відлунник \(меню\)/);
  assert.match(html, /Відлунник \(меню ▤\)/);
  for (const name of ['giveEchoer', 'placeEchoerAt', 'toggleEchoRecordAt',
                      'teachEchoerAt', 'echoerInfo']) {
    assert.ok(js.includes(name), `нема дебаг-помічника ${name}`);
  }
});

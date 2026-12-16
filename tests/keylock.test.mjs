import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('keylock is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const KEYLOCK = 166;/);
  assert.match(js, /LATCH, KEYLOCK, TURRET,/);
  assert.match(js, /\[KEYLOCK\]: 'Ключник',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === KEYLOCK\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок KEYLOCK (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === KEYLOCK\) \{\s*\n\s*placeKeylock\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('learning starts from the first tap and writes gaps between taps', () => {
  assert.match(js, /const KEYLOCK_TAPS_MAX = 9;/);
  assert.match(js, /const KEYLOCK_RECORD_MAX = 8;/);
  // перший тик запису тихий — фронт не вигадується
  assert.match(js, /if \(l\.inPrev !== null && on && !l\.inPrev\) \{\s*\n\s*l\.taps\.push\(l\.learnT\);/);
  // повна пам'ять (час чи стуки) чесно спиняє запис сама
  assert.match(js, /if \(l\.learnT >= KEYLOCK_RECORD_MAX\) \{\s*\n\s*finishKeylockLearning\(l\);/);
  assert.match(js, /if \(l\.taps\.length >= KEYLOCK_TAPS_MAX\) \{\s*\n\s*finishKeylockLearning\(l\);/);
  // вхід як у відлунника: сусідні клітинки з чотирьох боків, ±1 по висоті
  assert.match(js, /function keylockInputPowered\(l\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
});

test('a single tap is not a code and keeps the old one', () => {
  assert.match(js, /if \(taps\.length < 2\) \{/);
  assert.match(js, /одного стуку не впізнати — код не змінився/);
  // проміжки квантуються чесно, не коротші за крок і не довші за міру
  assert.match(js, /q\.push\(Math\.min\(KEYLOCK_GAP_MAX,\s*\n\s*Math\.max\(KEYLOCK_QUANT, Math\.round\(d \/ KEYLOCK_QUANT\) \* KEYLOCK_QUANT\)\)\);/);
});

test('the lock judges the last taps with an honest tolerance', () => {
  // поблажка на людську руку: чим довший проміжок, тим ширша міра
  assert.match(js, /const keylockTol = \(d\) => Math\.max\(0\.13, d \* 0\.3\);/);
  // звірка останніх стуків: ковзне вікно з code.length + 1 стуків
  assert.match(js, /if \(!l\.code\.length \|\| l\.heard\.length < l\.code\.length \+ 1\) return false;/);
  assert.match(js, /const tail = l\.heard\.slice\(-\(l\.code\.length \+ 1\)\);/);
  assert.match(js, /if \(Math\.abs\(iv - l\.code\[i\]\) > keylockTol\(l\.code\[i\]\)\) \{/);
  // задовга тиша забуває набір — старі стуки не труять новий
  assert.match(js, /const KEYLOCK_FORGET = KEYLOCK_GAP_MAX \+ 0\.6;/);
  // чужий стук — рубіновий докір, а не відчинення
  assert.match(js, /l\.wrong = KEYLOCK_WRONG_T;\s*\n\s*Sound\.keylock\('wrong'\);/);
  // свій стук — відчинення на два подихи, стуки повз вуха
  assert.match(js, /const KEYLOCK_OPEN_T = 2;/);
  assert.match(js, /if \(on && !l\.inPrev\) keylockHearTap\(l\);/);
});

test('the keylock feeds the network like a lever while open', () => {
  // джерело-стан у BFS мережі
  assert.match(js, /for \(const kl of keylocks\.values\(\)\) \{\s*\n\s*if \(kl\.open\) queue\.push\(\[kl\.x, kl\.y, kl\.z, 0, false, false, false, null\]\);/);
  // кожен читач входів чує ключник поруч із відлунником
  const readers = (js.match(/const kc = keylocks\.get\(k\);\s*\n\s*if \(kc && kc\.open\) return true;/g) || []).length;
  assert.ok(readers >= 18, `читачів входу з ключником: ${readers}`);
  // лампи світяться і двері тримаються, поки ключник відчинений
  assert.match(js, /if \(kl\.open\) live\.add\(lampKey\(kl\.x, kl\.y, kl\.z\)\);/);
  assert.match(js, /if \(!kl\.open\) continue;\s*\n\s*for \(const n of powerNeighbours\(kl\.x, kl\.y, kl\.z\)\) need\.set\(n\.tag, n\);/);
  // у власний вхід своє відчинене не вертається
  assert.match(js, /if \(kc && kc !== l && kc\.open\) return true;/);
  // зачинився — перший тик тихий, щоб свій хвіст не став стуком
  assert.match(js, /l\.open = false;\s*\n\s*l\.openT = 0;\s*\n\s*l\.heard = \[\];\s*\n\s*l\.inPrev = null;/);
});

test('position and code ride into the save, hearing and the open state do not', () => {
  assert.match(js, /keylocks: \[\.\.\.keylocks\.values\(\)\]\.map\(\(l\) =>\s*\n\s*\[l\.x, l\.y, l\.z, \.\.\.l\.code\.map\(\(d\) => Math\.round\(d \* 100\)\)\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.keylocks\)\) \{/);
  // зіпсований код із правленого сейву — порожня пам'ять
  assert.match(js, /function sanitizeKnockCode\(cs\) \{/);
  assert.match(js, /if \(!Array\.isArray\(cs\) \|\| cs\.length === 0 \|\| cs\.length > KEYLOCK_TAPS_MAX - 1\) return \[\];/);
  // запис і відчинене народжуються, не відновлюються: перший тик тихий
  assert.match(js, /learn: false, learnT: 0, taps: \[\], blink: 0,/);
  assert.match(js, /open: false, openT: 0, wrong: 0, inPrev: null \};/);
  assert.match(js, /if \(l\.inPrev === null\) \{\s+\/\/ перший замір — тихо, без фронту/);
  // механік відбудовує ключник із тим самим кодом
  assert.match(js, /keylock:\s+\{ map: \(\) => keylocks,\s*\n\s*args: \(e\) => \[e\.code\.map\(\(d\) => Math\.round\(d \* 100\)\)\],/);
});

test('achievements, debug console and help know the keylock', () => {
  assert.match(js, /id: 'keytaught'/);
  assert.match(js, /id: 'keyopen'/);
  assert.match(js, /if \(sensorFeedsNetwork\(l\)\) unlockAch\('keyopen'\);/);
  assert.match(js, /giveKeylock: \(\) => \{ assignBlockToSlot\(KEYLOCK\);/);
  assert.match(js, /placeKeylockAt: \(x, y, z, codeCs = \[\]\) => \{/);
  assert.match(js, /teachKeylockAt: \(x, y, z, codeCs = \[\]\) => \{/);
  assert.match(js, /knockKeylockAt: \(x, y, z, gapsCs = \[\]\) => \{/);
  assert.match(js, /get keylockInfo\(\) \{/);
  // довідка керування: клавіатурна й сенсорна схеми
  assert.match(html, /Ключник \(меню\)/);
  assert.match(html, /Ключник \(меню ▤\)/);
  // ПКМ по ключнику в прицілі — запис коду
  assert.match(js, /if \(keylocks\.has\(klk\)\) \{ toggleKeylockLearning\(keylocks\.get\(klk\)\); return; \}/);
  // ЛКМ — розібрати
  assert.match(js, /if \(keylocks\.has\(key\)\) \{\s*\n\s*breakKeylock\(key\);/);
});

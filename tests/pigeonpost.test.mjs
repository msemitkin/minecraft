import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('pigeonpost is wired into every machine guard chain next to scribes', () => {
  const scbChains = (js.match(/!?scribes\.has\(/g) || []).length;
  const pgpChains = (js.match(/!?pigeonposts\.has\(/g) || []).length;
  // кожен ланцюжок, що знає про писарів, має знати і про голубники
  // (власні секції машин дають кожній кілька додаткових згадок)
  assert.ok(pgpChains >= scbChains - 8,
    `pigeonposts.has: ${pgpChains}, scribes.has: ${scbChains}`);
});

test('pigeonpost ticks with the network after the scribes, before the BFS', () => {
  assert.match(js, /updateScribes\(dt\);[\s\S]{0,300}updatePigeonposts\(dt\);/);
  assert.match(js,
    /updatePigeonposts\(dt\);[\s\S]{0,600}const powered = computePower\(\);/);
  // і раховується в ранньому поверненні updatePower, як дзвони
  assert.match(js, /pigeonposts\.size === 0 && observers\.size === 0/);
});

test('hand and signal edge send through the very same pigeonSendCore', () => {
  // фронт сигналу шле спільним серцем
  assert.match(js,
    /if \(on && !p\.inPrev\) pigeonSendCore\(p\);\s*\/\/ фронт сигналу — голуб летить/);
  // і рука по ПКМ шле тим самим серцем
  assert.match(js,
    /function sendPigeonByHand\(p\) \{\s*\n\s*if \(pigeonSendCore\(p\)\) \{/);
  assert.match(js,
    /if \(pigeonposts\.has\(pk\)\) \{ sendPigeonByHand\(pigeonposts\.get\(pk\)\); return; \}/);
  // окремого шляху зльоту не існує: політ починається лише в серці
  const starts = (js.match(/p\.flight = \{ phase: 'to'/g) || []).length;
  assert.equal(starts, 1, `зльотів поза серцем: ${starts}`);
});

test('pigeon flies to the nearest OTHER pigeonpost and distance costs time', () => {
  assert.match(js,
    /function pigeonDestFor\(p\) \{[\s\S]{0,400}if \(q === p\) continue;/);
  assert.match(js, /const PIGEON_SPEED = 8;/);
  assert.match(js, /dur: Math\.max\(0\.5, dist \/ PIGEON_SPEED\)/);
});

test('delivery is atomic: the addressee is re-checked at the very moment of arrival', () => {
  // адресат перевіряється ще раз у мить прильоту; зник — голуб вертає
  // додому без імпульсу
  assert.match(js,
    /const dest = pigeonposts\.get\(pigeonpostKey\(f\.dest\.x, f\.dest\.y, f\.dest\.z\)\);\s*\n\s*if \(dest && dest !== p\) \{\s*\n\s*pigeonDeliver\(p, dest\);/);
  assert.match(js,
    /\} else \{\s*\n\s*p\.flight = \{ phase: 'back', from: f\.to, to: f\.from, dest: null,/);
});

test('arrival pulses the network like a button: notes, tnt, wires, doors, lamps', () => {
  // прильот — імпульс, ноти й динаміт упритул, як у кнопки і спостерігача
  assert.match(js,
    /function pigeonDeliver\(p, dest\) \{\s*\n\s*dest\.pulseT = PIGEON_PULSE;\s*\n\s*dest\.pulsing = true;[\s\S]{0,600}strikeNote\(n\);\s*\n\s*igniteTntAround\(dest\.x, dest\.y, dest\.z\);/);
  // пульсуючий голубник — джерело для BFS, ламп, дверей і живих перевірок
  assert.match(js,
    /for \(const pg of pigeonposts\.values\(\)\) \{\s*\n\s*if \(pg\.pulsing\) queue\.push\(\[pg\.x, pg\.y, pg\.z, 0, false, false, false, null\]\);/);
  assert.match(js,
    /for \(const pg of pigeonposts\.values\(\)\) \{\s*\n\s*if \(pg\.pulsing\) live\.add\(lampKey\(pg\.x, pg\.y, pg\.z\)\);/);
  assert.match(js,
    /for \(const pg of pigeonposts\.values\(\)\) \{\s*\n\s*if \(!pg\.pulsing\) continue;\s*\n\s*for \(const n of powerNeighbours\(pg\.x, pg\.y, pg\.z\)\) need\.set\(n\.tag, n\);/);
  // і в спільному powerSourceLiveAt, що живить лампові машини
  const liveChecks = (js.match(/const pg = pigeonposts\.get\(k\);\s*\n\s*if \(pg && pg\.pulsing\)/g) || []).length;
  assert.ok(liveChecks >= 12, `pigeonpost у перевірках джерел: ${liveChecks}`);
});

test('one pigeon per post: new edges wait while the bird is in the sky', () => {
  assert.match(js,
    /function pigeonSendCore\(p\) \{\s*\n\s*if \(p\.flight\) return false;\s*\/\/ голуб ще в небі — звістка чекає/);
  // без другого голубника звістка не летить
  assert.match(js,
    /const dest = pigeonDestFor\(p\);\s*\n\s*if \(!dest\) return false;\s*\/\/ другого голубника у світі нема/);
});

test('a neighbouring pigeonpost pulse is not an input: no eternal ping-pong pair', () => {
  // вхід голубника слухає ті самі джерела, що й дзвін, але не голубники
  const fn = js.match(/function pigeonpostInputPowered\(p\) \{[\s\S]{0,1600}\n\}/);
  assert.ok(fn, 'pigeonpostInputPowered відсутній');
  assert.ok(!/pigeonposts\.get/.test(fn[0]),
    'сусідній голубник не має бути входом голубника');
  assert.match(fn[0], /tripwires\.get\(k\)/);
});

test('the pigeon comes home after load: flights are not serialized', () => {
  assert.match(js,
    /pigeonposts: \[\.\.\.pigeonposts\.values\(\)\]\.map\(\(p\) =>\s*\n\s*\[p\.x, p\.y, p\.z, p\.sentN \| 0\]\),/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.pigeonposts\)\) \{[\s\S]{0,300}addPigeonpost\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0\);/);
  // після завантаження перший замір входу тихий — фронт не вигадується
  assert.match(js,
    /if \(p\.inPrev === null\) \{\s*\/\/ перший замір — тихо, без зльоту/);
});

test('the mechanic remembers the pigeonpost among its kinds', () => {
  assert.match(js,
    /pigeonpost: +\{ map: \(\) => pigeonposts, +args: \(e\) => \[e\.sentN \| 0\],\s*\n\s*make: \(x, y, z, a\) => addPigeonpost\(x, y, z, a\[0\] \| 0\) \},/);
});

test('pigeonpost achievements are registered', () => {
  assert.match(js, /id: 'pigeonpost'/);
  assert.match(js, /id: 'pigeonline'/);
  assert.match(js, /const PIGEONLINE_N = 8;/);
  assert.match(js, /if \(p\.sentN >= PIGEONLINE_N\) unlockAch\('pigeonline'\);/);
});

test('pigeonpost is in the build menu with a name and an icon', () => {
  assert.match(js, /const PIGEONPOST = 150;/);
  assert.match(js, /\[PIGEONPOST\]: 'Голубник',/);
  assert.match(js, /CHEESEMAKER, CARVER, SCRIBE, PIGEONPOST, LOADER, OBSERVER/);
  assert.match(js, /if \(id === PIGEONPOST\) \{\s*\n\s*\/\/ Процедурна іконка голубника/);
});

test('pigeonpost help rows exist in both control guides', () => {
  assert.match(html, /🕊 Голубник \(меню\) —/);
  assert.match(html, /🕊 Голубник \(меню ▤\) —/);
});

test('pigeonpost debug helpers are exposed for QA', () => {
  for (const name of ['givePigeonpost', 'placePigeonpostAt', 'sendPigeonAt',
    'pigeonFast', 'pigeonpostInfo']) {
    assert.ok(js.includes(name), `MCDebug.${name} відсутній`);
  }
});

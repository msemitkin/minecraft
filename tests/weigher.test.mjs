import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('weigher occupies power cells in every machine guard chain', () => {
  const obsChains = (js.match(/!?observers\.has\(k\)/g) || []).length;
  const wghChains = (js.match(/!?weighers\.has\(k\)/g) || []).length;
  // кожен ланцюжок, що знає про спостерігачів, має знати і про вагарів
  assert.ok(wghChains >= obsChains - 2,
    `weighers.has: ${wghChains}, observers.has: ${obsChains}`);
});

test('weigher ticks before the BFS so the network sees a fresh measure', () => {
  assert.match(js, /updateTripwires\(dt\);[\s\S]{0,400}updateWeighers\(dt\);/);
  // і раховується в ранньому поверненні updatePower, поруч із джерелами
  assert.match(js, /observers\.size === 0 && weighers\.size === 0/);
});

test('weigher is a state source like the sensor: seeds the BFS while active', () => {
  assert.match(js,
    /for \(const wg of weighers\.values\(\)\) \{\s*\n\s*if \(wg\.active\) queue\.push\(\[wg\.x, wg\.y, wg\.z, 0, false, false, false, null\]\);/);
  // активний вагар живить лампи й тримає двері, як інші джерела
  assert.match(js,
    /for \(const wg of weighers\.values\(\)\) \{\s*\n\s*if \(wg\.active\) live\.add\(lampKey\(wg\.x, wg\.y, wg\.z\)\);/);
  assert.match(js,
    /for \(const wg of weighers\.values\(\)\) \{\s*\n\s*if \(!wg\.active\) continue;\s*\n\s*for \(const n of powerNeighbours\(wg\.x, wg\.y, wg\.z\)\) need\.set\(n\.tag, n\);/);
});

test('machines next to a glowing weigher read it as a live source', () => {
  const readers = (js.match(/if \(wg && wg\.active\) return true;/g) || []).length;
  const latchStyle = (js.match(/if \(wg && wg\.active\) on = true;/g) || []).length;
  assert.ok(readers + latchStyle >= 14,
    `прямих читачів вагаря: ${readers + latchStyle}`);
});

test('the first measure after a save or a cycle is silent: no invented front', () => {
  assert.match(js,
    /function updateWeighers\(dt\) \{[\s\S]{0,1200}if \(w\.active === null\) \{\s*\/\/ перший замір — тихо, без фронту/);
  // ПКМ гортає поріг і переміряє тихо
  assert.match(js,
    /function cycleWeigher\(w\) \{[\s\S]{0,300}w\.active = null;/);
  assert.match(js, /const WEIGHER_THRESHOLDS = \[8, 16, 32, 64\];/);
});

test('the measure is honest: one chest ahead, fullest shelf, no chest — no signal', () => {
  // скриня попереду носика, сходинки ±1, як у носія
  assert.match(js,
    /function weigherChest\(w\) \{\s*\n\s*for \(let dy = -1; dy <= 1; dy\+\+\) \{\s*\n\s*const c = chests\.get\(chestKey\(w\.x \+ w\.fx, w\.y \+ dy, w\.z \+ w\.fz\)\);/);
  // міру дає найповніша полиця одного виду
  assert.match(js, /if \(n > best\) best = n;/);
  // зникла скриня — кристал гасне чесно
  assert.match(js, /const now = !!m\.chest && m\.best >= \(w\.thr \| 0\);/);
});

test('turning on behaves like a lever: notes ring and dynamite lights', () => {
  assert.match(js,
    /function updateWeighers\(dt\) \{[\s\S]{0,2400}const struck = powerNotesAround\(w\.x, w\.y, w\.z\);/);
  assert.match(js,
    /function updateWeighers\(dt\) \{[\s\S]{0,2500}igniteTntAround\(w\.x, w\.y, w\.z\);/);
});

test('weigher saves with facing and threshold and old saves stay compatible', () => {
  assert.match(js,
    /weighers: \[\.\.\.weighers\.values\(\)\]\.map\(\(w\) =>\s*\n\s*\[w\.x, w\.y, w\.z, w\.fx, w\.fz, w\.thr \| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.weighers\)\)/);
  // зіпсований поріг зі старого чи правленого сейву — половина стосу
  assert.match(js,
    /if \(WEIGHER_THRESHOLDS\.indexOf\(thr \| 0\) === -1\) thr = 16;/);
});

test('the mechanic remembers the weigher among its kinds', () => {
  assert.match(js,
    /weigher:\s*\{ map: \(\) => weighers,\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0, e\.thr \| 0\],/);
});

test('weigher is in the build menu with a name, an icon and two achievements', () => {
  assert.match(js, /const WEIGHER = 153;/);
  assert.match(js, /\[WEIGHER\]: 'Вагар',/);
  assert.match(js, /STOCK_SENSOR, BAROMETER, WEIGHER, INVERTER/);
  assert.match(js, /if \(id === WEIGHER\) \{\s*\n\s*\/\/ Процедурна іконка вагаря/);
  assert.match(js, /id: 'weighed',/);
  assert.match(js, /id: 'fullmeasure',/);
  assert.match(js, /if \(\(w\.thr \| 0\) >= CHEST_STACK\) unlockAch\('fullmeasure'\);/);
});

test('weigher appears in both control guides', () => {
  assert.match(html, /⚖ Вагар \(меню\)/);
  assert.match(html, /⚖ Вагар \(меню ▤\)/);
  assert.match(html, /мережа вперше важить добро/);
});

test('weigher cycles its threshold by RMB and is a power node', () => {
  assert.match(js,
    /if \(weighers\.has\(wk\)\) \{ cycleWeigher\(weighers\.get\(wk\)\); return; \}/);
  // вагар — вузол мережі: линва бачить його, як і спостерігача
  assert.match(js, /observers\.has\(k\) \|\| weighers\.has\(k\)/);
});

test('debug helpers exist for the weigher', () => {
  assert.match(js, /giveWeigher: \(\) => \{ assignBlockToSlot\(WEIGHER\);/);
  assert.match(js, /placeWeigherAt: \(x, y, z, fx = 1, fz = 0, thr = 16\) => \{/);
  assert.match(js, /cycleWeigherAt: \(x, y, z\) => \{/);
  assert.match(js, /get weigherInfo\(\)/);
});

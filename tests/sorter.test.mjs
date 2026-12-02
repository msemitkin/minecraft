import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('sorter is wired into every machine guard chain next to loaders', () => {
  const ldrChains = (js.match(/!?loaders\.has\(/g) || []).length;
  const srtChains = (js.match(/!?sorters\.has\(/g) || []).length;
  // кожен ланцюжок, що знає про вантажників, має знати і про сортувальників
  // (власні секції машин дають кожній кілька додаткових згадок)
  assert.ok(srtChains >= ldrChains - 8,
    `sorters.has: ${srtChains}, loaders.has: ${ldrChains}`);
});

test('sorter ticks with the network right after the loaders', () => {
  assert.match(js, /updateLoaders\(dt\);[\s\S]{0,300}updateSorters\(dt\);/);
  // і раховується в ранньому поверненні updatePower, поруч із вантажниками
  assert.match(js, /sorters\.size === 0 && loaders\.size === 0/);
});

test('sorter is edge-triggered like the porter: one parcel per signal front', () => {
  assert.match(js,
    /if \(on && !s\.inPrev\) sorterCarry\(s\);\s*\/\/ фронт сигналу — крам у дорогу/);
  // перший замір після сейву — тихий, перебирання не вигадується
  assert.match(js,
    /function updateSorters\(dt\) \{[\s\S]{0,900}if \(s\.inPrev === null\) \{\s*\/\/ перший замір — тихо, без краму/);
});

test('the destination shelf is the sample: only kinds already present move', () => {
  // не його вид — зразка на полиці попереду нема
  assert.match(js,
    /if \(\(dest\.store\[kind\] \| 0\) <= 0\) continue;\s*\/\/ не його вид: зразка нема/);
  // рука МCDebug та фронт ходять одним спільним sorterCarry
  const carriers = (js.match(/sorterCarry\(s\)/g) || []).length;
  assert.ok(carriers >= 2, `викликів sorterCarry: ${carriers}`);
});

test('the exchange is atomic: full shelf, no sample or empty source leaves goods', () => {
  // повна полиця призначення — перебирання чесно чекає
  assert.match(js,
    /if \(\(dest\.store\[kind\] \|\| 0\) >= CHEST_STACK\) continue;\s*\/\/ полиця повна/);
  // без зразка, повної полиці чи порожніх комор — жолоб гойдається впорожні
  assert.match(js,
    /if \(!pick\) return;\s*\/\/ без зразка, повна полиця чи порожні комори поруч/);
  // попереду нема скрині — крам лишається де був
  assert.match(js, /const dest = sorterDest\(s\);\s*\n\s*if \(!dest\) return;/);
});

test('sorter saves with its chute direction and old saves stay compatible', () => {
  assert.match(js,
    /sorters: \[\.\.\.sorters\.values\(\)\]\.map\(\(s\) =>\s*\n\s*\[s\.x, s\.y, s\.z, s\.fx, s\.fz, s\.sorted \| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.sorters\)\)/);
});

test('the mechanic remembers the sorter among its kinds', () => {
  assert.match(js,
    /sorter:\s*\{ map: \(\) => sorters,\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0, e\.sorted \| 0\],/);
});

test('sorter is in the build menu with a name, an icon and two achievements', () => {
  assert.match(js, /const SORTER = 152;/);
  assert.match(js, /\[SORTER\]: 'Сортувальник',/);
  assert.match(js, /PORTER, SORTER, COLLECTOR/);
  assert.match(js, /if \(id === SORTER\) \{\s*\n\s*\/\/ Процедурна іконка сортувальника/);
  assert.match(js, /id: 'sorted',/);
  assert.match(js, /id: 'tidystore',/);
  assert.match(js, /if \(s\.sorted >= SORTER_TIDY_N\) unlockAch\('tidystore'\);/);
});

test('sorter appears in both control guides', () => {
  assert.match(html, /🗂 Сортувальник \(меню\)/);
  assert.match(html, /🗂 Сортувальник \(меню ▤\)/);
  assert.match(html, /комора перебирає себе сама/);
});

test('sorter rotates like the porter and is a power node', () => {
  assert.match(js,
    /if \(sorters\.has\(sk\)\) \{ rotateSorter\(sorters\.get\(sk\)\); return; \}/);
  // сортувальник — вузол мережі: линва бачить його, як і носія
  assert.match(js, /scribes\.has\(k\) \|\| sorters\.has\(k\) \|\|\s*pigeonposts\.has\(k\)/);
});

test('debug helpers exist for the sorter', () => {
  assert.match(js, /giveSorter: \(\) => \{ assignBlockToSlot\(SORTER\);/);
  assert.match(js, /placeSorterAt: \(x, y, z, fx = 1, fz = 0\) => \{/);
  assert.match(js, /rotateSorterAt: \(x, y, z\) => \{/);
  assert.match(js, /sorterCarryAt: \(x, y, z\) => \{/);
  assert.match(js, /get sorterInfo\(\)/);
});

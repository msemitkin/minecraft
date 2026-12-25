import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the trapdoor lives in the menu next to the door, with a name and an icon', () => {
  assert.match(js, /const TRAPDOOR = 176;/);
  assert.match(js, /LADDER, DOOR, TRAPDOOR, FENCE, GATE,/);
  assert.match(js, /\[TRAPDOOR\]: 'Люк',/);
  // ПКМ із люком у руці ставить віко на край твердої опори
  assert.match(js, /if \(id === TRAPDOOR\) \{\s*\n\s*placeTrapdoor\(hit\);\s*\n\s*return;\s*\n\s*\}/);
  const branches = (js.match(/if \(id === TRAPDOOR\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок TRAPDOOR (встановлення + іконка): ${branches}`);
});

test('a closed trapdoor is an honest floor: entities, eggs, snowballs and arrows respect it', () => {
  // колізія істот — ще одна тверда клітинка поряд із дверима
  assert.match(js,
    /if \(!isSolid\(blockAt\(x, y, z\)\) && !doorBlocksCell\(x, y, z\) &&\s*\n\s*!trapdoorBlocksCell\(x, y, z\) &&/);
  // яйце, сніжка і стріла стукають у дошки
  const hits = (js.match(/trapdoorBlocksCell\((?:cx, cy, cz|acx, acy, acz)\)/g) || []).length;
  assert.ok(hits >= 3, `перевірок снарядами: ${hits}`);
  // зачинене віко — тверде, відчинене — діра
  assert.match(js,
    /function trapdoorBlocksCell\(x, y, z\) \{\s*\n\s*if \(trapdoors\.size === 0\) return false;\s*\n\s*const t = trapdoors\.get\(trapdoorKey\(x, y, z\)\);\s*\n\s*return !!t && !t\.open;/);
});

test('the network opens the trapdoor like a door: plates, levers and power debts know the new kind', () => {
  // сусіди мережі та плити бачать люки
  const neigh = (js.match(/kind: 'trapdoor', e: t, tag: 'trapdoor:' \+ trapdoorKey\(t\.x, t\.y, t\.z\)/g) || []).length;
  assert.equal(neigh, 2, `люк у сусідах мережі та плит: ${neigh}`);
  // усі чотири перемикачі-трійники знають люк
  const toggles = (js.match(/kind === 'trapdoor' \? toggleTrapdoor\(/g) || []).length;
  assert.equal(toggles, 4, `трійників перемикання: ${toggles}`);
  const lookups = (js.match(/kind === 'trapdoor' \? trapdoors\.get\(key\)/g) || []).length;
  assert.equal(lookups, 2, `трійників пошуку боргу: ${lookups}`);
});

test('the lid cannot close through a body, but opens honestly under someone\'s feet', () => {
  // зачинити крізь істоту не вийде
  assert.match(js,
    /function toggleTrapdoor\(t\) \{\s*\n\s*if \(t\.open && trapdoorCellBlockedByEntity\(t\)\) return false;/);
  // відчинення під ногами — пастка і звершення
  assert.match(js, /const dropped = !t\.open && entityOnTrapdoor\(t\);/);
  assert.match(js,
    /if \(t\.open\) \{\s*\n\s*unlockAch\('trapdoor'\);\s*\n\s*if \(dropped\) unlockAch\('pitfall'\);/);
});

test('the trapdoor holds to a side rim or the floor, and honestly crumbles without support', () => {
  assert.match(js,
    /function trapdoorSupportedAt\(x, y, z\) \{\s*\n\s*return isSolid\(blockAt\(x, y - 1, z\)\) \|\|\s*\n\s*isSolid\(blockAt\(x \+ 1, y, z\)\) \|\| isSolid\(blockAt\(x - 1, y, z\)\) \|\|\s*\n\s*isSolid\(blockAt\(x, y, z \+ 1\)\) \|\| isSolid\(blockAt\(x, y, z - 1\)\);/);
  assert.match(js,
    /if \(isSolid\(blockAt\(t\.x, t\.y, t\.z\)\) \|\| !trapdoorSupportedAt\(t\.x, t\.y, t\.z\)\) \{\s*\n\s*breakTrapdoor\(t\);/);
  // перевірка опори їде поруч із дверима в кожному оновленні блоків
  const validates = (js.match(/validateTrapdoors\(\);/g) || []).length;
  assert.ok(validates >= 6, `викликів validateTrapdoors: ${validates}`);
  // і щокадру в тику люків — як підкидач
  assert.match(js,
    /function updateTrapdoors\(dt\) \{[\s\S]{0,400}?breakTrapdoor\(t\);\s*\n\s*continue;/);
});

test('the trapdoor rides the save and old saves stay whole', () => {
  assert.match(js, /trapdoors: \[\.\.\.trapdoors\.values\(\)\]\.map\(\(t\) => \[t\.x, t\.y, t\.z, t\.dx, t\.dz, t\.open \? 1 : 0\]\),/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.trapdoors\)\) \{\s*\n\s*for \(const e of savedGame\.trapdoors\) \{\s*\n\s*if \(Array\.isArray\(e\) && e\.length >= 5\) addTrapdoor\(e\[0\], e\[1\], e\[2\], e\[3\], e\[4\], e\[5\] === 1\);/);
});

test('the cell rules know the trapdoor: fixtures, fences and doors refuse its cell', () => {
  const pair = (js.match(/springs\.has\(k\) \|\| trapdoors\.has\(k\)/g) || []).length;
  assert.ok(pair >= 3, `ланцюжків зайнятості: ${pair}`);
  const neg = (js.match(/!springs\.has\(k\) && !trapdoors\.has\(k\)/g) || []).length;
  assert.ok(neg >= 2, `заперечних ланцюжків: ${neg}`);
});

test('RMB toggles the lid by hand and LMB takes it down, like a door', () => {
  assert.match(js,
    /if \(trapdoors\.size > 0\) \{\s*\n\s*const td = trapdoorInSight\(\);\s*\n\s*if \(td\) \{ toggleTrapdoor\(td\); return; \}/);
  assert.match(js,
    /if \(trapdoors\.size > 0\) \{\s*\n\s*const td = trapdoorInSight\(\);\s*\n\s*if \(td\) \{ breakTrapdoor\(td\); triggerSwing\(\); return; \}/);
  // віко плавно обертається в головному циклі поруч із хвіртками
  assert.match(js, /updateGates\(dt\);\s*\n\s*updateTrapdoors\(dt\);/);
});

test('two achievements: the hatch and the pitfall', () => {
  assert.match(js, /\{ id: 'trapdoor',\s*icon: '🕳', title: 'Ляда',/);
  assert.match(js, /\{ id: 'pitfall',\s*icon: '🪤', title: 'Провалля',/);
});

test('the help explains the trapdoor in both control schemes', () => {
  const entries = (html.match(/🕳 Люк \(меню/g) || []).length;
  assert.equal(entries, 2, `довідок про люк: ${entries}`);
  assert.match(html, /зачинений люк — чесна підлога/);
  assert.match(html, /хто стояв на віку, летить униз/);
});

test('the debug API opens the trapdoor to QA', () => {
  assert.match(js, /giveTrapdoor: \(\) => \{ assignBlockToSlot\(TRAPDOOR\); return BLOCK_NAMES\[TRAPDOOR\]; \},/);
  assert.match(js, /placeTrapdoorAt: \(x, y, z, dx = -1, dz = 0, open = false\) =>/);
  assert.match(js, /toggleTrapdoorAt: \(x, y, z\) => \{/);
  assert.match(js, /trapdoorInfo: \(\) => \[\.\.\.trapdoors\.values\(\)\]\.map\(\(t\) =>/);
  assert.match(js, /trapdoorBlocked: \(x, y, z\) => trapdoorBlocksCell\(x \| 0, y \| 0, z \| 0\),/);
});

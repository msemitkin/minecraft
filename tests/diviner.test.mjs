import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('diviner is the seventh sensor kind: clamp, placement and the menu know it', () => {
  // addSensor приймає kind 6 (і зрізає сміття з правлених сейвів до світла)
  assert.match(js, /kind: kind >= 1 && kind <= 9 \? kind : 0/);
  // ПКМ із лозоходом у руці ставить датчик виду 6
  assert.match(js, /if \(id === DIVINER\) \{\s*\n\s*placeSensor\(hit, 6\);\s*\n\s*return;\s*\n\s*\}/);
  // меню (Tab) — поруч із рідними датчиками, з іменем і процедурною іконкою
  assert.match(js, /const DIVINER = 168;/);
  assert.match(js, /EAR, DIVINER, STOCK_SENSOR/);
  assert.match(js, /\[DIVINER\]: 'Лозоход',/);
  const icons = (js.match(/if \(id === DIVINER\) \{/g) || []).length;
  assert.ok(icons >= 2, `гілок DIVINER (встановлення + іконка): ${icons}`);
});

test('the rod honestly scans the depths: a 3×3 column, six blocks down', () => {
  assert.match(js, /const DIVINER_DEPTH = 6;/);
  assert.match(js, /const DIVINER_SIDE = 1;/);
  // скан іде вглиб від блоку під опорою й зупиняється на дні світу
  assert.match(js,
    /for \(let d = 1; d <= DIVINER_DEPTH; d\+\+\) \{\s*\n\s*const yy = s\.y - 1 - d;\s*\n\s*if \(yy < 0\) break;/);
  // руда — чотири справжні жили поспіль за id: вугілля…алмаз
  assert.match(js, /if \(id >= COAL && id <= DIAMOND && id > best\)/);
  // лоза пам'ятає найкоштовнішу знахідку та її глибину
  assert.match(js, /s\.oreId = best \|\| null;\s*\n\s*s\.oreD = best \? bestD : 0;/);
});

test('kind 6 in sensorActive, with an honest inverted mode', () => {
  assert.match(js,
    /: s\.kind === 6\s*\n\s*\? \(s\.mode === 1 \? !oreBelow\(s\) : oreBelow\(s\)\)/);
});

test('the rod has its own looks and both modes have honest names', () => {
  assert.match(js, /const DIV_VEIN_MAT = new THREE\.MeshLambertMaterial/);
  assert.match(js, /const DIV_BARE_MAT = new THREE\.MeshLambertMaterial/);
  // applySensorLook знає вид 6
  assert.match(js,
    /if \(s\.kind === 6\) \{\s*\n\s*s\.eye\.material = s\.mode === 1\s*\n\s*\? \(s\.active \? DIV_BARE_ON_MAT : DIV_BARE_MAT\)\s*\n\s*: \(s\.active \? DIV_VEIN_ON_MAT : DIV_VEIN_MAT\);/);
  // ПКМ пояснює обидва режими людською мовою
  assert.match(js, /Лозоход: режим «жила» — сигнал, поки лоза чує руду крізь камінь/);
  assert.match(js, /Лозоход: режим «глухо» — сигнал, поки в товщі під ним нема руди/);
});

test('two achievements: the rod fed the network, and heard a diamond', () => {
  assert.match(js, /\{ id: 'diviner',\s+icon: '🪄', title: 'Лоза здригнулась',/);
  assert.match(js, /\{ id: 'deepgleam',\s+icon: '💎', title: 'Глибинний блиск',/);
  // перше — лише коли сигнал справді пішов у мережу (як в інших датчиків)
  assert.match(js,
    /if \(sensorFeedsNetwork\(s\)\) \{\s*\n\s*if \(s\.kind === 6\) unlockAch\('diviner'\);/);
  // друге — лише в режимі «жила», лише над алмазом і не чекає нового
  // спрацювання: алмаз може відкритися й під уже співочою лозою
  assert.match(js,
    /if \(s\.kind === 6 && s\.mode === 0 && now && s\.oreId === DIAMOND\) \{\s*\n\s*unlockAch\('deepgleam'\);/);
});

test('the diviner rides the save and the mechanic rebuilds it, like its kin', () => {
  // датчики їдуть у сейв із видом — лозоход у тому самому списку
  assert.match(js,
    /sensors: \[\.\.\.sensors\.values\(\)\]\.map\(\(s\) => \[s\.x, s\.y, s\.z, s\.mode, s\.kind\]\),/);
  // відновлення читає вид п'ятим полем — старі сейви без нього цілі
  assert.match(js, /addSensor\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0, e\[4\] \| 0\);/);
  // механік відбудовує датчики з режимом і видом — лозоход серед них
  assert.match(js,
    /sensor:\s+\{ map: \(\) => sensors,\s+args: \(e\) => \[e\.mode \| 0, e\.kind \| 0\],/);
});

test('the help explains the rod on both desktop and touch, and search finds it', () => {
  assert.match(html, /🪄 Лозоход \(меню\) — <kbd>ПКМ<\/kbd> поставити на тверду опору; перший підземний вхід мережі/);
  assert.match(html, /режим «жила»\/«глухо» \(сигнал, поки руди нема\)/);
  assert.match(html, /🪄 Лозоход \(меню ▤\) — ▦ поставити; чує руду крізь камінь/);
});

test('the debug API lets QA seed a vein and read the rod', () => {
  assert.match(js, /giveDiviner: \(\) => \{ assignBlockToSlot\(DIVINER\); return BLOCK_NAMES\[DIVINER\]; \},/);
  assert.match(js, /placeDivinerAt: \(x, y, z, mode = 0\) => \{\s*\n\s*if \(!placeSensor\(\{ prev: \[x, y, z\] \}, 6\)\) return false;/);
  assert.match(js, /divinerInfo: \(\) => \[\.\.\.sensors\.values\(\)\]\.filter\(\(s\) => s\.kind === 6\)/);
  assert.match(js, /seedOreAt: \(x, y, z, kind = 'coal'\) => \{/);
  // sensorInfo називає вид і режими людською мовою
  assert.match(js, /s\.kind === 6 \? 'лозоход' : s\.kind === 7 \? 'вогнечут' : 'світло'/);
  assert.match(js, /s\.kind === 6 \? \(s\.mode === 1 \? 'глухо' : 'жила'\)/);
});

test('the scan is bounded: shared sensor cap and a tick that sees fresh voxels', () => {
  // спільна межа датчиків згадує лозохода — збереження не розростається
  assert.match(js, /спільна з дощоміром, чуйником, вухом, комірником, барометром, лозоходом, вогнечутом, водочутом і болечутом/);
  // sensorActive кличе oreBelow щотика — свіжий стан товщі без кешу,
  // що бреше після вибуху чи кайла
  assert.match(js, /function oreBelow\(s\) \{/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('watersense is the ninth sensor kind: clamp, placement and the menu know it', () => {
  // addSensor приймає kind 8 (і зрізає сміття з правлених сейвів до світла)
  assert.match(js, /kind: kind >= 1 && kind <= 9 \? kind : 0/);
  // ПКМ із водочутом у руці ставить датчик виду 8
  assert.match(js, /if \(id === WATERSENSE\) \{\s*\n\s*placeSensor\(hit, 8\);\s*\n\s*return;\s*\n\s*\}/);
  // меню (Tab) — поруч із вогнечутом, з іменем і процедурною іконкою
  assert.match(js, /const WATERSENSE = 173;/);
  assert.match(js, /FIRESENSE, WATERSENSE, PAINSENSE, EAR/);
  assert.match(js, /\[WATERSENSE\]: 'Водочут',/);
  const icons = (js.match(/if \(id === WATERSENSE\) \{/g) || []).length;
  assert.ok(icons >= 2, `гілок WATERSENSE (встановлення + іконка): ${icons}`);
});

test('the droplet honestly scans the yard: source and flow in the same reach as the ember', () => {
  assert.match(js, /const WATER_SENSE_R = 3;/);
  assert.match(js, /const WATER_SENSE_Y = 2;/);
  // вода — кубом ±R×±Y×±R свіжими вокселями, зі стелею на дні світу
  assert.match(js,
    /for \(let dy = -WATER_SENSE_Y; dy <= WATER_SENSE_Y; dy\+\+\) \{\s*\n\s*const yy = s\.y \+ dy;\s*\n\s*if \(yy < 0\) continue;/);
  // джерело цінніше за потік: знайшлось — одразу «джерело»
  assert.match(js, /if \(id === WATER\) \{\s*\n\s*s\.waterSrc = 'джерело';\s*\n\s*s\.everWet = true;\s*\n\s*return true;/);
  // потік пам'ятається і доповідається, коли джерела в колі нема
  assert.match(js, /if \(isWaterId\(id\)\) flow = true;/);
  assert.match(js, /if \(flow\) \{\s*\n\s*s\.waterSrc = 'потік';\s*\n\s*s\.everWet = true;\s*\n\s*return true;/);
  // кристал пам'ятає, що саме чув, і чесно забуває, коли вода зникла
  assert.match(js, /s\.waterSrc = null;\s*\n\s*return false;\s*\n\}/);
});

test('kind 8 in sensorActive, with an honest inverted mode', () => {
  assert.match(js,
    /: s\.kind === 8\s*\n\s*\? \(s\.mode === 1 \? !waterNearby\(s\) : waterNearby\(s\)\)/);
});

test('the droplet has its own looks and both modes have honest names', () => {
  assert.match(js, /const WET_SENSE_MAT = new THREE\.MeshLambertMaterial/);
  assert.match(js, /const DRY_SENSE_MAT = new THREE\.MeshLambertMaterial/);
  // applySensorLook знає вид 8
  assert.match(js,
    /if \(s\.kind === 8\) \{\s*\n\s*s\.eye\.material = s\.mode === 1\s*\n\s*\? \(s\.active \? DRY_SENSE_ON_MAT : DRY_SENSE_MAT\)\s*\n\s*: \(s\.active \? WET_SENSE_ON_MAT : WET_SENSE_MAT\);/);
  // ПКМ пояснює обидва режими людською мовою
  assert.match(js, /Водочут: режим «волога» — сигнал, поки кристал чує воду поруч/);
  assert.match(js, /Водочут: режим «суша» — сигнал, поки поруч не хлюпає вода/);
});

test('two achievements: the droplet fed the network, and heard the water vanish', () => {
  assert.match(js, /\{ id: 'watersense',\s+icon: '💧', title: 'Чую воду',/);
  assert.match(js, /\{ id: 'drained',\s+icon: '🏜️', title: 'Осушено',/);
  // перше — лише коли сигнал справді пішов у мережу (як в інших датчиків)
  assert.match(js,
    /else if \(s\.kind === 8\) unlockAch\('watersense'\);/);
  // друге — лише в режимі «суша», лише коли кристал РАНІШЕ чув воду
  // (everWet), і не чекає нового спрацювання: стан, не фронт
  assert.match(js,
    /if \(s\.kind === 8 && s\.mode === 1 && now && s\.everWet\) \{\s*\n\s*unlockAch\('drained'\);/);
});

test('the watersense rides the save and the mechanic rebuilds it, like its kin', () => {
  // датчики їдуть у сейв із видом — водочут у тому самому списку
  assert.match(js,
    /sensors: \[\.\.\.sensors\.values\(\)\]\.map\(\(s\) => \[s\.x, s\.y, s\.z, s\.mode, s\.kind\]\),/);
  // відновлення читає вид п'ятим полем — старі сейви без нього цілі
  assert.match(js, /addSensor\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0, e\[4\] \| 0\);/);
  // механік відбудовує датчики з режимом і видом — водочут серед них
  assert.match(js,
    /sensor:\s+\{ map: \(\) => sensors,\s+args: \(e\) => \[e\.mode \| 0, e\.kind \| 0\],/);
  // спільна межа датчиків згадує й водочута
  assert.match(js, /вогнечутом, водочутом і болечутом/);
});

test('sensorInfo names the droplet and its modes in human words', () => {
  assert.match(js, /: s\.kind === 8 \? 'водочут'/);
  assert.match(js, /: s\.kind === 8 \? \(s\.mode === 1 \? 'суша' : 'волога'\)/);
});

test('the help explains the droplet on both desktop and touch, and search finds it', () => {
  assert.match(html, /💧 Водочут \(меню\) — <kbd>ПКМ<\/kbd> поставити на тверду опору; другий сторожовий вхід мережі/);
  assert.match(html, /режим «волога»\/«суша» \(сигнал, поки води нема\)/);
  assert.match(html, /💧 Водочут \(меню ▤\) — ▦ поставити; чує воду поруч/);
});

test('the debug API lets QA pour water and read the droplet', () => {
  assert.match(js, /giveWatersense: \(\) => \{ assignBlockToSlot\(WATERSENSE\); return BLOCK_NAMES\[WATERSENSE\]; \},/);
  assert.match(js, /placeWatersenseAt: \(x, y, z, mode = 0\) => \{\s*\n\s*if \(!placeSensor\(\{ prev: \[x, y, z\] \}, 8\)\) return false;/);
  assert.match(js, /watersenseInfo: \(\) => \[\.\.\.sensors\.values\(\)\]\.filter\(\(s\) => s\.kind === 8\)/);
  // воду пускає вже рідний seedWaterAt (морозників спадок)
  assert.match(js, /seedWaterAt: \(x, y, z\) => \{ setBlock\(x, y, z, WATER\); return BLOCK_NAMES\[WATER\]; \},/);
});

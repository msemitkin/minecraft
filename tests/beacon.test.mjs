import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the beacon is a new menu item with a name and a procedural icon', () => {
  assert.match(js, /const BEACON = 167;/);
  // меню (Tab) — поруч із лампою, серед рідних приладів мережі
  assert.match(js, /LEVER, WIRE, LAMP, BEACON, SENSOR/);
  assert.match(js, /\[BEACON\]: 'Маяк',/);
  // ПКМ із маяком у руці ставить вогонь на тверду опору
  assert.match(js, /if \(id === BEACON\) \{\s*\n\s*placeBeacon\(hit\);\s*\n\s*return;\s*\n\s*\}/);
  const icons = (js.match(/if \(id === BEACON\) \{/g) || []).length;
  assert.ok(icons >= 2, `гілок BEACON (встановлення + іконка): ${icons}`);
});

test('the beacon drinks power like a lamp: any live source in the 3x3x3 shell', () => {
  assert.match(js,
    /function beaconPowered\(b\) \{[\s\S]{0,400}powerSourceLiveAt\(beaconKey\(b\.x \+ dx, b\.y \+ dy, b\.z \+ dz\)\)/);
  // кристал перемикається лише на фронті зміни — без дзижчання щокадру
  assert.match(js, /const lit = beaconPowered\(b\);\s*\n\s*if \(lit !== b\.lit\) \{/);
});

test('the pillar of light is honest: only lit AND under open sky, and knows no fog', () => {
  // стовп — лише під відкритим небом; дах чесно гасить його
  assert.match(js, /const beamOn = lit && skyOpenAt\(b\.x, b\.y \+ 1, b\.z\);/);
  // стовп не знає туману — його й видно з-за обрію
  const foglessBeam = (js.match(/fog: false,\s*\n\s*blending: THREE\.AdditiveBlending/g) || []).length;
  assert.ok(foglessBeam >= 2, `адитивних безтуманних шарів стовпа: ${foglessBeam}`);
  // стовп росте від кришки до стелі світу
  assert.match(js, /beam\.scale\.y = Math\.max\(1, HEIGHT - y - 0\.62\);/);
});

test('the fire is dismantled honestly and watches its own footing', () => {
  // ЛКМ — розібрати, як решту приладів
  assert.match(js, /if \(beacons\.has\(key\)\) \{\s*\n\s*breakBeacon\(key\);\s*\n\s*triggerSwing\(\);\s*\n\s*return;\s*\n\s*\}/);
  // блок зайняв клітинку чи зникла опора — розібрати
  assert.match(js,
    /function updateBeacons\(dt\) \{[\s\S]{0,700}isSolid\(blockAt\(b\.x, b\.y, b\.z\)\) \|\| !isSolid\(blockAt\(b\.x, b\.y - 1, b\.z\)\)/);
  // клітинка маяка зайнята для інших приладів і блоків — спільні гарди
  const guards = (js.match(/beacons\.has\(k\)/g) || []).length;
  assert.ok(guards >= 17, `гардів клітинки маяка: ${guards}`);
});

test('the beacon rides the save and the mechanic rebuilds it after a blast', () => {
  assert.match(js, /beacons: \[\.\.\.beacons\.values\(\)\]\.map\(\(b\) => \[b\.x, b\.y, b\.z\]\),/);
  // старі сейви без маяків завантажуються, як і були
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.beacons\)\) \{\s*\n\s*for \(const e of savedGame\.beacons\) \{\s*\n\s*if \(Array\.isArray\(e\) && e\.length >= 3\) addBeacon\(e\[0\], e\[1\], e\[2\]\);/);
  // механік пам'ятає маяк як рубець і ставить назад тим самим addBeacon
  assert.match(js,
    /beacon:\s+\{ map: \(\) => beacons,\s+args: \(\) => \[\],\s*\n\s*make: \(x, y, z\) => addBeacon\(x, y, z\) \},/);
});

test('two achievements: the fire in the sky and the traveler led home', () => {
  assert.match(js, /\{ id: 'beacon',\s+icon: '🗼', title: 'Вогонь у небі',/);
  assert.match(js, /\{ id: 'homebeam',\s+icon: '🧭', title: 'На вогонь',/);
  // «На вогонь» — чесний шлях: бачив стовп здалека, дійшов до вогню
  assert.match(js, /const BEACON_FAR_D = 48;/);
  assert.match(js, /const BEACON_HOME_D = 6;/);
  assert.match(js,
    /if \(d >= BEACON_FAR_D\) b\.farSeen = true;\s*\n\s*else if \(b\.farSeen && d <= BEACON_HOME_D\) \{/);
  // згаслий стовп не веде — шлях міряється наново
  assert.match(js, /b\.farSeen = false;\s+\/\/ згаслий стовп не веде/);
});

test('the sensor counts the beacon among those it can wake', () => {
  assert.match(js,
    /function sensorFeedsNetwork\(s\) \{[\s\S]{0,600}lamps\.has\(nk\) \|\| beacons\.has\(nk\)/);
});

test('the debug console can hand out and inspect the fire', () => {
  assert.match(js, /giveBeacon: \(\) => \{ assignBlockToSlot\(BEACON\); return BLOCK_NAMES\[BEACON\]; \},/);
  assert.match(js, /placeBeaconAt: \(x, y, z\) => \{\s*\n\s*if \(!powerCellFree\(x, y, z\)\) return false;\s*\n\s*return addBeacon\(x, y, z\);/);
  assert.match(js, /get beaconInfo\(\) \{/);
  assert.match(js, /skyOpen: skyOpenAt\(b\.x, b\.y \+ 1, b\.z\)/);
});

test('the help knows the beacon, on keyboard and on touch', () => {
  const entries = (html.match(/Маяк \(меню/g) || []).length;
  assert.equal(entries, 2, `довідкових рядків: ${entries}`);
  assert.match(html, /стовп світла аж до стелі світу/);
  assert.match(html, /видно з-за обрію крізь ніч і туман/);
});

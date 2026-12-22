import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('firesense is the eighth sensor kind: clamp, placement and the menu know it', () => {
  // addSensor приймає kind 7 (і зрізає сміття з правлених сейвів до світла)
  assert.match(js, /kind: kind >= 1 && kind <= 8 \? kind : 0/);
  // ПКМ із вогнечутом у руці ставить датчик виду 7
  assert.match(js, /if \(id === FIRESENSE\) \{\s*\n\s*placeSensor\(hit, 7\);\s*\n\s*return;\s*\n\s*\}/);
  // меню (Tab) — поруч із рідними датчиками, з іменем і процедурною іконкою
  assert.match(js, /const FIRESENSE = 169;/);
  assert.match(js, /LIFE_SENSOR, FIRESENSE, WATERSENSE, EAR/);
  assert.match(js, /\[FIRESENSE\]: 'Вогнечут',/);
  const icons = (js.match(/if \(id === FIRESENSE\) \{/g) || []).length;
  assert.ok(icons >= 2, `гілок FIRESENSE (встановлення + іконка): ${icons}`);
});

test('the ember honestly scans the yard: lava, campfires and living flame in reach', () => {
  assert.match(js, /const FIRE_SENSE_R = 3;/);
  assert.match(js, /const FIRE_SENSE_Y = 2;/);
  // лава — кубом ±R×±Y×±R свіжими вокселями, зі стелею на дні світу
  assert.match(js,
    /for \(let dy = -FIRE_SENSE_Y; dy <= FIRE_SENSE_Y; dy\+\+\) \{\s*\n\s*const yy = s\.y \+ dy;\s*\n\s*if \(yy < 0\) continue;/);
  assert.match(js, /if \(isLavaId\(blockAt\(s\.x \+ dx, yy, s\.z \+ dz\)\)\) \{/);
  // багаття — той самий сяг, із реєстру багать
  assert.match(js,
    /for \(const c of campfires\.values\(\)\) \{\s*\n\s*if \(Math\.abs\(c\.x - s\.x\) <= FIRE_SENSE_R && Math\.abs\(c\.y - s\.y\) <= FIRE_SENSE_Y &&/);
  // живе полум'я — гравець у вогні та підпалена клинком нечисть
  assert.match(js, /if \(burningPlayerNear\(s\)\) \{\s*\n\s*s\.fireSrc = 'гравець';/);
  assert.match(js, /if \(m\.ablaze > 0 && Math\.abs\(m\.pos\.x - cx\) <= FIRE_SENSE_R &&/);
  // кристал пам'ятає, що саме чув, і чесно забуває, коли жар ущух
  assert.match(js, /s\.fireSrc = null;\s*\n\s*return false;\s*\n\}/);
});

test('kind 7 in sensorActive, with an honest inverted mode', () => {
  assert.match(js,
    /const sensorActive = \(s\) => s\.kind === 7\s*\n\s*\? \(s\.mode === 1 \? !fireNearby\(s\) : fireNearby\(s\)\)/);
});

test('the ember has its own looks and both modes have honest names', () => {
  assert.match(js, /const FIRE_HEAT_MAT = new THREE\.MeshLambertMaterial/);
  assert.match(js, /const FIRE_CALM_MAT = new THREE\.MeshLambertMaterial/);
  // applySensorLook знає вид 7
  assert.match(js,
    /if \(s\.kind === 7\) \{\s*\n\s*s\.eye\.material = s\.mode === 1\s*\n\s*\? \(s\.active \? FIRE_CALM_ON_MAT : FIRE_CALM_MAT\)\s*\n\s*: \(s\.active \? FIRE_HEAT_ON_MAT : FIRE_HEAT_MAT\);/);
  // ПКМ пояснює обидва режими людською мовою
  assert.match(js, /Вогнечут: режим «жар» — сигнал, поки кристал чує вогонь поруч/);
  assert.match(js, /Вогнечут: режим «спокій» — сигнал, поки поруч не палає ніщо/);
});

test('two achievements: the ember fed the network, and heard the player burn', () => {
  assert.match(js, /\{ id: 'firesense',\s+icon: '🔥', title: 'Чую жар',/);
  assert.match(js, /\{ id: 'livetorch',\s+icon: '🚨', title: 'Живий смолоскип',/);
  // перше — лише коли сигнал справді пішов у мережу (як в інших датчиків)
  assert.match(js,
    /else if \(s\.kind === 7\) unlockAch\('firesense'\);/);
  // друге — лише в режимі «жар», лише коли горить сам гравець, і не чекає
  // нового спрацювання: гравець міг зайнятися під уже співочим кристалом
  assert.match(js,
    /if \(s\.kind === 7 && s\.mode === 0 && now && burningPlayerNear\(s\)\) \{\s*\n\s*unlockAch\('livetorch'\);/);
});

test('the firesense rides the save and the mechanic rebuilds it, like its kin', () => {
  // датчики їдуть у сейв із видом — вогнечут у тому самому списку
  assert.match(js,
    /sensors: \[\.\.\.sensors\.values\(\)\]\.map\(\(s\) => \[s\.x, s\.y, s\.z, s\.mode, s\.kind\]\),/);
  // відновлення читає вид п'ятим полем — старі сейви без нього цілі
  assert.match(js, /addSensor\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0, e\[4\] \| 0\);/);
  // механік відбудовує датчики з режимом і видом — вогнечут серед них
  assert.match(js,
    /sensor:\s+\{ map: \(\) => sensors,\s+args: \(e\) => \[e\.mode \| 0, e\.kind \| 0\],/);
  // спільна межа датчиків згадує й вогнечута
  assert.match(js, /барометром, лозоходом, вогнечутом і водочутом/);
});

test('sensorInfo names the ember and its modes in human words', () => {
  assert.match(js, /: s\.kind === 7 \? 'вогнечут' : 'світло',/);
  assert.match(js, /: s\.kind === 7 \? \(s\.mode === 1 \? 'спокій' : 'жар'\)/);
});

test('the help explains the ember on both desktop and touch, and search finds it', () => {
  assert.match(html, /🔥 Вогнечут \(меню\) — <kbd>ПКМ<\/kbd> поставити на тверду опору; перший сторожовий вхід мережі/);
  assert.match(html, /режим «жар»\/«спокій» \(сигнал, поки вогню нема\)/);
  assert.match(html, /🔥 Вогнечут \(меню ▤\) — ▦ поставити; чує жар поруч/);
});

test('the debug API lets QA kindle a fire and read the ember', () => {
  assert.match(js, /giveFiresense: \(\) => \{ assignBlockToSlot\(FIRESENSE\); return BLOCK_NAMES\[FIRESENSE\]; \},/);
  assert.match(js, /placeFiresenseAt: \(x, y, z, mode = 0\) => \{\s*\n\s*if \(!placeSensor\(\{ prev: \[x, y, z\] \}, 7\)\) return false;/);
  assert.match(js, /firesenseInfo: \(\) => \[\.\.\.sensors\.values\(\)\]\.filter\(\(s\) => s\.kind === 7\)/);
  assert.match(js, /seedLavaAt: \(x, y, z\) => \{ setBlock\(x, y, z, LAVA\); return BLOCK_NAMES\[LAVA\]; \},/);
  assert.match(js, /igniteMe: \(sec = 3\) => \{/);
});

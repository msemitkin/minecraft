import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the douser lives in the menu next to the fan, with a name and an icon', () => {
  assert.match(js, /const DOUSER = 170;/);
  assert.match(js, /STICKY_PISTON, FAN, SPRINGBOARD, DOUSER, FROSTER, MORTAR,/);
  assert.match(js, /\[DOUSER\]: 'Гасник',/);
  // ПКМ із гасником у руці ставить прилад на тверду опору
  assert.match(js, /if \(id === DOUSER\) \{\s*\n\s*placeDouser\(hit\);\s*\n\s*return;\s*\n\s*\}/);
  const branches = (js.match(/if \(id === DOUSER\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок DOUSER (встановлення + іконка): ${branches}`);
});

test('the douser is powered like a lamp: any live signal in the adjacent cells', () => {
  assert.match(js,
    /function douserPowered\(d\) \{\s*\n\s*for \(let dy = -1; dy <= 1; dy\+\+\) \{\s*\n\s*for \(let dx = -1; dx <= 1; dx\+\+\) \{\s*\n\s*for \(let dz = -1; dz <= 1; dz\+\+\) \{/);
  assert.match(js, /if \(powerSourceLiveAt\(douserKey\(d\.x \+ dx, d\.y \+ dy, d\.z \+ dz\)\)\) \{/);
});

test('the splash circle is the same circle the firesense hears: ±3 by ±2', () => {
  assert.match(js, /const DOUSER_R = 3;/);
  assert.match(js, /const DOUSER_Y = 2;/);
  assert.match(js, /const DOUSER_PERIOD = 1\.1;/);
  // тіла істот — тим самим колом, яким вогнечут чує жар
  assert.match(js,
    /const douserReaches = \(d, px, py, pz\) =>\s*\n\s*Math\.abs\(px - \(d\.x \+ 0\.5\)\) <= DOUSER_R &&/);
});

test('one splash: douse the living first, then quench lava, then flood a campfire', () => {
  // вогонь на гравцеві збивається першим
  assert.match(js,
    /if \(!player\.dead && player\.fireTicks > 0 &&\s*\n\s*douserReaches\(d, player\.pos\.x, player\.pos\.y, player\.pos\.z\)\) \{\s*\n\s*player\.fireTicks = 0;/);
  // підпалена нечисть гаситься тим самим хлюпом
  assert.match(js, /if \(m\.ablaze > 0 && douserReaches\(d, m\.pos\.x, m\.pos\.y, m\.pos\.z\)\) \{\s*\n\s*m\.ablaze = 0;/);
  // лава — найближчий воксель студиться в камінь, свіжим сканом і з межею дна
  assert.match(js,
    /for \(let dy = -DOUSER_Y; dy <= DOUSER_Y; dy\+\+\) \{\s*\n\s*const yy = d\.y \+ dy;\s*\n\s*if \(yy < 0\) continue;/);
  assert.match(js, /if \(!isLavaId\(blockAt\(d\.x \+ dx, yy, d\.z \+ dz\)\)\) continue;/);
  assert.match(js, /setBlock\(bx, by, bz, STONE\);\s*\n\s*Sound\.lavaHiss\(\);/);
  // багаття заливається лише коли лави нема — найближче, порція вертається сирою
  assert.match(js, /breakCampfire\(bk\);\s*\n\s*doused = true;/);
});

test('the watch tick: support, power edge, steam and a splash per breath', () => {
  assert.match(js,
    /function updateDousers\(dt\) \{\s*\n\s*if \(dousers\.size === 0\) return;/);
  // зникла опора чи зайнята клітинка — розібрати
  assert.match(js,
    /if \(isSolid\(blockAt\(d\.x, d\.y, d\.z\)\) \|\| !isSolid\(blockAt\(d\.x, d\.y - 1, d\.z\)\)\) \{\s*\n\s*breakDouser\(key\);/);
  // фронт живлення: вода світліє, перший хлюп майже одразу
  assert.match(js, /d\.water\.material = on \? DOUSER_WATER_ON_MAT : DOUSER_WATER_MAT;/);
  assert.match(js, /d\.splashT = 0\.25;/);
  // хлюп щоподиху, і чутно його лише коли було що гасити
  assert.match(js, /d\.splashT = DOUSER_PERIOD;\s*\n\s*if \(douseAround\(d\)\) Sound\.splash\(\);/);
  // тик гасників їде одразу після міхів
  assert.match(js, /updateFans\(dt\);\s*\n\s*\/\/ Гасники[\s\S]{0,200}?updateDousers\(dt\);/);
});

test('two achievements: the first dousing, and the player snatched from fire', () => {
  assert.match(js, /\{ id: 'douser',\s+icon: '🧯', title: 'Погашено',/);
  assert.match(js, /\{ id: 'firesaved',\s+icon: '💦', title: 'Вихоплений з вогню',/);
  // перше — коли хлюп справді щось загасив
  assert.match(js, /if \(doused\) unlockAch\('douser'\);/);
  // друге — коли вогонь збито з самого гравця
  assert.match(js, /player\.fireTicks = 0;[\s\S]{0,400}?unlockAch\('firesaved'\);/);
});

test('the douser rides the save and the mechanic rebuilds it, like its kin', () => {
  assert.match(js, /dousers: \[\.\.\.dousers\.values\(\)\]\.map\(\(d\) => \[d\.x, d\.y, d\.z\]\),/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.dousers\)\) \{\s*\n\s*for \(const e of savedGame\.dousers\) \{\s*\n\s*if \(Array\.isArray\(e\) && e\.length >= 3\) addDouser\(e\[0\], e\[1\], e\[2\]\);/);
  assert.match(js,
    /douser:\s+\{ map: \(\) => dousers,\s+args: \(\) => \[\],\s*\n\s*make: \(x, y, z\) => addDouser\(x, y, z\) \},/);
  // клітинка гасника зайнята для інших приладів і блоків
  assert.match(js, /fans\.has\(k\) \|\| dousers\.has\(k\) \|\| frosters\.has\(k\) \|\| springs\.has\(k\) \|\| trapdoors\.has\(k\) \|\| mortars\.has\(k\)/);
});

test('the help describes the douser in both control schemes and search finds it', () => {
  assert.match(html, /🧯 Гасник \(меню\) — <kbd>ПКМ<\/kbd> поставити на тверду опору/);
  assert.match(html, /🧯 Гасник \(меню ▤\) — ▦ поставити/);
  assert.match(html, /збиває вогонь із гравця й нечисті, студить лаву в камінь і заливає багаття/);
});

test('the debug console can give, place and read dousers', () => {
  assert.match(js, /giveDouser: \(\) => \{ assignBlockToSlot\(DOUSER\); return BLOCK_NAMES\[DOUSER\]; \},/);
  assert.match(js, /placeDouserAt: \(x, y, z\) => addDouser\(x \| 0, y \| 0, z \| 0\),/);
  assert.match(js,
    /douserInfo: \(\) => \[\.\.\.dousers\.values\(\)\]\.map\(\(d\) =>\s*\n\s*\(\{ x: d\.x, y: d\.y, z: d\.z, on: d\.on, splashIn: \+d\.splashT\.toFixed\(2\) \}\)\),/);
});

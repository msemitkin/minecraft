import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the froster lives in the menu next to the douser, with a name and an icon', () => {
  assert.match(js, /const FROSTER = 171;/);
  assert.match(js, /const ICE = 172;/);
  assert.match(js, /STICKY_PISTON, FAN, SPRINGBOARD, DOUSER, FROSTER, MORTAR,/);
  assert.match(js, /\[FROSTER\]: 'Морозник',/);
  assert.match(js, /\[ICE\]: 'Крига',/);
  // ПКМ із морозником у руці ставить прилад на тверду опору
  assert.match(js, /if \(id === FROSTER\) \{\s*\n\s*placeFroster\(hit\);\s*\n\s*return;\s*\n\s*\}/);
  const branches = (js.match(/if \(id === FROSTER\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок FROSTER (встановлення + іконка): ${branches}`);
});

test('the froster is powered like a lamp: any live signal in the adjacent cells', () => {
  assert.match(js,
    /function frosterPowered\(d\) \{\s*\n\s*for \(let dy = -1; dy <= 1; dy\+\+\) \{\s*\n\s*for \(let dx = -1; dx <= 1; dx\+\+\) \{\s*\n\s*for \(let dz = -1; dz <= 1; dz\+\+\) \{/);
  assert.match(js, /if \(powerSourceLiveAt\(frosterKey\(d\.x \+ dx, d\.y \+ dy, d\.z \+ dz\)\)\) \{/);
});

test('the freezing circle is the same circle the douser splashes: ±3 by ±2', () => {
  assert.match(js, /const FROSTER_R = 3;/);
  assert.match(js, /const FROSTER_Y = 2;/);
  assert.match(js, /const FROSTER_PERIOD = 1\.3;/);
  assert.match(js,
    /for \(let dy = -FROSTER_Y; dy <= FROSTER_Y; dy\+\+\) \{\s*\n\s*const yy = d\.y \+ dy;\s*\n\s*if \(yy < 0\) continue;/);
});

test('one breath: the nearest water source turns to ice, living bodies are spared', () => {
  // кується лише джерело (WATER), найближче до морозника
  assert.match(js, /if \(blockAt\(d\.x \+ dx, yy, d\.z \+ dz\) !== WATER\) continue;/);
  assert.match(js,
    /if \(!iceCellFreeOfBodies\(d\.x \+ dx, yy, d\.z \+ dz\)\) continue;/);
  // живе тіло мороз шанує: гравець, нечисть і звір тримають свою клітинку
  assert.match(js, /function iceCellFreeOfBodies\(x, y, z\) \{/);
  assert.match(js, /for \(const m of mobs\) \{[\s\S]{0,200}?return false;/);
  assert.match(js, /for \(const a of animals\) \{[\s\S]{0,200}?return false;/);
  // скута клітинка стає кригою і лягає в реєстр
  assert.match(js,
    /setBlock\(bx, by, bz, ICE\);\s*\n\s*iceCells\.add\(iceKey\(bx, by, bz\)\);/);
});

test('ice is an honest voxel: its own tile, hardness, chime and no free loot', () => {
  // власний тайл атласу (31) і твердість
  assert.match(js, /\[ICE\]:\s*\{ top: 31, bottom: 31, side: 31 \},/);
  assert.match(js, /\[ICE\]: 0\.5,/);
  // дзвінкий звук криги
  assert.match(js, /if \(id === ICE\) return \{ freq: 2200, q: 1\.2, type: 'highpass' \};/);
  // вибита крига вертається джерелом води, а не в торбу
  assert.match(js,
    /if \(id === ICE\) \{[\s\S]{0,400}?setBlock\(x, y, z, WATER\);\s*\n\s*iceCells\.delete\(key\);\s*\n\s*resetMining\(\);\s*\n\s*return;/);
});

test('ice is slippery: on it the feet only creep toward the wanted speed', () => {
  assert.match(js, /const ICE_STEER = 2\.2;/);
  assert.match(js, /=== ICE\) \{\s*\n\s*const k = Math\.min\(1, dt \* ICE_STEER\);/);
  assert.match(js, /player\.vel\.x \+= \(wantX - player\.vel\.x\) \* k;/);
  assert.match(js, /player\.vel\.z \+= \(wantZ - player\.vel\.z\) \* k;/);
  // «Ковзанка» — проїхав по кризі з розгону дюжину блоків
  assert.match(js, /const ICE_SLIDE_ACH = 12;/);
  assert.match(js,
    /player\.iceGlide = \(player\.iceGlide \|\| 0\) \+ glide \* dt;\s*\n\s*if \(player\.iceGlide >= ICE_SLIDE_ACH\) unlockAch\('iceslide'\);/);
});

test('heat melts ice back to water, even when the network is gone', () => {
  // жар — лава чи багаття в сусідніх клітинках
  assert.match(js, /function iceHeatNear\(x, y, z\) \{/);
  assert.match(js, /if \(isLavaId\(blockAt\(x \+ dx, y \+ dy, z \+ dz\)\)\) return true;/);
  assert.match(js, /if \(campfires\.has\(iceKey\(x \+ dx, y \+ dy, z \+ dz\)\)\) return true;/);
  // тала клітинка вертається джерелом і випадає з реєстру
  assert.match(js,
    /if \(!iceHeatNear\(x, y, z\)\) continue;\s*\n\s*setBlock\(x, y, z, WATER\);\s*\n\s*iceCells\.delete\(k\);/);
  // тик криги їде з головного циклу, не з updatePower — тане й без мережі
  assert.match(js, /updatePower\(dt\);\s*\n\s*updateIce\(dt\);/);
});

test('the watch tick: support, power edge, frost and a breath per period', () => {
  assert.match(js,
    /function updateFrosters\(dt\) \{\s*\n\s*if \(frosters\.size === 0\) return;/);
  // зникла опора чи зайнята клітинка — розібрати
  assert.match(js,
    /if \(isSolid\(blockAt\(d\.x, d\.y, d\.z\)\) \|\| !isSolid\(blockAt\(d\.x, d\.y - 1, d\.z\)\)\) \{\s*\n\s*breakFroster\(key\);/);
  // фронт живлення: кристал сяє, перший подих майже одразу
  assert.match(js, /d\.crystal\.material = on \? FROSTER_CRYSTAL_ON_MAT : FROSTER_CRYSTAL_MAT;/);
  assert.match(js, /d\.breathT = 0\.3;/);
  // подих щоподиху, і чутно його лише коли було що кувати
  assert.match(js, /d\.breathT = FROSTER_PERIOD;\s*\n\s*if \(freezeAround\(d\)\) Sound\.freeze\(\);/);
  // тик морозників їде одразу після гасників
  assert.match(js, /updateDousers\(dt\);\s*\n\s*\/\/ Морозники[\s\S]{0,200}?updateFrosters\(dt\);/);
});

test('two achievements: the first forged ice, and a long glide on it', () => {
  assert.match(js, /\{ id: 'froster',\s+icon: '🧊', title: 'Скуто кригою',/);
  assert.match(js, /\{ id: 'iceslide',\s+icon: '⛸️', title: 'Ковзанка',/);
  // перше — коли подих справді щось скував
  assert.match(js, /iceCells\.add\(iceKey\(bx, by, bz\)\);[\s\S]{0,400}?unlockAch\('froster'\);/);
});

test('the froster rides the save and the mechanic rebuilds it, like its kin', () => {
  assert.match(js, /frosters: \[\.\.\.frosters\.values\(\)\]\.map\(\(d\) => \[d\.x, d\.y, d\.z\]\),/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.frosters\)\) \{\s*\n\s*for \(const e of savedGame\.frosters\) \{\s*\n\s*if \(Array\.isArray\(e\) && e\.length >= 3\) addFroster\(e\[0\], e\[1\], e\[2\]\);/);
  assert.match(js,
    /froster:\s+\{ map: \(\) => frosters,\s+args: \(\) => \[\],\s*\n\s*make: \(x, y, z\) => addFroster\(x, y, z\) \},/);
  // клітинка морозника чесно зайнята для інших приладів і блоків
  assert.match(js, /dousers\.has\(k\) \|\| frosters\.has\(k\) \|\| springs\.has\(k\) \|\| trapdoors\.has\(k\) \|\| mortars\.has\(k\)/);
  // реєстр криги відбудовується зі слідів edits — без окремого поля сейва
  assert.match(js,
    /for \(const \[k, v\] of edits\) if \(v === ICE\) iceCells\.add\(k\);/);
});

test('the help describes the froster in both control schemes, and the debug API is there', () => {
  assert.match(html, /🧊 Морозник \(меню\) —/);
  assert.match(html, /🧊 Морозник \(меню ▤\) —/);
  assert.match(js, /giveFroster: \(\) => \{ assignBlockToSlot\(FROSTER\); return BLOCK_NAMES\[FROSTER\]; \},/);
  assert.match(js, /placeFrosterAt: \(x, y, z\) => addFroster\(x \| 0, y \| 0, z \| 0\),/);
  assert.match(js, /frosterInfo: \(\) => \[\.\.\.frosters\.values\(\)\]/);
  assert.match(js, /seedWaterAt: \(x, y, z\) => \{ setBlock\(x, y, z, WATER\); return BLOCK_NAMES\[WATER\]; \},/);
  assert.match(js, /iceInfo: \(\) => \[\.\.\.iceCells\],/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the springboard lives in the menu next to the fan, with a name and an icon', () => {
  assert.match(js, /const SPRINGBOARD = 175;/);
  assert.match(js, /STICKY_PISTON, FAN, SPRINGBOARD, DOUSER,/);
  assert.match(js, /\[SPRINGBOARD\]: 'Підкидач',/);
  // ПКМ із підкидачем у руці ставить прилад на тверду опору
  assert.match(js, /if \(id === SPRINGBOARD\) \{\s*\n\s*placeSpring\(hit\);\s*\n\s*return;\s*\n\s*\}/);
  const branches = (js.match(/if \(id === SPRINGBOARD\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок SPRINGBOARD (встановлення + іконка): ${branches}`);
});

test('the springboard is powered like a lamp: any live signal in the adjacent cells', () => {
  assert.match(js,
    /function springPowered\(s\) \{\s*\n\s*for \(let dy = -1; dy <= 1; dy\+\+\) \{\s*\n\s*for \(let dx = -1; dx <= 1; dx\+\+\) \{\s*\n\s*for \(let dz = -1; dz <= 1; dz\+\+\) \{/);
  assert.match(js, /if \(powerSourceLiveAt\(springKey\(s\.x \+ dx, s\.y \+ dy, s\.z \+ dz\)\)\) \{/);
});

test('a taut cloth tosses every body standing on it: master, beast and fiend alike', () => {
  // три щаблі сили — близько 3, 6 і 12 блоків угору
  assert.match(js, /const SPRING_V = \[12, 17, 24\];/);
  // господаря жбурляє лише живого, на землі й не в польоті
  assert.match(js,
    /if \(!player\.dead && !player\.flying && player\.onGround &&\s*\n\s*Math\.floor\(player\.pos\.x\) === s\.x && Math\.floor\(player\.pos\.z\) === s\.z &&\s*\n\s*Math\.floor\(player\.pos\.y \+ 0\.01\) === s\.y\) \{/);
  assert.match(js, /player\.vel\.y = v;\s*\n\s*player\.onGround = false;\s*\n\s*player\.fallPeakY = player\.pos\.y;\s*\n\s*unlockAch\('spring'\);/);
  // звір і нечисть летять тим самим полотном
  assert.match(js, /for \(const m of mobs\) \{[\s\S]{0,300}?m\.vel\.y = v;/);
  assert.match(js, /for \(const a of animals\) \{[\s\S]{0,300}?a\.vel\.y = v;/);
  // підкидає лише туге полотно — без сигналу полотно обвисле
  assert.match(js, /if \(!on\) continue;\s*\n\s*springToss\(s\);/);
});

test('the cloth catches a fall softly: no fall damage on the springboard cell', () => {
  assert.match(js,
    /const caught = springs\.size > 0 && springs\.has\(springKey\(\s*\n\s*Math\.floor\(player\.pos\.x\), Math\.floor\(player\.pos\.y \+ 0\.01\),\s*\n\s*Math\.floor\(player\.pos\.z\)\)\);/);
  // впіймане падіння не доходить до damagePlayer, а болюче — відкриває звершення
  assert.match(js,
    /if \(caught && fall > 0\.4\) \{\s*\n\s*Sound\.cushion\(\);[\s\S]{0,400}?if \(fall > FALL_SAFE\) unlockAch\('springcatch'\);/);
});

test('RMB cycles the cloth power ×1 → ×2 → ×3, and the mode rides the save', () => {
  assert.match(js, /function cycleSpringPower\(s\) \{\s*\n\s*s\.mode = \(s\.mode \+ 1\) % SPRING_V\.length;/);
  assert.match(js, /if \(springs\.has\(bk\)\) \{ cycleSpringPower\(springs\.get\(bk\)\); return; \}/);
  // сейв їде новим списком, сила — четвертим полем
  assert.match(js, /springs: \[\.\.\.springs\.values\(\)\]\.map\(\(s\) => \[s\.x, s\.y, s\.z, s\.mode\]\),/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.springs\)\) \{\s*\n\s*for \(const e of savedGame\.springs\) \{\s*\n\s*if \(Array\.isArray\(e\) && e\.length >= 3\) addSpring\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0\);/);
});

test('the mechanic rebuilds a springboard with the same power it had', () => {
  assert.match(js,
    /spring:\s*\{ map: \(\) => springs,\s*args: \(e\) => \[e\.mode \| 0\],\s*\n\s*make: \(x, y, z, a\) => addSpring\(x, y, z, a\[0\] \| 0\) \},/);
});

test('the springboard ticks with the power grid and honestly loses its footing', () => {
  // тик їде з updatePower після морозників
  assert.match(js, /updateFrosters\(dt\);[\s\S]{0,200}?updateSprings\(dt\);/);
  // без опори чи під зайнятою клітинкою — розсипається
  assert.match(js,
    /function updateSprings\(dt\) \{[\s\S]{0,300}?if \(isSolid\(blockAt\(s\.x, s\.y, s\.z\)\) \|\| !isSolid\(blockAt\(s\.x, s\.y - 1, s\.z\)\)\) \{\s*\n\s*breakSpring\(key\);/);
});

test('two achievements: tossed into the sky and caught softly', () => {
  assert.match(js, /\{ id: 'spring',\s*icon: '🛝', title: 'Підкинуто',/);
  assert.match(js, /\{ id: 'springcatch', icon: '🪶', title: 'Упіймано мʼяко',/);
});

test('the help explains the springboard in both control schemes', () => {
  const entries = (html.match(/🛝 Підкидач \(меню/g) || []).length;
  assert.equal(entries, 2, `довідок про підкидач: ${entries}`);
  assert.match(html, /туге полотно жбурляє вгору всякого, хто стане на нього/);
  assert.match(html, /полотно мʼяко ловить падіння — без шкоди/);
});

test('the debug API opens the springboard to QA', () => {
  assert.match(js, /giveSpringboard: \(\) => \{ assignBlockToSlot\(SPRINGBOARD\); return BLOCK_NAMES\[SPRINGBOARD\]; \},/);
  assert.match(js, /placeSpringboardAt: \(x, y, z, mode = 0\) => addSpring\(x \| 0, y \| 0, z \| 0, mode \| 0\),/);
  assert.match(js, /springboardInfo: \(\) => \[\.\.\.springs\.values\(\)\]\.map\(\(s\) =>/);
});

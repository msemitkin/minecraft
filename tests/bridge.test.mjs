import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('bridge is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const BRIDGE = 162;/);
  assert.match(js, /MUSIC_BOX, PORTAL, BRIDGE,/);
  assert.match(js, /\[BRIDGE\]: 'Міст',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === BRIDGE\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок BRIDGE (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === BRIDGE\) \{\s*\n\s*placeBridge\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('the road is laid panel by panel while the signal lives, up to the span', () => {
  assert.match(js, /const BRIDGE_SPAN = 8;/);
  assert.match(js, /const BRIDGE_STEP_TIME = 0\.22;/);
  // рівень сигналу, не фронт: стелення вперед чи складання з краю
  assert.match(js, /if \(b\.on && b\.len < BRIDGE_SPAN\) \{/);
  assert.match(js, /\} else if \(!b\.on && b\.len > 0\) \{\s*\n\s*foldBridgePanel\(b\);/);
  // вхід позаду, сходинки ±1 — як у поршня
  assert.match(js, /function bridgeInputPowered\(b\) \{\s*\n\s*const bx = b\.x - b\.fx, bz = b\.z - b\.fz;/);
  // лінза жевріє, поки міст живиться
  assert.match(js, /b\.lens\.material = b\.on \? BRIDGE_LENS_ON_MAT : BRIDGE_LENS_OFF_MAT;/);
});

test('the panels are honestly solid for the living and only for them', () => {
  // колізія живих тіл знає плити світла
  assert.match(js, /!fenceBlocksCell\(x, y, z\) && !bridgeBlocksCell\(x, y, z\)\) continue;/);
  assert.match(js, /function bridgeBlocksCell\(x, y, z\) \{\s*\n\s*return bridgePanels\.size > 0 && bridgePanels\.has\(bridgeKey\(x, y, z\)\);/);
  // плита не стелиться в зайняту клітинку і не замуровує живого
  assert.match(js, /if \(pistonDestFree\(nx, ny, nz\) && !pistonCellBlockedByEntity\(nx, ny, nz\)\) \{\s*\n\s*spawnBridgePanel\(b\);/);
  // блок у клітинці плити — дорога уривається перед ним
  assert.match(js, /if \(blockAt\(px, py, pz\) !== AIR\) \{\s*\n\s*while \(b\.len >= i\) foldBridgePanel\(b, true\);/);
});

test('the projector turns a quarter only when the road is folded', () => {
  assert.match(js, /function rotateBridge\(b\) \{\s*\n\s*if \(b\.len > 0\) \{/);
  assert.match(js, /flashItemName\('🌉 Міст: дорогу простелено — зніміть сигнал'\);/);
  assert.match(js, /const nfx = -b\.fz, nfz = b\.fx;\s*\n\s*b\.fx = nfx; b\.fz = nfz;\s*\n\s*applyBridgeFacing\(b\);/);
  // зіпсований напрям із сейву — дивитися на схід
  assert.match(js, /function addBridge\(x, y, z, fx = 1, fz = 0, len = 0\) \{/);
});

test('position, direction and the laid panels ride into the save', () => {
  assert.match(js, /bridges: \[\.\.\.bridges\.values\(\)\]\.map\(\(b\) =>\s*\n\s*\[b\.x, b\.y, b\.z, b\.fx, b\.fz, b\.len \| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.bridges\)\) \{/);
  // відновлені плити перевіряють вокселі легкою рукою (повна перевірка
  // клітинок чекає реєстрів, яких при завантаженні ще нема) і лягають
  // без звуку, іскор і досягнення — простелене не вигадується наново
  assert.match(js, /if \(py < 0 \|\| py >= HEIGHT \|\| blockAt\(px, py, pz\) !== AIR \|\|\s*\n\s*bridgePanels\.has\(bridgeKey\(px, py, pz\)\)\) break;\s*\n\s*spawnBridgePanel\(b, true\);/);
  assert.match(js, /function spawnBridgePanel\(b, quiet = false\) \{/);
});

test('the mechanic rebuilds the bridge folded, the cell rules know it and its panels', () => {
  assert.match(js, /bridge:\s+\{ map: \(\) => bridges,\s+args: \(e\) => \[e\.fx \| 0, e\.fz \| 0\],\s*\n\s*make: \(x, y, z, a\) => addBridge\(x, y, z, a\[0\] \| 0, a\[1\] \| 0\) \},/);
  // клітинки моста і плит зайняті всюди, де зайнята клітинка брами
  const pair = (js.match(/portals\.has\(k\) \|\| bridges\.has\(k\) \|\| bridgePanels\.has\(k\)/g) || []).length;
  assert.ok(pair >= 15, `ланцюжків зайнятості: ${pair}`);
  const neg = (js.match(/!portals\.has\(k\) && !bridges\.has\(k\) && !bridgePanels\.has\(k\)/g) || []).length;
  assert.equal(neg, 2);
  // тихий вихід updatePower знає про мости
  assert.match(js, /portals\.size === 0 && bridges\.size === 0 &&/);
  // тик мостів — після брам, тим самим подихом мережі
  assert.match(js, /updatePortals\(dt\);\s*\n\s*\/\/ Мости[\s\S]{0,200}updateBridges\(dt\);/);
});

test('both achievements and the crystal step sound are in place', () => {
  assert.match(js, /\{ id: 'lightroad',\s+icon: '🌉', title: 'Дорога зі світла',/);
  assert.match(js, /\{ id: 'lightwalk',\s+icon: '✨', title: 'Хода по променю',/);
  assert.match(js, /bridge\(on\) \{\s*\n\s*tone\(\{ freq: on \? 620 : 840/);
  assert.match(js, /unlockAch\('lightroad'\);/);
  // хода по променю: гравець стоїть на плиті світла
  assert.match(js, /player\.onGround && bridgePanels\.has\([\s\S]{0,180}unlockAch\('lightwalk'\);/);
});

test('the help knows the bridge, on keyboard and on touch', () => {
  assert.match(html, /🌉 Міст \(меню\) — <kbd>ПКМ<\/kbd> поставити \(лінза — куди дивишся\); поки на вході позаду є сигнал/);
  assert.match(html, /🌉 Міст \(меню ▤\) — ▦ поставити \(лінза — куди дивишся\); поки є сигнал на вході позаду/);
  // ПКМ по мосту повертає проєктор
  assert.match(js, /if \(bridges\.has\(bk\)\) \{ rotateBridge\(bridges\.get\(bk\)\); return; \}/);
  assert.match(js, /flashItemName\('🌉 Міст: проєктор повернуто'\);/);
});

test('the debug console can give, place, rotate, lay and read bridges', () => {
  assert.match(js, /giveBridge: \(\) => \{ assignBlockToSlot\(BRIDGE\); return BLOCK_NAMES\[BRIDGE\]; \},/);
  assert.match(js, /placeBridgeAt: \(x, y, z, fx = 1, fz = 0\) => \{/);
  assert.match(js, /rotateBridgeAt: \(x, y, z\) => \{/);
  assert.match(js, /layBridgeAt: \(x, y, z\) => \{/);
  assert.match(js, /get bridgeInfo\(\) \{/);
});

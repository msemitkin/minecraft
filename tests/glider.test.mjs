import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the glider lives in the menu next to the grapple, with a name and an icon', () => {
  assert.match(js, /const GLIDER = 177;/);
  assert.match(js, /GRAPPLE, GLIDER, SPYGLASS, FIREFLY_JAR, KITE, PEBBLE, LIGHTNING_ROD,/);
  assert.match(js, /\[GLIDER\]: 'Крило',/);
  // ПКМ із крилом у руці нічого не ставить — це річ польоту, не блок
  assert.match(js, /if \(hotbar\[selectedSlot\] === GLIDER\) return;/);
  // процедурна іконка крила
  assert.match(js, /if \(id === GLIDER\) \{\s*\n\s*\/\/ Процедурна іконка крила/);
});

test('the canvas opens only in an honest fall: held jump, airborne, descending, wing in hand', () => {
  assert.match(js,
    /const gliding = !flying && !onLadder && !inLiquid && !player\.dead &&\s*\n\s*!player\.onGround && grapple\.state !== 'pull' && player\.vel\.y < 0 &&\s*\n\s*hotbar\[selectedSlot\] === GLIDER && !!keys\['Space'\];/);
});

test('open wings slow the descent and the gaze becomes the rudder', () => {
  assert.match(js, /const GLIDE_SINK = -3;/);
  assert.match(js, /const GLIDE_SPEED = 9;/);
  assert.match(js, /player\.vel\.y = Math\.max\(player\.vel\.y, GLIDE_SINK\);/);
  assert.match(js,
    /player\.vel\.x = -Math\.sin\(player\.yaw\) \* GLIDE_SPEED;\s*\n\s*player\.vel\.z = -Math\.cos\(player\.yaw\) \* GLIDE_SPEED;/);
});

test('open wings quench the fall arc: landing from under the clouds is soft', () => {
  assert.match(js,
    /player\.fallPeakY = player\.pos\.y;\s*\/\/ розкриті крила гасять арку падіння/);
});

test('two achievements: first glide and thirty blocks in one flight', () => {
  assert.match(js, /if \(!player\.gliding\) \{ Sound\.glideOpen\(\); unlockAch\('glide'\); \}/);
  assert.match(js, /const GLIDE_ACH_DIST = 30;/);
  assert.match(js,
    /if \(player\.glideDist >= GLIDE_ACH_DIST\) unlockAch\('albatross'\);/);
  // льот рветься, щойно полотно склалося — відстань чесно обнуляється
  assert.match(js,
    /\} else \{\s*\n\s*player\.glideDist = 0;\s*\n\s*\}\s*\n\s*player\.gliding = gliding;/);
  assert.match(js, /\{ id: 'glide',\s+icon: '🪁', title: 'На крилі',/);
  assert.match(js, /\{ id: 'albatross',\s+icon: '🦅', title: 'Альбатрос',/);
});

test('the wing sings and sheds feathers: an opening sound and a sparse trail', () => {
  assert.match(js, /glideOpen\(\) \{\s*\n\s*noise\(/);
  assert.match(js, /const GLIDE_TRAIL_COLOR = new THREE\.Color\(0xf2e9d8\);/);
  assert.match(js, /GLIDE_TRAIL_COLOR, 2,/);
});

test('the help speaks of the wing in both control schemes, searchably', () => {
  assert.match(html, /🪁 Крило \(меню\) — річ польоту в руці, не блок/);
  assert.match(html, /🪁 Крило \(меню ▤\) — річ польоту в руці/);
  // десктоп: кермо — погляд, Space — розкрити
  assert.match(html, /затиснутий <kbd>Space<\/kbd> у падінні розкриває полотно/);
  // сенсор: та сама наука кнопкою ⬆
  assert.match(html, /затиснута ⬆ у падінні розкриває полотно/);
});

test('the debug API serves QA: give, info, hoist and a held jump', () => {
  assert.match(js, /giveGlider: \(\) => \{ assignBlockToSlot\(GLIDER\); return BLOCK_NAMES\[GLIDER\]; \},/);
  assert.match(js, /glideInfo: \(\) => \(\{ gliding: !!player\.gliding,/);
  assert.match(js, /hoistPlayer: \(dy = 25\) => \{/);
  assert.match(js, /holdJump: \(on = true\) => \{ keys\['Space'\] = !!on; return !!keys\['Space'\]; \},/);
});

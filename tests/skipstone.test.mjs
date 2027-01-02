import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the flat pebble exists as an item: id, name, palette', () => {
  assert.match(js, /const PEBBLE = 181;/);
  assert.match(js, /\[PEBBLE\]: 'Плаский камінець',/);
  assert.match(js, /FIREFLY_JAR, KITE, PEBBLE, LIGHTNING_ROD,/);
});

test('the skip physics has honest numbers: speed, gravity, surface, thresholds', () => {
  assert.match(js, /const PEBBLE_SPEED = 16;/);
  assert.match(js, /const PEBBLE_GRAVITY = 20;/);
  assert.match(js, /const PEBBLE_SURF = 0\.88;/);
  assert.match(js, /const PEBBLE_SKIP_VY = 11;/);
  assert.match(js, /const PEBBLE_SKIP_MINH = 5;/);
  assert.match(js, /const PEBBLE_BOUNCE = 0\.45;/);
  assert.match(js, /const PEBBLE_DAMP = 0\.84;/);
  assert.match(js, /const PEBBLE_MIN_HOP = 0\.9;/);
});

test('right-click with the pebble throws it, before the raycast like other throws', () => {
  assert.match(js, /if \(hotbar\[selectedSlot\] === PEBBLE\) \{ throwPebble\(\); return; \}/);
  assert.match(js, /p\.vel\.y \+= 1\.2;\s+\/\/ ледь-ледь угору/);
  assert.match(js, /Sound\.pebbleThrow\(\);\s*\n\s*triggerSwing\(\);/);
});

test('one shared geometry and material serve every pebble in flight', () => {
  assert.match(js, /const PEBBLE_GEO = new THREE\.SphereGeometry\(0\.1, 8, 6\);/);
  assert.match(js, /PEBBLE_GEO\.scale\(1, 0\.38, 1\);/);
  assert.match(js, /const PEBBLE_MAT = new THREE\.MeshLambertMaterial\(\{ color: 0x8d9296 \}\);/);
});

test('a flat fast touch bounces: counter, damping, min hop, splash', () => {
  assert.match(js, /if \(p\.vel\.y < 0 && -p\.vel\.y <= PEBBLE_SKIP_VY &&\s*\n\s*Math\.hypot\(p\.vel\.x, p\.vel\.z\) >= PEBBLE_SKIP_MINH\) \{/);
  assert.match(js, /p\.skips\+\+;/);
  assert.match(js, /p\.pos\.y = plane \+ 0\.02;/);
  assert.match(js, /p\.vel\.y = Math\.max\(PEBBLE_MIN_HOP, -p\.vel\.y \* PEBBLE_BOUNCE\);/);
  assert.match(js, /p\.vel\.x \*= PEBBLE_DAMP;\s*\n\s*p\.vel\.z \*= PEBBLE_DAMP;/);
  assert.match(js, /pebbleSkipSplash\(p\);/);
});

test('only the surface film springs: submerged water sinks the pebble at once', () => {
  assert.match(js, /if \(isWaterId\(blockAt\(cx, cy \+ 1, cz\)\)\) \{ gone = 'sink'; break; \}/);
});

test('too steep or too slow — the pebble sinks; solid ground answers with a clatter', () => {
  assert.match(js, /gone = 'sink';\s+\/\/ надто стрімко чи надто мляво/);
  assert.match(js, /\} else if \(isSolid\(bid\) \|\| doorBlocksCell\(cx, cy, cz\) \|\|\s*\n\s*trapdoorBlocksCell\(cx, cy, cz\) \|\| fenceSolidAtCell\(cx, cy, cz\)\) \{\s*\n\s*gone = 'clatter';/);
  assert.match(js, /if \(gone === 'sink'\) pebbleSink\(p\);\s*\n\s*else if \(gone === 'clatter'\) pebbleClatter\(p\);/);
});

test('the pebble is a toy, not a weapon: it never targets creatures', () => {
  assert.doesNotMatch(js, /pebbleHitEntity/);
  const system = js.slice(js.indexOf('const PEBBLE_SPEED'), js.indexOf('function updatePebbles'));
  assert.doesNotMatch(system, /damageEntity/);
});

test('the verdict of a throw: toast with Ukrainian plural and two achievements', () => {
  assert.match(js, /flashItemName\(`🐸 Жабка: \$\{p\.skips\} \$\{skipWord\(p\.skips\)\}`\);/);
  assert.match(js, /if \(d10 === 1 && d100 !== 11\) return 'стрибок';/);
  assert.match(js, /unlockAch\('skipstone'\);/);
  assert.match(js, /if \(p\.skips >= 5\) unlockAch\('skipfive'\);/);
  assert.match(js, /\{ id: 'skipstone',\s+icon: '🐸', title: 'Жабка',/);
  assert.match(js, /\{ id: 'skipfive',\s+icon: '🌊', title: 'П\\'ять млинців',/);
});

test('the pebble rides the frame loop next to the snowballs', () => {
  assert.match(js, /updateSnowballs\(dt\);\s*\n\s*updatePebbles\(dt\);/);
});

test('every pebble voice is synthesized: throw, skip, plop, clatter', () => {
  assert.match(js, /pebbleThrow\(\) \{/);
  assert.match(js, /pebbleSkip\(n = 1\) \{/);
  assert.match(js, /const up = Math\.min\(n, 8\) \* 70;/);
  assert.match(js, /pebblePlop\(\) \{/);
  assert.match(js, /pebbleClatter\(\) \{/);
});

test('the pebble draws its own icon: pond, ripples, grey flat stone', () => {
  assert.match(js, /if \(id === PEBBLE\) \{/);
  assert.match(js, /\/\/ плаский голиш у польоті/);
});

test('debug API for QA: givePebble, tossPebble, skipInfo', () => {
  assert.match(js, /givePebble: \(\) => \{ assignBlockToSlot\(PEBBLE\); return BLOCK_NAMES\[PEBBLE\]; \},/);
  assert.match(js, /tossPebble: \(vx, vy, vz\) => \{/);
  assert.match(js, /get skipInfo\(\) \{/);
  assert.match(js, /ach: \{ skipstone: achUnlocked\.has\('skipstone'\), skipfive: achUnlocked\.has\('skipfive'\) \},/);
});

test('both control guides teach the skipping game and the search can find it', () => {
  const rows = html.match(/<div>🐸 Жабки[\s\S]*?<\/div>/g) || [];
  assert.equal(rows.length, 2);
  assert.match(rows[0], /П'ять млинців/);
  assert.match(rows[1], /П'ять млинців/);
});

test('world saves stay intact: no pebble state is written into them', () => {
  assert.doesNotMatch(js, /pebbles:\s*\[/);
  assert.doesNotMatch(js, /skips:\s*lastSkip/);
});

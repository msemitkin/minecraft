import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');

test('the spyglass lives in the menu next to the glider, with a name and an icon', () => {
  assert.match(js, /const SPYGLASS = 178;/);
  assert.match(js, /GRAPPLE, GLIDER, SPYGLASS, FIREFLY_JAR, KITE, PEBBLE, LIGHTNING_ROD,/);
  assert.match(js, /\[SPYGLASS\]: 'Далекогляд',/);
  // ПКМ із трубою в руці нічого не ставить — це річ ока, не блок
  assert.match(js, /if \(hotbar\[selectedSlot\] === SPYGLASS\) return;/);
  // процедурна іконка далекогляда
  assert.match(js, /if \(id === SPYGLASS\) \{\s*\n\s*\/\/ Процедурна іконка далекогляда/);
});

test('the lens opens only honestly: alive, tube in hand, button held', () => {
  assert.match(js,
    /const spying = !player\.dead && hotbar\[selectedSlot\] === SPYGLASS && spyHeld;/);
  // ПКМ: з трубою — дивитись, без труби — ставити
  assert.match(js,
    /if \(e\.button === 2\) \{\s*\n\s*\/\/ Далекогляд у руці: затиснута ПКМ дивиться, а не ставить\s*\n\s*if \(hotbar\[selectedSlot\] === SPYGLASS\) spyHeld = true;\s*\n\s*else placeBlock\(\);/);
  assert.match(js, /if \(e\.button === 2\) spyHeld = false;/);
  // сенсор: та сама наука кнопкою ▦
  assert.match(js,
    /if \(hotbar\[selectedSlot\] === SPYGLASS\) \{ spyHeld = true; return; \}\s*\n\s*placeBlock\(\);/);
});

test('the field of view narrows fourfold, smoothly there and smoothly back', () => {
  assert.match(js, /const BASE_FOV = 75;/);
  assert.match(js, /const SPY_FOV = 19;/);
  assert.match(js, /const SPY_ZOOM_RATE = 9;/);
  assert.match(js, /const spyTarget = spying \? SPY_FOV : BASE_FOV;/);
  assert.match(js,
    /camera\.fov \+= \(spyTarget - camera\.fov\) \* Math\.min\(1, SPY_ZOOM_RATE \* dt\);/);
  assert.match(js, /camera\.updateProjectionMatrix\(\);\s*\n\s*\}\s*\n\s*if \(spyVignette\)/);
  assert.match(js, /new THREE\.PerspectiveCamera\(BASE_FOV, innerWidth \/ innerHeight, 0\.1, 1000\)/);
});

test('through the lens the gaze slows down, on mouse and on touch alike', () => {
  assert.match(js, /const sens = 0\.0022 \* \(camera\.fov \/ BASE_FOV\);/);
  assert.match(js, /const tSens = 0\.005 \* \(camera\.fov \/ BASE_FOV\);/);
});

test('the eyepiece ring darkens the rim of sight and folds away with the tube', () => {
  assert.match(js, /const spyVignette = document\.getElementById\('spyglass-vignette'\);/);
  assert.match(js, /spyVignette\.style\.display = spying \? 'block' : 'none';/);
  assert.match(html, /<div id="spyglass-vignette" style="display: none"><\/div>/);
  assert.match(css, /#spyglass-vignette \{\s*\n\s*position: fixed;/);
});

test('two achievements: the first look and a beast forty blocks away', () => {
  assert.match(js, /if \(spying && !player\.spying\) \{ Sound\.spyOpen\(\); unlockAch\('spy'\); \}/);
  assert.match(js, /const SPY_ACH_DIST = 40;/);
  assert.match(js, /if \(a\.health <= 0\) continue;/);
  assert.match(js, /if \(d < SPY_ACH_DIST\) continue;/);
  assert.match(js,
    /if \(\(dx \* _spyDir\.x \+ dy \* _spyDir\.y \+ dz \* _spyDir\.z\) \/ d >= SPY_ACH_COS\) \{\s*\n\s*unlockAch\('hawkeye'\);/);
  assert.match(js, /\{ id: 'spy',\s+icon: '🔭', title: 'Око обрію',/);
  assert.match(js, /\{ id: 'hawkeye',\s+icon: '👁️', title: 'Соколине око',/);
});

test('the dead eye does not look through the lens: die() folds the tube at once', () => {
  // updatePlayer мовчить, доки гравець мертвий — die() складає трубу сам
  assert.match(js,
    /releaseGrapple\(false\);\s*\/\/ мертвий не тримає мотузки\s*\n(\s*(\/\/|reelKite)[^\n]*\n)*\s*spyHeld = false;\s*\n\s*player\.spying = false;\s*\n\s*if \(camera\.fov !== BASE_FOV\) \{ camera\.fov = BASE_FOV; camera\.updateProjectionMatrix\(\); \}\s*\n\s*if \(spyVignette\) spyVignette\.style\.display = 'none';/);
});

test('the brass whispers: an opening sound of tube and glass', () => {
  assert.match(js, /spyOpen\(\) \{\s*\n\s*noise\(/);
});

test('the help speaks of the spyglass in both control schemes, searchably', () => {
  assert.match(html, /🔭 Далекогляд \(меню\) — річ ока в руці, не блок/);
  assert.match(html, /🔭 Далекогляд \(меню ▤\) — річ ока в руці/);
  // десктоп: затиснута ПКМ наближає
  assert.match(html, /затиснута <kbd>ПКМ<\/kbd> наближає обрій учетверо/);
  // сенсор: та сама наука кнопкою ▦
  assert.match(html, /затиснута ▦ наближає обрій учетверо/);
});

test('the debug API serves QA: give, info and a held button', () => {
  assert.match(js, /giveSpyglass: \(\) => \{ assignBlockToSlot\(SPYGLASS\); return BLOCK_NAMES\[SPYGLASS\]; \},/);
  assert.match(js, /spyInfo: \(\) => \(\{ spying: !!player\.spying, fov: \+camera\.fov\.toFixed\(2\),/);
  assert.match(js, /holdSpy: \(on = true\) => \{ spyHeld = !!on; return spyHeld; \},/);
  assert.match(js, /lookAt: \(x, y, z\) => \{/);
  assert.match(js, /sheepAt: \(dx = 45, dz = 0\) => \{/);
});

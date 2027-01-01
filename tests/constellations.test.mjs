import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the constellations have honest numbers: gaze, aim cone, night, scale', () => {
  assert.match(js, /const CONST_READ_TIME = 2\.2;/);
  assert.match(js, /const CONST_AIM_COS = Math\.cos\(0\.16\);/);
  assert.match(js, /const CONST_NIGHT = 0\.5;/);
  assert.match(js, /const CONST_SCALE = 130;/);
  assert.match(js, /const CONST_KEY = 'mineclone:constellations';/);
});

test('six constellations burn in the sky, each with stars and links', () => {
  for (const id of ['plough', 'crane', 'kite', 'boat', 'wolf', 'crown']) {
    assert.match(js, new RegExp(`\\{ id: '${id}', name: '[^']+', icon: '[^']+', az: \\d+, el: \\d+,`));
  }
  assert.match(js, /const CONST_BY_ID = Object\.fromEntries\(CONSTELLATIONS\.map\(\(c\) => \[c\.id, c\]\)\);/);
});

test('the patterns ride the star dome: built from midnight back into local axes', () => {
  assert.match(js, /const MIDNIGHT_ANGLE = Math\.PI \* 1\.5;/);
  assert.match(js, /\.applyAxisAngle\(_constZ, -MIDNIGHT_ANGLE\);/);
  assert.match(js, /starGroup\.add\(new THREE\.LineSegments\(lineGeo, lineMat\)\);/);
  assert.match(js, /starGroup\.add\(new THREE\.Points\(geo, constStarsMat\)\);/);
});

test('reading is honest: spyglass at the eye, deep clear night, no blood sky', () => {
  assert.match(js, /const constReadable = \(\) =>\s*\n\s*!player\.dead && player\.spying && nightVis > CONST_NIGHT &&\s*\n\s*weatherState === 'clear' && !bloodNight;/);
});

test('the gaze accumulates while aimed and resets the moment it wanders', () => {
  assert.match(js, /const aimed = !!dirLocal && dirLocal\.dot\(c\.centerLocal\) >= CONST_AIM_COS;/);
  assert.match(js, /c\.gaze = Math\.min\(CONST_READ_TIME, c\.gaze \+ dt\);/);
  assert.match(js, /if \(before < CONST_READ_TIME && c\.gaze >= CONST_READ_TIME\) readConstellation\(c\);/);
  assert.match(js, /\} else \{\s*\n\s*c\.gaze = 0;\s*\n\s*\}/);
});

test('the lines surface with the gaze and melt away with the night sky', () => {
  assert.match(js, /const target = aimed \? \(constRead\.has\(c\.id\) \? 1 : c\.gaze \/ CONST_READ_TIME\) : 0;/);
  assert.match(js, /c\.lineMat\.opacity = 0\.85 \* c\.glow \* nightVis;/);
  assert.match(js, /constStarsMat\.opacity = Math\.min\(1, starGroup\.userData\.material\.opacity \* 1\.5\);/);
});

test('the atlas belongs to the player, not the world: localStorage, saves intact', () => {
  assert.match(js, /localStorage\.getItem\(CONST_KEY\)/);
  assert.match(js, /localStorage\.setItem\(CONST_KEY, JSON\.stringify\(\[\.\.\.constRead\]\)\)/);
  assert.doesNotMatch(js, /constellations:\s*\[\.\.\.constRead\]/); // не в сейві світу
});

test('first reading gives the Stargazer, all six give the Sky Atlas', () => {
  assert.match(js, /unlockAch\('stargazer'\);/);
  assert.match(js, /if \(constRead\.size >= CONSTELLATIONS\.length\) unlockAch\('skyatlas'\);/);
  assert.match(js, /\{ id: 'stargazer',\s+icon: '✨', title: 'Зоречит',/);
  assert.match(js, /\{ id: 'skyatlas',\s+icon: '🌌', title: 'Небесний атлас',/);
});

test('a re-read constellation tells its name; a new one rings and toasts', () => {
  assert.match(js, /Sound\.constellation\(\);/);
  assert.match(js, /sleepToast\(`✨ Сузір'я «\$\{c\.name\}» прочитано! \(\$\{constRead\.size\}\/\$\{CONSTELLATIONS\.length\}\)`\);/);
  assert.match(js, /flashItemName\(`\$\{c\.icon\} Сузір'я «\$\{c\.name\}»`\);/);
});

test('the debug API serves QA: constInfo, aimConst, setTime, reset', () => {
  assert.match(js, /get constInfo\(\) \{/);
  assert.match(js, /aimConst: \(id\) => \{/);
  assert.match(js, /player\.yaw = Math\.atan2\(-w\.x, -w\.z\);/);
  assert.match(js, /setTime: \(t\) => \{ timeOfDay = \(\(t % DAY_LENGTH\) \+ DAY_LENGTH\) % DAY_LENGTH; \}/);
  assert.equal((js.match(/setTime: \(t\) =>/g) || []).length, 1); // без двійників
  assert.match(js, /resetConstellations: \(\) => \{ constRead\.clear\(\); saveConstellations\(\); return constRead\.size; \}/);
});

test('the frame loop reads the sky each frame, after the ground reads steps', () => {
  assert.match(js, /updateFootprints\(dt\);\s*\n\s*updateConstellations\(dt\);/);
});

test('the help pages teach the new verb on desktop and touch alike', () => {
  const hits = html.match(/✨ Сузір'я —/g) || [];
  assert.equal(hits.length, 2);
  assert.match(html, /перше прочитане дає «Зоречита», всі шість — «Небесний атлас»/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');

test('footprints have honest numbers: cap, lifetimes, fade, tracking thresholds', () => {
  assert.match(js, /const FOOT_MAX = 192;/);
  assert.match(js, /const FOOT_TTL_BEAST = 120;/);
  assert.match(js, /const FOOT_TTL_MOB = 300;/);
  assert.match(js, /const FOOT_FADE = 14;/);
  assert.match(js, /const FOOT_READ_R = 1\.3;/);
  assert.match(js, /const FOOT_TRACK_NEED = 6;/);
  assert.match(js, /const FOOT_TRACK_FIND = 3\.0;/);
});

test('only soft ground remembers steps, and water refuses a print', () => {
  assert.match(js, /const FOOT_SOFT = new Set\(\[GRASS, DIRT, SAND, GRAVEL, SNOW\]\);/);
  assert.match(js, /if \(!FOOT_SOFT\.has\(under\)\) return false;\s*\/\/ камінь не пам'ятає кроків/);
  assert.match(js, /if \(isFluid\(blockAt\(Math\.floor\(px\), by \+ 1, Math\.floor\(pz\)\)\)\) return false;/);
});

test('all prints live in one InstancedMesh with zero outside assets', () => {
  assert.match(js, /const footGeo = new THREE\.CircleGeometry\(0\.5, 10\)\.rotateX\(-Math\.PI \/ 2\);/);
  assert.match(js, /const footMesh = new THREE\.InstancedMesh\(footGeo, footMat, FOOT_MAX\);/);
  assert.match(js, /transparent: true, opacity: 0\.42, depthWrite: false,/);
  assert.match(js, /polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,/);
});

test('each walker stamps alternating feet, and a teleport does not drag a trail', () => {
  assert.match(js, /function footWalk\(e, kind, stride, gap, sx, sz, owner\) \{/);
  assert.match(js, /if \(d2 > 36\) \{\s*\/\/ телепорт\/варп — слід не тягнеться/);
  assert.match(js, /e\._fpX = e\.pos\.x; e\._fpZ = e\.pos\.z; e\._fpSide = -e\._fpSide;/);
});

test('the player prints only on honest ground: alive, afoot, not flying, not riding', () => {
  assert.match(js, /if \(!player\.dead && !player\.flying && !ridingHorse && player\.onGround\) \{\s*\n\s*footWalk\(player, 'player', 0\.85, 0\.14, 0\.14, 0\.22, null\);/);
  assert.match(js, /player\._fpX = null;\s*\/\/ відрив від землі рве ланцюжок кроків/);
});

test('beasts and mobs print too, and a mob print is heavier and lives longer', () => {
  assert.match(js, /footWalk\(a, 'beast', 0\.5 \+ a\.halfW, a\.halfW \* 0\.55, 0\.09 \* k, 0\.13 \* k,\s*\n\s*footTrackable\(a\) \? a : null\);/);
  assert.match(js, /footWalk\(m, 'mob', 0\.8, m\.halfW \* 0\.5, 0\.12 \* k, 0\.18 \* k, null\);/);
  assert.match(js, /p\.ttl = kind === 'mob' \? FOOT_TTL_MOB : FOOT_TTL_BEAST;/);
});

test('only a wild beast is worth tracking', () => {
  assert.match(js, /function footTrackable\(a\) \{\s*\n\s*return !a\.tamed && a\.type !== 'trader' && a\.type !== 'villager' &&\s*\n\s*a\.type !== 'golem';/);
});

test('old prints shrink shut and die; the loop is called from the main frame', () => {
  assert.match(js, /\} else if \(p\.age > p\.ttl - FOOT_FADE\) \{\s*\n\s*footCompose\(i, \(p\.ttl - p\.age\) \/ FOOT_FADE\);/);
  assert.match(js, /updateKite\(dt\);\s*\n\s*updateFootprints\(dt\);/);
});

test('reading prints: a night mob print by day, a wild chain leading to its beast', () => {
  assert.match(js, /if \(p\.kind === 'mob' && p\.night && day\) \{\s*\n\s*footNightRead = true;\s*\n\s*unlockAch\('nightreader'\);/);
  assert.match(js, /if \(footTrackOwner === p\.owner\) footTrackCount\+\+;\s*\n\s*else \{ footTrackOwner = p\.owner; footTrackCount = 1; \}/);
  assert.match(js, /\} else if \(footTrackCount >= FOOT_TRACK_NEED &&\s*\n\s*footTrackOwner\.pos\.distanceTo\(player\.pos\) <= FOOT_TRACK_FIND\) \{\s*\n\s*unlockAch\('tracker'\);/);
});

test('the two achievements exist with their icons', () => {
  assert.match(js, /\{ id: 'tracker',     icon: '👣', title: 'Слідопит',/);
  assert.match(js, /\{ id: 'nightreader', icon: '🕯️', title: 'Читач ночі',/);
});

test('debug API for QA: footInfo, stampPrint, fakeTrail, agePrints, clearFootprints', () => {
  assert.match(js, /get footInfo\(\) \{/);
  assert.match(js, /stampPrint: \(kind = 'mob', \{ night = true, dx = 0\.4, dz = 0, owner = null \} = \{\}\) => \{/);
  assert.match(js, /fakeTrail: \(n = FOOT_TRACK_NEED\) => \{/);
  assert.match(js, /agePrints: \(s = 60\) => \{/);
  assert.match(js, /clearFootprints: \(\) => \{/);
});

test('footprints are guests: no footprint key is written into the save', () => {
  // у сейв не пишеться жодного сліду — пам'ять землі коротка і чесна
  assert.doesNotMatch(js, /footprints:/);
  assert.doesNotMatch(js, /savedGame\.footprints/);
});

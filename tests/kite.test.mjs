import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');

test('the kite has honest numbers: wind limits, leash, lull, front lead', () => {
  assert.match(js, /const KITE = 180;/);
  assert.match(js, /const KITE_MIN_WIND = 0\.25;/);
  assert.match(js, /const KITE_GALE = 0\.65;/);
  assert.match(js, /const KITE_GALE_T = 12;/);
  assert.match(js, /const KITE_DIST_MIN = 4;/);
  assert.match(js, /const KITE_DIST_MAX = 13;/);
  assert.match(js, /const KITE_LULL_T = 3;/);
  assert.match(js, /const KITE_FRONT_LEAD = 45;/);
  assert.match(js, /const KITE_STRING_SEGS = 12;/);
});

test('the kite lives in the menu next to the jar, with a name and an icon', () => {
  assert.match(js, /GRAPPLE, GLIDER, SPYGLASS, FIREFLY_JAR, KITE, PEBBLE, LIGHTNING_ROD,/);
  assert.match(js, /\[KITE\]: 'Повітряний змій',/);
  assert.match(js, /if \(id === KITE\) \{\s*\n\s*\/\/ Процедурна іконка повітряного змія/);
});

test('the wind breathes in two incommensurate rhythms and freshens before a front', () => {
  assert.match(js, /const breath = 0\.5 \+ 0\.3 \* Math\.sin\(windClock \* 0\.13\) \+\s*\n\s*0\.2 \* Math\.sin\(windClock \* 0\.41 \+ 1\.7\);/);
  assert.match(js, /let w = 0\.12 \+ 0\.55 \* breath;/);
  assert.match(js, /if \(weatherState !== 'clear'\) w \+= 0\.25;/);
  assert.match(js, /else if \(stormAhead && weatherTimer <= KITE_FRONT_LEAD\) w \+= 0\.3;/);
  assert.match(js, /windClock \+= dt;\s*\/\/ вітер дихає завжди, навіть коли змій у торбі/);
});

test('the launch is honest: alive, clear weather, open sky, enough wind', () => {
  assert.match(js, /if \(hotbar\[selectedSlot\] === KITE\) \{ toggleKite\(\); return; \}/);
  assert.match(js, /У негоду змія не запускають — нитка мокне, небо гримить/);
  assert.match(js, /Під дахом змію тісно — вийди під відкрите небо/);
  assert.match(js, /Затишшя — змій лежить на руках\. Почекай свіжого подиху/);
  assert.match(js, /unlockAch\('kiteup'\);/);
});

test('the kite is reeled in by storm, roof, lull, death and a hidden hand', () => {
  assert.match(js, /if \(player\.dead \|\| hotbar\[selectedSlot\] !== KITE\) \{ reelKite\(null\); return; \}/);
  assert.match(js, /\{ reelKite\('Негода жене змія додому'\); return; \}/);
  assert.match(js, /\{ reelKite\('Дах урвав небо — нитка змотана'\); return; \}/);
  assert.match(js, /if \(kite\.lullT >= KITE_LULL_T\) \{ reelKite\('Вітер стих — змій сів'\); return; \}/);
  assert.match(js, /reelKite\(null\);\s*\/\/ мертва рука не тримає нитки — змій сідає мовчки/);
});

test('a fresher wind pulls the kite farther and higher on a sagging string', () => {
  assert.match(js, /const dist = KITE_DIST_MIN \+ \(KITE_DIST_MAX - KITE_DIST_MIN\) \* lift;/);
  assert.match(js, /const height = 3\.5 \+ 9 \* lift;/);
  assert.match(js, /const k = 1 - Math\.exp\(-2\.2 \* dt\);\s*\n\s*kite\.pos\.lerp\(_kiteTarget, k\);/);
  assert.match(js, /oy \+ \(kite\.pos\.y - oy\) \* t - Math\.sin\(t \* Math\.PI\) \* sag,/);
});

test('the sail is a diamond with spars and a tail of bows, zero outside assets', () => {
  assert.match(js, /0, 0\.55, 0,\s*-0\.38, 0, 0,\s*0, -0\.65, 0,\s*0\.38, 0, 0,/);
  assert.match(js, /geo\.setIndex\(\[0, 1, 2, 0, 2, 3\]\);/);
  assert.match(js, /color: 0xd8452c, side: THREE\.DoubleSide,/);
  assert.match(js, /color: i % 2 \? 0xf2c14e : 0xe8e4d8, side: THREE\.DoubleSide,/);
});

test('the fresh-wind achievement asks for an unbroken hold', () => {
  assert.match(js, /if \(w >= KITE_GALE\) \{\s*\n\s*kite\.galeT \+= dt;\s*\n\s*if \(kite\.galeT >= KITE_GALE_T\) unlockAch\('kitegale'\);\s*\n\s*\} else \{\s*\n\s*kite\.galeT = 0;\s*\n\s*\}/);
  assert.match(js, /id: 'kiteup',\s*icon: '🪁', title: 'На нитці неба',/);
  assert.match(js, /id: 'kitegale',\s*icon: '🌬️', title: 'Свіжий вітер',/);
});

test('the kite is a guest: no save fields, folded models are disposed', () => {
  // змій не пишеться в сейв — жодного kite у saveGame
  assert.doesNotMatch(js, /kite[^\n]*:\s*[^\n]*,\s*\n[^\n]*weather: \{ state: weatherState/);
  assert.match(js, /kite\.group\.traverse\(\(o\) => \{\s*\n\s*if \(o\.isMesh\) \{ o\.geometry\.dispose\(\); o\.material\.dispose\(\); \}/);
  assert.match(js, /kite\.line\.geometry\.dispose\(\);\s*\n\s*kite\.line\.material\.dispose\(\);/);
});

test('the debug API serves QA: kite to hand, launch, forced wind, honest info', () => {
  assert.match(js, /giveKite: \(\) => \{ assignBlockToSlot\(KITE\); return BLOCK_NAMES\[KITE\]; \},/);
  assert.match(js, /toggleKite: \(\) => \{ toggleKite\(\); return MCDebug\.kiteInfo; \},/);
  assert.match(js, /windForce = v === null \? null : THREE\.MathUtils\.clamp\(\+v, 0, 1\);/);
  assert.match(js, /get windInfo\(\)/);
  assert.match(js, /get kiteInfo\(\)/);
});

test('the kite sounds are native tones: a rising whistle up, a settling one down', () => {
  assert.match(js, /kiteUp\(\) \{\s*\n\s*noise\(\{ dur: 0\.25, gain: 0\.05, type: 'bandpass', freq: 1400, q: 0\.8 \}\);/);
  assert.match(js, /kiteDown\(\) \{\s*\n\s*tone\(\{ freq: 880, dur: 0\.2, type: 'sine', gain: 0\.045, slideTo: 420 \}\);/);
  assert.match(js, /Sound\.kiteUp\(\);/);
  assert.match(js, /Sound\.kiteDown\(\);/);
});

test('the update loop flies the kite right after the fireflies', () => {
  assert.match(js, /updateRainbow\(dt\);\s*\n\s*updateFireflies\(dt\);\s*\n\s*updateKite\(dt\);/);
});

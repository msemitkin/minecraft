import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');

test('the rainbow has honest numbers: life, fade, rain time, sun height, cooldown', () => {
  assert.match(js, /const RAINBOW_LIFE = 75;/);
  assert.match(js, /const RAINBOW_FADE = 6;/);
  assert.match(js, /const RAINBOW_MIN_RAIN = 18;/);
  assert.match(js, /const RAINBOW_SUN = 0\.25;/);
  assert.match(js, /const RAINBOW_COOLDOWN = 240;/);
  assert.match(js, /const POT_GOLD = 3;/);
});

test('the arc is born only honestly: rain just ended, sun high, no arc yet, cooldown passed', () => {
  assert.match(js, /if \(weatherState === 'rain'\) rainbowRainDur \+= dt;/);
  assert.match(js, /if \(rainbowPrevW === 'rain' && weatherState !== 'rain'\) \{/);
  assert.match(js,
    /if \(weatherState === 'clear' && rainbowRainDur >= RAINBOW_MIN_RAIN &&\s*\n\s*dayNightSun >= RAINBOW_SUN && !rainbow && rainbowCooldown <= 0\) \{\s*\n\s*spawnRainbow\(\);/);
  // після згасання — пауза, щоб дощоклик не доїв небо
  assert.match(js, /rainbowCooldown = RAINBOW_COOLDOWN;/);
});

test('the arc stands on the anti-solar side, like a real rainbow', () => {
  assert.match(js, /const az = Math\.atan2\(-sun\.position\.z \/ sl, -sun\.position\.x \/ sl\);/);
  assert.match(js, /rainbowMesh\.lookAt\(0, RAINBOW_C_Y, 0\);/);
  // полотно живе в небесній сцені, разом із сонцем, місяцем і зорями
  assert.match(js, /skyScene\.add\(rainbowMesh\);/);
});

test('the arc breathes in and out, dims at dusk, and returning weather folds it early', () => {
  assert.match(js,
    /const bell = Math\.min\(1, rainbow\.t \/ RAINBOW_FADE, \(RAINBOW_LIFE - rainbow\.t\) \/ RAINBOW_FADE\);/);
  assert.match(js, /const sunK = THREE\.MathUtils\.clamp\(\(dayNightSun - 0\.08\) \/ 0\.2, 0, 1\);/);
  assert.match(js, /rainbowMat\.opacity = 0\.65 \* vis;/);
  assert.match(js,
    /if \(weatherState !== 'clear' && rainbow\.t < RAINBOW_LIFE - RAINBOW_FADE\) \{\s*\n\s*rainbow\.t = RAINBOW_LIFE - RAINBOW_FADE;/);
  assert.match(js,
    /if \(rainbow\.t >= RAINBOW_LIFE \|\| \(rainbow\.t > RAINBOW_FADE && vis <= 0\.02\)\) endRainbow\(\);/);
});

test('the golden pillar stands on dry solid ground, never under water', () => {
  assert.match(js, /if \(sy >= SEA && blockAt\(x, sy \+ 1, z\) === AIR\) pot = \{ x, y: sy, z \};/);
  // кінець у воді — дуга без золота, але з чесним словом господареві
  assert.match(js, /Веселка стала кінцем у воду/);
});

test('the gold is taken up close, alive and in game, and the bag does not overflow', () => {
  assert.match(js, /if \(rainbow\.pot && !rainbow\.collected && gameActive\(\) && !player\.dead\) \{/);
  assert.match(js, /if \(dx \* dx \+ dy \* dy \+ dz \* dz <= POT_REACH \* POT_REACH\) collectRainbowPot\(\);/);
  assert.match(js, /const got = Math\.min\(POT_GOLD, ORE_MAX\.gold - player\.gold\);/);
  assert.match(js, /if \(got > 0\) \{ player\.gold \+= got; updateOreHud\(\); \}/);
  assert.match(js, /торба вщерть повна/);
});

test('two achievements: seeing the arc and reaching its end in time', () => {
  assert.match(js, /\{ id: 'rainbow',\s+icon: '🌈',/);
  assert.match(js, /\{ id: 'rainbowgold', icon: '🪙',/);
  assert.match(js, /unlockAch\('rainbow'\);/);
  assert.match(js, /unlockAch\('rainbowgold'\);/);
});

test('the gold rings with its own chime, and sparkles rise over the pillar', () => {
  assert.match(js, /rainbowGold\(\) \{/);
  assert.match(js, /Sound\.rainbowGold\(\);/);
  assert.match(js, /gravity: -1\.5/);
});

test('the rainbow is a guest: updated every frame, never written into the save', () => {
  assert.match(js, /updateShootingStars\(dt\);\s*\n\s*updateRainbow\(dt\);/);
  // у збереження погоди веселка не пишеться — старі сейви цілі
  assert.doesNotMatch(js, /weather: \{[^}]*rainbow/);
});

test('the debug API serves QA: force an arc, read it, stand over the gold, end it', () => {
  assert.match(js, /makeRainbow: \(dist = 20\) => \{ spawnRainbow\(dist, dist \+ 10\); return MCDebug\.rainbowInfo; \},/);
  assert.match(js, /get rainbowInfo\(\) \{/);
  assert.match(js, /gotoPot: \(\) => \{/);
  assert.match(js, /endRainbow: \(\) => \{ endRainbow\(\); rainbowCooldown = 0; return MCDebug\.rainbowInfo; \},/);
});

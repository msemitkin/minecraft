import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('raincaller is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const RAINCALLER = 163;/);
  assert.match(js, /MUSIC_BOX, PORTAL, BRIDGE, RAINCALLER,/);
  assert.match(js, /\[RAINCALLER\]: 'Дощоклик',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === RAINCALLER\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок RAINCALLER (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === RAINCALLER\) \{\s*\n\s*placeRaincaller\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('the sky obeys only a sustained chant, never a short pulse', () => {
  assert.match(js, /const RAINCALLER_CHANT = 2\.5;/);
  // заклинання накопичує лише безперервний сигнал; обрив скидає його
  assert.match(js, /if \(!r\.on\) \{ r\.chant = 0; continue; \}/);
  assert.match(js, /r\.chant \+= dt;/);
  assert.match(js, /if \(r\.chant < RAINCALLER_CHANT\) continue;\s*\n\s*r\.chant = 0;\s*\n\s*raincallerCommandSky\(r\);/);
  // вхід як у брами: сусідні клітинки з чотирьох боків, ±1 по висоті
  assert.match(js, /function raincallerInputPowered\(r\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
});

test('mode storm calls rain below the snow line and snow above it', () => {
  assert.match(js, /weatherState = r\.y >= SNOW_LINE \? 'snow' : 'rain';/);
  assert.match(js, /weatherTimer = 30 \+ Math\.random\(\) \* 70;\s*\n\s*lightningTimer = 6 \+ Math\.random\(\) \* 14;\s*\n\s*Sound\.raincaller\(true\);/);
});

test('mode clear disperses the clouds and re-rolls the next front honestly', () => {
  // жереб наступного фронту кидається, як у pickWeather — не вигадується
  assert.match(js, /weatherState = 'clear';\s*\n\s*weatherTimer = 50 \+ Math\.random\(\) \* 110;\s*\n\s*stormAhead = Math\.random\(\) < 0\.55;\s+\/\/ жереб фронту після розігнаних хмар/);
  assert.match(js, /Sound\.raincaller\(false\);/);
});

test('while the signal lives the caller holds the sky, gone — the sky is its own', () => {
  assert.match(js, /const RAINCALLER_HOLD = 8;/);
  assert.match(js, /function skyObeysRaincaller\(r\) \{\s*\n\s*return r\.mode === 0 \? weatherState !== 'clear' : weatherState === 'clear';/);
  assert.match(js, /if \(weatherTimer < RAINCALLER_HOLD\) weatherTimer = RAINCALLER_HOLD;/);
  // кристал каже лад і жевріє, поки сигнал живий
  assert.match(js, /r\.gem\.material = \(r\.on \? RC_GEM_ON_MATS : RC_GEM_OFF_MATS\)\[r\.mode\];/);
});

test('RMB cycles the mode and restarts the chant', () => {
  assert.match(js, /function cycleRaincallerMode\(r\) \{\s*\n\s*r\.mode = \(r\.mode \+ 1\) % RAINCALLER_MODES\.length;\s*\n\s*r\.chant = 0;/);
  assert.match(js, /if \(raincallers\.has\(rk\)\) \{ cycleRaincallerMode\(raincallers\.get\(rk\)\); return; \}/);
  assert.match(js, /Дощоклик: лад «\$\{m\.name\}»/);
});

test('position and mode ride into the save, the chant honestly does not', () => {
  assert.match(js, /raincallers: \[\.\.\.raincallers\.values\(\)\]\.map\(\(r\) =>\s*\n\s*\[r\.x, r\.y, r\.z, r\.mode \| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.raincallers\)\) \{/);
  // зіпсований лад із правленого сейву — до негоди
  assert.match(js, /mode = mode === 1 \? 1 : 0;/);
  // заклинання народжується, не відновлюється
  assert.match(js, /raincallers\.set\(key, \{ x, y, z, group: g, gem, mode, on: false, chant: 0 \}\);/);
});

test('the mechanic rebuilds the caller with the same mode, the cell rules know it', () => {
  assert.match(js, /raincaller:\s+\{ map: \(\) => raincallers,\s+args: \(e\) => \[e\.mode \| 0\],\s*\n\s*make: \(x, y, z, a\) => addRaincaller\(x, y, z, a\[0\] \| 0\) \},/);
  // клітинка дощоклика зайнята всюди, де зайнята клітинка плити моста
  const bridgeGuards = (js.match(/bridgePanels\.has\(k\) \|\| raincallers\.has\(k\)/g) || []).length;
  assert.ok(bridgeGuards >= 15, `спільних гардів зайнятости: ${bridgeGuards}`);
  assert.match(js, /bells\.has\(k\) \|\| heralds\.has\(k\) \|\| pistons\.has\(k\) \|\| fans\.has\(k\) \|\| dousers\.has\(k\) \|\| frosters\.has\(k\) \|\| springs\.has\(k\) \|\| trapdoors\.has\(k\) \|\| mortars\.has\(k\) \|\| musicboxes\.has\(k\) \|\| portals\.has\(k\) \|\| bridges\.has\(k\) \|\| bridgePanels\.has\(k\) \|\| raincallers\.has\(k\)/);
  // міцна опора: без неї чи під зайнятою клітинкою — розсипається
  assert.match(js, /if \(isSolid\(blockAt\(r\.x, r\.y, r\.z\)\) \|\| !isSolid\(blockAt\(r\.x, r\.y - 1, r\.z\)\)\) \{\s*\n\s*breakRaincaller\(key\);/);
});

test('two achievements, help in both control schemes and the debug console', () => {
  assert.match(js, /\{ id: 'skyheed',/);
  assert.match(js, /\{ id: 'skyclear',/);
  assert.match(js, /unlockAch\('skyheed'\);/);
  assert.match(js, /unlockAch\('skyclear'\);/);
  assert.match(html, /Дощоклик \(меню\)/);
  assert.match(html, /Дощоклик \(меню ▤\)/);
  for (const name of ['giveRaincaller', 'placeRaincallerAt', 'cycleRaincallerAt',
                      'commandSkyAt', 'raincallerInfo']) {
    assert.ok(js.includes(name), `нема дебаг-помічника ${name}`);
  }
});

test('the caller ticks with the power net and breaks like the other machines', () => {
  assert.match(js, /updateBridges\(dt\);\s*\n\s*\/\/ Дощоклики[^]*?updateRaincallers\(dt\);/);
  assert.match(js, /raincallers\.size === 0/);
  assert.match(js, /if \(raincallers\.has\(key\)\) \{\s*\n\s*breakRaincaller\(key\);\s*\n\s*triggerSwing\(\);\s*\n\s*return;\s*\n\s*\}/);
  assert.match(js, /Sound\.raincaller\(storm\)|raincaller\(storm\) \{/);
});

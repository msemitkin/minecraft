import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');

test('the fireflies have honest numbers: swarms, life, night, reach, bag, jars', () => {
  assert.match(js, /const FIREFLY_JAR = 179;/);
  assert.match(js, /const FIREFLY_SWARM_MAX = 3;/);
  assert.match(js, /const FIREFLY_PER_SWARM = 12;/);
  assert.match(js, /const FIREFLY_LIFE = 55;/);
  assert.match(js, /const FIREFLY_FADE = 4;/);
  assert.match(js, /const FIREFLY_NIGHT = -0\.08;/);
  assert.match(js, /const FIREFLY_CATCH_R = 3\.2;/);
  assert.match(js, /const FIREFLY_BAG_MAX = 8;/);
  assert.match(js, /const FIREFLY_JARS_MAX = 24;/);
  assert.match(js, /const FIREFLY_LIGHT_POOL = 3;/);
});

test('the jar lives in the menu next to the spyglass, with a name and an icon', () => {
  assert.match(js, /GRAPPLE, GLIDER, SPYGLASS, FIREFLY_JAR, KITE, PEBBLE, LIGHTNING_ROD,/);
  assert.match(js, /\[FIREFLY_JAR\]: 'Слоїк світлячків',/);
  assert.match(js, /if \(id === FIREFLY_JAR\) \{\s*\n\s*\/\/ Процедурна іконка слоїка світлячків/);
});

test('swarms are born only honestly: warm clear night, grass, above the sea', () => {
  assert.match(js, /const firefliesActive = \(\) =>\s*\n\s*dayNightSun < FIREFLY_NIGHT && weatherState === 'clear';/);
  assert.match(js, /if \(b !== BIOME\.PLAINS && b !== BIOME\.FOREST\) continue;/);
  assert.match(js, /if \(sy < SEA \|\| blockAt\(x, sy, z\) !== GRASS \|\| blockAt\(x, sy \+ 1, z\) !== AIR\) continue;/);
  assert.match(js, /if \(fireflySwarms\.length < FIREFLY_SWARM_MAX\) tryBirthFireflySwarm\(\);/);
});

test('a swarm breathes in and out, and day or storm folds it early', () => {
  assert.match(js, /if \(!firefliesActive\(\) && s\.t < FIREFLY_LIFE - FIREFLY_FADE\) \{\s*\n\s*s\.t = FIREFLY_LIFE - FIREFLY_FADE;/);
  assert.match(js, /const bell = Math\.min\(1, s\.t \/ FIREFLY_FADE, \(FIREFLY_LIFE - s\.t\) \/ FIREFLY_FADE\);/);
  assert.match(js, /s\.mat\.opacity = 0\.9 \* Math\.max\(0, bell\);/);
  assert.match(js, /if \(s\.t >= FIREFLY_LIFE\) \{ endFireflySwarm\(s\); continue; \}/);
});

test('each firefly blinks in its own rhythm, in a swarm of living points', () => {
  assert.match(js, /blink: 1\.6 \+ Math\.random\(\) \* 2\.2,/);
  assert.match(js, /const bl = 0\.5 \+ 0\.5 \* Math\.sin\(s\.clock \* fl\.blink \+ fl\.blinkPhase\);/);
  assert.match(js, /blending: THREE\.AdditiveBlending,\s*\n\s*\}\);\s*\n\s*const pts = new THREE\.Points\(geo, mat\);/);
});

test('the catch is honest: jar in hand, swarm up close, alive, bag not overflowing', () => {
  assert.match(js, /if \(hotbar\[selectedSlot\] === FIREFLY_JAR && tryCatchFireflies\(\)\) return;/);
  assert.match(js, /let best = null, bestD = FIREFLY_CATCH_R \* FIREFLY_CATCH_R;/);
  assert.match(js, /if \(player\.dead\) return false;/);
  assert.match(js, /if \(player\.fireflies >= FIREFLY_BAG_MAX\) \{\s*\n\s*flashItemName\('Торба повна слоїків зі світлячками'\);/);
  assert.match(js, /Sound\.fireflyCatch\(\);/);
});

test('the jar stands only on solid dry footing and takes one caught swarm', () => {
  assert.match(js, /if \(id === FIREFLY_JAR\) \{\s*\n\s*placeFireflyJar\(hit\);/);
  assert.match(js, /Слоїк порожній — спіймай рій світлячків уночі/);
  assert.match(js, /if \(!isSolid\(blockAt\(x, y - 1, z\)\)\) return false;\s*\n\s*if \(!addFireflyJar\(x, y, z\)\) return false;\s*\n\s*player\.fireflies--;/);
});

test('a placed jar breathes light at night, sleeps by day, and lights from a pool', () => {
  assert.match(js, /j\.glowMat\.opacity = \(night \? 0\.5 : 0\.06\) \* p;/);
  assert.match(js, /const l = new THREE\.PointLight\(0xb8f06a, 0, 7, 1\.7\);/);
  assert.match(js, /l\.intensity = 0\.9 \* \(0\.7 \+ 0\.3 \* Math\.sin\(j\.phase\)\);/);
});

test('ЛКМ returns the jar to the bag, and a lost footing shatters the glass', () => {
  assert.match(js, /if \(fireflyJars\.has\(key\)\) \{\s*\n\s*pickFireflyJar\(key\);/);
  assert.match(js, /Торба повна — світлячки пурхнули на волю/);
  assert.match(js, /if \(isSolid\(blockAt\(j\.x, j\.y, j\.z\)\) \|\| !isSolid\(blockAt\(j\.x, j\.y - 1, j\.z\)\)\) \{\s*\n\s*breakFireflyJar\(key\);/);
  assert.match(js, /Sound\.breakBlock\(GLASS\);\s*\n\s*removeFireflyJar\(key\);/);
});

test('jars claim their cell like any dweller, and other dwellers respect it', () => {
  // слоїк поважає чужі клітинки…
  assert.match(js, /function placeFireflyJar\(hit\) \{[\s\S]*?tripwires\.has\(k\)\) return false;/);
  // …і сам вписаний у чужі перевірки зайнятості
  assert.match(js, /targets\.has\(k\) \|\| tripwires\.has\(k\) \|\| fireflyJars\.has\(k\)/);
});

test('swarms are guests, placed jars are dwellers: only jars go into the save', () => {
  assert.match(js, /fireflyJars: \[\.\.\.fireflyJars\.values\(\)\]\.map\(\(j\) => \[j\.x, j\.y, j\.z\]\),/);
  assert.match(js, /fireflies: player\.fireflies,/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.fireflyJars\)\) \{/);
  assert.doesNotMatch(js, /fireflySwarms[^\n]*savedGame/);
});

test('two achievements: seeing the night lights and catching a living lantern', () => {
  assert.match(js, /\{ id: 'firefly',\s+icon: '✨',/);
  assert.match(js, /\{ id: 'fireflyjar',\s+icon: '🫙',/);
  assert.match(js, /unlockAch\('firefly'\);/);
  assert.match(js, /unlockAch\('fireflyjar'\);/);
});

test('the fireflies are updated every frame, right after the rainbow', () => {
  assert.match(js, /updateRainbow\(dt\);\s*\n\s*updateFireflies\(dt\);/);
});

test('the debug API serves QA: force a swarm, a jar in hand, a full bag, the state', () => {
  assert.match(js, /makeFireflies: \(dist = 4\) => \{/);
  assert.match(js, /giveJar: \(\) => \{ assignBlockToSlot\(FIREFLY_JAR\); return BLOCK_NAMES\[FIREFLY_JAR\]; \},/);
  assert.match(js, /catchFireflies: \(\) => \{ tryCatchFireflies\(\); return MCDebug\.fireflyInfo; \},/);
  assert.match(js, /fillFireflyBag: \(n = FIREFLY_BAG_MAX\) => \{/);
  assert.match(js, /get fireflyInfo\(\) \{/);
});

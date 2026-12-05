import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('herald occupies power cells in every machine guard chain', () => {
  const bellChains = (js.match(/!?bells\.has\(k\)/g) || []).length;
  const hrdChains = (js.match(/!?heralds\.has\(k\)/g) || []).length;
  // кожен ланцюжок, що знає про дзвони, має знати і про сурмачів
  assert.ok(hrdChains >= bellChains,
    `heralds.has: ${hrdChains}, bells.has: ${bellChains}`);
  // і негативні гарди теж парні
  const bellNeg = (js.match(/!bells\.has\(k\)/g) || []).length;
  const hrdNeg = (js.match(/!heralds\.has\(k\)/g) || []).length;
  assert.equal(hrdNeg, bellNeg);
});

test('herald ticks with the power update and counts in the early return', () => {
  // після дзвонів — обоє читають стан минулого кадру
  assert.match(js, /updateBells\(dt\);[\s\S]{0,200}updateHeralds\(dt\);/);
  assert.match(js, /bells\.size === 0 && heralds\.size === 0/);
  assert.match(js, /bells\.size > 0 \|\| heralds\.size > 0/);
  // сурмач — вузол мережі: повзучий дріт його бачить
  assert.match(js, /function powerNodeAt\(x, y, z\) \{[\s\S]{0,2400}heralds\.has\(k\)/);
});

test('the first tick after a save is silent: no invented call', () => {
  assert.match(js,
    /function updateHeralds\(dt\) \{[\s\S]{0,900}if \(h\.inPrev === null\) \{\s*\/\/ перший замір — тихо, без поклику/);
  // поклик лише на фронті і лише з подихом
  assert.match(js, /if \(on && !h\.inPrev && h\.cd <= 0\) trumpetHerald\(h\);/);
  // між покликами сурмач переводить подих
  assert.match(js, /const HERALD_CD = 2;/);
});

test('herald hears every source the bell hears, the clock included', () => {
  const body = js.match(/function heraldInputPowered\(h\) \{[\s\S]{0,2200}\n\}/)[0];
  for (const probe of ['wires.get', 'levers.get', 'plates.get', 'sensors.get',
                       'buttons.get', 'inverters.get', 'latches.get',
                       'observers.get', 'targets.get', 'pigeonposts.get',
                       'weighers.get', 'clocks.get', 'rails.get']) {
    assert.ok(body.includes(probe), `heraldInputPowered не чує ${probe}`);
  }
  // сходинки ±1, як у дзвона
  assert.match(body, /for \(let dy = -1; dy <= 1; dy\+\+\)/);
});

test('the call reaches the player anywhere, with bearing and distance', () => {
  const body = js.match(/function trumpetHerald\(h\) \{[\s\S]{0,1400}\n\}/)[0];
  assert.ok(body.includes('compassName(dx, dz)'));
  assert.match(body, /Math\.round\(Math\.hypot\(dx, dz\)\)/);
  assert.match(body, /sleepToast\(`📯 Сурмач кличе: \$\{HERALD_MODE_NAMES\[h\.mode \| 0\]\} \(\$\{from\}\)`\)/);
  // упритул — чесне «поруч», без нульових метрів
  assert.match(body, /dist < 3 \? 'поруч'/);
  // сурму чути далі за звичайний звук — вухо мережі теж її чує
  assert.match(body, /pingSound\(h\.x \+ 0\.5, h\.y, h\.z \+ 0\.5, 'horn', EAR_HEAR_R \* 2\)/);
});

test('herald survives the save and old saves stay compatible', () => {
  assert.match(js,
    /heralds: \[\.\.\.heralds\.values\(\)\]\.map\(\(h\) =>\s*\n\s*\[h\.x, h\.y, h\.z, h\.fx, h\.fz, h\.mode \| 0\]\)/);
  assert.match(js,
    /if \(savedGame && Array\.isArray\(savedGame\.heralds\)\) \{[\s\S]{0,300}e\.length >= 5/);
  // зіпсоване покликання зі старого чи правленого сейву — до праці
  assert.match(js,
    /function addHerald\([\s\S]{0,700}if \(mode < 0 \|\| mode > 3\) mode = 0;/);
  // межа, щоб збереження не розросталося
  assert.match(js, /heralds\.size >= HERALD_MAX/);
});

test('the mechanic remembers the herald among its devices', () => {
  assert.match(js,
    /herald:\s*\{ map: \(\) => heralds,\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0, e\.mode \| 0\],\s*\n\s*make: \(x, y, z, a\) => addHerald\(x, y, z, a\[0\] \| 0, a\[1\] \| 0, a\[2\] \| 0\) \}/);
});

test('herald lives in the menu with a name and a procedural icon', () => {
  assert.match(js, /const HERALD = 155;/);
  assert.match(js, /\[HERALD\]: 'Сурмач'/);
  assert.match(js, /BELL, HERALD, PISTON,/);
  assert.match(js, /if \(id === HERALD\) \{\s*\n\s*\/\/ Процедурна іконка сурмача/);
  assert.match(js, /if \(id === HERALD\) \{\s*\n\s*placeHerald\(hit\);/);
});

test('cycling the call recolors the pennant and invents no front', () => {
  const body = js.match(/function cycleHerald\(h\) \{[\s\S]{0,800}\n\}/)[0];
  assert.ok(body.includes('h.flag.material = HRL_FLAG_MATS[h.mode]'));
  // гортання не чіпає пам'ять входу — фронт не вигадується і не губиться
  assert.ok(!body.includes('inPrev'));
  assert.match(js, /HERALD_MODE_NAMES = \['⚒ до праці', '🍲 до столу', '⚠️ тривога', '🏠 додому'\]/);
  assert.equal((js.match(/new THREE\.MeshLambertMaterial\(\{ color: 0x[0-9a-f]+ \}\),  \/\/ /g) || []).length >= 4, true);
});

test('two achievements: the first call and the call beyond the horizon', () => {
  assert.match(js, /\{ id: 'heraldcall',\s*icon: '📯'/);
  assert.match(js, /\{ id: 'farcall',\s*icon: '🌄'/);
  assert.match(js, /const HERALD_FAR_D = 48;/);
  assert.match(js, /if \(dist >= HERALD_FAR_D\) unlockAch\('farcall'\);/);
  assert.match(js, /unlockAch\('heraldcall'\);/);
});

test('the horn sound is procedural, like every other sound', () => {
  assert.match(js, /horn\(\) \{[\s\S]{0,500}type: 'sawtooth'/);
  assert.match(js, /Sound\.horn\(\);/);
});

test('help knows the herald, keyboard and touch alike', () => {
  const kbd = html.match(/📯 Сурмач \(меню\) — <kbd>ПКМ<\/kbd>[\s\S]{0,1200}?<\/div>/);
  assert.ok(kbd, 'нема клавіатурної довідки сурмача');
  assert.ok(kbd[0].includes('румбом і відстанню'));
  const tch = html.match(/📯 Сурмач \(меню ▤\) — ▦ поставити[\s\S]{0,600}?<\/div>/);
  assert.ok(tch, 'нема сенсорної довідки сурмача');
});

test('debug console drives the herald for QA', () => {
  for (const probe of ['giveHerald:', 'placeHeraldAt:', 'cycleHeraldAt:',
                       'trumpetHeraldAt:', 'get heraldInfo()']) {
    assert.ok(js.includes(probe), `нема ${probe} у MCDebug`);
  }
});

test('breaking by hand and by lost support both dismantle the herald', () => {
  assert.match(js,
    /if \(heralds\.has\(key\)\) \{\s*\n\s*breakHerald\(key\);\s*\n\s*triggerSwing\(\);/);
  assert.match(js,
    /function updateHeralds\(dt\) \{[\s\S]{0,400}!isSolid\(blockAt\(h\.x, h\.y - 1, h\.z\)\)[\s\S]{0,80}breakHerald\(key\);/);
});

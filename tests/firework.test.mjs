import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('mortar is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const MORTAR = 159;/);
  assert.match(js, /STICKY_PISTON, FAN, SPRINGBOARD, DOUSER, FROSTER, MORTAR, SLUICE,/);
  assert.match(js, /\[MORTAR\]: 'Салютниця',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === MORTAR\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок MORTAR (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === MORTAR\) \{\s*\n\s*placeMortar\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('six charges: five colors and the sixth is a dice; broken saves fall back to crimson', () => {
  assert.match(js, /const MORTAR_CHARGES = \[\s*\n\s*\{ name: 'багряний'/);
  for (const name of ['багряний', 'золотий', 'смарагдовий', 'лазуровий', 'бузковий', 'жереб']) {
    assert.ok(js.includes(`name: '${name}'`), `заряд «${name}»`);
  }
  // зіпсований сейв зрізається до багряного
  assert.match(js, /charge = charge >= 1 && charge <= 5 \? charge : 0;/);
});

test('the mortar fires on the signal front and reloads between shots', () => {
  assert.match(js, /const MORTAR_RELOAD = 1\.5;/);
  assert.match(js, /const front = on && !m\.inPrev;\s*\n\s*m\.inPrev = on;\s*\n\s*if \(front && m\.reload === 0\) fireMortar\(m\);/);
  // перший тик після сейву міряє вхід тихо — салют не вигадується
  assert.match(js, /if \(m\.inPrev === null\) \{\s+\/\/ перший замір — тихо, без пострілу\s*\n\s*m\.inPrev = on;\s*\n\s*continue;\s*\n\s*\}/);
});

test('the mortar has no back: it listens on all four sides, like the bell', () => {
  assert.match(js, /function mortarInputPowered\(m\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
});

test('the dice charge is cast at the moment of the shot, not before', () => {
  assert.match(js, /const charge = m\.charge === 5 \? \(Math\.random\(\) \* 5\) \| 0 : m\.charge;/);
});

test('rockets fly to the apex and burst into a ball of colored sparks', () => {
  assert.match(js, /const MORTAR_APEX = 13;/);
  assert.match(js, /apex: m\.y \+ MORTAR_APEX \+ Math\.random\(\) \* 4,/);
  // стеля над жерлом — чесний розрив об неї
  assert.match(js, /if \(r\.y >= r\.apex \|\| r\.t > 2\.5 \|\|\s*\n\s*isSolid\(blockAt\(Math\.floor\(r\.x\), Math\.floor\(r\.y \+ 0\.3\), Math\.floor\(r\.z\)\)\)\) \{/);
  // куля іскор барви заряду зі світлим осердям
  assert.match(js, /spawnParticles\(r\.x, r\.y, r\.z, r\.color, 42,/);
  assert.match(js, /spawnParticles\(r\.x, r\.y, r\.z, MORTAR_CORE_COLOR, 10,/);
});

test('a salvo outlives its mortar: rockets are ticked before the registry check', () => {
  const body = js.slice(js.indexOf('function updateMortars(dt) {'));
  const rocketsLoop = body.indexOf('for (let i = mortarRockets.length - 1; i >= 0; i--)');
  const sizeCheck = body.indexOf('if (mortars.size === 0) return;');
  assert.ok(rocketsLoop >= 0 && sizeCheck > rocketsLoop,
    'ракети оновлюються до перевірки реєстру');
  // салютниці тикають після міхів, тим самим подихом мережі
  assert.match(js, /updateFans\(dt\);[\s\S]{0,700}\/\/ Салютниці[\s\S]{0,200}updateMortars\(dt\);/);
});

test('position and charge ride into the save; rockets in flight are never saved', () => {
  assert.match(js, /mortars: \[\.\.\.mortars\.values\(\)\]\.map\(\(m\) => \[m\.x, m\.y, m\.z, m\.charge\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.mortars\)\) \{/);
  assert.doesNotMatch(js, /mortarRockets[\s\S]{0,80}JSON|save[\s\S]{0,40}mortarRockets/);
  assert.ok(!js.includes('mortarRockets:'), 'ракети в польоті не їдуть у сейв');
});

test('the mechanic rebuilds the mortar with the same charge, the cell rules know it', () => {
  assert.match(js, /mortar:\s+\{ map: \(\) => mortars,\s+args: \(e\) => \[e\.charge \| 0\],\s*\n\s*make: \(x, y, z, a\) => addMortar\(x, y, z, a\[0\] \| 0\) \},/);
  // клітинка салютниці зайнята всюди, де зайнята клітинка міха
  const pair = (js.match(/fans\.has\(k\) \|\| dousers\.has\(k\) \|\| frosters\.has\(k\) \|\| springs\.has\(k\) \|\| trapdoors\.has\(k\) \|\| mortars\.has\(k\)/g) || []).length;
  assert.ok(pair >= 15, `ланцюжків зайнятості: ${pair}`);
  const neg = (js.match(/!fans\.has\(k\) && !dousers\.has\(k\) && !frosters\.has\(k\) && !springs\.has\(k\) && !trapdoors\.has\(k\) && !mortars\.has\(k\)/g) || []).length;
  assert.equal(neg, 2);
  // тихий вихід updatePower знає і про салютниці, і про залп у повітрі
  assert.match(js, /fans\.size === 0 && dousers\.size === 0 && frosters\.size === 0 && springs\.size === 0 && mortars\.size === 0 && mortarRockets\.length === 0 &&/);
});

test('both achievements and both sounds are in place', () => {
  assert.match(js, /\{ id: 'salute',\s+icon: '🎆', title: 'Свято в небі',/);
  assert.match(js, /\{ id: 'skypainter',\s+icon: '🎇', title: 'Небо у квітах',/);
  assert.match(js, /mortarLaunch\(\) \{/);
  assert.match(js, /firework\(\) \{/);
  assert.match(js, /if \(d < 24\) Sound\.mortarLaunch\(\);/);
  assert.match(js, /if \(d < 90\) Sound\.firework\(\);/);
});

test('the help knows the mortar, on keyboard and on touch', () => {
  assert.match(html, /🎆 Салютниця \(меню\) — <kbd>ПКМ<\/kbd> поставити; фронт сигналу з будь-якого боку/);
  assert.match(html, /🎆 Салютниця \(меню ▤\) — ▦ поставити; фронт сигналу з будь-якого боку/);
  // ПКМ по салютниці гортає заряд
  assert.match(js, /if \(mortars\.has\(mk\)\) \{ cycleMortarCharge\(mortars\.get\(mk\)\); return; \}/);
  assert.match(js, /flashItemName\(`🎆 Салютниця: заряд «\$\{MORTAR_CHARGES\[m\.charge\]\.name\}»`\);/);
});

test('the debug console can give, place, cycle, fire and read mortars', () => {
  assert.match(js, /giveMortar: \(\) => \{ assignBlockToSlot\(MORTAR\); return BLOCK_NAMES\[MORTAR\]; \},/);
  assert.match(js, /placeMortarAt: \(x, y, z, charge = 0\) => \{/);
  assert.match(js, /cycleMortarAt: \(x, y, z\) => \{/);
  assert.match(js, /fireMortarAt: \(x, y, z\) => \{/);
  assert.match(js, /get mortarInfo\(\) \{/);
});

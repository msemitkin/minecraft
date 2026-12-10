import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('portal is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const PORTAL = 161;/);
  assert.match(js, /MUSIC_BOX, PORTAL, HARVESTER,/);
  assert.match(js, /\[PORTAL\]: 'Брама',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === PORTAL\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок PORTAL (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === PORTAL\) \{\s*\n\s*placePortal\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('six channels pair the gates; broken saves fall back to the crimson one', () => {
  assert.match(js, /const PORTAL_CHANNELS = \[\s*\n\s*\{ name: 'багряний'/);
  for (const name of ['багряний', 'золотий', 'смарагдовий', 'лазуровий', 'бузковий', 'білий']) {
    assert.ok(js.includes(`name: '${name}'`), `канал «${name}»`);
  }
  // зіпсований сейв зрізається до багряного
  assert.match(js, /channel = channel >= 1 && channel <= 5 \? channel : 0;/);
  // пара складається самим каналом: інша відчинена брама тієї ж барви
  assert.match(js, /if \(o === g \|\| o\.channel !== g\.channel \|\| !o\.open\) continue;/);
});

test('the gate is open while powered, like the lamp, and listens on all four sides', () => {
  assert.match(js, /function portalInputPowered\(g\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
  assert.match(js, /g\.open = portalInputPowered\(g\);\s*\n\s*g\.swirl\.visible = g\.open;/);
  // вир крутиться, поки брама відчинена
  assert.match(js, /g\.swirl\.rotation\.z \+= dt \* 2\.2;/);
});

test('the gate carries only a fresh step of a walking player into the swirl', () => {
  // гравець у вирі: клітинка брами, ноги біля основи — як у плити
  assert.match(js, /function playerInPortal\(g\) \{\s*\n\s*return Math\.floor\(player\.pos\.x\) === g\.x && Math\.floor\(player\.pos\.z\) === g\.z &&\s*\n\s*player\.pos\.y > g\.y - 0\.35 && player\.pos\.y < g\.y \+ 0\.9;/);
  // верхи, у човні чи у вагонетці вир не бере
  assert.match(js, /if \(!ridingBoat && !ridingHorse && !ridingCart\) \{/);
  // переносить лише свіжий крок у вир — стоячи в брамі-цілі, не смикає
  assert.match(js, /if \(!inGate\) \{ portalWasIn = false; return; \}\s*\n\s*\/\/ Уже стояв[^\n]*\n\s*if \(portalWasIn \|\| portalHold > 0\) return;/);
  assert.match(js, /portalWasIn = true;\s+\/\/ гравець уже у брамі-цілі/);
  // перший тик після завантаження міряє тихо — перенесення не вигадується
  assert.match(js, /if \(portalWasIn === null\) \{\s+\/\/ перший замір — тихо, без перенесення\s*\n\s*portalWasIn = !!inGate;\s*\n\s*return;\s*\n\s*\}/);
});

test('the destination is the nearest other open gate of the same channel', () => {
  assert.match(js, /function portalDest\(g\) \{\s*\n\s*let best = null, bestD = Infinity;/);
  assert.match(js, /const d = \(o\.x - g\.x\) \*\* 2 \+ \(o\.y - g\.y\) \*\* 2 \+ \(o\.z - g\.z\) \*\* 2;/);
  // нема пари — вир гуде, та не несе
  assert.match(js, /const dest = portalDest\(inGate\);\s*\n\s*if \(!dest\) return;/);
});

test('after a carry the gates hold their breath so the way back cannot swallow you', () => {
  assert.match(js, /const PORTAL_HOLD = 1\.5;/);
  assert.match(js, /let portalHold = 0;/);
  assert.match(js, /portalHold = PORTAL_HOLD;/);
  assert.match(js, /if \(portalHold > 0\) portalHold = Math\.max\(0, portalHold - dt\);/);
  // перенесення гасить швидкість — падіння не їде крізь браму
  assert.match(js, /player\.pos\.set\(dest\.x \+ 0\.5, dest\.y \+ 0\.02, dest\.z \+ 0\.5\);\s*\n\s*player\.vel\.set\(0, 0, 0\);/);
});

test('position and channel ride into the save; the breath is never saved', () => {
  assert.match(js, /portals: \[\.\.\.portals\.values\(\)\]\.map\(\(g\) => \[g\.x, g\.y, g\.z, g\.channel\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.portals\)\) \{/);
  assert.ok(!js.includes('portalHold]'), 'подих брам не їде в сейв');
});

test('the mechanic rebuilds the gate with the same channel, the cell rules know it', () => {
  assert.match(js, /portal:\s+\{ map: \(\) => portals,\s+args: \(e\) => \[e\.channel \| 0\],\s*\n\s*make: \(x, y, z, a\) => addPortal\(x, y, z, a\[0\] \| 0\) \},/);
  // клітинка брами зайнята всюди, де зайнята клітинка катеринки
  const pair = (js.match(/musicboxes\.has\(k\) \|\| portals\.has\(k\)/g) || []).length;
  assert.ok(pair >= 15, `ланцюжків зайнятості: ${pair}`);
  const neg = (js.match(/!musicboxes\.has\(k\) && !portals\.has\(k\)/g) || []).length;
  assert.equal(neg, 2);
  // тихий вихід updatePower знає про брами
  assert.match(js, /musicboxes\.size === 0 && portals\.size === 0 &&/);
  // тик брам — після катеринок, тим самим подихом мережі
  assert.match(js, /updateMusicboxes\(dt\);\s*\n\s*\/\/ Брами[\s\S]{0,200}updatePortals\(dt\);/);
});

test('both achievements and the swirl sound are in place', () => {
  assert.match(js, /\{ id: 'gatestep',\s+icon: '🌀', title: 'Крок крізь браму',/);
  assert.match(js, /\{ id: 'farstep',\s+icon: '🗺', title: 'Сім верст умить',/);
  assert.match(js, /portal\(\) \{\s*\n\s*tone\(\{ freq: 520/);
  assert.match(js, /unlockAch\('gatestep'\);/);
  assert.match(js, /if \(Math\.hypot\(dx, dz\) >= 48\) unlockAch\('farstep'\);/);
});

test('the help knows the gate, on keyboard and on touch', () => {
  assert.match(html, /🌀 Брама \(меню\) — <kbd>ПКМ<\/kbd> поставити; поки поруч є сигнал/);
  assert.match(html, /🌀 Брама \(меню ▤\) — ▦ поставити; поки поруч є сигнал/);
  // ПКМ по брамі гортає канал
  assert.match(js, /if \(portals\.has\(gk\)\) \{ cyclePortalChannel\(portals\.get\(gk\)\); return; \}/);
  assert.match(js, /flashItemName\(`🌀 Брама: канал «\$\{PORTAL_CHANNELS\[g\.channel\]\.name\}»`\);/);
});

test('the debug console can give, place, cycle, step through and read gates', () => {
  assert.match(js, /givePortal: \(\) => \{ assignBlockToSlot\(PORTAL\); return BLOCK_NAMES\[PORTAL\]; \},/);
  assert.match(js, /placePortalAt: \(x, y, z, channel = 0\) => \{/);
  assert.match(js, /cyclePortalAt: \(x, y, z\) => \{/);
  assert.match(js, /stepPortalAt: \(x, y, z\) => \{/);
  assert.match(js, /get portalInfo\(\) \{/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('musicbox is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const MUSIC_BOX = 160;/);
  assert.match(js, /STICKY_PISTON, FAN, SPRINGBOARD, DOUSER, FROSTER, MORTAR, SLUICE, MUSIC_BOX,/);
  assert.match(js, /\[MUSIC_BOX\]: 'Катеринка',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === MUSIC_BOX\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок MUSIC_BOX (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === MUSIC_BOX\) \{\s*\n\s*placeMusicbox\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('six tunes: five melodies and the sixth is a dice; broken saves fall back to the lullaby', () => {
  assert.match(js, /const MUSICBOX_TUNES = \[\s*\n\s*\{ name: 'колискова'/);
  for (const name of ['колискова', 'щедрик', 'гопак', 'передзвін', 'веснянка', 'жереб']) {
    assert.ok(js.includes(`name: '${name}'`), `пісня «${name}»`);
  }
  // зіпсований сейв зрізається до колискової
  assert.match(js, /tune = tune >= 1 && tune <= 5 \? tune : 0;/);
  // кожна мелодія — свій крок валика і ноти в межах двох октав нотного блока
  const tunes = js.match(/const MUSICBOX_TUNES = \[[\s\S]*?\n\];/)[0];
  const notes = [...tunes.matchAll(/notes: \[([^\]]*)\]/g)];
  assert.equal(notes.length, 5, 'нотних валиків рівно п\'ять — жереб без нот');
  for (const m of notes) {
    for (const tok of m[1].split(',')) {
      const v = tok.trim();
      if (v === 'null' || v === '') continue;
      const p = Number(v);
      assert.ok(Number.isInteger(p) && p >= 0 && p <= 24, `нота ${v} у межах 0..24`);
    }
  }
});

test('the musicbox starts on the signal front and will not restart mid-song', () => {
  assert.match(js, /const MUSICBOX_BREATH = 0\.8;/);
  assert.match(js, /const front = on && !b\.inPrev;\s*\n\s*b\.inPrev = on;\s*\n\s*if \(front && !b\.song && b\.breath === 0\) startMusicbox\(b\);/);
  // поки пісня звучить — нового запуску нема
  assert.match(js, /function startMusicbox\(b\) \{\s*\n\s*if \(b\.song\) return false;/);
  // перший тик після сейву міряє вхід тихо — мелодія не вигадується
  assert.match(js, /if \(b\.inPrev === null\) \{\s+\/\/ перший замір — тихо, без пісні\s*\n\s*b\.inPrev = on;\s*\n\s*continue;\s*\n\s*\}/);
});

test('the musicbox has no back: it listens on all four sides, like the bell', () => {
  assert.match(js, /function musicboxInputPowered\(b\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
});

test('the dice tune is cast at the moment the song starts, not before', () => {
  assert.match(js, /const tune = b\.tune === 5 \? \(Math\.random\(\) \* 5\) \| 0 : b\.tune;/);
});

test('the song plays note by note: roller spins, rests stay silent, ears hear every note', () => {
  // валик крутиться, поки пісня звучить
  assert.match(js, /b\.roller\.rotation\.x -= dt \* 3;/);
  // пауза — гребінка мовчить такт
  assert.match(js, /if \(pitch === null\) continue;/);
  // кожна нота пінгує вуха, як нотний блок
  assert.match(js, /if \(d < 28\) Sound\.musicbox\(pitch\);\s*\n\s*pingSound\(b\.x \+ 0\.5, b\.y, b\.z \+ 0\.5, 'note'\);/);
  // остання нота відлунала — подих
  assert.match(js, /b\.song = null;\s*\n\s*b\.breath = MUSICBOX_BREATH;/);
});

test('position and tune ride into the save; a song in progress is never saved', () => {
  assert.match(js, /musicboxes: \[\.\.\.musicboxes\.values\(\)\]\.map\(\(b\) => \[b\.x, b\.y, b\.z, b\.tune\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.musicboxes\)\) \{/);
  assert.ok(!js.includes('b.song]'), 'пісня, що звучить, не їде в сейв');
});

test('the mechanic rebuilds the musicbox with the same tune, the cell rules know it', () => {
  assert.match(js, /musicbox:\s+\{ map: \(\) => musicboxes,\s+args: \(e\) => \[e\.tune \| 0\],\s*\n\s*make: \(x, y, z, a\) => addMusicbox\(x, y, z, a\[0\] \| 0\) \},/);
  // клітинка катеринки зайнята всюди, де зайнята клітинка салютниці
  const pair = (js.match(/mortars\.has\(k\) \|\| musicboxes\.has\(k\)/g) || []).length;
  assert.ok(pair >= 15, `ланцюжків зайнятості: ${pair}`);
  const neg = (js.match(/!mortars\.has\(k\) && !musicboxes\.has\(k\)/g) || []).length;
  assert.equal(neg, 2);
  // тихий вихід updatePower знає про катеринки
  assert.match(js, /mortarRockets\.length === 0 && musicboxes\.size === 0 &&/);
  // тик катеринок — після салютниць, тим самим подихом мережі
  assert.match(js, /updateMortars\(dt\);\s*\n\s*\/\/ Катеринки[\s\S]{0,200}updateMusicboxes\(dt\);/);
});

test('both achievements and the comb sound are in place', () => {
  assert.match(js, /\{ id: 'serenade',\s+icon: '🎼', title: 'Мережа співає',/);
  assert.match(js, /\{ id: 'duet',\s+icon: '🎶', title: 'Дует',/);
  assert.match(js, /musicbox\(pitch = 0\) \{/);
  assert.match(js, /unlockAch\('serenade'\);/);
  assert.match(js, /if \(playing >= 2\) unlockAch\('duet'\);/);
});

test('the help knows the musicbox, on keyboard and on touch', () => {
  assert.match(html, /🎼 Катеринка \(меню\) — <kbd>ПКМ<\/kbd> поставити; фронт сигналу з будь-якого боку/);
  assert.match(html, /🎼 Катеринка \(меню ▤\) — ▦ поставити; фронт сигналу з будь-якого боку/);
  // ПКМ по катеринці гортає пісню
  assert.match(js, /if \(musicboxes\.has\(xk\)\) \{ cycleMusicboxTune\(musicboxes\.get\(xk\)\); return; \}/);
  assert.match(js, /flashItemName\(`🎼 Катеринка: пісня «\$\{MUSICBOX_TUNES\[b\.tune\]\.name\}»`\);/);
});

test('the debug console can give, place, cycle, play and read musicboxes', () => {
  assert.match(js, /giveMusicbox: \(\) => \{ assignBlockToSlot\(MUSIC_BOX\); return BLOCK_NAMES\[MUSIC_BOX\]; \},/);
  assert.match(js, /placeMusicboxAt: \(x, y, z, tune = 0\) => \{/);
  assert.match(js, /cycleMusicboxAt: \(x, y, z\) => \{/);
  assert.match(js, /playMusicboxAt: \(x, y, z\) => \{/);
  assert.match(js, /get musicboxInfo\(\) \{/);
});

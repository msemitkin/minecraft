import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('listener occupies power cells in every machine guard chain', () => {
  const clkChains = (js.match(/!?clocks\.has\(k\)/g) || []).length;
  const lsnChains = (js.match(/!?listeners\.has\(k\)/g) || []).length;
  // кожен ланцюжок, що знає про дзиґарі, має знати і про слухачів
  assert.ok(lsnChains >= clkChains - 2,
    `listeners.has: ${lsnChains}, clocks.has: ${clkChains}`);
});

test('listener ticks before the BFS so the network hears a fresh answer', () => {
  assert.match(js, /updateClocks\(dt\);[\s\S]{0,300}updateListeners\(dt\);/);
  // і раховується в ранньому поверненні updatePower, поруч із джерелами
  assert.match(js, /clocks\.size === 0 && listeners\.size === 0/);
});

test('listener pulse behaves like a button: seeds the BFS with the button flag', () => {
  assert.match(js,
    /for \(const ln of listeners\.values\(\)\) \{\s*\n\s*if \(ln\.pressed\) queue\.push\(\[ln\.x, ln\.y, ln\.z, 0, false, true, false, null\]\);/);
  // живить лампи, поки живе імпульс, і відчиняє двері, як кнопка
  assert.match(js,
    /for \(const ln of listeners\.values\(\)\) \{\s*\n\s*if \(ln\.pressed\) live\.add\(lampKey\(ln\.x, ln\.y, ln\.z\)\);/);
  assert.match(js,
    /for \(const ln of listeners\.values\(\)\) \{\s*\n\s*if \(!ln\.pressed\) continue;\s*\n\s*for \(const n of powerNeighbours\(ln\.x, ln\.y, ln\.z\)\) \{\s*\n\s*need\.set\(n\.tag, n\);\s*\n\s*btnNeed\.add\(n\.tag\);/);
});

test('machines next to an answering listener read it as a live source', () => {
  const readers = (js.match(/if \(ln && ln\.pressed\) return true;/g) || []).length;
  const latchStyle = (js.match(/if \(ln && ln\.pressed\) on = true;/g) || []).length;
  assert.ok(readers + latchStyle >= 14,
    `прямих читачів слухача: ${readers + latchStyle}`);
});

test('the whistle reaches every listener from anywhere, before the raycast', () => {
  // свисток спрацьовує до raycast — свист у небо теж кличе
  assert.match(js,
    /if \(hotbar\[selectedSlot\] === WHISTLE\) \{ blowWhistle\(\); return; \}/);
  // кожен слухач світу чує — без перевірки відстані
  assert.match(js,
    /function blowWhistle\(\) \{[\s\S]{0,700}for \(const l of listeners\.values\(\)\) \{\s*\n\s*pulseListener\(l\);/);
  // між свистами гравець переводить подих — мережа не захлинається
  assert.match(js, /const WHISTLE_CD = 1\.5;/);
  assert.match(js,
    /if \(now - whistleAt < WHISTLE_CD \* 1000\) return;/);
});

test('the answer is honest: a pulse that fades by itself like a button', () => {
  assert.match(js, /const LISTENER_PULSE = 1\.5;/);
  assert.match(js,
    /function updateListeners\(dt\) \{[\s\S]{0,700}if \(l\.t <= 0\) \{\s*\/\/ імпульс згас сам — тихо, як у кнопки/);
  // імпульс не зберігається: сейв пише лише місце й напрям вушка
  assert.match(js,
    /listeners: \[\.\.\.listeners\.values\(\)\]\.map\(\(l\) =>\s*\n\s*\[l\.x, l\.y, l\.z, l\.fx, l\.fz\]\),/);
});

test('answering behaves like a button press: notes ring and dynamite lights', () => {
  assert.match(js,
    /function pulseListener\(l\) \{[\s\S]{0,600}for \(const n of powerNotesAround\(l\.x, l\.y, l\.z\)\) strikeNote\(n\);/);
  assert.match(js,
    /function pulseListener\(l\) \{[\s\S]{0,700}igniteTntAround\(l\.x, l\.y, l\.z\);/);
});

test('listener saves with facing and old saves stay compatible', () => {
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.listeners\)\)/);
  assert.match(js,
    /if \(Array\.isArray\(e\) && e\.length >= 5\) \{\s*\n\s*addListener\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0, e\[4\] \| 0\);/);
  // зіпсований напрям із правленого сейву — вушко на схід
  assert.match(js,
    /function addListener\(x, y, z, fx = 1, fz = 0\) \{[\s\S]{0,400}fx = 1; fz = 0;/);
});

test('the mechanic remembers the listener among its kinds', () => {
  assert.match(js,
    /listener:\s*\{ map: \(\) => listeners,\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0\],/);
});

test('listener and whistle are in the build menu with names and icons', () => {
  assert.match(js, /const LISTENER = 156;/);
  assert.match(js, /const WHISTLE = 157;/);
  assert.match(js, /\[LISTENER\]: 'Слухач',/);
  assert.match(js, /\[WHISTLE\]: 'Свисток',/);
  assert.match(js, /BELL, HERALD, LISTENER, WHISTLE, PISTON,/);
  assert.match(js, /if \(id === LISTENER\) \{\s*\n\s*\/\/ Процедурна іконка слухача/);
  assert.match(js, /if \(id === WHISTLE\) \{\s*\n\s*\/\/ Процедурна іконка свистка/);
});

test('two achievements: the heard whistle and the far whistle', () => {
  assert.match(js, /id: 'whistleheard'/);
  assert.match(js, /id: 'farwhistle'/);
  assert.match(js, /const LISTENER_FAR_D = 48;/);
  assert.match(js, /if \(heard\) unlockAch\('whistleheard'\);/);
  assert.match(js, /if \(n > 0 && far >= LISTENER_FAR_D\) unlockAch\('farwhistle'\);/);
});

test('the whistle sound is procedural, like every other sound', () => {
  assert.match(js, /whistle\(\) \{[\s\S]{0,400}slideTo: 3100/);
  assert.match(js, /Sound\.whistle\(\);/);
  // і вуха двору чують свист, як усякий звук
  assert.match(js,
    /pingSound\(player\.pos\.x, player\.pos\.y, player\.pos\.z, 'whistle', EAR_HEAR_R\);/);
});

test('help knows the listener and the whistle, keyboard and touch alike', () => {
  const kbd = html.match(/🐚 Слухач \(меню\) — <kbd>ПКМ<\/kbd>[\s\S]{0,1200}?<\/div>/);
  assert.ok(kbd, 'нема клавіатурної довідки слухача');
  assert.ok(kbd[0].includes('свисток'));
  const tch = html.match(/🐚 Слухач \(меню ▤\) — ▦ поставити[\s\S]{0,600}?<\/div>/);
  assert.ok(tch, 'нема сенсорної довідки слухача');
});

test('debug console drives the listener for QA', () => {
  for (const probe of ['giveListener:', 'giveWhistle:', 'placeListenerAt:',
                       'blowWhistleNow:', 'pulseListenerAt:', 'get listenerInfo()']) {
    assert.ok(js.includes(probe), `нема ${probe} у MCDebug`);
  }
});

test('breaking by hand and by lost support both dismantle the listener', () => {
  assert.match(js,
    /if \(listeners\.has\(key\)\) \{\s*\n\s*breakListener\(key\);\s*\n\s*triggerSwing\(\);/);
  assert.match(js,
    /function updateListeners\(dt\) \{[\s\S]{0,400}!isSolid\(blockAt\(l\.x, l\.y - 1, l\.z\)\)[\s\S]{0,80}breakListener\(key\);/);
});

test('a right click on the listener gives the same honest pulse', () => {
  assert.match(js,
    /if \(listeners\.has\(lsk\)\) \{ pulseListener\(listeners\.get\(lsk\)\); return; \}/);
});

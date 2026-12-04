import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('clock occupies power cells in every machine guard chain', () => {
  const wghChains = (js.match(/!?weighers\.has\(k\)/g) || []).length;
  const clkChains = (js.match(/!?clocks\.has\(k\)/g) || []).length;
  // кожен ланцюжок, що знає про вагарів, має знати і про дзиґарі
  assert.ok(clkChains >= wghChains - 2,
    `clocks.has: ${clkChains}, weighers.has: ${wghChains}`);
});

test('clock ticks before the BFS so the network hears a fresh chime', () => {
  assert.match(js, /updateWeighers\(dt\);[\s\S]{0,400}updateClocks\(dt\);/);
  // і раховується в ранньому поверненні updatePower, поруч із джерелами
  assert.match(js, /weighers\.size === 0 && clocks\.size === 0/);
});

test('clock pulse behaves like a button: seeds the BFS with the button flag', () => {
  assert.match(js,
    /for \(const c of clocks\.values\(\)\) \{\s*\n\s*if \(c\.pressed\) queue\.push\(\[c\.x, c\.y, c\.z, 0, false, true, false, null\]\);/);
  // живить лампи, поки живе імпульс, і відчиняє двері, як кнопка
  assert.match(js,
    /for \(const c of clocks\.values\(\)\) \{\s*\n\s*if \(c\.pressed\) live\.add\(lampKey\(c\.x, c\.y, c\.z\)\);/);
  assert.match(js,
    /for \(const c of clocks\.values\(\)\) \{\s*\n\s*if \(!c\.pressed\) continue;\s*\n\s*for \(const n of powerNeighbours\(c\.x, c\.y, c\.z\)\) \{\s*\n\s*need\.set\(n\.tag, n\);\s*\n\s*btnNeed\.add\(n\.tag\);/);
});

test('machines next to a chiming clock read it as a live source', () => {
  const readers = (js.match(/if \(ck && ck\.pressed\) return true;/g) || []).length;
  const latchStyle = (js.match(/if \(ck && ck\.pressed\) on = true;/g) || []).length;
  assert.ok(readers + latchStyle >= 14,
    `прямих читачів дзиґаря: ${readers + latchStyle}`);
});

test('the first tick after a save or a cycle is silent: no invented chime', () => {
  assert.match(js,
    /function updateClocks\(dt\) \{[\s\S]{0,1600}if \(c\.prev === null\) \{\s*\/\/ перший тик — тихо, без фронту/);
  // ПКМ гортає будильник і скидає відлік тихо
  assert.match(js,
    /function cycleClock\(c\) \{[\s\S]{0,300}c\.prev = null;/);
  assert.match(js, /const CLOCK_ALARM_F = \[0, 0\.25, 0\.5, 0\.75\];/);
});

test('the chime is honest: fires only when the hand crosses the alarm mark', () => {
  assert.match(js,
    /const step = \(cur - c\.prev \+ DAY_LENGTH\) % DAY_LENGTH;\s*\n\s*const toAlarm = \(alarm - c\.prev \+ DAY_LENGTH\) % DAY_LENGTH;/);
  assert.match(js, /if \(toAlarm > 0 && toAlarm <= step\) chimeClock\(c\);/);
  // імпульс згасає сам, як у кнопки, і не зберігається в сейві
  assert.match(js, /const CLOCK_PULSE = 1\.5;/);
  assert.match(js,
    /function updateClocks\(dt\) \{[\s\S]{0,1400}if \(c\.t <= 0\) \{\s*\/\/ імпульс згас сам — тихо, як у кнопки/);
});

test('chiming behaves like a button press: notes ring and dynamite lights', () => {
  assert.match(js,
    /function chimeClock\(c\) \{[\s\S]{0,700}for \(const n of powerNotesAround\(c\.x, c\.y, c\.z\)\) strikeNote\(n\);/);
  assert.match(js,
    /function chimeClock\(c\) \{[\s\S]{0,800}igniteTntAround\(c\.x, c\.y, c\.z\);/);
  assert.match(js, /function chimeClock\(c\) \{[\s\S]{0,500}Sound\.bell\(\);/);
});

test('clock saves with facing and alarm mode and old saves stay compatible', () => {
  assert.match(js,
    /clocks: \[\.\.\.clocks\.values\(\)\]\.map\(\(c\) =>\s*\n\s*\[c\.x, c\.y, c\.z, c\.fx, c\.fz, c\.mode \| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.clocks\)\)/);
  // зіпсований будильник зі старого чи правленого сейву — світанок
  assert.match(js, /if \(mode < 0 \|\| mode > 3\) mode = 0;/);
});

test('the mechanic remembers the clock among its kinds', () => {
  assert.match(js,
    /clock:\s*\{ map: \(\) => clocks,\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0, e\.mode \| 0\],/);
});

test('clock is in the build menu with a name, an icon and two achievements', () => {
  assert.match(js, /const CLOCK = 154;/);
  assert.match(js, /\[CLOCK\]: 'Дзиґар',/);
  assert.match(js, /BUTTON, CLOCK, LATCH/);
  assert.match(js, /if \(id === CLOCK\) \{\s*\n\s*\/\/ Процедурна іконка дзиґаря/);
  assert.match(js, /id: 'chimed',/);
  assert.match(js, /id: 'midnightchime',/);
  assert.match(js, /if \(\(c\.mode \| 0\) === 3\) unlockAch\('midnightchime'\);/);
});

test('clock appears in both control guides', () => {
  assert.match(html, /🕰 Дзиґар \(меню\)/);
  assert.match(html, /🕰 Дзиґар \(меню ▤\)/);
  assert.match(html, /натиснута самим часом/);
});

test('clock cycles its alarm by RMB and is a power node', () => {
  assert.match(js,
    /if \(clocks\.has\(clk\)\) \{ cycleClock\(clocks\.get\(clk\)\); return; \}/);
  // дзиґар — вузол мережі: линва бачить його, як і вагаря
  assert.match(js, /weighers\.has\(k\) \|\| clocks\.has\(k\)/);
});

test('the hand walks the face once a day and the mark shows the alarm', () => {
  assert.match(js, /c\.hand\.rotation\.x = \(f - 0\.25\) \* Math\.PI \* 2;/);
  assert.match(js, /mark\.rotation\.x = \(CLOCK_ALARM_F\[mode \| 0\] - 0\.25\) \* Math\.PI \* 2;/);
  assert.match(js, /const CLOCK_MODE_NAMES = \['🌅 світанок', '☀️ полудень', '🌇 смеркання', '🌙 північ'\];/);
});

test('debug helpers exist for the clock', () => {
  assert.match(js, /giveClock: \(\) => \{ assignBlockToSlot\(CLOCK\);/);
  assert.match(js, /placeClockAt: \(x, y, z, fx = 1, fz = 0, mode = 0\) => \{/);
  assert.match(js, /cycleClockAt: \(x, y, z\) => \{/);
  assert.match(js, /get clockInfo\(\)/);
});

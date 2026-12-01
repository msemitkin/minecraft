import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('loader is wired into every machine guard chain next to pigeonposts', () => {
  const pgpChains = (js.match(/!?pigeonposts\.has\(/g) || []).length;
  const ldrChains = (js.match(/!?loaders\.has\(/g) || []).length;
  // кожен ланцюжок, що знає про голубники, має знати і про вантажників
  // (власні секції машин дають кожній кілька додаткових згадок)
  assert.ok(ldrChains >= pgpChains - 8,
    `loaders.has: ${ldrChains}, pigeonposts.has: ${pgpChains}`);
});

test('loader ticks with the network right after the porters', () => {
  assert.match(js, /updatePorters\(dt\);[\s\S]{0,300}updateLoaders\(dt\);/);
  // і раховується в ранньому поверненні updatePower, поруч із голубниками
  assert.match(js, /loaders\.size === 0 && pigeonposts\.size === 0/);
});

test('loader is edge-triggered like the porter: one parcel per signal front', () => {
  assert.match(js,
    /if \(on && !l\.inPrev\) loaderCarry\(l\);\s*\/\/ фронт сигналу — крам у дорогу/);
  // перший замір після сейву — тихий, перевалка не вигадується
  assert.match(js,
    /if \(l\.inPrev === null\) \{\s*\/\/ перший замір — тихо, без краму/);
});

test('the chute direction decides the mode: cart in front loads, chest in front unloads', () => {
  // попереду вагонетка — вантажимо зі скрині поруч
  assert.match(js,
    /const cart = loaderFrontCart\(l\);\s*\n\s*if \(cart\) \{/);
  // попереду скриня — вивантажуємо з вагонетки поруч
  assert.match(js,
    /const dest = loaderFrontChest\(l\);\s*\n\s*if \(!dest\) return;/);
  // рука МCDebug та фронт ходять одним спільним loaderCarry
  const carriers = (js.match(/loaderCarry\(l\)/g) || []).length;
  assert.ok(carriers >= 2, `викликів loaderCarry: ${carriers}`);
});

test('a cart carries one kind of goods up to its stack of 16', () => {
  assert.match(js, /const CART_CARGO_MAX = 16;/);
  // повний ящик чесно відмовляє
  assert.match(js,
    /if \(cart\.cargo && \(cart\.cargo\.n \| 0\) >= CART_CARGO_MAX\) return; \/\/ ящик повний/);
  // ящик уже везе якийсь вид — лише той самий вид
  assert.match(js,
    /const want = cart\.cargo && \(cart\.cargo\.n \| 0\) > 0 \? cart\.cargo\.kind : null;/);
});

test('the exchange is atomic: full shelf or empty source leaves goods where they were', () => {
  // повна полиця призначення — вивантаження чесно чекає
  assert.match(js,
    /if \(\(dest\.store\[kind\] \|\| 0\) >= CHEST_STACK\) return;\s*\/\/ полиця повна/);
  // порожні комори поруч — вантаження чесно чекає
  assert.match(js, /if \(!pick\) return;\s*\/\/ порожні комори поруч/);
});

test('cart cargo survives the save and old saves stay compatible', () => {
  // вантаж пишеться в сейв лише коли він є — старий формат без вантажу
  assert.match(js,
    /carts: carts\.map\(\(c\) => \(c\.cargo && \(c\.cargo\.n \| 0\) > 0\)/);
  // відновлення читає вид і число, клампить до стосу вагонетки
  assert.match(js,
    /cart\.cargo = \{ kind: e\[3\], n: Math\.min\(CART_CARGO_MAX, e\[4\] \| 0\) \};/);
  // вантажники зберігаються з напрямом жолоба й лічбою
  assert.match(js,
    /loaders: \[\.\.\.loaders\.values\(\)\]\.map\(\(l\) =>\s*\n\s*\[l\.x, l\.y, l\.z, l\.fx, l\.fz, l\.moved \| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.loaders\)\)/);
});

test('breaking a loaded cart honestly pours the goods into the bag', () => {
  // добро йде в торбу до її капу
  assert.match(js,
    /const room = Math\.max\(0, \(g\.max \| 0\) - \(player\[kind\] \| 0\)\);/);
  // решта, що не влізла, лишається у вагонетці — вагонетка не ламається
  assert.match(js,
    /flashItemName\(`\$\{g\.icon\} Торба повна — решта краму лишається у вагонетці`\);\s*\n\s*return;/);
});

test('the mechanic remembers the loader among its kinds', () => {
  assert.match(js,
    /loader:\s*\{ map: \(\) => loaders,\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0, e\.moved \| 0\],/);
});

test('loader is in the build menu with a name, an icon and two achievements', () => {
  assert.match(js, /const LOADER = 151;/);
  assert.match(js, /\[LOADER\]: 'Вантажник',/);
  assert.match(js, /PIGEONPOST, LOADER, OBSERVER/);
  assert.match(js, /if \(id === LOADER\) \{\s*\n\s*\/\/ Процедурна іконка вантажника/);
  assert.match(js, /id: 'cargo',/);
  assert.match(js, /id: 'cargoline',/);
  assert.match(js, /if \(l\.moved >= LOADER_LINE_N\) unlockAch\('cargoline'\);/);
});

test('loader appears in both control guides', () => {
  assert.match(html, /🚃 Вантажник \(меню\)/);
  assert.match(html, /🚃 Вантажник \(меню ▤\)/);
  assert.match(html, /залізниця вперше возить крам без рук/);
});

test('loader rotates like the porter and is a power node', () => {
  assert.match(js,
    /if \(loaders\.has\(lk\)\) \{ rotateLoader\(loaders\.get\(lk\)\); return; \}/);
  // вантажник — вузол мережі: линва бачить його, як і носія
  assert.match(js, /pigeonposts\.has\(k\) \|\| loaders\.has\(k\) \|\|\s*observers\.has\(k\)/);
});

test('debug helpers exist for the loader', () => {
  assert.match(js, /giveLoader: \(\) => \{ assignBlockToSlot\(LOADER\);/);
  assert.match(js, /placeLoaderAt: \(x, y, z, fx = 1, fz = 0\) => \{/);
  assert.match(js, /rotateLoaderAt: \(x, y, z\) => \{/);
  assert.match(js, /loaderCarryAt: \(x, y, z\) => \{/);
  assert.match(js, /get loaderInfo\(\)/);
  assert.match(js, /get cartCargo\(\)/);
});

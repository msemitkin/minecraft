import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the dice of the next front is cast ahead of time, with the same odds', () => {
  // жереб застосовується, а не кидається в мить закінчення таймера
  assert.match(js, /function pickWeather\(\) \{[\s\S]{0,400}if \(stormAhead\) \{/);
  // шанси ті самі, що й були: кожен ясний відтинок — одна чесна монета 0.55
  const rolls = (js.match(/stormAhead = Math\.random\(\) < 0\.55;/g) || []).length;
  assert.ok(rolls >= 2, `кидків жереба: ${rolls}`);
  // прямий перехід до негоди більше не кидає монету в останню мить
  assert.doesNotMatch(js,
    /if \(weatherState === 'clear'\) \{\s*\n\s*if \(Math\.random\(\) < 0\.55\) \{/);
});

test('the barometer honestly hears falling pressure, and only ahead of the front', () => {
  assert.match(js, /const BARO_LEAD = 25;/);
  // чує лише ясним небом, лише кинутий жереб і лише близький фронт
  assert.match(js,
    /const pressureFalling = \(\) =>\s*\n\s*weatherState === 'clear' && stormAhead && weatherTimer <= BARO_LEAD;/);
  // kind 5 у sensorActive, з чесним оберненим режимом «затишшя»
  assert.match(js,
    /const sensorActive = \(s\) => s\.kind === 5\s*\n\s*\? \(s\.mode === 1 \? !pressureFalling\(\) : pressureFalling\(\)\)/);
});

test('the forecast survives the save and is reborn, not invented, in old saves', () => {
  // жереб їде в сейв разом із погодою
  assert.match(js,
    /weather: \{ state: weatherState, timer: weatherTimer, intensity: weatherIntensity,\s*\n\s*next: stormAhead \? 'storm' : 'clear' \},/);
  // старий сейв без поля кидає жереб наново — не вигадує й не губить
  assert.match(js,
    /let stormAhead = _savedW\?\.next === 'storm' \|\|\s*\n\s*\(_savedW\?\.next !== 'clear' && Math\.random\(\) < 0\.55\);/);
});

test('barometer is a sixth sensor kind: clamp, placement and the menu know it', () => {
  // addSensor приймає kind 5 (і зрізає сміття з правлених сейвів до світла);
  // верхня межа росте з новими видами — нині останній вид 6 (лозоход)
  assert.match(js, /kind: kind >= 1 && kind <= 6 \? kind : 0/);
  // ПКМ із барометром у руці ставить датчик виду 5
  assert.match(js, /if \(id === BAROMETER\) \{\s*\n\s*placeSensor\(hit, 5\);\s*\n\s*return;\s*\n\s*\}/);
  // меню (Tab) — поруч із рідними датчиками, з іменем і процедурною іконкою
  assert.match(js, /const BAROMETER = 158;/);
  assert.match(js, /STOCK_SENSOR, BAROMETER, WEIGHER/);
  assert.match(js, /\[BAROMETER\]: 'Барометр',/);
  const icons = (js.match(/if \(id === BAROMETER\) \{/g) || []).length;
  assert.ok(icons >= 2, `гілок BAROMETER (встановлення + іконка): ${icons}`);
});

test('the crystal has its own looks and both modes have honest names', () => {
  assert.match(js, /const BARO_STORM_MAT = new THREE\.MeshLambertMaterial/);
  assert.match(js, /const BARO_CALM_MAT = new THREE\.MeshLambertMaterial/);
  // applySensorLook знає вид 5 перед усіма старшими
  assert.match(js,
    /function applySensorLook\(s\) \{\s*\n\s*if \(s\.kind === 5\) \{\s*\n\s*s\.eye\.material = s\.mode === 1\s*\n\s*\? \(s\.active \? BARO_CALM_ON_MAT : BARO_CALM_MAT\)\s*\n\s*: \(s\.active \? BARO_STORM_ON_MAT : BARO_STORM_MAT\);/);
  // ПКМ пояснює обидва режими людською мовою
  assert.match(js, /Барометр: режим «негода йде» — сигнал, коли тиск падає перед бурею/);
  assert.match(js, /Барометр: режим «затишшя» — сигнал, поки небо нічого не віщує/);
});

test('two achievements: the omen itself and the forecast come true', () => {
  assert.match(js, /\{ id: 'barometer',\s+icon: '📉', title: 'Віщун',/);
  assert.match(js, /\{ id: 'truestorm',\s+icon: '🌩', title: 'Справджений прогноз',/);
  // «Віщун» — коли барометр сам подав сигнал у мережу, як решта датчиків
  assert.match(js, /unlockAch\(s\.kind === 5 \? 'barometer' : s\.kind === 4 \? 'stocksense'/);
  // «Справджений прогноз» — негода прийшла, поки кристал ще світився
  assert.match(js,
    /if \(stormAhead\) \{[\s\S]{0,400}if \(s\.kind === 5 && s\.mode === 0 && s\.active\) \{\s*\n\s*unlockAch\('truestorm'\);/);
});

test('the debug console can hold the weather by hand and read the needle', () => {
  assert.match(js, /giveBarometer: \(\) => \{ assignBlockToSlot\(BAROMETER\); return BLOCK_NAMES\[BAROMETER\]; \},/);
  assert.match(js, /placeBarometerAt: \(x, y, z, mode = 0\) => \{\s*\n\s*if \(!placeSensor\(\{ prev: \[x, y, z\] \}, 5\)\) return false;/);
  assert.match(js, /baroInfo: \(\) => \[\.\.\.sensors\.values\(\)\]\.filter\(\(s\) => s\.kind === 5\)/);
  assert.match(js, /setForecast: \(storm = true, inSec = 10\) => \{/);
  // sensorInfo називає вид і режими словами
  assert.match(js, /kind: s\.kind === 5 \? 'барометр'/);
  assert.match(js, /mode: s\.kind === 5 \? \(s\.mode === 1 \? 'затишшя' : 'негода йде'\)/);
});

test('the help knows the barometer, on keyboard and on touch, and search finds it', () => {
  const entries = (html.match(/Барометр \(меню/g) || []).length;
  assert.equal(entries, 2, `довідкових рядків: ${entries}`);
  assert.match(html, /режим «негода йде»\/«затишшя»/);
  assert.match(html, /«негода йде»\/«затишшя», ⛏ — розібрати/);
});

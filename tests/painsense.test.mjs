import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('painsense is the tenth sensor kind: clamp, placement and the menu know it', () => {
  // addSensor приймає kind 9 (і зрізає сміття з правлених сейвів до світла)
  assert.match(js, /kind: kind >= 1 && kind <= 9 \? kind : 0/);
  // ПКМ із болечутом у руці ставить датчик виду 9
  assert.match(js, /if \(id === PAINSENSE\) \{\s*\n\s*placeSensor\(hit, 9\);\s*\n\s*return;\s*\n\s*\}/);
  // меню (Tab) — поруч із водочутом, з іменем і процедурною іконкою
  assert.match(js, /const PAINSENSE = 174;/);
  assert.match(js, /WATERSENSE, PAINSENSE, EAR/);
  assert.match(js, /\[PAINSENSE\]: 'Болечут',/);
  const icons = (js.match(/if \(id === PAINSENSE\) \{/g) || []).length;
  assert.ok(icons >= 2, `гілок PAINSENSE (встановлення + іконка): ${icons}`);
});

test('the little heart honestly feels the master: same circle as the lifesense', () => {
  // те саме коло, яким чуйник чує живе — брати міряють двір однаково
  assert.match(js, /const PAIN_SENSE_R = 3\.5;/);
  assert.match(js, /const LIFE_SENSE_R = 3\.5;/);
  // поріг голоду — той самий, що спиняє природне загоєння
  assert.match(js, /const PAIN_HUNGER_T = 16;/);
  assert.match(js, /player\.sinceHurt > 4 && !headWater && player\.hunger >= 16/);
  // мертвий господар поза колом чуття: кристал мовчить, а не кричить
  assert.match(js,
    /const playerInPainReach = \(s\) =>\s*\n\s*!player\.dead &&/);
  // рана важливіша за голод; кристал пам'ятає, що чув, і чи чув взагалі
  assert.match(js,
    /if \(player\.health < MAX_HEALTH\) \{\s*\n\s*s\.acheSrc = 'рана';\s*\n\s*s\.everAche = true;\s*\n\s*return true;/);
  assert.match(js,
    /if \(player\.hunger < PAIN_HUNGER_T\) \{\s*\n\s*s\.acheSrc = 'голод';\s*\n\s*s\.everAche = true;\s*\n\s*return true;/);
  // цілому й ситому господареві кристал чесно не докучає
  assert.match(js, /s\.acheSrc = null;\s*\n\s*return false;\s*\n\}/);
});

test('kind 9 in sensorActive, with an honest inverted mode', () => {
  assert.match(js,
    /const sensorActive = \(s\) => s\.kind === 9\s*\n\s*\? \(s\.mode === 1 \? !acheNearby\(s\) : acheNearby\(s\)\)/);
});

test('the little heart has its own looks and both modes have honest names', () => {
  assert.match(js, /const ACHE_SENSE_MAT = new THREE\.MeshLambertMaterial/);
  assert.match(js, /const HALE_SENSE_MAT = new THREE\.MeshLambertMaterial/);
  // applySensorLook знає вид 9
  assert.match(js,
    /if \(s\.kind === 9\) \{\s*\n\s*s\.eye\.material = s\.mode === 1\s*\n\s*\? \(s\.active \? HALE_SENSE_ON_MAT : HALE_SENSE_MAT\)\s*\n\s*: \(s\.active \? ACHE_SENSE_ON_MAT : ACHE_SENSE_MAT\);/);
  // ПКМ пояснює обидва режими людською мовою
  assert.match(js, /Болечут: режим «біль» — сигнал, поки господареві поруч дошкуляє рана чи голод/);
  assert.match(js, /Болечут: режим «гарт» — сигнал, поки нікому поруч не дошкуляє/);
});

test('two achievements: the heart fed the network, and heard the pain pass', () => {
  assert.match(js, /\{ id: 'painsense',\s+icon: '💔', title: 'Чую біль',/);
  assert.match(js, /\{ id: 'mended',\s+icon: '💖', title: 'Загоєно',/);
  // перше — лише коли сигнал справді пішов у мережу (як в інших датчиків)
  assert.match(js,
    /else if \(s\.kind === 9\) unlockAch\('painsense'\);/);
  // друге — лише в режимі «гарт», лише коли кристал РАНІШЕ чув біль
  // (everAche) і господар ДОСІ стоїть у колі цілий: стан, не фронт
  assert.match(js,
    /if \(s\.kind === 9 && s\.mode === 1 && now && s\.everAche &&\s*\n\s*playerInPainReach\(s\)\) \{\s*\n\s*unlockAch\('mended'\);/);
});

test('the painsense rides the save and the mechanic rebuilds it, like its kin', () => {
  // датчики їдуть у сейв із видом — болечут у тому самому списку
  assert.match(js,
    /sensors: \[\.\.\.sensors\.values\(\)\]\.map\(\(s\) => \[s\.x, s\.y, s\.z, s\.mode, s\.kind\]\),/);
  // відновлення читає вид п'ятим полем — старі сейви без нього цілі
  assert.match(js, /addSensor\(e\[0\], e\[1\], e\[2\], e\[3\] \| 0, e\[4\] \| 0\);/);
  // механік відбудовує датчики з режимом і видом — болечут серед них
  assert.match(js,
    /sensor:\s+\{ map: \(\) => sensors,\s+args: \(e\) => \[e\.mode \| 0, e\.kind \| 0\],/);
  // спільна межа датчиків згадує й болечута
  assert.match(js, /вогнечутом, водочутом і болечутом/);
});

test('sensorInfo names the little heart and its modes in human words', () => {
  assert.match(js, /: s\.kind === 9 \? 'болечут'/);
  assert.match(js, /: s\.kind === 9 \? \(s\.mode === 1 \? 'гарт' : 'біль'\)/);
});

test('the help explains the little heart on both desktop and touch, and search finds it', () => {
  assert.match(html, /💔 Болечут \(меню\) — <kbd>ПКМ<\/kbd> поставити на тверду опору; третій сторожовий вхід мережі/);
  assert.match(html, /режим «біль»\/«гарт» \(сигнал, поки нікому поруч не дошкуляє\)/);
  assert.match(html, /💔 Болечут \(меню ▤\) — ▦ поставити; чує біль господаря/);
});

test('the debug API lets QA wound, starve, heal and read the heart', () => {
  assert.match(js, /givePainsense: \(\) => \{ assignBlockToSlot\(PAINSENSE\); return BLOCK_NAMES\[PAINSENSE\]; \},/);
  assert.match(js, /placePainsenseAt: \(x, y, z, mode = 0\) => \{\s*\n\s*if \(!placeSensor\(\{ prev: \[x, y, z\] \}, 9\)\) return false;/);
  assert.match(js, /painsenseInfo: \(\) => \[\.\.\.sensors\.values\(\)\]\.filter\(\(s\) => s\.kind === 9\)/);
  // рану завдає hurtMe чесним damagePlayer, гоїть healMe; голод — рідний setHunger
  assert.match(js, /hurtMe: \(n = 4\) => \{\s*\n\s*damagePlayer\(Math\.max\(1, n \| 0\), 'debug'\);/);
  assert.match(js, /healMe: \(\) => \{\s*\n\s*player\.health = MAX_HEALTH;\s*\n\s*player\.hunger = MAX_HUNGER;/);
  assert.match(js, /setHunger: \(h = 0\) => \{/);
});

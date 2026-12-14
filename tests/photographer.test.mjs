import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('photographer is in the menu with a name, an id and a procedural icon', () => {
  assert.match(js, /const PHOTOGRAPHER = 165;/);
  assert.match(js, /RAINCALLER, ECHOER, PHOTOGRAPHER, HARVESTER,/);
  assert.match(js, /\[PHOTOGRAPHER\]: 'Світлописець',/);
  // гілки встановлення з руки та іконки
  const branches = (js.match(/if \(id === PHOTOGRAPHER\) \{/g) || []).length;
  assert.ok(branches >= 2, `гілок PHOTOGRAPHER (встановлення + іконка): ${branches}`);
  assert.match(js, /if \(id === PHOTOGRAPHER\) \{\s*\n\s*placePhotographer\(hit\);\s*\n\s*return;\s*\n\s*\}/);
});

test('a front snaps a real frame: sky pass, world pass, pixels into the frame', () => {
  // кадр малюється, як головний екран: небо першим проходом, світ другим
  assert.match(js, /renderer\.setRenderTarget\(PHOTO_TARGET\);/);
  assert.match(js, /renderer\.setClearColor\(skyColor\);/);
  assert.match(js, /PHOTO_SKY_CAM\.quaternion\.copy\(PHOTO_CAM\.quaternion\);\s*\n\s*renderer\.render\(skyScene, PHOTO_SKY_CAM\);\s*\n\s*renderer\.clearDepth\(\);\s*\n\s*renderer\.render\(scene, PHOTO_CAM\);/);
  // своя тумба ховається з кадру і вертається
  assert.match(js, /p\.group\.visible = false;/);
  assert.match(js, /renderer\.setRenderTarget\(null\);\s*\n\s*p\.group\.visible = true;/);
  // пікселі перекладаються перевернуті по вертикалі, альфа чесно 255
  assert.match(js, /const src = \(PHOTO_RES - 1 - row\) \* PHOTO_RES \* 4;/);
  assert.match(js, /img\.data\[i\] = 255;/);
  // кольори світлини в sRGB — і таргет, і полотно рамки
  assert.match(js, /PHOTO_TARGET\.texture\.colorSpace = THREE\.SRGBColorSpace;/);
  assert.match(js, /tex\.colorSpace = THREE\.SRGBColorSpace;/);
});

test('exposure guards the shutter and the first tick after load is quiet', () => {
  assert.match(js, /const PHOTO_COOLDOWN = 1\.0;/);
  // витримка: без неї клацу нема, шалений дзиґар не змилить плівку
  assert.match(js, /if \(p\.cool > 0\) return false;\s*\n\s*p\.cool = PHOTO_COOLDOWN;/);
  // перший замір тихий — фронт після завантаження не вигадується
  assert.match(js, /if \(p\.inPrev === null\) \{\s+\/\/ перший замір — тихо, без фронту/);
  // фронт сигналу — клац, якщо витримка минула
  assert.match(js, /if \(on && !p\.inPrev && p\.cool <= 0\) snapPhotographer\(p, false\);/);
  // вхід як у відлунника: сусідні клітинки з чотирьох боків, ±1 по висоті
  assert.match(js, /function photographerInputPowered\(p\) \{\s*\n\s*for \(const \[ox, oz\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) \{/);
});

test('the lens faces where the player looked and the facing is sanitized', () => {
  // лінза дивиться туди, куди дивився гравець у мить встановлення
  assert.match(js, /function placePhotographer\(hit\) \{[\s\S]{0,400}-Math\.sin\(player\.yaw\)/);
  assert.match(js, /g\.rotation\.y = Math\.atan2\(fx, fz\);/);
  // зіпсований напрям із сейву — строго одна вісь, інакше на схід
  assert.match(js, /function sanitizePhotoFacing\(fx, fz\) \{/);
  assert.match(js, /if \(Math\.abs\(fx\) \+ Math\.abs\(fz\) !== 1\) return \[1, 0\];/);
});

test('position, facing and the photo ride into the save; a corrupt photo is blank film', () => {
  assert.match(js, /photographers: \[\.\.\.photographers\.values\(\)\]\.map\(\(p\) =>\s*\n\s*\[p\.x, p\.y, p\.z, p\.fx, p\.fz, p\.photoData \|\| 0\]\),/);
  assert.match(js, /if \(savedGame && Array\.isArray\(savedGame\.photographers\)\) \{/);
  // зіпсована світлина з правленого сейву — чиста плівка
  assert.match(js, /function sanitizePhotoData\(s\) \{/);
  assert.match(js, /if \(!s\.startsWith\('data:image\/png;base64,'\)\) return null;/);
  assert.match(js, /const PHOTO_DATA_MAX = 49152;/);
  // витримка і спалах у сейв не їдуть — народжуються тихими
  assert.match(js, /cool: 0, flash: 0, inPrev: null \}/);
});

test('the mechanic rebuilds the photographer with the same photo in the frame', () => {
  assert.match(js, /photographer: \{ map: \(\) => photographers,\s*\n\s*args: \(e\) => \[e\.fx \| 0, e\.fz \| 0, e\.photoData \|\| 0\],/);
  assert.match(js, /make: \(x, y, z, a\) => addPhotographer\(x, y, z, a\[0\] \| 0, a\[1\] \| 0, a\[2\] \|\| null\) \},/);
});

test('losing support or a block in the cell breaks the photographer honestly', () => {
  assert.match(js, /function updatePhotographers\(dt\) \{[\s\S]{0,400}isSolid\(blockAt\(p\.x, p\.y, p\.z\)\) \|\| !isSolid\(blockAt\(p\.x, p\.y - 1, p\.z\)\)/);
  // ЛКМ розбирає, полотно світлини в кожного своє — чесно звільняється
  assert.match(js, /if \(photographers\.has\(key\)\) \{\s*\n\s*breakPhotographer\(key\);/);
  assert.match(js, /p\.tex\.dispose\(\);/);
  // клітинка світлописця зайнята для інших приладів і блоків
  const chains = (js.match(/photographers\.has\(k\)/g) || []).length;
  assert.ok(chains >= 19, `ланцюгів зайнятості зі світлописцем: ${chains}`);
});

test('achievements, help and the debug console know the photographer', () => {
  assert.match(js, /id: 'photoshot',\s*icon: '📷'/);
  assert.match(js, /id: 'phototrap',\s*icon: '🖼'/);
  // рукотворний клац — лише перша світлина; фронт мережі — ще й фотопастка
  assert.match(js, /unlockAch\('photoshot'\);\s*\n\s*if \(!byHand\) unlockAch\('phototrap'\);/);
  assert.match(js, /givePhotographer: \(\) => \{ assignBlockToSlot\(PHOTOGRAPHER\);/);
  assert.match(js, /placePhotographerAt: \(x, y, z, fx = 1, fz = 0\) => \{/);
  assert.match(js, /snapPhotographerAt: \(x, y, z\) => \{/);
  assert.match(js, /get photographerInfo\(\) \{/);
  // довідка керування: клавіатурна й сенсорна
  assert.match(html, /📷 Світлописець \(меню\) — <kbd>ПКМ<\/kbd> поставити \(лінза — куди дивишся\)/);
  assert.match(html, /📷 Світлописець \(меню ▤\) — ▦ поставити/);
});

test('the photographer ticks with the power network, after the echoers', () => {
  assert.match(js, /updateEchoers\(dt\);\s*\n\s*\/\/ Світлописці: опора, витримка й клац на фронті — після відлунників,\s*\n\s*\/\/ з тих самих причин: читають стан минулого кадру\s*\n\s*updatePhotographers\(dt\);/);
  assert.match(js, /echoers\.size === 0 && photographers\.size === 0 &&/);
  assert.match(js, /const PHOTOGRAPHER_MAX = 8;/);
});

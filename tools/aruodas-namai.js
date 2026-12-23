/* ARUODO KOPIJUOTOJAS: 20 sunkių tipinių Lietuvos namų specifikacijos (docs/aruodas/namai/*.json).
   Tai TIPAI (ne konkrečių skelbimų kopijos): matmenys sugalvoti pagal tipinius tokių namų planus, tekstų ir nuotraukų iš skelbimų nėra.
   Formatas – docs/aruodas/FORMATAS.md. Paleidimas: node tools/aruodas-namai.js  (perrašo docs/aruodas/namai/). */
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'docs', 'aruodas', 'namai');
fs.mkdirSync(OUT, { recursive: true });
const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const houses = [];
function house(id, name, type, hard, build) {
  const h = { format: 'aruodas-namas/1', id, name, type, hard, units: 'cm', tolerance: 10, levels: [], rooms: [], openings: [], stairs: [], roof: null, roofs: [], features: [], site: { w: 3000, d: 3500 } };
  let n = { r: 0, o: 0, s: 0, f: 0 };
  const api = {
    level: (idx, height, slab, extra) => h.levels.push(Object.assign({ idx, height, slab: slab == null ? 30 : slab }, extra || {})),
    room: (level, type, name, pts, extra) => { const r = Object.assign({ id: 'r' + ++n.r, level, type, name, pts: pts.length === 4 && typeof pts[0] === 'number' ? R(...pts) : pts }, extra || {}); h.rooms.push(r); return r.id; },
    win: (level, x, y, w, hh, sill, style, extra) => h.openings.push(Object.assign({ id: 'o' + ++n.o, level, kind: 'window', style: style || 'single', x, y, w, h: hh, sill }, extra || {})),
    door: (level, x, y, w, type, extra) => h.openings.push(Object.assign({ id: 'o' + ++n.o, level, kind: 'door', type, x, y, w, h: 210, sill: 0 }, extra || {})),
    stairs: (level, cat, x, y, rot, w, d, extra) => h.stairs.push(Object.assign({ id: 's' + ++n.s, level, cat, x, y, rot, w, d }, extra || {})),
    roof: (o) => (h.roof = o), part: (o) => h.roofs.push(o),
    feat: (kind, o) => h.features.push(Object.assign({ id: 'f' + ++n.f, kind }, o || {})),
    site: (o) => Object.assign(h.site, o), set: (o) => Object.assign(h, o),
  };
  build(api);
  houses.push(h);
}

/* 01 – SPLIT-LEVEL: pusės aukšto lygiai (0 / −140 / +140 / +310), du skirtingo aukščio stogai */
house('01-split-level', 'Pusės aukšto lygių namas (split-level) su garažu apatiniame pusaukštyje', 'split-level',
  ['4 grindų lygiai kas 140–170 cm', 'trumpi laiptai tarp lygių (8 pakopos)', 'du dvišlaičiai stogai skirtinguose aukščiuose', 'garažas 140 cm žemiau įėjimo'], (a) => {
  a.level(0, 280, 30); a.level(1, 260, 30);
  // sparnas A (z = 0): gyvenamoji dalis
  a.room(0, 'living', 'Svetainė', [0, 0, 800, 600], { floorZ: 0, ceilH: 280 });
  a.room(0, 'kitchen', 'Virtuvė', [0, 600, 500, 400], { floorZ: 0, ceilH: 280 });
  a.room(0, 'hall', 'Holas su laiptais', [500, 600, 300, 400], { floorZ: 0, ceilH: 280 });
  // sparnas B apačia (z = −140): garažas ir ūkinė dalis
  a.room(0, 'garage', 'Garažas', [800, 0, 800, 600], { floorZ: -140, ceilH: 250 });
  a.room(0, 'tech', 'Katilinė', [800, 600, 400, 400], { floorZ: -140, ceilH: 250 });
  a.room(0, 'laundry', 'Skalbykla', [1200, 600, 400, 400], { floorZ: -140, ceilH: 250 });
  // sparnas B viršus (z = +140): miegamieji
  a.room(1, 'bedroom', 'Miegamasis 1', [800, 0, 400, 500], { floorZ: 140, ceilH: 260 });
  a.room(1, 'bedroom', 'Miegamasis 2', [1200, 0, 400, 500], { floorZ: 140, ceilH: 260 });
  a.room(1, 'corridor', 'Koridorius', [800, 500, 800, 150], { floorZ: 140, ceilH: 260 });
  a.room(1, 'bath', 'Vonia', [800, 650, 300, 350], { floorZ: 140, ceilH: 260 });
  a.room(1, 'kids', 'Vaikų kambarys', [1100, 650, 500, 350], { floorZ: 140, ceilH: 260 });
  // sparnas A viršus (z = +310): tėvų miegamasis virš svetainės dalies
  a.room(1, 'bedroom', 'Tėvų miegamasis', [0, 0, 800, 450], { floorZ: 310, ceilH: 250 });
  a.room(1, 'bath', 'Tėvų vonia', [0, 450, 400, 250], { floorZ: 310, ceilH: 250 });
  a.room(1, 'wardrobe', 'Drabužinė', [400, 450, 400, 250], { floorZ: 310, ceilH: 250 });
  a.stairs(0, 'stairs-straight', 750, 700, 0, 100, 200, { fromZ: 0, toZ: 140, risers: 8, note: 'iš holo į miegamųjų lygį' });
  a.stairs(0, 'stairs-straight', 750, 900, 180, 100, 200, { fromZ: 0, toZ: -140, risers: 8, note: 'iš holo į garažo lygį' });
  a.stairs(1, 'stairs-straight', 750, 550, 0, 100, 230, { fromZ: 140, toZ: 310, risers: 10, note: 'iš miegamųjų lygio į tėvų lygį' });
  a.door(0, 650, 1000, 100, 'ext-classic'); a.door(0, 500, 800, 90, 'int-flat'); a.door(0, 650, 600, 120, 'opening');
  a.door(0, 1200, 0, 250, 'garage'); a.door(0, 1000, 600, 80, 'int-flat'); a.door(0, 1200, 800, 80, 'int-flat');
  a.door(1, 1000, 500, 80, 'int-flat'); a.door(1, 1400, 500, 80, 'int-flat'); a.door(1, 950, 650, 80, 'int-flat'); a.door(1, 1350, 650, 80, 'int-flat');
  a.door(1, 600, 450, 80, 'int-flat'); a.door(1, 200, 450, 80, 'int-flat');
  a.win(0, 300, 0, 240, 150, 85, 'triple'); a.win(0, 0, 300, 300, 230, 0, 'hst'); a.win(0, 250, 1000, 150, 150, 85, 'double'); a.win(0, 1600, 800, 60, 60, 150, 'single');
  a.win(1, 1000, 0, 150, 150, 85, 'double'); a.win(1, 1400, 0, 150, 150, 85, 'double'); a.win(1, 1600, 825, 150, 150, 85, 'double'); a.win(1, 950, 1000, 60, 90, 140, 'single');
  a.win(1, 400, 0, 240, 150, 85, 'triple'); a.win(1, 0, 575, 60, 90, 140, 'single');
  a.roof({ type: 'gable', pitch: 25, overhang: 50, ridge: 'x', eaveZ: 590, over: 'sparnas A (x 0–800)' });
  a.part({ rooms: ['Miegamasis 1', 'Miegamasis 2', 'Koridorius', 'Vonia', 'Vaikų kambarys'], type: 'gable', pitch: 25, overhang: 50, ridge: 'x', eaveZ: 430, note: 'sparno B stogas 160 cm žemiau' });
  a.feat('split-level', { levelsZ: [-140, 0, 140, 310] });
  a.feat('ramp', { to: 'Garažas', dropCm: 95, note: 'įvaža į garažą žemiau žemės (žemė −45)' });
});

/* 02 – L PLANAS SU ĮSTRIŽA SIENA: 45° kampas, du susikertantys dvišlaičiai stogai (sąlaja) */
house('02-L-istriza', 'L formos vienaaukštis su 45° nupjautu vidiniu kampu ir terasa kampe', 'L planas su įstrižomis sienomis',
  ['įstriža (45°) siena su stiklinėmis durimis', 'du statmeni dvišlaičiai stogai su sąlaja', 'penkiakampiai kambariai', 'terasa vidiniame kampe'], (a) => {
  a.level(0, 290, 30);
  a.room(0, 'living', 'Svetainė', [[0, 0], [700, 0], [700, 450], [550, 600], [0, 600]]);
  a.room(0, 'kitchen', 'Virtuvė-valgomasis', [[700, 0], [1300, 0], [1300, 600], [850, 600], [700, 450]]);
  a.room(0, 'hall', 'Prieškambaris', [550, 600, 300, 300]);
  a.room(0, 'corridor', 'Koridorius', [850, 600, 150, 900]);
  a.room(0, 'bedroom', 'Miegamasis 1', [1000, 600, 300, 450]);
  a.room(0, 'bath', 'Vonia', [1000, 1050, 300, 250]);
  a.room(0, 'bedroom', 'Miegamasis 2', [1000, 1300, 300, 400]);
  a.room(0, 'kids', 'Vaikų kambarys', [850, 1500, 150, 200], { note: 'siauras 1,5 m kambarys koridoriaus gale' });
  a.room(0, 'wc', 'WC', [550, 900, 150, 150]);
  a.room(0, 'tech', 'Katilinė', [700, 900, 150, 150]);
  a.room(0, 'terrace', 'Terasa kampe', [[0, 600], [550, 600], [550, 1050], [850, 1050], [850, 1500], [0, 1500]], { outdoor: true });
  a.door(0, 625, 525, 180, 'ext-glass', { note: 'dvivėrės stiklinės durys įstrižoje sienoje (45°)', wall: [[700, 450], [550, 600]] });
  a.door(0, 550, 750, 100, 'ext-classic'); a.door(0, 700, 600, 90, 'int-flat'); a.door(0, 850, 750, 90, 'int-flat');
  a.door(0, 1000, 800, 80, 'int-flat'); a.door(0, 1000, 1150, 80, 'int-flat'); a.door(0, 1000, 1400, 80, 'int-flat'); a.door(0, 925, 1500, 80, 'int-flat');
  a.door(0, 625, 900, 70, 'int-flat'); a.door(0, 775, 900, 70, 'int-flat');
  a.win(0, 350, 0, 240, 150, 85, 'triple'); a.win(0, 0, 300, 300, 230, 0, 'hst'); a.win(0, 1000, 0, 240, 150, 85, 'triple'); a.win(0, 1300, 300, 150, 150, 85, 'double');
  a.win(0, 1300, 825, 150, 150, 85, 'double'); a.win(0, 1300, 1175, 60, 90, 140, 'single'); a.win(0, 1300, 1500, 150, 150, 85, 'double'); a.win(0, 925, 1700, 90, 140, 90, 'single');
  a.roof({ type: 'gable', pitch: 35, overhang: 60, ridge: 'x', over: 'sparnas x 0–1300, y 0–600' });
  a.part({ rooms: ['Koridorius', 'Miegamasis 1', 'Vonia', 'Miegamasis 2', 'Vaikų kambarys'], type: 'gable', pitch: 35, overhang: 60, ridge: 'y', note: 'statmenas sparnas – kraigas tame pačiame aukštyje, sąlaja' });
  a.feat('diagonal-wall', { a: [700, 450], b: [550, 600], angle: 45 });
  a.feat('valley', { note: 'dviejų dvišlaičių stogų susikirtimas (2 sąlajos)' });
});

/* 03 – MANSARDA: 1,5 aukšto, pastogės sienelė 90 cm, stoglangiai, stogo langai su iškyša (frontonėliai), frontono langai */
house('03-mansarda-stoglangiai', 'Namas su mansarda: stoglangiai, du stogo langai su iškyša ir frontonų langai', 'mansarda su stoglangiais ir frontonais',
  ['pastogės sienelė 90 cm, nuožulnios lubos', '4 stoglangiai šlaituose', '2 stogo langai su iškyša (dvišlaičiai frontonėliai)', 'frontonų langai iki kraigo', 'prancūziškas balkonas frontone'], (a) => {
  a.level(0, 280, 30); a.level(1, 260, 30, { knee: 90 });
  a.room(0, 'living', 'Svetainė', [0, 0, 600, 500]); a.room(0, 'kitchen', 'Virtuvė', [600, 0, 500, 500]);
  a.room(0, 'hall', 'Holas', [0, 500, 400, 400]); a.room(0, 'office', 'Kabinetas', [400, 500, 350, 400]);
  a.room(0, 'bath', 'Dušas', [750, 500, 350, 200]); a.room(0, 'tech', 'Katilinė', [750, 700, 350, 200]);
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 0, 500, 400]); a.room(1, 'bedroom', 'Miegamasis 2', [600, 0, 500, 400]);
  a.room(1, 'corridor', 'Holas 2 a.', [0, 400, 1100, 150]); a.room(1, 'wardrobe', 'Drabužinė', [500, 0, 100, 400]);
  a.room(1, 'kids', 'Vaikų kambarys', [0, 550, 450, 350]); a.room(1, 'bath', 'Vonia', [450, 550, 300, 350]); a.room(1, 'kids', 'Vaikų kambarys 2', [750, 550, 350, 350]);
  a.stairs(0, 'stairs-u-winder', 110, 700, 0, 200, 230, { note: 'U laiptai su pasukamomis pakopomis hole' });
  a.door(0, 200, 900, 100, 'ext-classic'); a.door(0, 200, 500, 120, 'opening'); a.door(0, 800, 0 + 500, 90, 'int-flat'); a.door(0, 400, 700, 80, 'int-flat');
  a.door(0, 750, 600, 70, 'int-flat', { note: 'durys iš kabineto į dušą' }); a.door(0, 750, 800, 70, 'int-flat');
  a.door(1, 250, 400, 80, 'int-flat'); a.door(1, 850, 400, 80, 'int-flat'); a.door(1, 550, 400, 70, 'int-flat');
  a.door(1, 250, 550, 80, 'int-flat'); a.door(1, 600, 550, 70, 'int-flat'); a.door(1, 950, 550, 80, 'int-flat');
  a.win(0, 300, 0, 240, 150, 85, 'triple'); a.win(0, 0, 250, 300, 230, 0, 'hst'); a.win(0, 850, 0, 150, 150, 85, 'double'); a.win(0, 1100, 250, 150, 150, 85, 'double');
  a.win(0, 575, 900, 150, 150, 85, 'double'); a.win(0, 1100, 600, 60, 60, 150, 'single');
  a.win(1, 0, 200, 150, 150, 85, 'double', { gable: true }); a.win(1, 1100, 200, 150, 150, 85, 'double', { gable: true });
  a.win(1, 0, 725, 120, 230, 0, 'tall', { gable: true, frenchBalcony: true }); a.win(1, 1100, 725, 90, 140, 90, 'single', { gable: true });
  a.roof({ type: 'gable', pitch: 45, overhang: 60, ridge: 'x', ridgeZ: 310 + 90 + 450 });
  a.feat('skylight', { level: 1, x: 250, y: 120, w: 78, h: 118, room: 'Miegamasis 1', slope: 'north' });
  a.feat('skylight', { level: 1, x: 850, y: 120, w: 78, h: 118, room: 'Miegamasis 2', slope: 'north' });
  a.feat('skylight', { level: 1, x: 600, y: 780, w: 78, h: 98, room: 'Vonia', slope: 'south' });
  a.feat('skylight', { level: 1, x: 550, y: 100, w: 55, h: 78, room: 'Drabužinė', slope: 'north' });
  a.feat('dormer', { level: 1, x: 225, y: 900, w: 180, h: 140, roof: 'gable', room: 'Vaikų kambarys', slope: 'south' });
  a.feat('dormer', { level: 1, x: 925, y: 900, w: 180, h: 140, roof: 'gable', room: 'Vaikų kambarys 2', slope: 'south' });
  a.feat('french-balcony', { level: 1, x: 0, y: 725, w: 120 });
});

/* 04 – ANTRA ŠVIESA: dvigubo aukščio svetainė, galerija, vitrina per du aukštus */
house('04-antra-sviesa', 'Dviaukštis su antra šviesa: dvigubo aukščio svetainė, galerija ir 5,6 m aukščio vitrina', 'antra šviesa',
  ['svetainė be perdangos (lubos 5,9 m)', 'galerija (antresolė) su turėklu virš svetainės', 'vitrina per du aukštus 400 × 560 cm', 'židinys su kaminu per visą aukštį', 'vienšlaitis stogas 12°'], (a) => {
  a.level(0, 280, 30); a.level(1, 280, 30);
  a.room(0, 'living', 'Svetainė (antra šviesa)', [0, 0, 700, 600], { ceilH: 590, doubleHeight: true });
  a.room(0, 'kitchen', 'Virtuvė-valgomasis', [700, 0, 500, 600]); a.room(0, 'hall', 'Holas', [0, 600, 450, 350]);
  a.room(0, 'wc', 'WC', [450, 600, 150, 200]); a.room(0, 'tech', 'Katilinė', [450, 800, 250, 150]); a.room(0, 'storage', 'Sandėliukas', [600, 600, 100, 200]);
  a.room(0, 'office', 'Kabinetas', [700, 600, 500, 350]);
  a.room(1, 'void', 'Tuštuma virš svetainės', [0, 0, 700, 450], { void: true });
  a.room(1, 'mezz', 'Galerija', [0, 450, 700, 150], { open: 'north', railing: true });
  a.room(1, 'bedroom', 'Miegamasis 1', [700, 0, 500, 400]); a.room(1, 'bath', 'Vonia', [700, 400, 250, 200]); a.room(1, 'wardrobe', 'Drabužinė', [950, 400, 250, 200]);
  a.room(1, 'bedroom', 'Miegamasis 2', [0, 600, 450, 350]); a.room(1, 'corridor', 'Koridorius', [450, 600, 250, 350]); a.room(1, 'kids', 'Vaikų kambarys', [700, 600, 500, 350]);
  a.stairs(0, 'stairs-l-winder', 110, 720, 90, 100, 370, { note: 'L laiptai su pasukamomis pakopomis hole' });
  a.door(0, 250, 950, 110, 'ext-alu-side'); a.door(0, 225, 600, 150, 'opening'); a.door(0, 700, 300, 200, 'opening'); a.door(0, 450, 700, 70, 'int-flat');
  a.door(0, 575, 800, 80, 'int-flat'); a.door(0, 650, 600 + 200, 0, 'none', { skip: true }); a.door(0, 700, 775, 80, 'int-flat');
  a.door(1, 700, 525, 80, 'int-flat', { note: 'iš galerijos į vonią' }); a.door(1, 825, 400, 80, 'int-flat'); a.door(1, 950, 500, 70, 'int-flat');
  a.door(1, 225, 600, 80, 'int-flat'); a.door(1, 575, 600, 120, 'opening'); a.door(1, 700, 775, 80, 'int-flat');
  a.win(0, 350, 0, 400, 560, 0, 'vitrina', { twoStorey: true, note: 'vitrina per du aukštus' }); a.win(0, 0, 300, 300, 230, 0, 'hst');
  a.win(0, 950, 0, 240, 150, 85, 'triple'); a.win(0, 1200, 300, 150, 150, 85, 'double'); a.win(0, 950, 950, 150, 150, 85, 'double'); a.win(0, 1200, 775, 90, 140, 90, 'single');
  a.win(1, 950, 0, 150, 150, 85, 'double'); a.win(1, 1200, 200, 150, 150, 85, 'double'); a.win(1, 0, 775, 150, 150, 85, 'double'); a.win(1, 950, 950, 150, 150, 85, 'double');
  a.win(1, 1200, 500, 60, 90, 140, 'single');
  a.roof({ type: 'shed', pitch: 12, overhang: 40, low: 'south' });
  a.feat('double-height', { room: 'Svetainė (antra šviesa)', ceilH: 590 }); a.feat('gallery', { room: 'Galerija', railing: 'stiklas', len: 700 });
  a.feat('chimney', { x: 650, y: 300, w: 60, d: 60, fireplace: true });
});

/* 05 – KETURŠLAITIS SU PRIESTATU: žemesnis garažo priestatas, prieangis su kolonomis */
house('05-ketursl-priestatas', 'Vienaaukštis keturšlaitis su žemesniu dvigubo garažo priestatu ir prieangiu ant kolonų', 'keturšlaitis su priestatu',
  ['keturšlaitis stogas 30° virš pagrindinio tūrio', 'žemesnis priestato keturšlaitis, kraigas 120 cm žemiau', 'garažo grindys žemės lygyje', 'prieangis su stogeliu ant 2 kolonų', 'erkeris svetainėje (trapecinis)'], (a) => {
  a.level(0, 280, 30);
  a.room(0, 'living', 'Svetainė', [0, 0, 650, 550]); a.room(0, 'kitchen', 'Virtuvė', [650, 0, 400, 550]); a.room(0, 'dining', 'Valgomasis', [1050, 0, 350, 550]);
  a.room(0, 'hall', 'Prieškambaris', [0, 550, 300, 250]); a.room(0, 'corridor', 'Koridorius', [300, 550, 1100, 150]);
  a.room(0, 'wc', 'WC', [0, 800, 150, 200]); a.room(0, 'tech', 'Katilinė', [150, 800, 150, 200]);
  a.room(0, 'bedroom', 'Miegamasis 1', [300, 700, 400, 400]); a.room(0, 'bath', 'Vonia', [700, 700, 250, 400]); a.room(0, 'bedroom', 'Miegamasis 2', [950, 700, 450, 400]);
  a.room(0, 'storage', 'Sandėliukas', [0, 1000, 300, 100]);
  a.room(0, 'garage', 'Garažas 2 automobiliams', [1400, 250, 650, 650], { ceilH: 250, floorZ: -43 });
  a.door(0, 150, 550, 120, 'opening'); a.door(0, 0, 675, 100, 'ext-classic', { note: 'įėjimas iš vakarų per prieangį' }); a.door(0, 300, 625, 120, 'opening');
  a.door(0, 500, 550, 90, 'int-flat', { skip: true }); a.door(0, 850, 550, 120, 'opening'); a.door(0, 1225, 550, 120, 'opening'); a.door(0, 650, 275, 200, 'opening'); a.door(0, 1050, 275, 200, 'opening');
  a.door(0, 500, 700, 80, 'int-flat'); a.door(0, 825, 700, 70, 'int-flat'); a.door(0, 1175, 700, 80, 'int-flat');
  a.door(0, 75, 800, 70, 'int-flat'); a.door(0, 225, 800, 70, 'int-flat'); a.door(0, 150, 1000, 70, 'int-flat');
  a.door(0, 1400, 625, 90, 'int-flat', { note: 'iš koridoriaus į garažą' }); a.door(0, 1725, 900, 500, 'garage-double');
  a.win(0, 0, 275, 240, 150, 85, 'triple'); a.win(0, 850, 0, 150, 150, 85, 'double'); a.win(0, 1225, 0, 240, 150, 85, 'triple'); a.win(0, 1400, 125, 150, 150, 85, 'double');
  a.win(0, 500, 1100, 150, 150, 85, 'double'); a.win(0, 825, 1100, 60, 90, 140, 'single'); a.win(0, 1175, 1100, 150, 150, 85, 'double'); a.win(0, 2050, 575, 60, 60, 150, 'single');
  a.roof({ type: 'hip', pitch: 30, overhang: 70, ridge: 'x' });
  a.part({ rooms: ['Garažas 2 automobiliams'], type: 'hip', pitch: 30, overhang: 50, ridgeDrop: 120, note: 'priestato stogas žemesnis, remiasi į pagrindinio šlaitą' });
  a.feat('bay', { level: 0, wall: 'north', room: 'Svetainė', x: 325, y: 0, w: 300, depth: 100, shape: 'trapezoid', windows: 3 });
  a.feat('porch', { level: 0, x: -200, y: 575, w: 200, d: 200, columns: 2, roof: 'hip' });
  a.feat('garage-floor', { room: 'Garažas 2 automobiliams', floorZ: -43 });
});

/* 06 – PLOKŠČIAS MODERNUS SU KONSOLĖMIS: 2 a. iškištas 250 cm virš terasos, juostiniai ir kampiniai langai, stogo terasa */
house('06-plokscias-konsoles', 'Modernus dviaukštis plokščiu stogu: 2 a. konsolė 2,5 m, kampiniai langai, stogo terasa', 'plokščias moderniškas su konsolėmis',
  ['2 aukšto konsolė 250 cm be atramų', '2 aukštas pasuktas ir didesnis už 1 aukštą', 'kampinis langas be stulpo', 'stogo terasa ant 1 aukšto dalies', 'parapetai skirtinguose aukščiuose (60 / 110 cm)'], (a) => {
  a.level(0, 300, 30); a.level(1, 290, 30);
  a.room(0, 'living', 'Svetainė', [0, 0, 800, 600]); a.room(0, 'kitchen', 'Virtuvė', [800, 0, 400, 600]);
  a.room(0, 'hall', 'Holas', [0, 600, 400, 300]); a.room(0, 'wc', 'WC', [400, 600, 150, 300]); a.room(0, 'tech', 'Techninė', [550, 600, 250, 300]);
  a.room(0, 'garage', 'Garažas', [800, 600, 400, 700], { floorZ: -43 });
  a.room(1, 'bedroom', 'Miegamasis 1', [-250, 0, 550, 450], { note: 'kyšo 250 cm į vakarus virš terasos (konsolė)' });
  a.room(1, 'bath', 'Vonia 1', [-250, 450, 300, 250]); a.room(1, 'wardrobe', 'Drabužinė', [50, 450, 250, 250]);
  a.room(1, 'corridor', 'Koridorius', [300, 0, 150, 700]); a.room(1, 'kids', 'Vaikų 1', [450, 0, 350, 350]); a.room(1, 'kids', 'Vaikų 2', [450, 350, 350, 350]);
  a.room(1, 'bath', 'Vonia 2', [-250, 700, 300, 200]); a.room(1, 'office', 'Kabinetas', [50, 700, 750, 200], { note: 'virš holo, WC ir techninės' });
  a.room(1, 'terrace', 'Stogo terasa', [800, 0, 400, 600], { outdoor: true, onRoof: true, parapet: 110 });
  a.stairs(0, 'stairs-straight', 100, 750, 90, 100, 390);
  a.door(0, 200, 900, 110, 'ext-pivot'); a.door(0, 200, 600, 150, 'opening'); a.door(0, 800, 300, 250, 'opening'); a.door(0, 400, 750, 70, 'int-hidden'); a.door(0, 675, 600, 80, 'int-flat');
  a.door(0, 800, 750, 90, 'int-flat'); a.door(0, 1000, 1300, 300, 'garage');
  a.door(1, 300, 225, 80, 'int-hidden'); a.door(1, 450, 175, 80, 'int-hidden'); a.door(1, 450, 525, 80, 'int-hidden'); a.door(1, 175, 450, 80, 'int-hidden'); a.door(1, -100, 450, 70, 'int-hidden');
  a.door(1, 375, 700, 100, 'opening'); a.door(1, 50, 800, 70, 'int-hidden'); a.door(1, 800, 175, 90, 'ext-glass', { note: 'išėjimas į stogo terasą' });
  a.win(0, 0, 300, 500, 250, 0, 'vitrina'); a.win(0, 400, 0, 400, 250, 0, 'corner', { corner: [0, 0], note: 'kampinis langas šiaurės vakarų kampe' }); a.win(0, 1000, 0, 300, 60, 160, 'band'); a.win(0, 1200, 300, 120, 230, 0, 'tall');
  a.win(1, -250, 225, 300, 230, 0, 'hst'); a.win(1, 25, 0, 300, 60, 160, 'band'); a.win(1, 625, 0, 240, 150, 85, 'triple'); a.win(1, 425, 900, 400, 150, 85, 'corner'); a.win(1, -250, 575, 60, 90, 140, 'single'); a.win(1, -250, 800, 60, 90, 140, 'single');
  a.roof({ type: 'flat', parapet: 60, finish: 'membrane' });
  a.part({ rooms: ['Stogo terasa'], type: 'terrace', parapet: 110, level: 0 }); a.part({ rooms: ['Garažas'], type: 'flat', parapet: 30, level: 0, note: 'garažo dalis už 2 a. kontūro (y 900–1300)' });
  a.feat('cantilever', { level: 1, side: 'west', depth: 250, len: 900 }); a.feat('corner-window', { level: 0, corner: [0, 0], legs: [400, 300] });
  a.feat('roof-terrace', { over: ['Virtuvė'], area: 24, railing: 'stiklas' });
});

/* 07 – SUBLOKUOTAS: siauras 6,3 m, bendra siena, 2 aukštai + pastogė, vienšlaitis */
house('07-sublokuotas', 'Sublokuotas namas (kraštinis): 6,3 × 11 m, bendra siena su kaimynu, 2 aukštai ir terasa ant garažo', 'sublokuotas',
  ['bendra siena be langų per visą ilgį', 'siauras planas – laiptai skersai', 'garažas name, virš jo terasa', 'vienšlaitis stogas į kiemo pusę', 'kaimyno tūris šalia'], (a) => {
  a.level(0, 270, 30); a.level(1, 270, 30);
  a.room(0, 'garage', 'Garažas', [0, 0, 330, 600], { floorZ: -43 }); a.room(0, 'hall', 'Prieškambaris', [330, 0, 300, 350]); a.room(0, 'wc', 'WC', [330, 350, 150, 250]); a.room(0, 'tech', 'Katilinė', [480, 350, 150, 250]);
  a.room(0, 'kitchen', 'Virtuvė', [0, 600, 330, 500]); a.room(0, 'living', 'Svetainė', [330, 600, 300, 500]);
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 150, 330, 450]); a.room(1, 'corridor', 'Koridorius', [330, 150, 300, 300]); a.room(1, 'bath', 'Vonia', [330, 450, 300, 250]);
  a.room(1, 'bedroom', 'Miegamasis 2', [0, 600, 330, 500]); a.room(1, 'kids', 'Vaikų kambarys', [330, 700, 300, 400]);
  a.room(1, 'terrace', 'Terasa virš garažo priekio', [0, 0, 630, 150], { outdoor: true, onRoof: true });
  a.stairs(0, 'stairs-u-winder', 480, 175, 0, 200, 230);
  a.door(0, 480, 0, 100, 'ext-classic'); a.door(0, 165, 0, 250, 'garage'); a.door(0, 330, 200, 80, 'int-flat'); a.door(0, 405, 350, 70, 'int-flat'); a.door(0, 555, 350, 70, 'int-flat');
  a.door(0, 480, 600, 120, 'opening'); a.door(0, 330, 850, 200, 'opening');
  a.door(1, 330, 300, 80, 'int-flat'); a.door(1, 480, 450, 70, 'int-flat'); a.door(1, 165, 600, 80, 'int-flat', { skip: true }); a.door(1, 330, 650, 80, 'int-flat'); a.door(1, 480, 700, 80, 'int-flat'); a.door(1, 480, 150, 90, 'ext-glass');
  a.win(0, 165, 1100, 150, 150, 85, 'double'); a.win(0, 480, 1100, 240, 230, 0, 'hst'); a.win(1, 165, 150, 150, 150, 85, 'double'); a.win(1, 165, 1100, 150, 150, 85, 'double'); a.win(1, 480, 1100, 150, 150, 85, 'double');
  a.roof({ type: 'shed', pitch: 10, overhang: 30, low: 'south' });
  a.feat('party-wall', { a: [630, 0], b: [630, 1100], levels: [0, 1], side: 'east' });
  a.feat('neighbor-volume', { side: 'east', w: 630, d: 1100 });
  a.feat('roof-terrace', { over: ['Garažas', 'Prieškambaris'], depth: 150 });
});

/* 08 – NAMAS ŠLAITE SU COKOLIU: cokolinis aukštas atviras į pietus, žemė šiaurėje iki 1 a. grindų */
house('08-slaitas-cokolis', 'Namas šlaite: cokolinis aukštas su išėjimu į kiemą apačioje, įėjimas iš viršaus', 'namas šlaite su cokoliu',
  ['šlaitas 2,8 m per namo gylį', 'cokolinis aukštas: šiaurinė siena visa žemėje, pietinė – su vitrinomis', 'įėjimas viršutiniame lygyje iš gatvės', 'balkonas per visą pietinį fasadą', 'atraminės sienelės šonuose'], (a) => {
  a.level(-1, 260, 30); a.level(0, 280, 30);
  a.site({ w: 3000, d: 4000, slope: { dz: 280, dir: 'south', note: 'žemė prie šiaurinės sienos ±0,00 (1 a. grindys −15 cm), prie pietinės −290' } });
  a.room(-1, 'gym', 'Poilsio kambarys', [0, 400, 600, 500]); a.room(-1, 'sauna', 'Pirtis', [600, 400, 250, 250]); a.room(-1, 'bath', 'Dušas', [600, 650, 250, 250]);
  a.room(-1, 'bedroom', 'Svečių kambarys', [850, 400, 450, 500]); a.room(-1, 'tech', 'Katilinė', [0, 0, 400, 400]); a.room(-1, 'storage', 'Sandėlis', [400, 0, 450, 400]); a.room(-1, 'corridor', 'Rūsio holas', [850, 0, 450, 400]);
  a.room(0, 'living', 'Svetainė', [0, 400, 700, 500]); a.room(0, 'kitchen', 'Virtuvė', [700, 400, 600, 500]);
  a.room(0, 'hall', 'Prieškambaris', [450, 0, 400, 400]); a.room(0, 'bedroom', 'Miegamasis', [0, 0, 450, 400]); a.room(0, 'bath', 'Vonia', [850, 0, 250, 400]); a.room(0, 'wc', 'WC', [1100, 0, 200, 200]); a.room(0, 'storage', 'Drabužinė', [1100, 200, 200, 200]);
  a.stairs(-1, 'stairs-straight', 1250, 200, 0, 100, 380, { note: 'iš rūsio holo į prieškambarį' });
  a.door(0, 650, 0, 100, 'ext-classic', { note: 'įėjimas iš gatvės (šiaurė), žemė prie durų −15 cm' }); a.door(0, 650, 400, 150, 'opening'); a.door(0, 450, 200, 80, 'int-flat'); a.door(0, 850, 200, 70, 'int-flat');
  a.door(0, 1100, 100, 70, 'int-flat', { skip: true }); a.door(0, 700, 650, 200, 'opening'); a.door(0, 350, 900, 240, 'ext-glass', { note: 'į balkoną' });
  a.door(-1, 300, 900, 240, 'ext-glass', { note: 'išėjimas į kiemą cokoliniame aukšte' }); a.door(-1, 600, 525, 70, 'int-glass'); a.door(-1, 725, 650, 70, 'int-flat'); a.door(-1, 850, 650, 80, 'int-flat');
  a.door(-1, 200, 400, 80, 'int-flat'); a.door(-1, 625, 400, 80, 'int-flat'); a.door(-1, 1075, 400, 120, 'opening');
  a.win(0, 1000, 900, 240, 150, 85, 'triple'); a.win(0, 0, 650, 150, 150, 85, 'double'); a.win(0, 1300, 650, 150, 150, 85, 'double'); a.win(0, 225, 0, 150, 150, 85, 'double'); a.win(0, 0, 200, 90, 140, 90, 'single'); a.win(0, 975, 0, 60, 60, 150, 'single');
  a.win(-1, 1075, 900, 240, 150, 85, 'triple'); a.win(-1, 0, 700, 150, 150, 85, 'double', { note: 'šoninis langas, žemė čia −200' }); a.win(-1, 1300, 700, 150, 150, 85, 'double');
  a.roof({ type: 'gable', pitch: 30, overhang: 80, ridge: 'x' });
  a.feat('walkout-basement', { openSide: 'south', buriedSide: 'north', buriedDepth: 245 });
  a.feat('balcony', { level: 0, wall: 'south', x: 650, y: 900, w: 1300, depth: 150, railing: 'stiklas' });
  a.feat('retaining-wall', { a: [0, 0], b: [0, 500], h: 250 }); a.feat('retaining-wall', { a: [1300, 0], b: [1300, 500], h: 250 });
  a.feat('no-windows-below-grade', { level: -1, walls: ['north'] });
});

/* 09 – SENAS MEDINIS SU VERANDOMIS: rąstinis 1,5 a., dvi verandos, pusvalminis stogas, krosnis */
house('09-medinis-verandos', 'Senas medinis namas: įstiklinta veranda priekyje, atvira veranda šone, pusvalminis stogas, palėpė', 'senas medinis su verandomis',
  ['sienos 20 cm (rąstai), lubos 250 cm', 'įstiklinta veranda su smulkiais langais per 3 puses', 'atvira veranda ant stulpų', 'pusvalminis (nupjautais frontonais) stogas', 'neįrengta palėpė su frontono langeliu', 'krosnis namo viduryje', 'kampų lentos, langų apvadai, langinės'], (a) => {
  a.level(0, 250, 25); a.level(1, 230, 25, { knee: 40, unfinished: true });
  a.set({ wallExt: 20, wallInt: 12 });
  a.room(0, 'living', 'Seklyčia', [0, 0, 450, 500]); a.room(0, 'kitchen', 'Virtuvė', [450, 0, 350, 300]); a.room(0, 'bedroom', 'Kamara', [450, 300, 350, 200]);
  a.room(0, 'hall', 'Priemenė', [0, 500, 300, 250]); a.room(0, 'bedroom', 'Miegamasis', [300, 500, 500, 250]);
  a.room(0, 'room', 'Įstiklinta veranda', [100, 750, 400, 200], { veranda: 'glazed', ceilH: 230, wallT: 10 });
  a.room(0, 'terrace', 'Atvira veranda', [800, 100, 200, 400], { outdoor: true, veranda: 'open', roofed: true, posts: 3 });
  a.room(1, 'attic', 'Palėpė (neįrengta)', [0, 0, 800, 750], { unfinished: true });
  a.stairs(0, 'stairs-straight', 250, 625, 90, 80, 260, { steep: true, note: 'statūs laiptai į palėpę priemenėje' });
  a.door(0, 300, 950, 90, 'ext-classic', { note: 'į verandą' }); a.door(0, 200, 750, 90, 'ext-classic'); a.door(0, 150, 500, 80, 'int-panel'); a.door(0, 300, 625, 80, 'int-panel');
  a.door(0, 450, 150, 80, 'int-panel'); a.door(0, 625, 300, 70, 'int-panel'); a.door(0, 800, 200, 80, 'ext-classic', { note: 'iš virtuvės į atvirą verandą' });
  a.win(0, 225, 0, 120, 130, 80, 'double', { shutters: true, trim: true }); a.win(0, 0, 250, 120, 130, 80, 'double', { shutters: true, trim: true }); a.win(0, 625, 0, 100, 120, 85, 'double', { trim: true });
  a.win(0, 800, 400, 80, 110, 90, 'single', { skip: true }); a.win(0, 800, 625, 100, 120, 85, 'double', { trim: true }); a.win(0, 550, 750, 100, 120, 85, 'double', { trim: true }); a.win(0, 0, 625, 60, 90, 110, 'single');
  a.win(0, 100, 850, 150, 120, 80, 'band', { veranda: true, muntins: '3×4' }); a.win(0, 500, 850, 150, 120, 80, 'band', { veranda: true, muntins: '3×4' }); a.win(0, 180, 950, 120, 120, 80, 'band', { veranda: true }); a.win(0, 420, 950, 120, 120, 80, 'band', { veranda: true });
  a.win(1, 0, 375, 80, 80, 60, 'single', { gable: true }); a.win(1, 800, 375, 80, 80, 60, 'single', { gable: true });
  a.roof({ type: 'gable', pitch: 42, overhang: 50, ridge: 'y', ends: 'half-hip', cover: 'roof-slate-grey', note: 'pusvalminis: frontonų viršus nupjautas' });
  a.part({ rooms: ['Įstiklinta veranda'], type: 'shed', pitch: 20, overhang: 30 }); a.part({ rooms: ['Atvira veranda'], type: 'shed', pitch: 15, overhang: 30 });
  a.feat('veranda-glazed', { room: 'Įstiklinta veranda' }); a.feat('veranda-open', { room: 'Atvira veranda', posts: 3, railing: 'mediniai' });
  a.feat('half-hip', { ends: 2 }); a.feat('unfinished-attic', { level: 1 }); a.feat('stove', { x: 440, y: 290, w: 100, d: 120, chimney: true });
  a.feat('wood-trim', { cornerBoards: true, windowTrim: true, shutters: 2, facade: 'fac-wood' });
});

/* 10 – DVIBUTIS: du veidrodiniai butai, bendra vidinė siena, du įėjimai, bendras stogas */
house('10-dvibutis', 'Dvibutis namas: du veidrodiniai 2 a. butai su atskirais įėjimais, laiptais ir garažais', 'dvibutis',
  ['veidrodinis planas per bendrą sieną x = 800', 'dveji laiptai, dvi virtuvės, du garažai', 'bendra (priešgaisrinė) siena 25 cm be angų', 'bendras dvišlaitis stogas su dviem stoglangių grupėmis', 'du prieangiai'], (a) => {
  a.level(0, 280, 30); a.level(1, 270, 30);
  const unit = (m) => { const X = (x, w) => (m ? 1600 - x - w : x), cx = (x) => (m ? 1600 - x : x), s = m ? ' B' : ' A';
    a.room(0, 'living', 'Svetainė' + s, [X(0, 450), 500, 450, 500]); a.room(0, 'kitchen', 'Virtuvė' + s, [X(450, 350), 500, 350, 500]);
    a.room(0, 'hall', 'Prieškambaris' + s, [X(450, 350), 200, 350, 300]); a.room(0, 'wc', 'WC' + s, [X(450, 150), 0, 150, 200]); a.room(0, 'tech', 'Katilinė' + s, [X(600, 200), 0, 200, 200]);
    a.room(0, 'garage', 'Garažas' + s, [X(0, 450), 0, 450, 500], { floorZ: -43 });
    a.room(1, 'bedroom', 'Miegamasis 1' + s, [X(0, 450), 0, 450, 450]); a.room(1, 'bedroom', 'Miegamasis 2' + s, [X(0, 400), 600, 400, 400]); a.room(1, 'kids', 'Vaikų' + s, [X(400, 400), 600, 400, 400]);
    a.room(1, 'corridor', 'Koridorius' + s, [X(0, 800), 450, 800, 150]); a.room(1, 'bath', 'Vonia' + s, [X(450, 350), 0, 350, 250]); a.room(1, 'wardrobe', 'Drabužinė' + s, [X(450, 350), 250, 350, 200]);
    a.stairs(0, 'stairs-l-winder', cx(690), 330, m ? 270 : 90, 100, 370);
    a.door(0, cx(625), 200, 100, 'ext-classic', { skip: true }); a.door(0, cx(450), 350, 90, 'int-flat', { note: 'į garažą' }); a.door(0, cx(625), 500, 150, 'opening'); a.door(0, cx(450), 750, 200, 'opening');
    a.door(0, cx(225), 0, 250, 'garage'); a.door(0, cx(525), 200, 70, 'int-flat'); a.door(0, cx(700), 200, 70, 'int-flat'); a.door(0, cx(800 - 0), 0, 0, 'none', { skip: true });
    a.door(1, cx(225), 450, 80, 'int-flat'); a.door(1, cx(200), 600, 80, 'int-flat'); a.door(1, cx(600), 600, 80, 'int-flat'); a.door(1, cx(625), 450, 70, 'int-flat', { skip: true }); a.door(1, cx(450), 125, 70, 'int-flat'); a.door(1, cx(450), 350, 70, 'int-flat');
    a.win(0, cx(225), 1000, 240, 230, 0, 'hst'); a.win(0, cx(625), 1000, 150, 150, 85, 'double'); a.win(0, cx(0), 750, 150, 150, 85, 'double');
    a.win(1, cx(225), 0, 150, 150, 85, 'double'); a.win(1, cx(200), 1000, 150, 150, 85, 'double'); a.win(1, cx(600), 1000, 150, 150, 85, 'double'); a.win(1, cx(0), 225, 90, 140, 90, 'single'); a.win(1, cx(625), 0, 60, 90, 140, 'single');
    a.feat('porch', { level: 0, x: cx(625), y: -150, w: 200, d: 150, columns: 2, unit: s.trim() });
    a.door(0, cx(625), 0 + 200, 100, 'ext-classic', { note: 'įėjimas per nišą tarp WC ir katilinės – žr. features', skip: true });
  };
  unit(false); unit(true);
  a.door(0, 525, 0, 0, 'none', { skip: true });
  a.roof({ type: 'gable', pitch: 38, overhang: 50, ridge: 'x' });
  a.feat('party-wall-internal', { a: [800, 0], b: [800, 1000], t: 25, levels: [0, 1], openings: 0 });
  a.feat('mirror', { axis: 'x=800', units: 2 }); a.feat('two-entrances', { doors: 2 }); a.feat('two-stairs', {});
});

/* ---------- patikra: kambariai nesidengia, angos guli ant kambarių kraštinių, laiptai – kambaryje ---------- */
const inPoly = (q, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)); return { d: Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dy * t), t, L: Math.sqrt(L2) }; };
const bbox = (P) => [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))];
let bad = 0;
const err = (h, m) => { bad++; console.log('KLAIDA ' + h.id + ': ' + m); };
for (const h of houses) {
  h.openings = (h.openings || []).filter((o) => !o.skip);
  const lv = new Set(h.levels.map((l) => l.idx));
  h.rooms.forEach((r) => { if (!lv.has(r.level)) err(h, `kambarys „${r.name}“ – nėra aukšto ${r.level}`); });
  // persidengimas (tame pačiame aukšte ir tame pačiame grindų lygyje; lauko zonos ir tuštumos – atskirai)
  h.rooms.forEach((a, i) => h.rooms.forEach((b, j) => {
    if (j <= i || a.level !== b.level || (a.floorZ || 0) !== (b.floorZ || 0) || !!a.outdoor !== !!b.outdoor) return;
    const A = bbox(a.pts), B = bbox(b.pts); let n = 0;
    for (let x = Math.max(A[0], B[0]) + 5; x < Math.min(A[2], B[2]); x += 10) for (let y = Math.max(A[1], B[1]) + 5; y < Math.min(A[3], B[3]); y += 10) if (inPoly([x, y], a.pts) && inPoly([x, y], b.pts)) n++;
    if (n) err(h, `„${a.name}“ ir „${b.name}“ dengiasi ~${(n / 100).toFixed(1)} m² (${a.level} a.)`);
  }));
  h.openings.forEach((o) => {
    let best = 1e9, wall = null;
    h.rooms.filter((r) => r.level === o.level).forEach((r) => r.pts.forEach((a, i) => { const b = r.pts[(i + 1) % r.pts.length], s = segD([o.x, o.y], a, b); if (s.d < best - 1e-6 && s.t * s.L >= o.w / 2 - 1 && (1 - s.t) * s.L >= o.w / 2 - 1) { best = s.d; wall = [a, b]; } }));
    if (best > 1) err(h, `${o.kind} ${o.id} (${o.x},${o.y}) plotis ${o.w} – ne ant kambario kraštinės (${o.level} a., atstumas ${best > 1e8 ? '∞ arba netelpa' : best.toFixed(0)})`);
    else if (!o.wall) o.wall = wall;
  });
  h.stairs.forEach((s) => { if (!h.rooms.some((r) => r.level === s.level && !r.outdoor && inPoly([s.x, s.y], r.pts))) err(h, `laiptai ${s.id} (${s.x},${s.y}) – ne kambaryje`); });
  if (!h.roofs.length) delete h.roofs;
  h.count = { levels: h.levels.length, rooms: h.rooms.length, openings: h.openings.length, stairs: h.stairs.length, roofParts: 1 + (h.roofs || []).length, features: h.features.length };
  fs.writeFileSync(path.join(OUT, h.id + '.json'), JSON.stringify(h, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]') + '\n');
}
fs.writeFileSync(path.join(OUT, 'indeksas.json'), JSON.stringify(houses.map((h) => ({ id: h.id, name: h.name, type: h.type, count: h.count })), null, 1) + '\n');
console.log(bad ? `KLAIDŲ ${bad}` : 'patikra: klaidų nėra');
console.log(houses.map((h) => `${h.id}: aukštų ${h.count.levels}, kambarių ${h.count.rooms}, angų ${h.count.openings}, laiptų ${h.count.stairs}, ypatybių ${h.count.features}`).join('\n'));

/* ARUODO KOPIJUOTOJAS: 30 sunkių tipinių Lietuvos namų specifikacijos (docs/aruodas/namai/*.json).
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
    room: (level, type, name, pts, extra) => { if (extra && extra.skip) return null; const r = Object.assign({ id: 'r' + ++n.r, level, type, name, pts: pts.length === 4 && typeof pts[0] === 'number' ? R(...pts) : pts }, extra || {}); h.rooms.push(r); return r.id; },
    win: (level, x, y, w, hh, sill, style, extra) => h.openings.push(Object.assign({ id: 'o' + ++n.o, level, kind: 'window', style: style || 'single', x, y, w, h: hh, sill }, extra || {})),
    door: (level, x, y, w, type, extra) => h.openings.push(Object.assign({ id: 'o' + ++n.o, level, kind: 'door', type, x, y, w, h: 210, sill: 0 }, extra || {})),
    stairs: (level, cat, x, y, rot, w, d, extra) => (extra && extra.skip) || h.stairs.push(Object.assign({ id: 's' + ++n.s, level, cat, x, y, rot, w, d }, extra || {})),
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
  a.stairs(0, 'stairs-straight', 740, 705, 0, 100, 190, { fromZ: 0, toZ: 140, risers: 8, note: 'iš holo į miegamųjų lygį' });
  a.stairs(0, 'stairs-straight', 740, 895, 180, 100, 190, { fromZ: 0, toZ: -140, risers: 8, note: 'iš holo į garažo lygį' });
  a.stairs(1, 'stairs-straight', 740, 575, 0, 100, 230, { fromZ: 140, toZ: 310, risers: 10, note: 'iš miegamųjų lygio į tėvų lygį' });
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
  a.door(0, 550, 750, 100, 'ext-classic'); a.door(0, 700, 600, 90, 'ext-glass', { note: 'iš prieškambario į kampo nišą (lauką)' }); a.door(0, 850, 750, 90, 'int-flat'); a.door(0, 700, 225, 150, 'opening', { note: 'svetainė – virtuvė' });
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
  a.stairs(0, 'stairs-u-winder', 125, 700, 0, 200, 230, { note: 'U laiptai su pasukamomis pakopomis hole, prie vakarinės sienos' });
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
  a.stairs(0, 'stairs-l-winder', 180, 770, 90, 200, 300, { note: 'L laiptai su pasukamomis pakopomis hole' });
  a.door(0, 250, 950, 110, 'ext-alu-side'); a.door(0, 225, 600, 150, 'opening'); a.door(0, 700, 300, 200, 'opening'); a.door(0, 450, 700, 70, 'int-flat');
  a.door(0, 450, 875, 70, 'int-flat', { note: 'iš holo į katilinę' }); a.door(0, 700, 700, 70, 'int-flat', { note: 'iš kabineto į sandėliuką' }); a.door(0, 950, 600, 80, 'int-flat', { note: 'iš virtuvės-valgomojo į kabinetą' });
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
  a.door(0, 75, 800, 70, 'int-flat'); a.door(0, 225, 800, 70, 'int-flat'); a.door(0, 225, 1000, 70, 'int-flat');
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
  a.stairs(0, 'stairs-l-winder', 200, 750, 90, 200, 300, { note: 'L laiptai hole (tiesūs 3,6 m netelpa pagal normą)' });
  a.door(0, 200, 900, 110, 'ext-pivot'); a.door(0, 200, 600, 150, 'opening'); a.door(0, 800, 300, 250, 'opening'); a.door(0, 400, 750, 70, 'int-hidden'); a.door(0, 675, 600, 80, 'int-flat');
  a.door(0, 800, 750, 90, 'int-flat'); a.door(0, 1000, 1300, 300, 'garage');
  a.door(1, 300, 225, 80, 'int-hidden'); a.door(1, 450, 175, 80, 'int-hidden'); a.door(1, 450, 525, 80, 'int-hidden'); a.door(1, 175, 450, 80, 'int-hidden'); a.door(1, -100, 450, 70, 'int-hidden');
  a.door(1, 375, 700, 100, 'opening'); a.door(1, 50, 800, 70, 'int-hidden'); a.door(1, 800, 175, 90, 'ext-glass', { note: 'išėjimas į stogo terasą' });
  a.win(0, 0, 300, 500, 250, 0, 'vitrina'); a.win(0, 400, 0, 400, 250, 0, 'corner', { corner: [0, 0], note: 'kampinis langas šiaurės vakarų kampe' }); a.win(0, 1000, 0, 300, 60, 160, 'band'); a.win(0, 1200, 300, 120, 230, 0, 'tall');
  a.win(1, -250, 225, 300, 230, 0, 'hst'); a.win(1, 25, 0, 300, 60, 160, 'band'); a.win(1, 625, 0, 240, 150, 85, 'triple'); a.win(1, 425, 900, 400, 150, 85, 'corner'); a.win(1, -250, 575, 60, 90, 140, 'single'); a.win(1, -250, 800, 60, 90, 140, 'single'); a.win(1, 800, 525, 150, 150, 85, 'double', { note: 'vaikų kambario langas į terasos pusę' });
  a.roof({ type: 'flat', parapet: 60, finish: 'membrane' });
  a.part({ rooms: ['Stogo terasa'], type: 'terrace', parapet: 110, level: 0 }); a.part({ rooms: ['Garažas'], type: 'flat', parapet: 30, level: 0, note: 'garažo dalis už 2 a. kontūro (y 900–1300)' });
  a.feat('cantilever', { level: 1, side: 'west', depth: 250, len: 900 }); a.feat('corner-window', { level: 0, corner: [0, 0], legs: [400, 300] });
  a.feat('roof-terrace', { over: ['Virtuvė'], area: 24, railing: 'stiklas' });
});

/* 07 – SUBLOKUOTAS: siauras 6,3 m, bendra siena, 2 aukštai + pastogė, vienšlaitis */
house('07-sublokuotas', 'Sublokuotas namas (kraštinis): 6,3 × 11 m, bendra siena su kaimynu, 2 aukštai ir terasa ant garažo', 'sublokuotas',
  ['bendra siena be langų per visą ilgį', 'siauras planas – laiptai skersai', 'garažas name, virš jo terasa', 'vienšlaitis stogas į kiemo pusę', 'kaimyno tūris šalia'], (a) => {
  a.level(0, 270, 30); a.level(1, 270, 30);
  a.room(0, 'garage', 'Garažas', [0, 0, 330, 600], { floorZ: -43 }); a.room(0, 'hall', 'Prieškambaris', [330, 0, 300, 350]); a.room(0, 'wc', 'WC', [330, 350, 150, 250]); a.room(0, 'corridor', 'Praėjimas', [480, 350, 150, 250]);
  a.room(0, 'kitchen', 'Virtuvė', [0, 600, 330, 500]); a.room(0, 'living', 'Svetainė', [330, 600, 300, 500]);
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 150, 330, 450]); a.room(1, 'corridor', 'Koridorius', [330, 150, 300, 300]); a.room(1, 'bath', 'Vonia', [330, 450, 300, 250]);
  a.room(1, 'bedroom', 'Miegamasis 2', [0, 600, 330, 500]); a.room(1, 'kids', 'Vaikų kambarys', [330, 700, 300, 400]);
  a.room(1, 'terrace', 'Terasa virš garažo priekio', [0, 0, 630, 150], { outdoor: true, onRoof: true });
  a.stairs(0, 'stairs-u-winder', 480, 180, 0, 200, 230);
  a.door(0, 480, 0, 100, 'ext-classic'); a.door(0, 165, 0, 250, 'garage'); a.door(0, 330, 200, 80, 'int-flat'); a.door(0, 405, 350, 70, 'int-flat'); a.door(0, 555, 350, 90, 'opening');
  a.door(0, 555, 600, 90, 'opening'); a.door(0, 330, 850, 200, 'opening');
  a.door(1, 330, 300, 80, 'int-flat'); a.door(1, 480, 450, 70, 'int-flat'); a.door(1, 165, 600, 80, 'int-flat', { skip: true }); a.door(1, 330, 900, 80, 'int-flat', { note: 'pereinamas kambarys' }); a.door(1, 480, 700, 80, 'int-flat'); a.door(1, 480, 150, 90, 'ext-glass');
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
  a.room(0, 'hall', 'Prieškambaris', [450, 0, 400, 400]); a.room(0, 'bedroom', 'Miegamasis', [0, 0, 450, 400]); a.room(0, 'wc', 'WC', [850, 0, 250, 150]); a.room(0, 'bath', 'Vonia', [850, 150, 250, 250]); a.room(0, 'hall', 'Laiptų holas', [1100, 0, 200, 400]);
  a.stairs(-1, 'stairs-straight', 1225, 200, 0, 100, 350, { note: 'iš rūsio holo į prieškambarį' });
  a.door(0, 650, 0, 100, 'ext-classic', { note: 'įėjimas iš gatvės (šiaurė), žemė prie durų −15 cm' }); a.door(0, 650, 400, 150, 'opening'); a.door(0, 450, 200, 80, 'int-flat'); a.door(0, 850, 75, 70, 'int-flat'); a.door(0, 850, 275, 70, 'int-flat');
  a.door(0, 1200, 400, 90, 'opening', { note: 'iš virtuvės į laiptų holą' }); a.door(0, 700, 650, 200, 'opening'); a.door(0, 350, 900, 240, 'ext-glass', { note: 'į balkoną' });
  a.door(-1, 300, 900, 240, 'ext-glass', { note: 'išėjimas į kiemą cokoliniame aukšte' }); a.door(-1, 600, 525, 70, 'int-glass'); a.door(-1, 725, 650, 70, 'int-flat'); a.door(-1, 850, 650, 80, 'int-flat');
  a.door(-1, 200, 400, 80, 'int-flat'); a.door(-1, 500, 400, 80, 'int-flat'); a.door(-1, 1075, 400, 120, 'opening');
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
  a.room(0, 'living', 'Seklyčia', [0, 0, 450, 500]); a.room(0, 'kitchen', 'Virtuvė', [450, 0, 350, 300]); a.room(0, 'storage', 'Kamara', [450, 300, 350, 200]);
  a.room(0, 'hall', 'Priemenė', [0, 500, 300, 250]); a.room(0, 'bedroom', 'Miegamasis', [300, 500, 500, 250]);
  a.room(0, 'room', 'Įstiklinta veranda', [100, 750, 400, 200], { veranda: 'glazed', ceilH: 230, wallT: 10 });
  a.room(0, 'terrace', 'Atvira veranda', [800, 100, 200, 400], { outdoor: true, veranda: 'open', roofed: true, posts: 3 });
  a.room(1, 'attic', 'Palėpė (neįrengta)', [0, 0, 800, 750], { unfinished: true });
  a.stairs(0, 'stairs-u-winder', 150, 625, 0, 200, 230, { note: 'laiptai į palėpę priemenėje' });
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
    a.room(0, 'hall', 'Prieškambaris' + s, [[600, 0], [800, 0], [800, 500], [450, 500], [450, 200], [600, 200]].map(([x, y]) => [cx(x), y])); a.room(0, 'wc', 'WC' + s, [X(450, 150), 0, 150, 200]);
    a.room(0, 'garage', 'Garažas' + s, [X(0, 450), 0, 450, 500], { floorZ: -43 });
    a.room(1, 'bedroom', 'Miegamasis 1' + s, [X(0, 450), 0, 450, 450]); a.room(1, 'bedroom', 'Miegamasis 2' + s, [X(0, 400), 600, 400, 400]); a.room(1, 'kids', 'Vaikų' + s, [X(400, 400), 600, 400, 400]);
    a.room(1, 'corridor', 'Koridorius' + s, [X(0, 800), 450, 800, 150]); a.room(1, 'bath', 'Vonia' + s, [X(450, 350), 0, 350, 250]); a.room(1, 'wardrobe', 'Drabužinė' + s, [X(450, 350), 250, 350, 200]);
    a.stairs(0, 'stairs-l-winder', cx(625), 350, m ? 270 : 90, 200, 300);
    a.door(0, cx(625), 200, 100, 'ext-classic', { skip: true }); a.door(0, cx(450), 350, 90, 'int-flat', { note: 'į garažą' }); a.door(0, cx(625), 500, 150, 'opening'); a.door(0, cx(450), 750, 200, 'opening');
    a.door(0, cx(225), 0, 250, 'garage'); a.door(0, cx(525), 200, 70, 'int-flat'); a.door(0, cx(700), 0, 100, 'ext-classic', { note: 'buto lauko durys' }); a.door(0, cx(800 - 0), 0, 0, 'none', { skip: true });
    a.door(1, cx(225), 450, 80, 'int-flat'); a.door(1, cx(200), 600, 80, 'int-flat'); a.door(1, cx(600), 600, 80, 'int-flat'); a.door(1, cx(625), 450, 70, 'int-flat', { skip: true }); a.door(1, cx(450), 125, 70, 'int-flat'); a.door(1, cx(450), 350, 70, 'int-flat');
    a.win(0, cx(225), 1000, 240, 230, 0, 'hst'); a.win(0, cx(625), 1000, 150, 150, 85, 'double'); a.win(0, cx(0), 750, 150, 150, 85, 'double');
    a.win(1, cx(225), 0, 150, 150, 85, 'double'); a.win(1, cx(200), 1000, 150, 150, 85, 'double'); a.win(1, cx(600), 1000, 150, 150, 85, 'double'); a.win(1, cx(0), 225, 90, 140, 90, 'single'); a.win(1, cx(625), 0, 60, 90, 140, 'single');
    a.feat('porch', { level: 0, x: cx(700), y: 0, w: 200, d: 150, columns: 2, unit: s.trim() });
    a.door(0, cx(625), 0 + 200, 100, 'ext-classic', { note: 'įėjimas per nišą tarp WC ir katilinės – žr. features', skip: true });
  };
  unit(false); unit(true);
  a.door(0, 525, 0, 0, 'none', { skip: true });
  a.roof({ type: 'gable', pitch: 38, overhang: 50, ridge: 'x' });
  a.feat('party-wall-internal', { a: [800, 0], b: [800, 1000], t: 25, levels: [0, 1], openings: 0 });
  a.feat('mirror', { axis: 'x=800', units: 2 }); a.feat('two-entrances', { doors: 2 }); a.feat('two-stairs', {});
});

/* 11 – T PLANAS SU ERKERIU IR BALKONU: trapecinis erkeris per du aukštus, balkonas ant kolonų */
house('11-T-erkeris-balkonas', 'T formos dviaukštis: trapecinis erkeris per abu aukštus, balkonas ant kolonų virš įėjimo', 'T planas su erkeriu ir balkonu',
  ['T formos planas – trys stogo kryptys', 'trapecinis erkeris (įstrižos 45° sienelės) abiejuose aukštuose', 'balkonas 400 × 150 ant 2 kolonų virš įėjimo', 'keturšlaitis stogas su sąlajomis', 'erkerio stogelis (pusė piramidės)'], (a) => {
  a.level(0, 290, 30); a.level(1, 280, 30);
  const bay = (y) => [[0, 0], [1200, 0], [1200, 500], [800, 500], [700, 600], [500, 600], [400, 500], [0, 500]].map((q) => q); // svetainė su erkeriu pietuose
  a.room(0, 'living', 'Svetainė su erkeriu', [[400, 500], [500, 600], [700, 600], [800, 500], [800, 0], [400, 0]]);
  a.room(0, 'kitchen', 'Virtuvė', [0, 0, 400, 500]); a.room(0, 'dining', 'Valgomasis', [800, 0, 400, 500]);
  a.room(0, 'hall', 'Holas', [400, -450, 400, 450]); a.room(0, 'wc', 'WC', [400, -650, 150, 200]); a.room(0, 'tech', 'Katilinė', [550, -650, 250, 200]);
  a.room(1, 'bedroom', 'Tėvų miegamasis su erkeriu', [[400, 500], [500, 600], [700, 600], [800, 500], [800, 120], [400, 120]]);
  a.room(1, 'bedroom', 'Miegamasis 2', [0, 120, 400, 380]); a.room(1, 'kids', 'Vaikų kambarys', [800, 120, 400, 380]); a.room(1, 'corridor', 'Koridorius 2 a.', [0, 0, 1200, 120]);
  a.room(1, 'corridor', 'Holas 2 a.', [400, -450, 400, 450]); a.room(1, 'bath', 'Vonia', [400, -650, 400, 200]);
  a.stairs(0, 'stairs-u-winder', 675, -320, 0, 200, 230);
  a.door(0, 400, -225, 100, 'ext-classic', { note: 'įėjimas iš vakarų po balkonu' }); a.door(0, 600, 0, 150, 'opening'); a.door(0, 400, 250, 150, 'opening'); a.door(0, 800, 250, 150, 'opening');
  a.door(0, 475, -450, 70, 'int-flat'); a.door(0, 675, -450, 80, 'int-flat');
  a.door(1, 600, 0, 90, 'opening'); a.door(1, 200, 120, 80, 'int-flat'); a.door(1, 1000, 120, 80, 'int-flat'); a.door(1, 600, 120, 80, 'int-flat'); a.door(1, 600, -450, 80, 'int-flat'); a.door(1, 400, -225, 90, 'ext-glass', { note: 'išėjimas į balkoną' });
  a.door(1, 400, 100, 80, 'int-flat', { note: 'iš tėvų miegamojo į miegamąjį 2 – ne, žr. koridorių', skip: true });
  a.win(0, 600, 600, 150, 150, 85, 'double', { bay: true }); a.win(0, 450, 550, 90, 150, 85, 'single', { bay: true, wall45: true }); a.win(0, 750, 550, 90, 150, 85, 'single', { bay: true, wall45: true });
  a.win(0, 200, 500, 150, 150, 85, 'double'); a.win(0, 1000, 500, 240, 230, 0, 'hst'); a.win(0, 0, 250, 150, 150, 85, 'double'); a.win(0, 1200, 250, 150, 150, 85, 'double'); a.win(0, 800, -225, 90, 140, 90, 'single');
  a.win(1, 600, 600, 150, 150, 85, 'double', { bay: true }); a.win(1, 450, 550, 90, 150, 85, 'single', { bay: true, wall45: true }); a.win(1, 750, 550, 90, 150, 85, 'single', { bay: true, wall45: true });
  a.win(1, 200, 500, 150, 150, 85, 'double'); a.win(1, 1000, 500, 150, 150, 85, 'double'); a.win(1, 0, 250, 90, 140, 90, 'single'); a.win(1, 1200, 250, 90, 140, 90, 'single'); a.win(1, 600, -650, 60, 90, 140, 'single');
  a.roof({ type: 'hip', pitch: 30, overhang: 60, ridge: 'x' });
  a.part({ rooms: ['Holas 2 a.', 'Vonia'], type: 'hip', pitch: 30, overhang: 60, ridge: 'y', note: 'T kojos stogas, kraigas statmenas' });
  a.feat('bay', { level: 0, wall: 'south', x: 600, y: 600, w: 400, depth: 100, shape: 'trapezoid', levels: [0, 1], roof: 'half-pyramid', asRoom: true });
  a.feat('balcony', { level: 1, wall: 'west', x: 400, y: -225, w: 400, depth: 150, columns: 2 });
  a.feat('valley', { note: 'T sandūroje 2 sąlajos' });
});

/* 12 – U PLANAS SU VIDINIU KIEMU: trys sparnai aplink kiemą, įstiklintas koridorius, plokšti stogai skirtinguose aukščiuose */
house('12-U-atriumas', 'U formos vienaaukštis aplink vidinį kiemą: įstiklinta galerija, aukštesnė svetainė (3,6 m)', 'U planas su vidiniu kiemu',
  ['U planas – vidinis kiemas atviras į pietus', 'svetainės sparnas aukštesnis (lubos 360 cm), kiti – 270 cm', 'įstiklinta galerija palei kiemą (stiklo siena 12 m)', 'plokšti stogai dviejuose aukščiuose su parapetais', 'stoglangis-juosta virš galerijos'], (a) => {
  a.level(0, 270, 30);
  a.room(0, 'living', 'Svetainė', [0, 0, 600, 700], { ceilH: 360 }); a.room(0, 'kitchen', 'Virtuvė', [0, 700, 600, 400], { ceilH: 360 });
  a.room(0, 'corridor', 'Įstiklinta galerija', [600, 0, 1000, 200]);
  a.room(0, 'hall', 'Prieškambaris', [600, -300, 400, 300]); a.room(0, 'wc', 'WC', [1000, -300, 200, 300]); a.room(0, 'tech', 'Katilinė', [1200, -300, 400, 300]);
  a.room(0, 'bedroom', 'Miegamasis 1', [1600, 0, 500, 450]); a.room(0, 'bath', 'Vonia', [1600, 450, 500, 250]); a.room(0, 'bedroom', 'Miegamasis 2', [1600, 700, 500, 400]);
  a.room(0, 'office', 'Kabinetas', [1600, -300, 500, 300]);
  a.room(0, 'terrace', 'Vidinis kiemas (terasa)', [600, 200, 1000, 900], { outdoor: true });
  a.door(0, 800, -300, 110, 'ext-alu-side'); a.door(0, 800, 0, 150, 'opening'); a.door(0, 600, 100, 150, 'opening'); a.door(0, 1000, -150, 70, 'int-flat'); a.door(0, 1400, 0, 80, 'int-flat');
  a.door(0, 1600, 100, 80, 'int-flat'); a.door(0, 1850, 450, 70, 'int-flat'); a.door(0, 1600, 900, 90, 'ext-glass', { note: 'iš miegamojo 2 į kiemą' }); a.door(0, 1850, 0, 80, 'int-flat');
  a.door(0, 300, 700, 250, 'opening'); a.door(0, 600, 450, 300, 'ext-glass', { note: 'stumdoma siena į kiemą' }); a.door(0, 1100, 200, 240, 'ext-glass', { note: 'iš galerijos į kiemą' });
  a.win(0, 850, 200, 240, 230, 0, 'hst'); a.win(0, 1400, 200, 300, 230, 0, 'vitrina'); a.win(0, 0, 350, 400, 250, 0, 'corner'); a.win(0, 300, 0, 240, 150, 85, 'triple'); a.win(0, 0, 900, 150, 150, 85, 'double');
  a.win(0, 300, 1100, 240, 230, 0, 'hst'); a.win(0, 2100, 225, 150, 150, 85, 'double'); a.win(0, 2100, 575, 60, 90, 140, 'single'); a.win(0, 2100, 900, 150, 150, 85, 'double'); a.win(0, 1850, 1100, 150, 150, 85, 'double');
  a.win(0, 1850, -300, 150, 150, 85, 'double'); a.win(0, 1400, -300, 60, 60, 150, 'single');
  a.roof({ type: 'flat', parapet: 45, finish: 'membrane' });
  a.part({ rooms: ['Svetainė', 'Virtuvė'], type: 'flat', parapet: 45, raise: 90, note: 'svetainės sparno stogas 90 cm aukščiau' });
  a.feat('courtyard', { room: 'Vidinis kiemas (terasa)', openSide: 'south' }); a.feat('room-height', { rooms: ['Svetainė', 'Virtuvė'], ceilH: 360, note: 'vieno aukšto dalis aukštesnė už kitas' });
  a.feat('glass-wall', { a: [600, 200], b: [1600, 200], len: 1000 }); a.feat('skylight-strip', { room: 'Įstiklinta galerija', w: 100, len: 800 });
});

/* 13 – BOKŠTELIS: apvali laiptinė, lenkta siena, kūginis stogas */
house('13-bokstelis-apvali', 'Dviaukštis su apvaliu laiptų bokšteliu kampe ir pusapvaliu erkeriu svetainėje', 'apvalios sienos ir bokštelis',
  ['apvalus Ø 360 cm laiptų bokštelis, išsikišęs už fasado', 'sraigtiniai laiptai bokštelyje', 'pusapvalis erkeris R = 200 cm', 'kūginis bokštelio stogas aukščiau pagrindinio kraigo', 'lenkti langai'], (a) => {
  a.level(0, 290, 30); a.level(1, 280, 30);
  const circ = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => [Math.round(cx + r * Math.cos((2 * Math.PI * i) / n)), Math.round(cy + r * Math.sin((2 * Math.PI * i) / n))]);
  const semi = (cx, cy, r, n) => Array.from({ length: n + 1 }, (_, i) => [Math.round(cx + r * Math.cos((Math.PI * i) / n)), Math.round(cy + r * Math.sin((Math.PI * i) / n))]);
  a.room(0, 'living', 'Svetainė su pusapvaliu erkeriu', [[0, 0], [700, 0], [700, 500], ...semi(350, 500, 200, 8).slice(0), [0, 500]].filter((q, i, A) => i === 0 || q[0] !== A[i - 1][0] || q[1] !== A[i - 1][1]), { curved: true });
  a.room(0, 'kitchen', 'Virtuvė', [700, 0, 450, 500]); a.room(0, 'hall', 'Holas', [700, -400, 450, 400]); a.room(0, 'office', 'Kabinetas', [0, -400, 700, 400]);
  a.room(0, 'corridor', 'Laiptų bokštelis', [[1250, -370], [1390, -370], [1490, -270], [1490, -130], [1390, -30], [1250, -30], [1150, -130], [1150, -270]], { round: true, r: 170, note: 'aštuonkampis bokštelis, viena kraštinė – holo siena' });
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 0, 700, 500]); a.room(1, 'bedroom', 'Miegamasis 2', [700, 0, 450, 500]); a.room(1, 'corridor', 'Holas 2 a.', [700, -400, 450, 400]);
  a.room(1, 'bath', 'Vonia', [0, -400, 350, 400]); a.room(1, 'kids', 'Vaikų kambarys', [350, -400, 350, 400]);
  a.room(1, 'corridor', 'Laiptų bokštelis 2 a.', [[1250, -370], [1390, -370], [1490, -270], [1490, -130], [1390, -30], [1250, -30], [1150, -130], [1150, -270]], { round: true, r: 170 });
  a.stairs(0, 'stairs-spiral', 1320, -200, 0, 170, 170, { inTower: true });
  a.door(0, 925, -400, 100, 'ext-classic'); a.door(0, 700, -200, 90, 'int-flat'); a.door(0, 925, 0, 150, 'opening'); a.door(0, 700, 250, 200, 'opening'); a.door(0, 1150, -200, 80, 'opening', { note: 'iš holo į laiptų bokštelį' });
  a.door(1, 925, 0, 80, 'int-flat'); a.door(1, 700, 100, 80, 'int-flat'); a.door(1, 700, -200, 80, 'int-flat'); a.door(1, 175, 0, 70, 'int-flat', { note: 'vonia iš miegamojo 1' }); a.door(1, 1150, -200, 80, 'opening', { note: 'iš bokštelio į holą' });
  a.win(0, 350, 0, 240, 150, 85, 'triple'); a.win(0, 0, 250, 150, 150, 85, 'double'); a.win(0, 1150, 250, 150, 150, 85, 'double'); a.win(0, 350, -400, 150, 150, 85, 'double'); a.win(0, 0, -200, 150, 150, 85, 'double');
  a.win(1, 350, 0, 150, 150, 85, 'double', { skip: true }); a.win(1, 350, 500, 240, 150, 85, 'triple'); a.win(1, 0, 250, 150, 150, 85, 'double'); a.win(1, 1150, 250, 150, 150, 85, 'double'); a.win(1, 925, 500, 150, 150, 85, 'double');
  a.win(1, 175, -400, 60, 90, 140, 'single'); a.win(1, 525, -400, 150, 150, 85, 'double');
  a.roof({ type: 'hip', pitch: 35, overhang: 50, ridge: 'x' });
  a.part({ rooms: ['Laiptų bokštelis 2 a.'], type: 'cone', pitch: 55, overhang: 30, note: 'kūginis stogas, viršūnė aukščiau pagrindinio kraigo' });
  a.feat('round-tower', { cx: 1320, cy: -200, r: 170, levels: [0, 1], note: 'bokštelis liečia namo kampą (tikrame name – įsikerta į kampą)' }); a.feat('curved-bay', { cx: 350, cy: 500, r: 200, level: 0 });
  a.feat('curved-windows', { n: 3, room: 'Svetainė su pusapvaliu erkeriu' }); a.feat('tower-windows', { n: 4, level: [0, 1], w: 60, h: 150 });
});

/* 14 – MANSARDINIS LAUŽTINIS STOGAS SU RŪSIO GARAŽU: nuovaža į rūsį, 2 a. po laužtiniu stogu */
house('14-mansardinis-rusio-garazas', 'Namas su laužtiniu mansardiniu stogu ir garažu rūsyje (nuovaža 15 %)', 'mansardinis stogas ir garažas rūsyje',
  ['laužtinis stogas: apatinis šlaitas 70°, viršutinis 25°', '2 aukštas po mansarda – sienelė 0, visos sienos nuožulnios', 'garažas rūsyje, nuovaža 15 % su atraminėmis sienelėmis', 'išoriniai laiptai į 1 aukštą (cokolis 120 cm)', 'liukarnos (stogo langai su iškyša) apatiniame šlaite'], (a) => {
  a.level(-1, 250, 30); a.level(0, 280, 30); a.level(1, 260, 30, { knee: 0 });
  a.set({ plinth: 120 });
  a.room(-1, 'garage', 'Garažas', [0, 0, 600, 700]); a.room(-1, 'tech', 'Katilinė', [600, 0, 400, 350]); a.room(-1, 'storage', 'Sandėlis', [600, 350, 400, 350]); a.room(-1, 'corridor', 'Rūsio holas', [0, 700, 1000, 200]);
  a.room(0, 'living', 'Svetainė', [0, 0, 600, 500]); a.room(0, 'kitchen', 'Virtuvė', [600, 0, 400, 500]); a.room(0, 'hall', 'Holas', [0, 500, 400, 400]);
  a.room(0, 'bedroom', 'Miegamasis', [400, 500, 350, 400]); a.room(0, 'bath', 'Vonia', [750, 500, 250, 400]);
  a.room(1, 'bedroom', 'Miegamasis 2', [0, 0, 500, 450]); a.room(1, 'bedroom', 'Miegamasis 3', [500, 0, 500, 450]); a.room(1, 'corridor', 'Holas 2 a.', [0, 450, 400, 450]);
  a.room(1, 'corridor', 'Koridorius 2 a.', [400, 450, 600, 120]); a.room(1, 'bath', 'Vonia 2', [400, 570, 250, 330]); a.room(1, 'kids', 'Vaikų kambarys', [650, 570, 350, 330]);
  a.stairs(-1, 'stairs-straight', 780, 800, 90, 100, 380); a.stairs(0, 'stairs-u-winder', 125, 760, 0, 200, 230);
  a.door(-1, 300, 0, 500, 'garage-double'); a.door(-1, 600, 175, 80, 'int-flat'); a.door(-1, 600, 525, 80, 'int-flat', { skip: true }); a.door(-1, 300, 700, 90, 'int-flat'); a.door(-1, 800, 700, 80, 'int-flat');
  a.door(0, 200, 900, 100, 'ext-classic', { note: 'įėjimas: lauko laiptai 7 pakopos (cokolis 120)' }); a.door(0, 200, 500, 150, 'opening'); a.door(0, 600, 250, 200, 'opening'); a.door(0, 400, 700, 80, 'int-flat'); a.door(0, 750, 700, 70, 'int-flat');
  a.door(1, 250, 450, 80, 'int-flat'); a.door(1, 400, 510, 80, 'opening'); a.door(1, 750, 450, 80, 'int-flat'); a.door(1, 525, 570, 70, 'int-flat'); a.door(1, 825, 570, 80, 'int-flat'); a.door(1, 450, 450, 0, 'none', { skip: true });
  a.win(0, 300, 0, 240, 150, 85, 'triple'); a.win(0, 800, 0, 150, 150, 85, 'double'); a.win(0, 0, 250, 150, 150, 85, 'double'); a.win(0, 1000, 250, 150, 150, 85, 'double'); a.win(0, 575, 900, 150, 150, 85, 'double'); a.win(0, 875, 900, 60, 90, 140, 'single');
  a.win(1, 0, 225, 150, 150, 85, 'double', { gable: true }); a.win(1, 1000, 225, 150, 150, 85, 'double', { gable: true }); a.win(1, 0, 675, 90, 140, 90, 'single', { gable: true }); a.win(1, 1000, 675, 150, 150, 85, 'double', { gable: true });
  a.win(-1, 1000, 175, 60, 60, 150, 'single', { note: 'rūsio langelis, palangė 150 – virš žemės' });
  a.roof({ type: 'mansard', pitch: 70, upperPitch: 25, overhang: 40, ridge: 'x' });
  a.feat('mansard-slopes', { lower: 70, upper: 25, breakH: 200 });
  a.feat('basement-garage-ramp', { to: 'Garažas', slopePct: 15, len: 1100, w: 550, retaining: true });
  a.feat('high-plinth', { h: 120 }); a.feat('outside-stairs', { to: 'Holas', risers: 7, x: 200, y: 900, w: 150, landing: 150 });
  a.feat('dormer', { level: 1, x: 250, y: 0, w: 150, h: 140, roof: 'gable', room: 'Miegamasis 2', slope: 'north' });
  a.feat('dormer', { level: 1, x: 750, y: 0, w: 150, h: 140, roof: 'gable', room: 'Miegamasis 3', slope: 'north' });
  a.feat('dormer', { level: 1, x: 825, y: 900, w: 150, h: 140, roof: 'gable', room: 'Vaikų kambarys', slope: 'south' });
});

/* 15 – BARNHOUSE: 6 × 18 m, antresolė, trikampė frontono vitrina iki kraigo */
house('15-barnhouse-antresole', 'Barnhouse 6 × 18 m: atvira erdvė iki kraigo, miegamoji antresolė, įstiklintas frontonas', 'barnhouse su antresole',
  ['stogas be karnizų 45°, lubos seka šlaitą (iki 5,8 m)', 'frontonas visas įstiklintas – trikampė vitrina iki kraigo', 'antresolė virš trečdalio namo, atvira į svetainę', 'falcinė skarda pereina iš stogo į sieną', 'šoninė terasa per visą ilgį su pergole'], (a) => {
  a.level(0, 280, 25); a.level(1, 250, 25, { knee: 30 });
  a.room(0, 'kitchen', 'Svetainė-virtuvė (iki kraigo)', [0, 0, 600, 1100], { ceilH: 580, doubleHeight: true });
  a.room(0, 'hall', 'Prieškambaris', [0, 1100, 250, 300]); a.room(0, 'bath', 'Vonia', [250, 1100, 350, 300]); a.room(0, 'bedroom', 'Miegamasis', [0, 1400, 600, 400]);
  a.room(1, 'void', 'Tuštuma virš svetainės', [0, 0, 600, 900], { void: true });
  a.room(1, 'mezz', 'Antresolė (miegamoji)', [0, 900, 600, 900], { open: 'north', railing: true });
  a.stairs(0, 'stairs-straight', 530, 800, 0, 90, 380, { note: 'laiptai palei sieną į antresolę' });
  a.door(0, 0, 1250, 100, 'ext-classic'); a.door(0, 125, 1100, 120, 'opening'); a.door(0, 250, 1250, 80, 'int-flat'); a.door(0, 125, 1400, 80, 'int-flat');
  a.win(0, 300, 0, 500, 250, 0, 'vitrina', { gable: true }); a.win(0, 0, 350, 300, 230, 0, 'hst'); a.win(0, 0, 800, 300, 230, 0, 'hst'); a.win(0, 600, 350, 300, 60, 160, 'band'); a.win(0, 300, 1800, 150, 150, 85, 'double'); a.win(0, 600, 1250, 60, 90, 140, 'single');
  a.win(1, 300, 0, 500, 300, 0, 'gable-glass', { gable: true, triangle: true, note: 'trikampė vitrina virš 1 a. vitrinos iki kraigo' }); a.win(1, 300, 1800, 240, 150, 60, 'triple', { gable: true });
  a.roof({ type: 'barn', pitch: 45, overhang: 0, ridge: 'y', cover: 'roof-seam-black' });
  a.room(0, 'terrace', 'Šoninė terasa', [-300, 0, 300, 1100], { outdoor: true });
  a.feat('double-height', { room: 'Svetainė-virtuvė (iki kraigo)', ceilH: 580, followsRoof: true }); a.feat('gallery', { room: 'Antresolė (miegamoji)', len: 600 });
  a.feat('gable-glazing', { wall: 'north', triangle: true, w: 500, toRidge: true }); a.feat('roof-to-wall-cladding', { cover: 'roof-seam-black' });
  a.feat('pergola', { wall: 'west', x: -150, y: 550, w: 1100, depth: 300 }); a.feat('skylight', { level: 1, x: 150, y: 1450, w: 78, h: 118, room: 'Antresolė (miegamoji)', slope: 'west' });
});

/* 16 – MIESTO NAMAS (3 a.): siauras 5,4 m tarp dviejų bendrų sienų, stogo terasa, erkeris į gatvę */
house('16-miesto-3a', 'Trijų aukštų miesto namas tarp kaimynų: 5,4 × 12 m, stogo terasa, iškištas erkeris 2–3 a.', 'vidurinis blokuotas 3 aukštų',
  ['bendros sienos iš abiejų pusių (langai tik gatvės ir kiemo fasaduose)', '3 aukštai + išėjimas ant stogo terasos', 'iškištas erkeris (konsolė 80 cm) 2 ir 3 aukšte', 'laiptinė per visus aukštus viena virš kitos', 'garažas 1 a. su vartais į gatvę'], (a) => {
  a.level(0, 270, 30); a.level(1, 280, 30); a.level(2, 270, 30);
  a.room(0, 'garage', 'Garažas', [0, 0, 300, 600], { floorZ: -43 }); a.room(0, 'hall', 'Prieškambaris', [300, 0, 240, 600]); a.room(0, 'tech', 'Katilinė', [0, 600, 300, 250]); a.room(0, 'office', 'Kabinetas', [0, 850, 540, 350]); a.room(0, 'wc', 'WC', [300, 600, 240, 250]);
  a.room(1, 'living', 'Svetainė', [0, 0, 540, 550]); a.room(1, 'corridor', 'Laiptinė 2 a.', [300, 550, 240, 250]); a.room(1, 'wc', 'WC 2 a.', [0, 550, 300, 250], { skip: true }); a.room(1, 'kitchen', 'Virtuvė-valgomasis', [0, 800, 540, 400]);
  a.room(2, 'bedroom', 'Miegamasis 1', [0, 0, 540, 450]); a.room(2, 'bath', 'Vonia', [0, 450, 300, 350]); a.room(2, 'corridor', 'Laiptinė 3 a.', [300, 450, 240, 350]); a.room(2, 'bedroom', 'Miegamasis 2', [0, 800, 540, 400]);
  a.stairs(0, 'stairs-u-winder', 420, 300, 0, 200, 230, { skip: true }); a.stairs(0, 'stairs-straight', 420, 300, 0, 100, 400); a.stairs(1, 'stairs-u-winder', 415, 675, 0, 200, 230);
  a.door(0, 150, 0, 250, 'garage'); a.door(0, 420, 0, 100, 'ext-classic'); a.door(0, 300, 300, 80, 'int-flat'); a.door(0, 420, 600, 70, 'int-flat'); a.door(0, 150, 600, 80, 'int-flat'); a.door(0, 420, 850, 80, 'int-flat');
  a.door(1, 420, 550, 120, 'opening'); a.door(1, 420, 800, 120, 'opening'); a.door(1, 150, 550, 70, 'int-flat');
  a.door(2, 420, 450, 80, 'int-flat'); a.door(2, 300, 625, 70, 'int-flat'); a.door(2, 420, 800, 80, 'int-flat');
  a.win(0, 270, 1200, 240, 230, 0, 'hst'); a.win(1, 270, 0, 300, 180, 60, 'triple', { bay: true }); a.win(1, 270, 1200, 300, 230, 0, 'hst'); a.win(2, 270, 0, 300, 150, 85, 'triple', { bay: true }); a.win(2, 270, 1200, 240, 150, 85, 'triple');
  a.roof({ type: 'terrace', parapet: 110, finish: 'terrace' });
  a.feat('party-wall', { a: [0, 0], b: [0, 1200], levels: [0, 1, 2], side: 'west' }); a.feat('party-wall', { a: [540, 0], b: [540, 1200], levels: [0, 1, 2], side: 'east' });
  a.feat('bay', { level: 1, wall: 'north', x: 270, y: 0, w: 340, depth: 80, shape: 'box', levels: [1, 2], cantilever: true });
  a.feat('roof-terrace', { over: 'visas stogas', area: 60, access: 'laiptinės antstatas 240 × 350' }); a.feat('roof-access', { x: 420, y: 625, w: 240, d: 350, h: 240 });
});

/* 17 – Z FORMOS BUNGALAS: trys tūriai, priešingų krypčių vienšlaičiai stogai skirtinguose aukščiuose */
house('17-Z-vienslaiciai', 'Z formos vienaaukštis iš trijų tūrių: priešingų krypčių vienšlaičiai stogai, viršutinių langų juosta', 'Z planas su vienšlaičiais stogais',
  ['trys tūriai pastumti vienas kito atžvilgiu (Z)', 'vienšlaičiai stogai į priešingas puses, skirtingi aukščiai', 'viršlangių juosta tarp stogų (clerestory)', 'aukštos nuožulnios lubos (2,7–4,2 m)', 'stoginė automobiliui po pratęstu stogu'], (a) => {
  a.level(0, 270, 30);
  a.room(0, 'living', 'Svetainė', [0, 0, 700, 500], { ceilH: 420, sloped: true }); a.room(0, 'kitchen', 'Virtuvė', [0, 500, 400, 300], { ceilH: 420, sloped: true }); a.room(0, 'hall', 'Prieškambaris', [400, 500, 300, 300]);
  a.room(0, 'corridor', 'Koridorius', [700, 300, 150, 900]); a.room(0, 'bedroom', 'Miegamasis 1', [850, 300, 450, 400]); a.room(0, 'bath', 'Vonia', [850, 700, 450, 200]); a.room(0, 'bedroom', 'Miegamasis 2', [850, 900, 450, 300]);
  a.room(0, 'kids', 'Vaikų kambarys', [1300, 800, 500, 400]); a.room(0, 'tech', 'Katilinė', [1300, 1200, 250, 250]); a.room(0, 'storage', 'Sandėliukas', [1550, 1200, 250, 250]);
  a.door(0, 550, 800, 100, 'ext-classic'); a.door(0, 550, 500, 150, 'opening'); a.door(0, 200, 500, 200, 'opening'); a.door(0, 700, 650, 90, 'int-flat'); a.door(0, 850, 500, 80, 'int-flat'); a.door(0, 850, 800, 70, 'int-flat'); a.door(0, 850, 1050, 80, 'int-flat');
  a.door(0, 1300, 1000, 80, 'int-flat'); a.door(0, 1425, 1200, 70, 'int-flat'); a.door(0, 1675, 1200, 70, 'int-flat');
  a.win(0, 350, 0, 400, 250, 0, 'corner'); a.win(0, 0, 250, 300, 230, 0, 'hst'); a.win(0, 0, 650, 150, 150, 85, 'double'); a.win(0, 1075, 300, 240, 150, 85, 'triple'); a.win(0, 1300, 500, 150, 150, 85, 'double');
  a.win(0, 1550, 800, 240, 150, 85, 'triple'); a.win(0, 1800, 1000, 150, 150, 85, 'double'); a.win(0, 1075, 1200, 150, 150, 85, 'double'); a.win(0, 700, 150, 240, 60, 300, 'band', { clerestory: true, note: 'viršlangių juosta 3 m aukštyje' });
  a.roof({ type: 'shed', pitch: 15, overhang: 60, low: 'north', over: 'Svetainė, Virtuvė, Prieškambaris' });
  a.part({ rooms: ['Koridorius', 'Miegamasis 1', 'Vonia', 'Miegamasis 2'], type: 'shed', pitch: 12, overhang: 60, low: 'east', note: 'priešinga kryptis, 80 cm žemiau' });
  a.part({ rooms: ['Vaikų kambarys', 'Katilinė', 'Sandėliukas'], type: 'shed', pitch: 15, overhang: 60, low: 'south' });
  a.feat('clerestory', { between: ['tūris 1', 'tūris 2'], h: 60, len: 600 }); a.feat('sloped-ceiling', { rooms: ['Svetainė', 'Virtuvė'], from: 270, to: 420 });
  a.feat('carport', { wall: 'south', x: 250, y: 800, w: 500, depth: 550, underMainRoof: true });
});

/* 18 – A FORMOS SODO NAMAS: stogas iki žemės, antresolė, balkonas frontone */
house('18-A-formos', 'A formos namelis: stogas nuo žemės iki kraigo (60°), miegamoji antresolė, balkonas frontone', 'A formos namas',
  ['stogo šlaitai prasideda nuo grindų (pastogės sienelė 0 jau 1 aukšte)', 'šoninių sienų nėra – tik du frontonai', 'frontonai įstiklinti trikampiu', 'balkonas frontone 2 a. lygyje', 'nuožulnios visų kambarių sienos'], (a) => {
  a.level(0, 250, 25, { knee: 0, roofFromFloor: true }); a.level(1, 230, 25, { knee: 0 });
  a.room(0, 'kitchen', 'Svetainė-virtuvė', [0, 0, 700, 500]); a.room(0, 'bath', 'Dušas', [0, 500, 250, 250]); a.room(0, 'hall', 'Prieškambaris', [250, 500, 200, 250]); a.room(0, 'bedroom', 'Miegamasis', [450, 500, 250, 250]);
  a.room(1, 'mezz', 'Miegamoji antresolė', [150, 300, 400, 450], { note: 'tik vidurinė 4 m juosta – šonuose šlaitas' }); a.room(1, 'void', 'Tuštuma', [150, 0, 400, 300], { void: true });
  a.stairs(0, 'stairs-straight', 520, 340, 0, 70, 280, { steep: true, note: 'stačios kopėtinės' });
  a.door(0, 350, 750, 90, 'ext-classic'); a.door(0, 350, 500, 100, 'opening'); a.door(0, 250, 625, 70, 'int-flat'); a.door(0, 450, 625, 70, 'int-flat'); a.door(1, 350, 750, 90, 'ext-glass', { note: 'į balkoną' });
  a.win(0, 350, 0, 400, 230, 0, 'vitrina', { gable: true }); a.win(1, 350, 0, 240, 200, 0, 'gable-glass', { gable: true, triangle: true }); a.win(0, 575, 750, 90, 140, 90, 'single', { gable: true }); a.win(0, 125, 750, 60, 60, 150, 'single', { gable: true });
  a.roof({ type: 'gable', pitch: 60, overhang: 20, ridge: 'y', fromGround: true, note: 'šlaitai iki cokolio – 1 a. šoninės sienos aukštis 0' });
  a.feat('a-frame', { pitch: 60, sideWallH: 0 }); a.feat('balcony', { level: 1, wall: 'south', x: 350, y: 750, w: 300, depth: 120 });
  a.feat('gable-glazing', { wall: 'north', triangle: true, w: 400, toRidge: true }); a.feat('gallery', { room: 'Miegamoji antresolė', len: 400 });
});

/* 19 – ŽIEMOS SODAS IR AŠTUONKAMPIS VALGOMASIS: stiklinis priestatas, stoginė, nusklembti kampai */
house('19-ziemos-sodas-astuonkampis', 'Vienaaukštis su aštuonkampiu valgomuoju, žiemos sodu ir stogine dviem automobiliams', 'žiemos sodas ir daugiakampiai kambariai',
  ['aštuonkampis valgomasis (kraštinė 166 cm), išsikišęs iš fasado', 'žiemos sodas – stiklinės sienos ir stiklinis stogas 400 × 350', 'nusklembti (45°) kambarių kampai', 'stoginė 600 × 600 ant 4 kolonų prie namo', 'keturšlaitis stogas su aštuonkampiu bokšteliu virš valgomojo'], (a) => {
  a.level(0, 290, 30);
  const oct = (cx, cy, R) => { const k = Math.round(R * 0.4142); return [[cx - k, cy - R], [cx + k, cy - R], [cx + R, cy - k], [cx + R, cy + k], [cx + k, cy + R], [cx - k, cy + R], [cx - R, cy + k], [cx - R, cy - k]]; };
  a.room(0, 'dining', 'Aštuonkampis valgomasis', oct(350, -200, 200), { octagon: true });
  a.room(0, 'living', 'Svetainė', [[0, 0], [700, 0], [700, 400], [600, 500], [0, 500]], { note: 'nusklembtas pietryčių kampas' }); a.room(0, 'kitchen', 'Virtuvė', [700, 0, 400, 400]);
  a.room(0, 'hall', 'Holas', [[700, 400], [1100, 400], [1100, 800], [600, 800], [600, 500]]); a.room(0, 'bedroom', 'Miegamasis 1', [0, 500, 600, 400]); a.room(0, 'bath', 'Vonia', [0, 900, 300, 250]); a.room(0, 'bedroom', 'Miegamasis 2', [300, 900, 300, 250], { skip: true });
  a.room(0, 'kids', 'Vaikų kambarys', [600, 800, 500, 350]); a.room(0, 'wardrobe', 'Drabužinė', [300, 900, 300, 250]);
  a.room(0, 'room', 'Žiemos sodas', [-400, 50, 400, 350], { conservatory: true, glassRoof: true, wallT: 10 });
  a.door(0, 350, 0, 200, 'opening', { note: 'iš svetainės į valgomąjį' }); a.door(0, 700, 200, 150, 'opening'); a.door(0, 650, 450, 100, 'opening', { wall45: true }); a.door(0, 1100, 600, 100, 'ext-classic');
  a.door(0, 600, 650, 80, 'int-flat'); a.door(0, 850, 800, 80, 'int-flat'); a.door(0, 150, 900, 70, 'int-flat'); a.door(0, 450, 900, 70, 'int-flat'); a.door(0, 0, 225, 180, 'ext-glass', { note: 'į žiemos sodą' });
  a.win(0, 620, 0, 120, 180, 60, 'single', { note: 'svetainės langas' }); a.win(0, 75, 0, 120, 180, 60, 'single', { note: 'svetainės langas' }); a.win(0, 350, -400, 120, 150, 85, 'single'); a.win(0, 492, -342, 100, 150, 85, 'single', { wall45: true }); a.win(0, 208, -342, 100, 150, 85, 'single', { wall45: true }); a.win(0, 550, -200, 120, 150, 85, 'single'); a.win(0, 150, -200, 120, 150, 85, 'single');
  a.win(0, 900, 0, 150, 150, 85, 'double'); a.win(0, 1100, 200, 150, 150, 85, 'double'); a.win(0, 0, 700, 150, 150, 85, 'double'); a.win(0, 150, 1150, 60, 90, 140, 'single'); a.win(0, 850, 1150, 240, 150, 85, 'triple'); a.win(0, 1100, 975, 90, 140, 90, 'single');
  a.roof({ type: 'hip', pitch: 30, overhang: 60, ridge: 'x' });
  a.part({ rooms: ['Aštuonkampis valgomasis'], type: 'pyramid', pitch: 40, overhang: 40, note: 'aštuonkampė piramidė' }); a.part({ rooms: ['Žiemos sodas'], type: 'shed', pitch: 15, glass: true });
  a.feat('octagon-room', { room: 'Aštuonkampis valgomasis', side: 166 }); a.feat('conservatory', { room: 'Žiemos sodas', wall: 'west', x: -200, y: 225, w: 350, depth: 400, glassRoof: true });
  a.feat('carport', { wall: 'east', x: 1400, y: 600, w: 600, depth: 600, columns: 4 }); a.feat('chamfered-corners', { rooms: ['Svetainė', 'Holas'], n: 1 });
});

/* 20 – SENAS MŪRINIS SU PRIESTATAIS: pusrūsis, aukštas cokolis, skirtingų aukščių priestatai */
house('20-murinis-priestatai', 'Senas mūrinis namas su vėlesniais priestatais: pusrūsis, aukštas cokolis, lauko laiptai, skirtingi lubų aukščiai', 'senas mūrinis su priestatais',
  ['pusrūsis: grindys −160, lubos 220, langeliai virš žemės', 'aukštas cokolis 100 cm – lauko laiptai su aikštele ir stogeliu', 'priestatas žemesnis: grindys −50, lubos 240, vienšlaitis stogas', 'antras priestatas (veranda) dar žemesnis – grindys −100', 'storos 50 cm sienos, balkonas ant gelžbetoninės plokštės', 'pusvalminis šiferio stogas su neįrengta pastoge'], (a) => {
  a.level(-1, 220, 30); a.level(0, 270, 30); a.level(1, 250, 30, { knee: 60, unfinished: true });
  a.set({ wallExt: 50, plinth: 100 });
  a.room(-1, 'storage', 'Pusrūsis – sandėlis', [0, 0, 500, 450], { floorZ: -260 }); a.room(-1, 'tech', 'Pusrūsis – katilinė', [500, 0, 400, 450], { floorZ: -260 }); a.room(-1, 'storage', 'Daržovių rūsys', [0, 450, 900, 350], { floorZ: -260 });
  a.room(0, 'living', 'Didysis kambarys', [0, 0, 500, 450]); a.room(0, 'bedroom', 'Miegamasis', [500, 0, 400, 450]); a.room(0, 'kitchen', 'Virtuvė', [0, 450, 400, 350]);
  a.room(0, 'hall', 'Koridorius', [400, 450, 200, 350]); a.room(0, 'bedroom', 'Kambarys', [600, 450, 300, 350]);
  a.room(0, 'bath', 'Priestatas – vonia', [900, 150, 300, 300], { floorZ: -50, ceilH: 240, annex: 1 }); a.room(0, 'storage', 'Priestatas – sandėlis', [900, 450, 300, 250], { floorZ: -50, ceilH: 240, annex: 1 });
  a.room(0, 'room', 'Veranda-priestatas', [300, 800, 400, 250], { floorZ: -100, ceilH: 230, annex: 2, wallT: 25 });
  a.room(1, 'attic', 'Pastogė (neįrengta)', [0, 0, 900, 800], { unfinished: true });
  a.stairs(0, 'stairs-straight', 550, 640, 0, 80, 260, { steep: true, note: 'į pastogę' }); a.stairs(-1, 'stairs-straight', 450, 625, 0, 80, 300, { note: 'į pusrūsį po laiptais' });
  a.door(0, 500, 800, 90, 'ext-classic', { note: 'iš verandos į koridorių, 5 pakopos aukštyn (100 cm)' }); a.door(0, 500, 1050, 90, 'ext-classic', { note: 'verandos lauko durys' }); a.door(0, 250, 450, 80, 'int-panel', { skip: true }); a.door(0, 400, 600, 80, 'int-panel');
  a.door(0, 450, 450, 70, 'int-panel', { note: 'iš koridoriaus į didįjį kambarį' }); a.door(0, 500, 200, 80, 'int-panel'); a.door(0, 600, 600, 80, 'int-panel'); a.door(0, 900, 300, 70, 'int-panel', { note: 'į priestatą – 3 pakopos žemyn' }); a.door(0, 1050, 450, 70, 'int-panel');
  a.door(-1, 500, 200, 80, 'int-panel'); a.door(-1, 450, 450, 80, 'int-panel');
  a.win(0, 250, 0, 150, 140, 80, 'double'); a.win(0, 700, 0, 120, 140, 80, 'double'); a.win(0, 0, 225, 150, 140, 80, 'double'); a.win(0, 0, 625, 120, 140, 80, 'double'); a.win(0, 900, 625, 0, 0, 0, 'none', { skip: true }); a.win(0, 750, 800, 120, 140, 80, 'double');
  a.win(0, 1200, 300, 60, 60, 150, 'single'); a.win(0, 500, 1050, 0, 0, 0, 'none', { skip: true }); a.win(0, 300, 925, 150, 120, 80, 'band'); a.win(0, 700, 925, 150, 120, 80, 'band');
  a.win(-1, 250, 0, 80, 40, 170, 'single', { note: 'pusrūsio langelis virš žemės' }); a.win(-1, 700, 0, 80, 40, 170, 'single'); a.win(-1, 0, 625, 80, 40, 170, 'single');
  a.win(1, 0, 400, 80, 80, 60, 'single', { gable: true }); a.win(1, 900, 400, 80, 80, 60, 'single', { gable: true }); a.door(1, 450, 0, 160, 'ext-glass', { h: 230, note: 'durys į balkoną' });
  a.roof({ type: 'gable', pitch: 40, overhang: 40, ridge: 'x', ends: 'half-hip', cover: 'roof-slate-grey' });
  a.part({ rooms: ['Priestatas – vonia', 'Priestatas – sandėlis'], type: 'shed', pitch: 12, overhang: 30, note: 'priestato stogas po pagrindinio karnizu' }); a.part({ rooms: ['Veranda-priestatas'], type: 'shed', pitch: 15, overhang: 30 });
  a.feat('half-basement', { floorZ: -260, ceilH: 220, aboveGround: 90, note: 'žemė −100, pusrūsio grindys 160 cm žemiau žemės' }); a.feat('high-plinth', { h: 100 }); a.feat('outside-stairs', { to: 'Veranda-priestatas', risers: 0, note: 'veranda žemės lygyje, laiptai viduje' });
  a.feat('annex-levels', { annex1: -50, annex2: -100, main: 0, note: 'trys skirtingi 1 a. grindų lygiai (nuo pagrindinių grindų ±0,00; žemė −100)' }); a.feat('thick-walls', { ext: 50 }); a.feat('half-hip', { ends: 2 }); a.feat('unfinished-attic', { level: 1 });
  a.feat('balcony', { level: 1, wall: 'north', x: 450, y: 0, w: 250, depth: 100, slab: true });
});

/* ===================== 21–30: dar sunkesni, „nenuspėjami“ namai (savininko pratęsimas 2026-12-23 20:58 UTC) ===================== */

/* 21 – SENA TROBELĖ SU PRIESTATAIS: keturi grindų lygiai viename aukšte, žemos lubos, žemos durys, žema pastogė */
house('21-trobele-priestatai', 'Sena trobelė su trimis priestatais skirtinguose lygiuose: priemenė, kamara, malkinė, verandėlė, žema pastogė', 'sena trobelė su priestatais skirtingų lygių',
  ['keturi 1 a. grindų lygiai: 0 / −15 / −30 / −45 / −60', 'lubos 200–240 cm, durys 185 cm aukščio', 'pastogės kambarėlis 210 cm su 40 cm sienele', 'trys priestatų stogai skirtinguose aukščiuose', 'stačios 70 cm pločio kopėčios priemenėje'], (a) => {
  a.level(0, 240, 25); a.level(1, 210, 20, { knee: 40 });
  a.room(0, 'living', 'Seklyčia', [0, 0, 500, 450]); a.room(0, 'kitchen', 'Virtuvė su krosnimi', [500, 0, 400, 450]);
  a.room(0, 'storage', 'Kamara', [0, 450, 300, 300], { floorZ: -15, ceilH: 220 });
  a.room(0, 'hall', 'Priemenė', [300, 450, 350, 300], { floorZ: -30, ceilH: 220 });
  a.room(0, 'bedroom', 'Kambarėlis', [650, 450, 250, 300]);
  a.room(0, 'storage', 'Malkinė-priestatas', [900, 100, 250, 350], { floorZ: -60, ceilH: 200 });
  a.room(0, 'room', 'Verandėlė', [350, 750, 200, 150], { floorZ: -45, ceilH: 210 });
  a.room(1, 'bedroom', 'Pastogės kambarėlis', [0, 0, 450, 450]); a.room(1, 'attic', 'Palėpė (neįrengta)', [450, 0, 450, 450], { unfinished: true });
  a.stairs(0, 'stairs-straight', 855, 315, 0, 70, 250, { steep: true, note: 'stačios kopėčios virtuvės kampe į palėpę' });
  a.door(0, 450, 900, 80, 'ext-classic', { h: 185 }); a.door(0, 450, 750, 80, 'int-panel', { h: 185 }); a.door(0, 400, 450, 75, 'int-panel', { h: 185 }); a.door(0, 575, 450, 75, 'int-panel', { h: 185 });
  a.door(0, 300, 600, 70, 'int-panel', { h: 185 }); a.door(0, 650, 600, 70, 'int-panel', { h: 185 }); a.door(0, 500, 225, 80, 'int-panel'); a.door(0, 900, 145, 70, 'int-panel', { h: 185 }); a.door(0, 1150, 275, 90, 'ext-classic', { h: 185 });
  a.door(1, 450, 225, 70, 'int-panel', { h: 185 });
  a.win(0, 250, 0, 100, 110, 80, 'double'); a.win(0, 0, 225, 100, 110, 80, 'double'); a.win(0, 700, 0, 90, 100, 85, 'double'); a.win(0, 0, 600, 50, 50, 140, 'single');
  a.win(0, 775, 750, 80, 100, 85, 'single'); a.win(0, 900, 620, 80, 100, 85, 'single'); a.win(0, 350, 825, 90, 100, 90, 'band'); a.win(0, 550, 825, 90, 100, 90, 'band');
  a.win(1, 0, 225, 80, 80, 50, 'single', { gable: true }); a.win(1, 900, 225, 60, 60, 60, 'single', { gable: true });
  a.roof({ type: 'gable', pitch: 45, overhang: 50, ridge: 'x' });
  a.part({ rooms: ['Kamara', 'Priemenė', 'Kambarėlis'], type: 'shed', pitch: 20, overhang: 30, note: 'galinis priestatas po pagrindinio stogo karnizu' });
  a.part({ rooms: ['Malkinė-priestatas'], type: 'shed', pitch: 15, overhang: 20 }); a.part({ rooms: ['Verandėlė'], type: 'gable', pitch: 30, overhang: 20 });
  a.feat('annex-levels', { levels: [0, -15, -30, -45, -60] }); a.feat('stove', { room: 'Virtuvė su krosnimi', w: 120, d: 150 }); a.feat('low-doors', { h: 185 }); a.feat('unfinished-attic', { level: 1 });
});

/* 22 – VIDINIS KIEMAS IR MANSARDOS: uždaras žiedas aplink kiemą, mansarda tik virš dviejų sparnų, dvi laiptinės */
house('22-kiemas-mansardos', 'Namas uždaru žiedu aplink vidinį kiemą 5 × 5 m, mansarda virš šiaurinio ir rytinio sparnų, dveji laiptai', 'namas su vidiniu kiemu ir mansardomis',
  ['uždaras vidinis kiemas, į kurį išeina trys patalpos', 'mansarda L formos – tik virš dviejų iš keturių sparnų', 'L formos mansardos koridorius', 'U laiptai ir sraigtiniai laiptai', 'trys skirtingi stogai virš vieno žiedo'], (a) => {
  a.level(0, 280, 30); a.level(1, 260, 30, { knee: 90 });
  a.room(0, 'living', 'Svetainė', [0, 0, 700, 450]); a.room(0, 'kitchen', 'Virtuvė-valgomasis', [700, 0, 800, 450]);
  a.room(0, 'corridor', 'Rytų galerija', [1000, 450, 150, 500]); a.room(0, 'hall', 'Laiptų holas', [1150, 450, 350, 250]); a.room(0, 'bedroom', 'Miegamasis 1', [1150, 700, 350, 250]);
  a.room(0, 'hall', 'Holas', [1000, 950, 500, 450]); a.room(0, 'garage', 'Garažas', [400, 950, 600, 450]); a.room(0, 'tech', 'Katilinė', [0, 950, 400, 450]);
  a.room(0, 'corridor', 'Vakarų galerija', [350, 450, 150, 500]); a.room(0, 'office', 'Kabinetas', [0, 450, 350, 250]); a.room(0, 'bath', 'Vonia', [0, 700, 350, 250]);
  a.room(0, 'terrace', 'Vidinis kiemas', [500, 450, 500, 500], { outdoor: true, courtyard: true });
  a.room(1, 'bedroom', 'Tėvų miegamasis', [0, 0, 450, 450]); a.room(1, 'hall', 'Mansardos holas', [450, 0, 300, 450]); a.room(1, 'bath', 'Vonia 2', [750, 0, 250, 250]);
  a.room(1, 'corridor', 'Mansardos koridorius', [[750, 250], [1000, 250], [1000, 0], [1150, 0], [1150, 450], [750, 450]]); a.room(1, 'bedroom', 'Miegamasis 2', [1150, 0, 350, 450]);
  a.room(1, 'hall', 'Laiptų aikštelė', [1000, 450, 500, 250]); a.room(1, 'kids', 'Vaikų kambarys', [1000, 700, 500, 250]);
  a.stairs(0, 'stairs-u-winder', 1390, 575, 0, 200, 230); a.stairs(0, 'stairs-spiral', 600, 355, 0, 170, 170);
  a.door(0, 1250, 1400, 100, 'ext-classic'); a.door(0, 1075, 950, 90, 'opening'); a.door(0, 1000, 1175, 80, 'int-flat'); a.door(0, 700, 1400, 250, 'garage'); a.door(0, 400, 1175, 80, 'int-flat');
  a.door(0, 425, 450, 90, 'opening'); a.door(0, 350, 575, 80, 'int-flat'); a.door(0, 350, 825, 70, 'int-flat'); a.door(0, 450, 950, 70, 'int-flat');
  a.door(0, 700, 225, 150, 'opening'); a.door(0, 1075, 450, 90, 'opening'); a.door(0, 1150, 575, 90, 'opening'); a.door(0, 1150, 825, 80, 'int-flat');
  a.door(0, 600, 450, 160, 'ext-glass', { note: 'iš svetainės į kiemą' }); a.door(0, 1000, 700, 180, 'ext-glass', { note: 'iš galerijos į kiemą' });
  a.door(1, 450, 225, 80, 'int-flat'); a.door(1, 750, 350, 80, 'int-flat'); a.door(1, 875, 250, 70, 'int-flat'); a.door(1, 1150, 225, 80, 'int-flat'); a.door(1, 1075, 450, 80, 'int-flat'); a.door(1, 1250, 700, 80, 'int-flat');
  a.win(0, 350, 0, 240, 150, 85, 'triple'); a.win(0, 0, 225, 150, 150, 85, 'double'); a.win(0, 1100, 0, 240, 150, 85, 'triple'); a.win(0, 1500, 225, 150, 150, 85, 'double'); a.win(0, 1500, 575, 90, 140, 90, 'single');
  a.win(0, 1500, 825, 150, 150, 85, 'double'); a.win(0, 1420, 1400, 90, 140, 90, 'single'); a.win(0, 0, 1175, 60, 60, 150, 'single'); a.win(0, 0, 575, 150, 150, 85, 'double'); a.win(0, 0, 825, 60, 90, 140, 'single');
  a.win(0, 850, 450, 150, 150, 85, 'double', { note: 'virtuvės langas į kiemą' }); a.win(0, 500, 700, 300, 230, 0, 'hst', { note: 'galerijos vitrina į kiemą' });
  a.win(1, 0, 225, 150, 140, 90, 'double', { gable: true }); a.win(1, 1500, 225, 120, 140, 90, 'double', { gable: true }); a.win(1, 1500, 825, 120, 140, 90, 'double'); a.win(1, 1250, 950, 120, 140, 90, 'double', { gable: true });
  a.roof({ type: 'gable', pitch: 40, overhang: 50, ridge: 'x', over: 'šiaurinis sparnas' });
  a.part({ rooms: ['Laiptų aikštelė', 'Vaikų kambarys'], type: 'gable', pitch: 40, overhang: 50, ridge: 'y', note: 'rytinis sparnas – kraigas statmenas' });
  a.part({ rooms: ['Holas', 'Garažas', 'Katilinė'], type: 'shed', pitch: 12, overhang: 40 }); a.part({ rooms: ['Vakarų galerija', 'Kabinetas', 'Vonia'], type: 'shed', pitch: 12, overhang: 40 });
  a.feat('dormer', { level: 1, x: 225, y: 0, w: 150, h: 140, roof: 'gable', slope: 'north' }); a.feat('dormer', { level: 1, x: 1325, y: 0, w: 150, h: 140, roof: 'gable', slope: 'north' });
  a.feat('skylight', { level: 1, x: 875, y: 125, w: 78, h: 118, room: 'Vonia 2' }); a.feat('courtyard', { room: 'Vidinis kiemas', closed: true });
});

/* 23 – KAMPAI 30° / 60°: nupjauta 30° siena, trikampis kambarys, šešiakampis valgomasis */
house('23-kampai-30-60', 'Vienaaukštis su 30° įstriža siena per 6 m, trikampiu žiemos sodu (60°) ir taisyklingu šešiakampiu valgomuoju', 'nestandartiniai kampai 30°/60°',
  ['6 m ilgio siena 30° kampu (ne 45°)', 'trikampis kambarys su 60° ir 30° kampais', 'taisyklingas šešiakampis (kraštinė 2 m)', 'langai ir durys įstrižose sienose', 'piramidinis stogas virš šešiakampio'], (a) => {
  a.level(0, 280, 30);
  a.room(0, 'office', 'Darbo kambarys', [0, 0, 300, 300]); a.room(0, 'bath', 'Vonia', [0, 300, 300, 300]); a.room(0, 'kitchen', 'Virtuvė', [300, 0, 300, 350]); a.room(0, 'hall', 'Holas', [300, 350, 300, 250]);
  a.room(0, 'living', 'Svetainė', [[600, 0], [1200, 0], [1200, 300], [680, 600], [600, 600]], { note: 'pietryčių siena 30° kampu, 6 m' });
  a.room(0, 'room', 'Trikampis žiemos sodas', [[0, 0], [0, 600], [-175, 300]], { triangle: true, note: 'sienos 60° kampu į fasadą' });
  a.room(0, 'dining', 'Šešiakampis valgomasis', [[800, 0], [700, -175], [800, -350], [1000, -350], [1100, -175], [1000, 0]], { hexagon: true });
  a.door(0, 450, 600, 100, 'ext-classic'); a.door(0, 600, 475, 90, 'opening'); a.door(0, 450, 350, 90, 'opening'); a.door(0, 600, 175, 120, 'opening'); a.door(0, 300, 475, 70, 'int-flat'); a.door(0, 300, 150, 80, 'int-flat');
  a.door(0, 900, 0, 150, 'opening', { note: 'į šešiakampį' }); a.door(0, 0, 150, 90, 'ext-glass', { note: 'į trikampį žiemos sodą' });
  a.win(0, 940, 450, 240, 230, 0, 'hst', { wall30: true }); a.win(0, 1096, 360, 100, 150, 85, 'single', { wall30: true }); a.win(0, 784, 540, 100, 150, 85, 'single', { wall30: true });
  a.win(0, -70, 120, 100, 200, 30, 'tall', { wall60: true }); a.win(0, -70, 480, 100, 200, 30, 'tall', { wall60: true });
  a.win(0, 1040, -70, 90, 150, 85, 'single', { wall60: true }); a.win(0, 1040, -280, 90, 150, 85, 'single', { wall60: true }); a.win(0, 900, -350, 120, 150, 85, 'single'); a.win(0, 760, -280, 90, 150, 85, 'single', { wall60: true }); a.win(0, 760, -70, 90, 150, 85, 'single', { wall60: true });
  a.win(0, 450, 0, 150, 150, 85, 'double'); a.win(0, 150, 0, 120, 150, 85, 'double'); a.win(0, 150, 600, 60, 90, 140, 'single'); a.win(0, 1200, 150, 180, 230, 0, 'hst'); a.win(0, 700, 0, 100, 150, 85, 'single'); a.win(0, 1100, 0, 100, 150, 85, 'single');
  a.roof({ type: 'hip', pitch: 30, overhang: 50, ridge: 'x' });
  a.part({ rooms: ['Šešiakampis valgomasis'], type: 'pyramid', pitch: 35, overhang: 40 }); a.part({ rooms: ['Trikampis žiemos sodas'], type: 'shed', pitch: 15, overhang: 20 });
  a.feat('angled-walls', { angles: [30, 60], n: 9 });
});

/* 24 – KETURIOS LAIPTŲ RŪŠYS: rūsys, du aukštai ir mansarda; tiesūs, U, L ir sraigtiniai laiptai */
house('24-laiptu-rusys', 'Keturių lygių namas su keturiomis laiptų rūšimis: tiesūs į rūsį, U ir L į antrą aukštą, sraigtiniai į mansardą', 'kelios laiptų rūšys',
  ['4 lygiai: rūsys, 1 a., 2 a., mansarda', 'keturi laiptai – tiesūs, U su pasukamomis, L su pasukamomis, sraigtiniai', 'dveji laiptai tarp tų pačių aukštų (paradiniai ir virtuvės)', 'laiptai vienas virš kito nesutampa'], (a) => {
  a.level(-1, 240, 30); a.level(0, 280, 30); a.level(1, 270, 30); a.level(2, 240, 30, { knee: 80 });
  a.room(-1, 'gym', 'Sporto kambarys', [0, 0, 400, 500]); a.room(-1, 'storage', 'Sandėlis', [0, 500, 400, 400]); a.room(-1, 'storage', 'Vyno rūsys', [400, 0, 300, 450]); a.room(-1, 'hall', 'Rūsio holas', [400, 450, 300, 450]);
  a.room(-1, 'sauna', 'Pirtis', [700, 0, 300, 450]); a.room(-1, 'tech', 'Katilinė', [700, 450, 300, 450]);
  a.room(0, 'living', 'Svetainė', [0, 0, 400, 500]); a.room(0, 'kitchen', 'Virtuvė', [0, 500, 400, 400]); a.room(0, 'hall', 'Holas', [400, 0, 300, 450]); a.room(0, 'corridor', 'Koridorius', [400, 450, 300, 450]);
  a.room(0, 'office', 'Kabinetas', [700, 0, 300, 450]); a.room(0, 'wc', 'WC', [700, 450, 300, 200]); a.room(0, 'laundry', 'Skalbykla', [700, 650, 300, 250]);
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 0, 400, 450]); a.room(1, 'living', 'Šeimos kambarys', [0, 450, 400, 450]); a.room(1, 'hall', 'Holas 2', [400, 0, 300, 450]); a.room(1, 'corridor', 'Koridorius 2', [400, 450, 300, 450]);
  a.room(1, 'kids', 'Vaikų kambarys', [700, 0, 300, 450]); a.room(1, 'bath', 'Vonia', [700, 450, 300, 450]);
  a.room(2, 'office', 'Mansardos studija', [150, 0, 700, 900]);
  a.stairs(-1, 'stairs-straight', 640, 675, 0, 90, 325, { note: 'į rūsį' }); a.stairs(0, 'stairs-u-winder', 590, 235, 0, 200, 230, { note: 'paradiniai' });
  a.stairs(0, 'stairs-l-winder', 290, 700, 0, 200, 300, { note: 'virtuvės laiptai' }); a.stairs(1, 'stairs-spiral', 500, 790, 0, 170, 170, { note: 'į mansardą' });
  a.door(0, 480, 0, 100, 'ext-classic'); a.door(0, 400, 225, 120, 'opening'); a.door(0, 700, 60, 80, 'int-flat'); a.door(0, 480, 450, 90, 'opening'); a.door(0, 400, 800, 80, 'int-flat');
  a.door(0, 700, 550, 70, 'int-flat'); a.door(0, 700, 825, 80, 'int-flat'); a.door(0, 200, 500, 120, 'opening'); a.door(0, 110, 900, 90, 'ext-glass');
  a.door(-1, 400, 675, 80, 'int-flat'); a.door(-1, 700, 825, 80, 'int-flat'); a.door(-1, 500, 450, 80, 'int-flat'); a.door(-1, 400, 225, 80, 'int-flat'); a.door(-1, 700, 225, 70, 'int-flat');
  a.door(1, 400, 60, 80, 'int-flat', { skip: true }); a.door(1, 400, 400, 0, 'none', { skip: true }); a.door(1, 700, 60, 80, 'int-flat'); a.door(1, 480, 450, 90, 'opening'); a.door(1, 400, 500, 0, 'none', { skip: true }); a.door(1, 700, 600, 70, 'int-flat');
  a.door(1, 400, 60 + 0, 80, 'int-flat');
  a.win(0, 0, 250, 240, 150, 85, 'triple'); a.win(0, 200, 0, 150, 150, 85, 'double'); a.win(0, 0, 700, 150, 150, 85, 'double'); a.win(0, 1000, 225, 150, 150, 85, 'double'); a.win(0, 850, 0, 120, 150, 85, 'double');
  a.win(0, 1000, 550, 60, 60, 150, 'single'); a.win(0, 1000, 775, 90, 140, 90, 'single'); a.win(0, 850, 900, 60, 90, 140, 'single'); a.win(0, 550, 900, 90, 140, 90, 'single');
  a.win(1, 200, 0, 150, 150, 85, 'double'); a.win(1, 0, 225, 150, 150, 85, 'double'); a.win(1, 0, 675, 150, 150, 85, 'double'); a.win(1, 850, 0, 120, 150, 85, 'double'); a.win(1, 1000, 225, 150, 150, 85, 'double');
  a.win(1, 1000, 675, 60, 90, 140, 'single'); a.win(1, 550, 0, 90, 140, 90, 'single'); a.win(1, 200, 900, 150, 150, 85, 'double');
  a.win(2, 500, 0, 120, 120, 60, 'double', { gable: true }); a.win(2, 500, 900, 120, 120, 60, 'double', { gable: true });
  a.roof({ type: 'gable', pitch: 40, overhang: 50, ridge: 'y' });
  a.feat('skylight', { level: 2, x: 300, y: 450, w: 78, h: 118, room: 'Mansardos studija' }); a.feat('skylight', { level: 2, x: 700, y: 450, w: 78, h: 118, room: 'Mansardos studija' });
  a.feat('mixed-stairs', { types: 4 });
});

/* 25 – ŽEMI PASTOGIŲ KAMBARIAI: pusantro aukšto, pašlaitės, žemos durelės, miegamoji palėpė virš pastogės */
house('25-zemos-pastoges', 'Pusantro aukšto namas: pastogė 220 cm su 50 cm sienele, 120 cm pločio pašlaitės, miegamoji palėpė virš jos', 'žemi pastogių kambariai',
  ['pastogės aukštas tik 220 cm, sienelė 50 cm', 'pašlaitės – 120 cm pločio 9 m ilgio sandėliai su 60 cm durelėmis', 'trečias lygis – palėpė 210 cm tik po kraigu', 'pereinami kambariai', 'vienšlaitis stogo langas (kukulė) pietų šlaite'], (a) => {
  a.level(0, 260, 30); a.level(1, 220, 25, { knee: 50 }); a.level(2, 210, 20, { knee: 0 });
  a.room(0, 'living', 'Svetainė', [0, 0, 500, 450]); a.room(0, 'kitchen', 'Virtuvė', [500, 0, 400, 450]); a.room(0, 'bedroom', 'Miegamasis', [0, 450, 250, 350]); a.room(0, 'hall', 'Holas', [250, 450, 350, 350]);
  a.room(0, 'bath', 'Vonia', [600, 450, 300, 200]); a.room(0, 'tech', 'Katilinė', [600, 650, 300, 150]);
  a.room(1, 'storage', 'Šiaurinė pašlaitė', [0, 0, 900, 120], { ceilH: 200 }); a.room(1, 'bedroom', 'Miegamasis 2', [0, 120, 450, 330]); a.room(1, 'kids', 'Vaikų kambarys', [450, 120, 450, 330]);
  a.room(1, 'bath', 'Dušas', [0, 450, 250, 230]); a.room(1, 'hall', 'Pastogės holas', [250, 450, 350, 350]); a.room(1, 'wardrobe', 'Drabužinė', [600, 450, 300, 230]);
  a.room(1, 'storage', 'Pietvakarių pašlaitė', [0, 680, 250, 120], { ceilH: 200 }); a.room(1, 'storage', 'Pietryčių pašlaitė', [600, 680, 300, 120], { ceilH: 200 });
  a.room(2, 'attic', 'Miegamoji palėpė', [300, 120, 450, 330]);
  a.stairs(0, 'stairs-l-winder', 360, 620, 0, 200, 300); a.stairs(1, 'stairs-straight', 500, 300, 0, 70, 250, { steep: true, note: 'kopėčios į palėpę' });
  a.door(0, 530, 800, 90, 'ext-classic'); a.door(0, 550, 450, 70, 'int-flat'); a.door(0, 500, 225, 150, 'opening'); a.door(0, 125, 450, 80, 'int-flat'); a.door(0, 600, 550, 70, 'int-flat'); a.door(0, 600, 725, 70, 'int-flat');
  a.door(1, 530, 450, 80, 'int-flat'); a.door(1, 600, 560, 70, 'int-flat'); a.door(1, 450, 220, 80, 'int-flat', { note: 'pereinamas' }); a.door(1, 125, 450, 70, 'int-flat');
  a.door(1, 225, 120, 60, 'int-hidden', { h: 150, note: 'pašlaitės durelės' }); a.door(1, 125, 680, 60, 'int-hidden', { h: 150 }); a.door(1, 750, 680, 60, 'int-hidden', { h: 150 });
  a.win(0, 250, 0, 240, 150, 85, 'triple'); a.win(0, 0, 225, 150, 150, 85, 'double'); a.win(0, 700, 0, 150, 150, 85, 'double'); a.win(0, 900, 225, 120, 150, 85, 'double'); a.win(0, 0, 625, 120, 150, 85, 'double');
  a.win(0, 900, 550, 60, 90, 140, 'single'); a.win(0, 900, 725, 60, 60, 150, 'single');
  a.win(1, 0, 285, 120, 120, 70, 'double', { gable: true }); a.win(1, 900, 285, 120, 120, 70, 'double', { gable: true }); a.win(1, 0, 565, 60, 60, 120, 'single', { gable: true }); a.win(1, 900, 565, 60, 60, 120, 'single', { gable: true });
  a.roof({ type: 'gable', pitch: 45, overhang: 40, ridge: 'x' });
  a.feat('dormer', { level: 1, x: 425, y: 800, w: 200, h: 120, roof: 'shed', slope: 'south' }); a.feat('skylight', { level: 1, x: 225, y: 200, w: 55, h: 78, room: 'Miegamasis 2' }); a.feat('skylight', { level: 1, x: 675, y: 200, w: 55, h: 78, room: 'Vaikų kambarys' });
  a.feat('low-attic', { levelH: 220, knee: 50, eavesStorageW: 120 });
});

/* 26 – GARAŽAS SU ANTRESOLE: 63 m² garažas-dirbtuvės per du aukštus, antresolė virš galinės pusės, 3 m aukščio vartai */
house('26-garazas-antresole', 'Namas su 7 × 9 m garažu-dirbtuvėmis per du aukštus: antresolė virš galinės pusės, 3 m aukščio vartai', 'garažas su antresole',
  ['garažo priekinė pusė dvigubo aukščio (5,8 m), galinė – su antresole', 'vartai 3 × 3 m ir 2,5 × 3 m', 'laiptai garaže į antresolę ir atskiri namo laiptai', 'durys iš 2 a. miegamojo į antresolę', 'langų juostos 2 m aukštyje'], (a) => {
  a.level(0, 300, 30); a.level(1, 250, 30);
  a.room(0, 'garage', 'Garažas-dirbtuvės', [0, 0, 700, 900]); a.room(0, 'hall', 'Holas', [700, 0, 300, 400]); a.room(0, 'wc', 'WC', [1000, 0, 200, 200]); a.room(0, 'tech', 'Katilinė', [1000, 200, 200, 200]);
  a.room(0, 'kitchen', 'Svetainė-virtuvė', [700, 400, 500, 500]);
  a.room(1, 'void', 'Tuštuma virš garažo', [0, 0, 700, 450], { void: true }); a.room(1, 'mezz', 'Antresolė-sandėlis', [0, 450, 700, 450]);
  a.room(1, 'hall', 'Holas 2', [700, 0, 300, 400]); a.room(1, 'bath', 'Vonia', [1000, 0, 200, 400]); a.room(1, 'bedroom', 'Miegamasis', [700, 400, 500, 500]);
  a.stairs(0, 'stairs-straight', 60, 650, 0, 90, 400, { note: 'garaže į antresolę' }); a.stairs(0, 'stairs-straight', 760, 200, 0, 100, 380, { note: 'namo laiptai' });
  a.door(0, 200, 0, 300, 'garage', { h: 300 }); a.door(0, 540, 0, 250, 'garage', { h: 300 }); a.door(0, 905, 0, 100, 'ext-classic'); a.door(0, 1000, 100, 70, 'int-flat'); a.door(0, 1000, 300, 70, 'int-flat');
  a.door(0, 905, 400, 90, 'opening'); a.door(0, 700, 650, 90, 'int-flat', { note: 'iš garažo į svetainę' });
  a.door(1, 905, 400, 80, 'int-flat'); a.door(1, 1000, 200, 70, 'int-flat'); a.door(1, 700, 650, 80, 'int-flat', { note: 'iš miegamojo į antresolę' });
  a.win(0, 0, 225, 150, 60, 200, 'band'); a.win(0, 0, 675, 150, 60, 200, 'band'); a.win(0, 350, 900, 240, 60, 200, 'band'); a.win(0, 950, 900, 300, 230, 0, 'hst'); a.win(0, 1200, 650, 150, 150, 85, 'double');
  a.win(0, 1200, 100, 60, 60, 150, 'single'); a.win(0, 1200, 300, 60, 60, 150, 'single');
  a.win(1, 350, 900, 150, 100, 90, 'double'); a.win(1, 0, 675, 100, 100, 90, 'single'); a.win(1, 950, 900, 150, 150, 85, 'double'); a.win(1, 1200, 650, 120, 150, 85, 'double'); a.win(1, 1200, 200, 60, 90, 140, 'single'); a.win(1, 905, 0, 90, 140, 90, 'single');
  a.roof({ type: 'shed', pitch: 12, overhang: 40 });
  a.feat('double-height', { room: 'Garažas-dirbtuvės', part: 0.5 }); a.feat('gallery', { room: 'Antresolė-sandėlis', len: 700 }); a.feat('garage-mezzanine', { doorH: 300 });
});

/* 27 – TERASOS SKIRTINGUOSE LYGIUOSE: pakopinis trijų aukštų tūris, terasos −60 / 0 / 2 a. / 3 a. */
house('27-terasos-lygiai', 'Pakopinis trijų aukštų namas: žemutinė terasa (−60), terasa prie svetainės, terasa ant garažo ir viršutinė terasa 3 aukšte', 'terasos skirtinguose lygiuose',
  ['keturios terasos keturiuose lygiuose', 'kiekvienas aukštas mažesnis už apatinį (pakopos)', 'terasos ant garažo ir ant 2 a. stogo', 'žemutinė terasa 60 cm žemiau gretimos', 'U laiptai ir sraigtiniai laiptai'], (a) => {
  a.level(0, 280, 30); a.level(1, 270, 30); a.level(2, 250, 30);
  a.room(0, 'living', 'Svetainė', [0, 0, 500, 500]); a.room(0, 'kitchen', 'Virtuvė', [500, 0, 300, 500]); a.room(0, 'garage', 'Garažas', [800, 0, 400, 600]); a.room(0, 'hall', 'Holas', [300, 500, 500, 400]);
  a.room(0, 'wc', 'WC', [0, 500, 300, 200]); a.room(0, 'tech', 'Katilinė', [0, 700, 300, 200]); a.room(0, 'storage', 'Sandėlis', [800, 600, 400, 300]);
  a.room(0, 'terrace', 'Terasa prie svetainės', [0, -350, 500, 350], { outdoor: true }); a.room(0, 'terrace', 'Žemutinė terasa', [-350, -350, 350, 350], { outdoor: true, floorZ: -60 });
  a.room(1, 'bedroom', 'Miegamasis', [0, 0, 450, 500]); a.room(1, 'office', 'Kabinetas', [450, 0, 350, 500]); a.room(1, 'bath', 'Vonia', [0, 500, 300, 400]); a.room(1, 'hall', 'Holas 2', [300, 500, 500, 400]);
  a.room(1, 'terrace', 'Terasa ant garažo', [800, 0, 400, 900], { outdoor: true, onRoof: true });
  a.room(2, 'office', 'Studija', [0, 0, 500, 500]); a.room(2, 'living', 'Poilsio kambarys', [0, 500, 300, 400]); a.room(2, 'hall', 'Holas 3', [300, 500, 200, 400]);
  a.room(2, 'terrace', 'Viršutinė terasa', [500, 0, 300, 900], { outdoor: true, onRoof: true });
  a.stairs(0, 'stairs-u-winder', 690, 690, 0, 200, 230); a.stairs(1, 'stairs-spiral', 400, 800, 0, 170, 170);
  a.door(0, 450, 900, 100, 'ext-classic'); a.door(0, 400, 500, 120, 'opening'); a.door(0, 650, 500, 90, 'opening'); a.door(0, 300, 600, 70, 'int-flat'); a.door(0, 300, 800, 70, 'int-flat'); a.door(0, 800, 550, 70, 'int-flat');
  a.door(0, 1000, 900, 90, 'ext-classic'); a.door(0, 1000, 600, 80, 'int-flat'); a.door(0, 1000, 0, 250, 'garage'); a.door(0, 250, 0, 180, 'ext-glass', { note: 'į terasą' });
  a.door(1, 375, 500, 80, 'int-flat'); a.door(1, 300, 650, 70, 'int-flat'); a.door(1, 625, 500, 80, 'int-flat'); a.door(1, 800, 250, 160, 'ext-glass', { note: 'į terasą ant garažo' });
  a.door(2, 400, 500, 80, 'int-flat'); a.door(2, 300, 650, 70, 'int-flat'); a.door(2, 500, 250, 160, 'ext-glass', { note: 'į viršutinę terasą' });
  a.win(0, 0, 250, 240, 150, 85, 'triple'); a.win(0, 650, 0, 150, 150, 85, 'double'); a.win(0, 0, 600, 60, 60, 150, 'single'); a.win(0, 0, 800, 60, 60, 150, 'single'); a.win(0, 1200, 750, 90, 60, 150, 'single'); a.win(0, 1200, 300, 150, 60, 180, 'band');
  a.win(1, 225, 0, 150, 150, 85, 'double'); a.win(1, 0, 250, 150, 150, 85, 'double'); a.win(1, 0, 700, 60, 90, 140, 'single'); a.win(1, 625, 0, 150, 150, 85, 'double'); a.win(1, 550, 900, 120, 140, 90, 'double');
  a.win(2, 250, 0, 240, 150, 85, 'triple'); a.win(2, 0, 250, 150, 150, 85, 'double'); a.win(2, 0, 700, 120, 150, 85, 'double'); a.win(2, 150, 900, 120, 150, 85, 'double');
  a.roof({ type: 'flat', overhang: 0, parapet: 45 });
  a.feat('terrace-levels', { z: [-60, 0, 310, 610] });
});

/* 28 – REKONSTRUOTAS TVARTAS: 8 × 24 m, dvigubo aukščio salė viduryje, tiltelis per tuštumą, arkiniai buvusių vartų langai */
house('28-tvartas-rekonstruotas', 'Rekonstruotas tvartas 8 × 24 m: dvigubo aukščio salė viduryje, dvi antresolės, sujungtos 1 m pločio tilteliu, arkiniai vartų langai', 'rekonstruotas tvartas',
  ['pastatas 3 kartus ilgesnis nei platus', 'salė 8 × 8 m per du aukštus', '1 m pločio tiltelis per tuštumą jungia dvi antresoles', 'arkiniai 3 × 3 m langai buvusių vartų vietoje', '60 cm akmens mūro sienos', 'L laiptai viename gale, sraigtiniai – kitame'], (a) => {
  a.level(0, 300, 30); a.level(1, 250, 30, { knee: 100 });
  a.set({ wallExt: 60 });
  a.room(0, 'hall', 'Prieangis', [0, 0, 400, 400]); a.room(0, 'wc', 'WC', [400, 0, 200, 200]); a.room(0, 'tech', 'Katilinė', [600, 0, 200, 200]); a.room(0, 'corridor', 'Ūkinis koridorius', [400, 200, 400, 200]);
  a.room(0, 'kitchen', 'Virtuvė-valgomasis', [0, 400, 800, 400]); a.room(0, 'living', 'Didžioji salė', [0, 800, 800, 800]);
  a.room(0, 'bedroom', 'Miegamasis 1', [0, 1600, 300, 400]); a.room(0, 'corridor', 'Koridorius', [300, 1600, 200, 400]); a.room(0, 'bath', 'Vonia', [500, 1600, 300, 400]);
  a.room(0, 'bedroom', 'Miegamasis 2', [0, 2000, 400, 400]); a.room(0, 'office', 'Dirbtuvės', [400, 2000, 400, 400]);
  a.room(1, 'hall', 'Antresolės holas', [0, 0, 400, 400]); a.room(1, 'bedroom', 'Svečių kambarys', [400, 0, 400, 400]); a.room(1, 'mezz', 'Poilsio antresolė', [0, 400, 800, 400]);
  a.room(1, 'void', 'Tuštuma vakarų', [0, 800, 350, 800], { void: true }); a.room(1, 'corridor', 'Tiltelis', [350, 800, 100, 800], { bridge: true }); a.room(1, 'void', 'Tuštuma rytų', [450, 800, 350, 800], { void: true });
  a.room(1, 'bedroom', 'Miegamasis 3', [0, 1600, 300, 400]); a.room(1, 'hall', 'Pietinis holas', [300, 1600, 200, 400]); a.room(1, 'wardrobe', 'Drabužinė', [500, 1600, 300, 400]); a.room(1, 'kids', 'Vaikų kambarys', [0, 2000, 800, 400]);
  a.stairs(0, 'stairs-l-winder', 290, 180, 0, 200, 300); a.stairs(0, 'stairs-spiral', 400, 1700, 0, 170, 170);
  a.door(0, 110, 0, 90, 'ext-classic'); a.door(0, 100, 400, 90, 'opening'); a.door(0, 600, 400, 80, 'int-flat'); a.door(0, 500, 200, 70, 'int-flat'); a.door(0, 700, 200, 70, 'int-flat');
  a.door(0, 400, 800, 240, 'arka', { note: 'arka iš virtuvės į salę' }); a.door(0, 400, 1600, 90, 'opening'); a.door(0, 300, 1850, 70, 'int-flat'); a.door(0, 500, 1850, 70, 'int-flat');
  a.door(0, 350, 2000, 70, 'int-flat'); a.door(0, 450, 2000, 70, 'int-flat'); a.door(0, 800, 950, 150, 'ext-glass', { note: 'įėjimas buvusių vartų vietoje' });
  a.door(1, 100, 400, 90, 'opening'); a.door(1, 600, 400, 80, 'int-flat'); a.door(1, 400, 800, 60, 'opening', { note: 'į tiltelį' }); a.door(1, 400, 1600, 60, 'opening', { note: 'iš tiltelio' });
  a.door(1, 300, 1850, 70, 'int-flat'); a.door(1, 500, 1850, 70, 'int-flat'); a.door(1, 400, 2000, 80, 'int-flat');
  a.win(0, 0, 1200, 300, 300, 0, 'arch', { note: 'arkinis buvusių vartų langas' }); a.win(0, 800, 1350, 300, 300, 0, 'arch');
  a.win(0, 0, 600, 150, 150, 85, 'double'); a.win(0, 800, 600, 150, 150, 85, 'double'); a.win(0, 0, 200, 90, 140, 90, 'single'); a.win(0, 500, 0, 60, 60, 150, 'single'); a.win(0, 700, 0, 60, 60, 150, 'single');
  a.win(0, 0, 1800, 120, 150, 85, 'double'); a.win(0, 800, 1800, 60, 90, 140, 'single'); a.win(0, 0, 2200, 120, 150, 85, 'double'); a.win(0, 200, 2400, 150, 150, 85, 'double'); a.win(0, 600, 2400, 150, 150, 85, 'double'); a.win(0, 800, 2200, 120, 150, 85, 'double');
  a.win(1, 600, 0, 100, 100, 60, 'single', { gable: true }); a.win(1, 400, 2400, 180, 140, 60, 'double', { gable: true });
  a.roof({ type: 'gable', pitch: 38, overhang: 30, ridge: 'y', ends: 'half-hip' });
  a.feat('skylight', { level: 1, x: 200, y: 600, w: 78, h: 118, room: 'Poilsio antresolė' }); a.feat('skylight', { level: 1, x: 600, y: 600, w: 78, h: 118, room: 'Poilsio antresolė' });
  a.feat('skylight', { level: 1, x: 150, y: 1800, w: 114, h: 118, room: 'Miegamasis 3' }); a.feat('skylight', { level: 1, x: 600, y: 200, w: 114, h: 118, room: 'Svečių kambarys' });
  a.feat('skylight', { level: 1, x: 150, y: 2200, w: 78, h: 118, room: 'Vaikų kambarys' }); a.feat('skylight', { level: 1, x: 650, y: 2200, w: 78, h: 118, room: 'Vaikų kambarys' });
  a.feat('half-hip', { ends: 2 }); a.feat('thick-walls', { ext: 60 }); a.feat('double-height', { room: 'Didžioji salė' }); a.feat('gallery', { room: 'Tiltelis', len: 800, bridge: true });
});

/* 29 – DU TŪRIAI, ANTRAS PASUKTAS 15°: miegamųjų korpusas ne stačiu kampu, pleišto formos jungtis */
house('29-du-turiai-15', 'Du vienaaukščiai tūriai: miegamųjų korpusas pasuktas 15°, sujungtas pleišto formos įstiklinta jungtimi', 'tūris pasuktas 15° (nė vienos stačios sąsajos)',
  ['visas antras korpusas pasuktas 15° – visi jo kambariai ne pagal ašis', 'pleišto formos jungtis 2,4 m²', 'durys ir langai pasuktose sienose', 'du dvišlaičiai stogai skirtingomis kryptimis', 'koordinatės ne 5 cm tinkle'], (a) => {
  a.level(0, 280, 30);
  const c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12), B = (u, v) => [Math.round(1200 + u * c - v * s), Math.round(200 + u * s + v * c)], Q = (u, v, w, h) => [B(u, v), B(u + w, v), B(u + w, v + h), B(u, v + h)];
  a.room(0, 'living', 'Svetainė', [0, 0, 500, 700]); a.room(0, 'kitchen', 'Virtuvė', [500, 0, 400, 400]); a.room(0, 'hall', 'Holas', [500, 400, 400, 300]);
  a.room(0, 'corridor', 'Jungtis', [[900, 490], B(0, 300), B(0, 420), [900, B(0, 420)[1]]], { link: true });
  a.room(0, 'bedroom', 'Miegamasis 1', Q(0, 0, 400, 300), { rot: 15 }); a.room(0, 'bedroom', 'Miegamasis 2', Q(400, 0, 400, 300), { rot: 15 }); a.room(0, 'corridor', 'Miegamųjų koridorius', Q(0, 300, 800, 120), { rot: 15 });
  a.room(0, 'bath', 'Vonia', Q(0, 420, 300, 180), { rot: 15 }); a.room(0, 'wardrobe', 'Drabužinė', Q(300, 420, 200, 180), { rot: 15 }); a.room(0, 'office', 'Kabinetas', Q(500, 420, 300, 180), { rot: 15 });
  const D = (u, v, w, t, e) => a.door(0, B(u, v)[0], B(u, v)[1], w, t, e), Wn = (u, v, w, h, sill, st) => a.win(0, B(u, v)[0], B(u, v)[1], w, h, sill, st, { rot: 15 });
  a.door(0, 700, 700, 100, 'ext-classic'); a.door(0, 500, 550, 90, 'opening'); a.door(0, 700, 400, 90, 'opening'); a.door(0, 500, 200, 150, 'opening'); a.door(0, 900, 548, 90, 'opening', { note: 'į jungtį' });
  D(0, 360, 80, 'opening', { note: 'iš jungties į miegamųjų koridorių' }); D(200, 300, 80, 'int-flat'); D(600, 300, 80, 'int-flat'); D(150, 420, 70, 'int-flat'); D(400, 420, 70, 'int-flat'); D(650, 420, 80, 'int-flat');
  a.win(0, 0, 350, 300, 230, 0, 'hst'); a.win(0, 250, 0, 240, 150, 85, 'triple'); a.win(0, 250, 700, 150, 150, 85, 'double'); a.win(0, 700, 0, 150, 150, 85, 'double'); a.win(0, 900, 200, 120, 150, 85, 'double');
  a.win(0, 1010, 490, 120, 230, 0, 'vitrina', { note: 'jungties stiklas' });
  Wn(200, 0, 150, 150, 85, 'double'); Wn(600, 0, 150, 150, 85, 'double'); Wn(800, 150, 120, 150, 85, 'double'); Wn(800, 510, 90, 150, 85, 'single'); Wn(150, 600, 60, 90, 140, 'single'); Wn(650, 600, 150, 150, 85, 'double'); Wn(800, 360, 60, 140, 90, 'single');
  a.roof({ type: 'gable', pitch: 35, overhang: 50, ridge: 'y', over: 'svetainės korpusas' });
  a.part({ rooms: ['Miegamasis 1', 'Miegamasis 2', 'Miegamųjų koridorius', 'Vonia', 'Drabužinė', 'Kabinetas'], type: 'gable', pitch: 35, overhang: 50, note: 'pasuktas 15° korpusas' });
  a.part({ rooms: ['Jungtis'], type: 'flat', note: 'plokščias jungties stogas' });
  a.feat('rotated-wing', { deg: 15, rooms: 6 });
});

/* 30 – DVARELIS SU PORTIKU IR MEZONINU: simetriškas planas, rizalitas, anfilada, 3,4 m lubos, mezoninas tik centre */
house('30-dvarelis-portikas', 'Dvaro tipo namas: simetriškas 18 × 10 m planas, portikas su 4 kolonomis, šiaurinis rizalitas, mezoninas tik virš centro', 'dvarelis su portiku ir mezoninu',
  ['lubos 340 cm', 'portikas 6 × 2,5 m su 4 kolonomis ir balkonu virš jo', 'rizalitas – salė išsikišusi 1,5 m iš fasado', 'anfilada: trys salės su dvivėrėmis durimis vienoje ašyje', 'mezoninas tik virš vidurinio trečdalio', 'keturšlaitis stogas su frontonu virš mezonino'], (a) => {
  a.level(0, 340, 35); a.level(1, 270, 30);
  a.room(0, 'dining', 'Valgomasis', [0, 0, 600, 500]); a.room(0, 'living', 'Salė', [600, -150, 600, 700], { risalit: 150 }); a.room(0, 'office', 'Biblioteka', [1200, 0, 600, 500]);
  a.room(0, 'kitchen', 'Virtuvė', [0, 500, 350, 500]); a.room(0, 'storage', 'Podėlis', [350, 500, 250, 250]); a.room(0, 'wc', 'WC', [350, 750, 250, 250]); a.room(0, 'hall', 'Vestibiulis', [600, 550, 600, 450]);
  a.room(0, 'bedroom', 'Miegamasis', [1200, 500, 350, 500]); a.room(0, 'bath', 'Vonia', [1550, 500, 250, 500]);
  a.room(0, 'terrace', 'Šiaurinė terasa', [600, -450, 600, 300], { outdoor: true });
  a.room(1, 'bedroom', 'Mezonino kambarys', [600, 0, 300, 550]); a.room(1, 'office', 'Mezonino kabinetas', [900, 0, 300, 550]); a.room(1, 'hall', 'Mezonino holas', [600, 550, 600, 450]);
  a.stairs(0, 'stairs-u-winder', 1090, 685, 0, 200, 250);
  a.door(0, 900, 1000, 140, 'ext-classic', { note: 'paradinės durys po portiku' }); a.door(0, 880, 550, 160, 'int-double'); a.door(0, 600, 250, 140, 'int-double', { enfilade: true }); a.door(0, 1200, 250, 140, 'int-double', { enfilade: true });
  a.door(0, 600, 650, 80, 'int-panel'); a.door(0, 600, 875, 70, 'int-panel'); a.door(0, 350, 625, 80, 'int-panel'); a.door(0, 175, 500, 90, 'int-panel'); a.door(0, 1200, 875, 80, 'int-panel'); a.door(0, 1550, 750, 70, 'int-panel');
  a.door(0, 1375, 500, 80, 'int-panel'); a.door(0, 900, -150, 140, 'ext-glass', { note: 'į šiaurinę terasą' });
  a.door(1, 750, 550, 80, 'int-panel'); a.door(1, 945, 550, 80, 'int-panel');
  a.win(0, 200, 0, 110, 200, 70, 'tall'); a.win(0, 400, 0, 110, 200, 70, 'tall'); a.win(0, 0, 250, 110, 200, 70, 'tall'); a.win(0, 720, -150, 110, 200, 70, 'tall'); a.win(0, 1080, -150, 110, 200, 70, 'tall');
  a.win(0, 600, -75, 60, 200, 70, 'tall', { note: 'rizalito šoninis langas' }); a.win(0, 1200, -75, 60, 200, 70, 'tall'); a.win(0, 1400, 0, 110, 200, 70, 'tall'); a.win(0, 1600, 0, 110, 200, 70, 'tall'); a.win(0, 1800, 250, 110, 200, 70, 'tall');
  a.win(0, 1375, 1000, 110, 200, 70, 'tall'); a.win(0, 1800, 750, 60, 90, 140, 'single'); a.win(0, 0, 750, 110, 200, 70, 'tall'); a.win(0, 175, 1000, 110, 200, 70, 'tall'); a.win(0, 475, 1000, 60, 60, 150, 'single');
  a.win(0, 720, 1000, 60, 200, 30, 'tall'); a.win(0, 1080, 1000, 60, 200, 30, 'tall');
  a.win(1, 750, 0, 110, 140, 80, 'double'); a.win(1, 1050, 0, 110, 140, 80, 'double'); a.door(1, 800, 1000, 160, 'ext-glass', { h: 230, note: 'durys į balkoną virš portiko' });
  a.roof({ type: 'hip', pitch: 30, overhang: 60, ridge: 'x' });
  a.part({ rooms: ['Mezonino kambarys', 'Mezonino kabinetas', 'Mezonino holas'], type: 'gable', pitch: 30, overhang: 40, ridge: 'y', note: 'mezonino stogas su frontonais' });
  a.feat('porch', { level: 0, wall: 'south', x: 900, y: 1000, w: 600, depth: 250, columns: 4, portico: true }); a.feat('balcony', { level: 1, wall: 'south', x: 900, y: 1000, w: 600, depth: 250, note: 'balkonas virš portiko' });
  a.feat('risalit', { room: 'Salė', depth: 150 }); a.feat('enfilade', { doors: 2 });
});

/* ===================== 31–32: papildomi ribiniai atvejai (neįmanomų kambarių paieška: labai maži / siauri ir labai dideli kambariai) ===================== */

/* 31 – LABAI MAŽOS IR SIAUROS PATALPOS: seno namo WC 0,88 m², podėlis 0,66 m², koridoriai 70–75 cm pločio */
house('31-mazos-patalpos', 'Senas namas su labai mažomis patalpomis: WC 80 × 110, podėlis 60 × 110, tambūras 110 × 110, 70 cm pločio 9 m koridorius', 'labai mažos ir siauros patalpos',
  ['WC 0,88 m² ir podėlis 0,66 m² (mažiau nei 1 m²)', 'koridoriai 70 ir 75 cm pločio', 'sandėliukas 90 cm pločio', 'durys 50–60 cm, langeliai 40 × 40', 'keturios patalpos vienoje 4 m eilėje'], (a) => {
  a.level(0, 250, 25);
  a.room(0, 'living', 'Kambarys', [0, 0, 500, 400]); a.room(0, 'hall', 'Tambūras', [500, 0, 110, 110]); a.room(0, 'wc', 'WC', [610, 0, 80, 110]); a.room(0, 'storage', 'Podėlis', [690, 0, 60, 110]); a.room(0, 'bath', 'Dušas', [750, 0, 150, 110]);
  a.room(0, 'corridor', 'Koridoriukas', [500, 110, 400, 75]); a.room(0, 'kitchen', 'Virtuvėlė', [500, 185, 170, 215]); a.room(0, 'bedroom', 'Miegamoji niša', [670, 185, 230, 215]);
  a.room(0, 'corridor', 'Siauras koridorius', [0, 400, 900, 70]); a.room(0, 'bedroom', 'Miegamasis', [0, 470, 450, 230]); a.room(0, 'storage', 'Sandėliukas', [450, 470, 90, 230]); a.room(0, 'office', 'Kabinetas', [540, 470, 360, 230]);
  a.door(0, 555, 0, 70, 'ext-classic', { h: 195 }); a.door(0, 555, 110, 70, 'int-panel'); a.door(0, 650, 110, 60, 'int-panel'); a.door(0, 720, 110, 50, 'int-panel'); a.door(0, 825, 110, 60, 'int-panel');
  a.door(0, 585, 185, 70, 'int-panel'); a.door(0, 785, 185, 70, 'int-panel'); a.door(0, 500, 55, 70, 'int-panel'); a.door(0, 500, 290, 100, 'opening');
  a.door(0, 250, 400, 80, 'int-panel'); a.door(0, 225, 470, 70, 'int-panel'); a.door(0, 495, 470, 60, 'int-panel'); a.door(0, 720, 470, 70, 'int-panel');
  a.win(0, 0, 200, 150, 140, 85, 'double'); a.win(0, 250, 0, 150, 140, 85, 'double'); a.win(0, 650, 0, 40, 40, 160, 'single'); a.win(0, 825, 0, 50, 50, 150, 'single'); a.win(0, 900, 290, 100, 140, 85, 'single');
  a.win(0, 225, 700, 120, 140, 85, 'double'); a.win(0, 720, 700, 150, 140, 85, 'double'); a.win(0, 900, 585, 90, 140, 85, 'single'); a.win(0, 0, 435, 40, 60, 120, 'single');
  a.roof({ type: 'gable', pitch: 35, overhang: 40, ridge: 'x' });
});

/* 32 – LABAI DIDELĖS ERDVĖS: 182 m² loftas, 104 m² garažas 4 automobiliams, 18 m ilgio sandėlis, lubos 4 m */
house('32-didziosios-erdves', 'Loftas buvusiame ceche: viena 14 × 13 m (182 m²) erdvė, garažas 4 automobiliams 104 m², 18 m ilgio sandėlis, lubos 4 m', 'labai dideli kambariai',
  ['vienas kambarys 182 m² (be vidinių sienų)', 'garažas 104 m² su dvejais 3 × 3 m vartais', 'sandėlis 18 × 3 m', 'lubos 400 cm', 'vitrinos 4 × 3 m'], (a) => {
  a.level(0, 400, 35); a.site({ w: 4200, d: 3600 });
  a.room(0, 'kitchen', 'Loftas', [0, 0, 1400, 1300]); a.room(0, 'garage', 'Garažas 4 automobiliams', [1400, 0, 800, 1300]); a.room(0, 'storage', 'Sandėlis', [0, 1300, 1500, 300]); a.room(0, 'bath', 'Vonia', [1500, 1300, 300, 300]); a.room(0, 'tech', 'Katilinė', [1800, 1300, 400, 300]);
  a.door(0, 700, 0, 180, 'ext-glass'); a.door(0, 1650, 0, 300, 'garage', { h: 300 }); a.door(0, 2000, 0, 300, 'garage', { h: 300 }); a.door(0, 1400, 650, 90, 'int-flat'); a.door(0, 700, 1300, 100, 'int-flat'); a.door(0, 2000, 1300, 80, 'int-flat'); a.door(0, 1300, 1300, 80, 'int-flat', { note: 'iš lofto į vonią – ne: į sandėlį; vonia žr. kitas' , skip: true }); a.door(0, 1650, 1300, 80, 'int-flat', { note: 'iš garažo pusės į vonią' });
  a.win(0, 0, 325, 400, 300, 0, 'vitrina'); a.win(0, 0, 975, 400, 300, 0, 'vitrina'); a.win(0, 300, 0, 300, 230, 0, 'hst'); a.win(0, 1100, 0, 300, 230, 0, 'hst');
  a.win(0, 500, 1600, 300, 60, 200, 'band'); a.win(0, 1100, 1600, 300, 60, 200, 'band'); a.win(0, 1650, 1600, 60, 60, 150, 'single'); a.win(0, 2000, 1600, 60, 60, 150, 'single'); a.win(0, 2200, 650, 300, 60, 250, 'band');
  a.roof({ type: 'flat', overhang: 0, parapet: 45 });
});

/* 33 – KAMBARYS KAMBARYJE, PRAVAŽIAVIMAS PO NAMU, ATSKIRA PIRTIS: sala lofto viduryje, 2 a. kambarys virš tuščio 4 m tarpo, antras pastatas už 6 m */
house('33-sala-pravaziavimas-pirtis', 'Loftas su vonios „sala“ viduryje, pravažiavimas po antru aukštu (4 m tarpas be 1 a. kambario) ir atskiras pirties pastatas už 6 m', 'kambarys kambaryje, pravažiavimas, atskiras pastatas',
  ['vonia 2 × 2 m lofto viduryje – neliečia išorinių sienų (kambarys kambaryje)', '2 a. kambarys virš 4 m pločio pravažiavimo – po juo nėra 1 a. kambario', 'pirtis – atskiras pastatas 6 m nuo namo tame pačiame projekte', 'trys nesusiję 1 a. kontūrai'], (a) => {
  a.level(0, 300, 30); a.level(1, 270, 30); a.site({ w: 3600, d: 3800 });
  a.room(0, 'kitchen', 'Loftas', [0, 0, 900, 800]); a.room(0, 'bath', 'Vonios sala', [350, 300, 200, 200], { island: true }); a.room(0, 'garage', 'Garažas', [1300, 0, 500, 800]);
  a.room(0, 'sauna', 'Pirtis (atskiras pastatas)', [0, 1400, 400, 300], { detached: true }); a.room(0, 'room', 'Priešpirtis', [400, 1400, 300, 300], { detached: true });
  a.room(1, 'bedroom', 'Miegamasis', [0, 0, 600, 800]); a.room(1, 'hall', 'Holas 2', [600, 0, 300, 800]); a.room(1, 'office', 'Kambarys virš pravažiavimo', [900, 0, 400, 800], { overPassage: true }); a.room(1, 'kids', 'Vaikų kambarys', [1300, 0, 500, 800]);
  a.stairs(0, 'stairs-u-winder', 790, 125, 0, 200, 230);
  a.door(0, 450, 800, 100, 'ext-classic'); a.door(0, 450, 500, 70, 'int-flat', { note: 'į vonios salą' }); a.door(0, 1300, 400, 90, 'ext-classic', { note: 'garažo šoninės durys į pravažiavimą' }); a.door(0, 1550, 800, 250, 'garage');
  a.door(0, 200, 1700, 80, 'ext-classic'); a.door(0, 400, 1550, 70, 'int-flat'); a.door(0, 700, 1550, 80, 'ext-classic');
  a.door(1, 600, 600, 80, 'int-flat'); a.door(1, 900, 400, 80, 'int-flat'); a.door(1, 1300, 400, 80, 'int-flat');
  a.win(0, 0, 400, 300, 230, 0, 'hst'); a.win(0, 250, 0, 240, 150, 85, 'triple'); a.win(0, 900, 550, 150, 150, 85, 'double'); a.win(0, 1800, 400, 150, 60, 180, 'band'); a.win(0, 0, 1550, 60, 60, 150, 'single'); a.win(0, 550, 1400, 90, 100, 90, 'single');
  a.win(1, 300, 0, 240, 150, 85, 'triple'); a.win(1, 0, 400, 150, 150, 85, 'double'); a.win(1, 1100, 0, 150, 150, 85, 'double'); a.win(1, 1100, 800, 150, 150, 85, 'double'); a.win(1, 1550, 0, 150, 150, 85, 'double'); a.win(1, 1800, 400, 150, 150, 85, 'double'); a.win(1, 750, 800, 90, 140, 90, 'single');
  a.roof({ type: 'flat', overhang: 0, parapet: 45 });
  a.part({ rooms: ['Pirtis (atskiras pastatas)', 'Priešpirtis'], type: 'gable', pitch: 35, overhang: 40, note: 'atskiro pastato stogas' });
});

/* 34 – LABAI ŽEMOS LUBOS: sena trobelė 195 cm lubomis ir 185 cm pastoge, durys 170 cm */
house('34-zemos-lubos-195', 'Sena trobelė: 1 a. lubos 195 cm, pastogė 185 cm, durys 170 cm aukščio', 'lubos žemesnės nei 2 m',
  ['1 a. lubos 195 cm (žemiau 2 m)', 'pastogės aukštas 185 cm', 'durys 170 cm aukščio', 'langai 60 × 70'], (a) => {
  a.level(0, 195, 20); a.level(1, 185, 20, { knee: 30 });
  a.room(0, 'living', 'Troba', [0, 0, 450, 450]); a.room(0, 'kitchen', 'Virtuvė', [450, 0, 300, 450]); a.room(0, 'hall', 'Priemenė', [0, 450, 350, 250]); a.room(0, 'storage', 'Kamara', [350, 450, 400, 250]);
  a.room(1, 'attic', 'Pastogė', [0, 0, 750, 700]);
  a.stairs(0, 'stairs-straight', 300, 575, 0, 70, 220, { steep: true });
  a.door(0, 120, 700, 80, 'ext-classic', { h: 170 }); a.door(0, 120, 450, 75, 'int-panel', { h: 170 }); a.door(0, 450, 225, 75, 'int-panel', { h: 170 }); a.door(0, 350, 520, 70, 'int-panel', { h: 170 });
  a.win(0, 225, 0, 60, 70, 90, 'single'); a.win(0, 0, 225, 60, 70, 90, 'single'); a.win(0, 600, 0, 60, 70, 90, 'single'); a.win(0, 750, 575, 50, 50, 110, 'single');
  a.win(1, 0, 350, 60, 60, 50, 'single', { gable: true }); a.win(1, 750, 350, 60, 60, 50, 'single', { gable: true });
  a.roof({ type: 'gable', pitch: 45, overhang: 60, ridge: 'y' });
});

/* 35 – BOKŠTAS: 7 lygiai (2 rūsiai + 5 aukštai) po vieną 6 × 6 m kambarį, viršuje – 5 m lubų apžvalgos kambarys */
house('35-bokstas-7-lygiai', 'Vandens bokštas, perdarytas į namą: 2 rūsio lygiai ir 5 aukštai po vieną 6 × 6 m kambarį, viršutinio lubos 5 m', '7 lygiai, du rūsiai, 5 m lubos',
  ['5 antžeminiai aukštai', 'du rūsio lygiai (−1 ir −2)', 'viršutinio aukšto lubos 500 cm', 'sraigtiniai laiptai per visus lygius toje pačioje vietoje'], (a) => {
  a.level(-2, 230, 30); a.level(-1, 240, 30); a.level(0, 300, 30); a.level(1, 280, 30); a.level(2, 280, 30); a.level(3, 280, 30); a.level(4, 500, 30);
  a.room(-2, 'storage', 'Apatinis rūsys', [0, 0, 600, 600]); a.room(-1, 'tech', 'Rūsys-katilinė', [0, 0, 600, 600]); a.room(0, 'kitchen', 'Holas-virtuvė', [0, 0, 600, 600]); a.room(1, 'living', 'Svetainė', [0, 0, 600, 600]);
  a.room(2, 'bedroom', 'Miegamasis', [0, 0, 600, 380]); a.room(2, 'bath', 'Vonia', [0, 380, 300, 220]); a.room(2, 'hall', 'Laiptų aikštelė', [300, 380, 300, 220]); a.room(3, 'office', 'Kabinetas', [0, 0, 600, 600]); a.room(4, 'living', 'Apžvalgos kambarys', [0, 0, 600, 600]);
  [-2, -1, 0, 1, 2, 3].forEach((l) => a.stairs(l, 'stairs-spiral', 480, 480, 0, 170, 170));
  a.door(0, 300, 600, 100, 'ext-classic'); a.door(2, 450, 380, 80, 'int-flat'); a.door(2, 300, 490, 70, 'int-flat');
  [0, 1, 2, 3].forEach((l) => { a.win(l, 300, 0, 120, 150, 85, 'double'); a.win(l, 0, l === 2 ? 200 : 300, 120, 150, 85, 'double'); a.win(l, 600, l === 2 ? 200 : 300, 120, 150, 85, 'double'); });
  a.win(2, 0, 490, 60, 60, 150, 'single');
  a.win(4, 300, 0, 400, 300, 60, 'vitrina'); a.win(4, 0, 300, 400, 300, 60, 'vitrina'); a.win(4, 600, 300, 400, 300, 60, 'vitrina'); a.win(4, 300, 600, 400, 300, 60, 'vitrina');
  a.roof({ type: 'hip', pitch: 30, overhang: 80, note: 'kvadratinio plano keturšlaitis = piramidė' });
});

/* 36 – RIBOS: 24 m koridorius, 55 cm pločio spinta-kambarys, 9 × 1 m sandėlis, 10° smailus trikampis, 12 kampų kambarys, kambarys ant kolonų, rūsys po kiemu */
house('36-ribos-ilgi-siauri-smailus', 'Ribiniai kambariai: 24 m koridorius, 55 cm pločio sandėliukas, 9 × 1 m sandėlis, 10° smailus trikampis, 12 kampų kambarys, 2 a. kambarys ant kolonų, rūsys po kiemu', 'ribinės kambarių proporcijos ir padėtys',
  ['koridorius 24 m (ilgesnis nei 20 m)', 'kambarys 55 cm pločio (siauresnis nei 60 cm)', 'sandėlis 9 × 1 m (santykis 9 : 1)', 'trikampis su 10° kampu', '12 kampų kambarys', '2 a. kambarys, po kuriuo nėra 1 a. (ant kolonų)', 'rūsys ne po namu, o po kiemu'], (a) => {
  a.level(-1, 240, 30); a.level(0, 270, 30); a.level(1, 260, 30); a.site({ w: 4400, d: 3200 });
  a.room(0, 'storage', 'Spinta-sandėliukas', [0, 0, 55, 300]); a.room(0, 'living', 'Svetainė', [55, 0, 745, 300]); a.room(0, 'kitchen', 'Virtuvė', [800, 0, 600, 300]);
  a.room(0, 'storage', 'Ilgas sandėlis', [1400, 0, 900, 100]); a.room(0, 'wardrobe', 'Drabužinė', [1400, 100, 900, 200]); a.room(0, 'bath', 'Vonia-WC', [2300, 0, 100, 300]);
  a.room(0, 'corridor', 'Ilgas koridorius', [0, 300, 2400, 150]);
  a.room(0, 'dining', 'Dvylikakampis kambarys', [[467, 450], [583, 517], [650, 633], [650, 767], [583, 883], [467, 950], [333, 950], [217, 883], [150, 767], [150, 633], [217, 517], [333, 450]]);
  a.room(0, 'storage', 'Smailus sandėliukas', [[1000, 450], [1600, 450], [1600, 560]], { acute: 10 });
  a.room(1, 'hall', 'Holas 2', [1700, 300, 600, 150]); a.room(1, 'bedroom', 'Kambarys ant kolonų', [1800, 450, 500, 500], { pilotis: true });
  a.room(-1, 'storage', 'Rūsys po kiemu', [0, 450, 800, 600], { underYard: true });
  a.stairs(0, 'stairs-straight', 1950, 375, 90, 90, 350); a.stairs(-1, 'stairs-spiral', 400, 700, 0, 170, 170, { note: 'iš dvylikakampio kambario į rūsį' });
  a.door(0, 800, 450, 100, 'ext-classic'); a.door(0, 400, 300, 90, 'int-flat'); a.door(0, 1100, 300, 90, 'int-flat'); a.door(0, 1600, 300, 80, 'int-flat'); a.door(0, 2350, 300, 70, 'int-flat');
  a.door(0, 55, 150, 60, 'int-hidden'); a.door(0, 1850, 100, 70, 'int-flat'); a.door(0, 1300, 450, 70, 'int-flat'); a.door(0, 400, 450, 90, 'opening');
  a.door(1, 2050, 450, 80, 'int-flat');
  a.win(0, 400, 0, 150, 150, 85, 'double'); a.win(0, 1100, 0, 150, 150, 85, 'double'); a.win(0, 1850, 0, 60, 60, 150, 'single'); a.win(0, 0, 375, 60, 140, 90, 'single'); a.win(0, 400, 950, 90, 150, 85, 'single');
  a.win(1, 2050, 950, 240, 150, 85, 'triple'); a.win(1, 2300, 700, 150, 150, 85, 'double');
  a.roof({ type: 'gable', pitch: 30, overhang: 40, ridge: 'x' });
  a.part({ rooms: ['Dvylikakampis kambarys'], type: 'cone', pitch: 30, overhang: 30 });
});

/* ---------- patikra: kambariai nesidengia, angos guli ant kambarių kraštinių, laiptai – kambaryje ---------- */
const inPoly = (q, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)); return { d: Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dy * t), t, L: Math.sqrt(L2) }; };
const bbox = (P) => [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))];
let bad = 0;
const NEIM = (() => { try { const R = JSON.parse(fs.readFileSync(path.join(OUT, '..', 'rezultatai.json'), 'utf8')), o = {}; R.houses.forEach((x) => { if (x.items) o[x.id] = x.items.filter((i) => i.status === 'neimanoma').map((i) => ({ kas: `${i.kind} ${i.name || i.id}: ${String(i.why || i.note || i.want || '').replace(/\s+/g, ' ').slice(0, 140)}`, paspaudimu: 1, kambarys: i.kind === 'room' || undefined })); }); return o; } catch (e) { return {}; } })();
const err = (h, m) => { bad++; console.log('KLAIDA ' + h.id + ': ' + m); };
for (const h of houses) {
  h.openings = (h.openings || []).filter((o) => !o.skip);
  const lv = new Set(h.levels.map((l) => l.idx));
  h.rooms.forEach((r) => { if (!lv.has(r.level)) err(h, `kambarys „${r.name}“ – nėra aukšto ${r.level}`); });
  // persidengimas (tame pačiame aukšte ir tame pačiame grindų lygyje; lauko zonos ir tuštumos – atskirai)
  h.rooms.forEach((a, i) => h.rooms.forEach((b, j) => {
    if (j <= i || a.level !== b.level || (a.floorZ || 0) !== (b.floorZ || 0) || !!a.outdoor !== !!b.outdoor || a.island || b.island) return; // „sala“ – kambarys kito kambario viduje (tyčia)
    const A = bbox(a.pts), B = bbox(b.pts); let n = 0;
    for (let x = Math.max(A[0], B[0]) + 5; x < Math.min(A[2], B[2]); x += 10) for (let y = Math.max(A[1], B[1]) + 5; y < Math.min(A[3], B[3]); y += 10) if (inPoly([x, y], a.pts) && inPoly([x, y], b.pts)) n++;
    if (n > 3) err(h, `„${a.name}“ ir „${b.name}“ dengiasi ~${(n / 100).toFixed(1)} m² (${a.level} a.)`);
  }));
  h.openings.forEach((o) => {
    let best = 1e9, wall = null;
    h.rooms.filter((r) => r.level === o.level).forEach((r) => r.pts.forEach((a, i) => { const b = r.pts[(i + 1) % r.pts.length], s = segD([o.x, o.y], a, b); if (s.d < best - 1e-6 && s.t * s.L >= o.w / 2 + 15 && (1 - s.t) * s.L >= o.w / 2 + 15) { best = s.d; wall = [a, b]; } }));
    if (best > 1) err(h, `${o.kind} ${o.id} (${o.x},${o.y}) plotis ${o.w} – ne ant kambario kraštinės (${o.level} a., atstumas ${best > 1e8 ? '∞ arba netelpa' : best.toFixed(0)})`);
    else if (!o.wall) o.wall = wall;
  });
  // S41 (KRITIKA 23:20): aprašas – gyvenamas namas: į kiekvieną vidaus kambarį veda durys ar anga, pasiekiama nuo lauko durų (per duris ir laiptus)
  { const onEdge = (o, r) => r.pts.some((a, i) => segD([o.x, o.y], a, r.pts[(i + 1) % r.pts.length]).d <= 1.5);
    const fpt = (x) => { const w = (x.rot % 180 === 0 ? x.w : x.d) * 0.4, d = (x.rot % 180 === 0 ? x.d : x.w) * 0.4; return [[x.x, x.y], [x.x - w, x.y - d], [x.x + w, x.y - d], [x.x + w, x.y + d], [x.x - w, x.y + d]]; };
    const inR = h.rooms.filter((r) => !r.outdoor && r.type !== 'void' && !r.void), adj = new Map(), link = (a, b) => { (adj.get(a) || adj.set(a, new Set()).get(a)).add(b); (adj.get(b) || adj.set(b, new Set()).get(b)).add(a); };
    h.openings.filter((o) => o.kind === 'door').forEach((o) => { const rs = inR.filter((r) => r.level === o.level && onEdge(o, r)); if (rs.length >= 2) link(rs[0].id, rs[1].id); else if (rs.length === 1) { const host = inR.find((r) => r !== rs[0] && r.level === o.level && inPoly([o.x, o.y], r.pts)); if (host) link(host.id, rs[0].id); /* sala – kambarys kito viduje */ else if (h.rooms.some((r) => r.outdoor && r.level === o.level && onEdge(o, r)) || /^(ext|garage)/.test(o.type)) link('OUT', rs[0].id); } });
    inR.forEach((r) => { if (!h.openings.some((o) => o.kind === 'door' && o.level === r.level && onEdge(o, r)) && !h.stairs.some((x) => (x.level === r.level || x.level === r.level - 1) && fpt(x).some((q) => inPoly(q, r.pts)))) err(h, `kambarys „${r.name}“ (${r.level} a.) be durų`); });
    h.stairs.forEach((x) => { const P = fpt(x), lo = inR.find((r) => r.level === x.level && P.some((q) => inPoly(q, r.pts))), hi = inR.filter((r) => r.level === x.level + 1 && P.some((q) => inPoly(q, r.pts))); if (lo) hi.forEach((r) => link(lo.id, r.id));
      if (x.fromZ != null && lo) inR.filter((r) => r.level === x.level && r !== lo && (r.floorZ || 0) !== (lo.floorZ || 0) && r.pts.some((a, i) => segD([x.x, x.y], a, r.pts[(i + 1) % r.pts.length]).d <= Math.max(x.w, x.d) / 2 + 45)).forEach((r) => link(lo.id, r.id)); });
    const seen = new Set(['OUT']), q = ['OUT']; while (q.length) { const n = q.shift(); (adj.get(n) || []).forEach((m) => { if (!seen.has(m)) { seen.add(m); q.push(m); } }); }
    if (!adj.has('OUT')) err(h, 'name nėra lauko durų'); else inR.filter((r) => !seen.has(r.id)).forEach((r) => err(h, `kambarys „${r.name}“ (${r.level} a.) nepasiekiamas nuo lauko durų (trūksta durų ar laiptų pakeliui)`)); }
  h.stairs.forEach((s) => {
    const room = h.rooms.find((r) => r.level === s.level && !r.outdoor && inPoly([s.x, s.y], r.pts));
    if (!room) return err(h, `laiptai ${s.id} (${s.x},${s.y}) – ne kambaryje`);
    const sw = s.rot % 180 === 0 ? s.w : s.d, sd = s.rot % 180 === 0 ? s.d : s.w, B = bbox(room.pts), m = 6; // bent 6 cm nuo sienos ašies (vidinės sienos pusė storio)
    if (room.pts.length === 4 && (s.x - sw / 2 < B[0] + m || s.x + sw / 2 > B[2] - m || s.y - sd / 2 < B[1] + m || s.y + sd / 2 > B[3] - m)) err(h, `laiptai ${s.id} ${sw}×${sd} @${s.x},${s.y} netelpa kambaryje „${room.name}“ [${B.join(',')}] tarp sienų`);
  });
  if (!h.roofs.length) delete h.roofs;
  // ---- KOKYBĖS matuoklio laukai (docs/aruodas/FORMATAS.md – Q formatas): tie patys duomenys lietuviškais raktais ----
  h.pavadinimas = h.name; h.saltinis = 'tipinis sunkus LT namas (tipas: ' + h.type + ') – ne konkretus skelbimas';
  h.aukstai = h.levels.map((l) => ({ lygis: l.idx, lubos: l.height }));
  h.kambariai = h.rooms.filter((r) => !r.outdoor || (r.level === 0 && !r.onRoof)).map((r) => ({ lygis: r.level, tipas: r.type, pavadinimas: r.name, kontur: r.pts }));
  h.angos = h.openings.map((o) => ({ lygis: o.level, rusis: o.kind, x: o.x, y: o.y, plotis: o.w, aukstis: o.h }));
  h.laiptai = h.stairs.map((s) => ({ lygis: s.level, tipas: s.cat, x: s.x, y: s.y, rot: s.rot }));
  h.stogas = h.roof ? { tipas: h.roof.type, nuolydis: h.roof.pitch } : undefined;
  h.erkeriai = h.features.filter((f) => f.kind === 'bay').map((f) => ({ lygis: f.level, tipas: 'bay', x: f.x, y: f.y, plotis: f.w, gylis: f.depth }));
  h.balkonai = h.features.filter((f) => f.kind === 'balcony' || f.kind === 'french-balcony').map((f) => ({ lygis: f.level, tipas: f.kind === 'balcony' ? 'balcony' : 'juliet', x: f.x, y: f.y, plotis: f.w, gylis: f.depth || 0 }));
  // neįmanoma – iš kopijavimo per sąsają rezultatų (tools/aruodas-kopija.js → aruodas-ataskaita.js), jei jie jau yra
  // matuokliui (100 klaidų už paspaudimą) – tik NEĮMANOMI KAMBARIAI (savininko taisyklė); kiti neįmanomi elementai – atskirai, be baudos
  h.neimanoma = (NEIM[h.id] || []).filter((x) => x.kambarys).map((x) => ({ kas: x.kas, paspaudimu: x.paspaudimu }));
  h.neimanoma_kita = (NEIM[h.id] || []).filter((x) => !x.kambarys).map((x) => ({ kas: x.kas }));
  h.count = { levels: h.levels.length, rooms: h.rooms.length, openings: h.openings.length, stairs: h.stairs.length, roofParts: 1 + (h.roofs || []).length, features: h.features.length };
  fs.writeFileSync(path.join(OUT, h.id + '.json'), JSON.stringify(h, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]') + '\n');
}
fs.writeFileSync(path.join(OUT, '..', 'indeksas.json'), JSON.stringify(houses.map((h) => ({ id: h.id, name: h.name, type: h.type, count: h.count })), null, 1) + '\n');
console.log(bad ? `KLAIDŲ ${bad}` : 'patikra: klaidų nėra');
console.log(houses.map((h) => `${h.id}: aukštų ${h.count.levels}, kambarių ${h.count.rooms}, angų ${h.count.openings}, laiptų ${h.count.stairs}, ypatybių ${h.count.features}`).join('\n'));

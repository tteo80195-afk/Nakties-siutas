#!/usr/bin/env node
/* NAUJI NAMAI 37–44 (OPUS-PATARĖJAS): specifikacijos docs/aruodas/namai/<id>.json tuo pačiu formatu kaip 01–36.
   Aprašo pagalbinės funkcijos, patikra ir laukai matuokliui imami iš tools/aruodas-namai.js (tas failas nekeičiamas ir 01–36 neperrašomi);
   į docs/aruodas/indeksas.json nauji namai pridedami. Tai TIPAI, ne skelbimų kopijos; 37 matmenys – pagal savininko nurodytus faktus, planas sugalvotas.
   Paleidimas: node tests/nauji-namai.js */
const fs = require('fs'), path = require('path');
const TOOLS = path.join(__dirname, '..', 'tools'), src = fs.readFileSync(path.join(TOOLS, 'aruodas-namai.js'), 'utf8');
const iA = src.indexOf('/* 01 –'), iB = src.indexOf('/* ---------- patikra');
if (iA < 0 || iB < 0) throw new Error('tools/aruodas-namai.js pasikeitė – neberandu dalių ribų');
const IDX = "fs.writeFileSync(path.join(OUT, '..', 'indeksas.json')";
const tail = src.slice(iB).split('\n').map((l) => (l.startsWith(IDX) ? 'saveIndex(houses, path.join(OUT, "..", "indeksas.json"));' : l)).join('\n');
if (!tail.includes('saveIndex(')) throw new Error('indekso įrašymo eilutė nerasta');
const saveIndex = (hs, f) => {
  const old = JSON.parse(fs.readFileSync(f, 'utf8')).filter((x) => !hs.some((h) => h.id === x.id));
  fs.writeFileSync(f, JSON.stringify(old.concat(hs.map((h) => ({ id: h.id, name: h.name, type: h.type, count: h.count }))).sort((a, b) => (a.id < b.id ? -1 : 1)), null, 1) + '\n');
};

const define = (house) => {
/* 37 – KABANTIS KUBAS: 1 a. 8 × 6,2 m stiklinis, 2 a. 14 × 9 m konsolėmis į tris puses, antstatas ~33 m² su terasa */
house('37-kabantis-kubas', 'Kabantis kubas: 2 a. 14 × 9 m konsolėmis virš stiklinio 1 a., 5 miegamieji su voniomis, antstatas su terasa ant stogo', 'kabantis kubas (monolitas)',
  ['2 a. konsolės 3 m į vakarus ir rytus, 2,8 m į pietus', '1 a. lubos 280, 2 a. – 320 cm', 'panoraminės vitrinos iki 5,6 m', '5 kambariai, kiekvienas su savo vonia', 'laiptai per tris lygius vienoje vietoje', 'antstatas ant stogo ~33 m² be apdailos, aplink – terasa', 'termomedienos fasadas tik 2 a.'], (a) => {
  a.level(0, 280, 40); a.level(1, 320, 40); a.level(2, 270, 30); a.site({ w: 4000, d: 5660 });
  a.room(0, 'living', 'Svetainė', [[300, 0], [575, 0], [575, 380], [825, 380], [825, 620], [300, 620]]);
  a.room(0, 'hall', 'Laiptinė', [575, 0, 250, 380]); a.room(0, 'wc', 'WC', [825, 0, 135, 200]); a.room(0, 'tech', 'Techninė', [960, 0, 140, 200]);
  a.room(0, 'hall', 'Tambūras', [825, 200, 275, 180]); a.room(0, 'kitchen', 'Virtuvė', [825, 380, 275, 240]);
  a.room(1, 'corridor', 'Koridorius 2 a.', [[200, 380], [575, 380], [575, 0], [825, 0], [825, 380], [1200, 380], [1200, 520], [200, 520]]);
  a.room(1, 'bedroom', 'Miegamasis 1', [[0, 0], [350, 0], [350, 380], [200, 380], [200, 520], [0, 520]]); a.room(1, 'bath', 'Vonia 1', [350, 0, 225, 380]);
  a.room(1, 'bath', 'Vonia 3', [825, 0, 225, 380]); a.room(1, 'bedroom', 'Miegamasis 3', [1050, 0, 350, 380]); a.room(1, 'storage', 'Sandėliukas', [1200, 380, 200, 140]);
  a.room(1, 'bedroom', 'Miegamasis 2', [0, 520, 310, 380]); a.room(1, 'bath', 'Vonia 2', [310, 520, 160, 380]); a.room(1, 'bath', 'Vonia 5', [470, 520, 160, 380]);
  a.room(1, 'bedroom', 'Miegamasis 5', [630, 520, 300, 380]); a.room(1, 'bath', 'Vonia 4', [930, 520, 160, 380]); a.room(1, 'bedroom', 'Miegamasis 4', [1090, 520, 310, 380]);
  a.room(2, 'room', 'Antstatas (be apdailos)', [500, 0, 600, 630], { unfinished: true });
  a.room(2, 'terrace', 'Stogo terasa', [[0, 0], [500, 0], [500, 630], [1100, 630], [1100, 0], [1400, 0], [1400, 900], [0, 900]], { outdoor: true, onRoof: true, parapet: 110 });
  a.stairs(0, 'stairs-u-winder', 700, 135, 0, 200, 230, { note: '1 a. → 2 a.' }); a.stairs(1, 'stairs-u-winder', 700, 135, 0, 200, 230, { note: '2 a. → antstatas, virš pirmųjų' });
  a.door(0, 1100, 290, 110, 'ext-pivot'); a.door(0, 825, 315, 90, 'int-flat'); a.door(0, 890, 200, 70, 'int-flat'); a.door(0, 1030, 200, 70, 'int-flat'); a.door(0, 700, 380, 150, 'opening'); a.door(0, 825, 500, 150, 'opening');
  a.door(1, 270, 380, 80, 'int-hidden'); a.door(1, 350, 190, 80, 'int-flat'); a.door(1, 1125, 380, 80, 'int-hidden'); a.door(1, 1050, 190, 80, 'int-flat'); a.door(1, 1200, 450, 70, 'int-flat');
  a.door(1, 255, 520, 80, 'int-hidden'); a.door(1, 310, 710, 80, 'int-flat'); a.door(1, 780, 520, 80, 'int-hidden'); a.door(1, 630, 710, 80, 'int-flat'); a.door(1, 1145, 520, 80, 'int-hidden'); a.door(1, 1090, 710, 80, 'int-flat');
  a.door(2, 500, 400, 160, 'ext-glass', { note: 'į terasą' });
  a.win(0, 300, 310, 560, 250, 0, 'vitrina'); a.win(0, 560, 620, 480, 250, 0, 'vitrina'); a.win(0, 437, 0, 240, 250, 0, 'vitrina'); a.win(0, 962, 620, 240, 250, 0, 'vitrina'); a.win(0, 1100, 500, 200, 250, 0, 'hst');
  a.win(1, 175, 0, 300, 280, 0, 'vitrina'); a.win(1, 0, 260, 400, 280, 0, 'vitrina'); a.win(1, 0, 710, 340, 280, 0, 'vitrina'); a.win(1, 155, 900, 240, 280, 0, 'vitrina'); a.win(1, 1225, 0, 300, 280, 0, 'vitrina'); a.win(1, 1400, 190, 340, 280, 0, 'vitrina');
  a.win(1, 1400, 710, 340, 280, 0, 'vitrina'); a.win(1, 1245, 900, 240, 280, 0, 'vitrina'); a.win(1, 780, 900, 260, 280, 0, 'vitrina'); a.win(1, 700, 0, 100, 280, 0, 'tall');
  [[460, 0], [937, 0], [390, 900], [550, 900], [1010, 900]].forEach((q) => a.win(1, q[0], q[1], 60, 90, 180, 'single'));
  a.win(2, 800, 630, 500, 240, 0, 'vitrina'); a.win(2, 950, 0, 150, 120, 90, 'double');
  a.roof({ type: 'flat', overhang: 0, parapet: 40 });
  a.feat('cantilever', { level: 1, side: 'west', depth: 300, len: 900 }); a.feat('cantilever', { level: 1, side: 'east', depth: 300, len: 900 }); a.feat('cantilever', { level: 1, side: 'south', depth: 280, len: 1400 });
  a.feat('roof-terrace', { over: ['2 aukštas'], area: 88, railing: 'stiklas' }); a.feat('facade-level', { level: 1, mat: 'fac-thermowood', note: 'termomediena tik 2 a.' });
  a.feat('unfinished-room', { room: 'Antstatas (be apdailos)', area: 33.14 }); a.feat('solar', { on: 'antstato stogas' }); a.feat('heat-pump', { type: 'oras–vanduo' });
});

/* 38 – DVARAS SU PORTIKU IR OFICINOMIS */
house('38-dvaras-oficinos', 'Dvaras 24 × 12 m: simetriškas dviaukštis su 6 kolonų portiku, balkonu virš jo ir dviem oficinomis, sujungtomis galerijomis', 'dvaras (klasicizmas)',
  ['simetriškas fasadas 9 ašių', 'portikas 9 × 3 m, 6 kolonos', 'balkonas virš viso portiko', 'lubos 360 / 300 cm', 'keturšlaitis stogas', 'dvi oficinos su savo keturšlaičiais stogais ir žemomis jungtimis', 'anfilada'], (a) => {
  a.level(0, 360, 35); a.level(1, 300, 30); a.site({ w: 6000, d: 6000 });
  a.room(0, 'office', 'Kabinetas', [0, 600, 500, 600]); a.room(0, 'office', 'Biblioteka', [500, 600, 400, 600]); a.room(0, 'hall', 'Vestibiulis', [900, 600, 600, 600]); a.room(0, 'room', 'Buduaras', [1500, 600, 400, 600]); a.room(0, 'bedroom', 'Svečių kambarys', [1900, 600, 500, 600]);
  a.room(0, 'kitchen', 'Virtuvė', [0, 0, 500, 600]); a.room(0, 'dining', 'Valgomasis', [500, 0, 400, 600]); a.room(0, 'living', 'Didžioji salė', [900, 0, 600, 600]); a.room(0, 'room', 'Muzikos kambarys', [1500, 0, 400, 600]); a.room(0, 'bath', 'Vonia', [1900, 0, 250, 600]); a.room(0, 'wc', 'WC', [2150, 0, 250, 600]);
  a.room(0, 'corridor', 'Vakarų galerija', [-400, 620, 400, 250]); a.room(0, 'corridor', 'Rytų galerija', [2400, 620, 400, 250]);
  a.room(0, 'laundry', 'Vakarų oficina (ūkio)', [-1100, 200, 700, 800]); a.room(0, 'living', 'Rytų oficina (svečių)', [2800, 200, 700, 800]);
  a.room(1, 'hall', 'Holas 2 a.', [900, 520, 600, 680]); a.room(1, 'corridor', 'Vakarų koridorius', [0, 520, 900, 160]); a.room(1, 'corridor', 'Rytų koridorius', [1500, 520, 900, 160]);
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 680, 550, 520]); a.room(1, 'bath', 'Vonia 1', [550, 680, 350, 520]); a.room(1, 'bath', 'Vonia 2', [1500, 680, 350, 520]); a.room(1, 'bedroom', 'Miegamasis 2', [1850, 680, 550, 520]);
  a.room(1, 'bedroom', 'Miegamasis 3', [0, 0, 450, 520]); a.room(1, 'bedroom', 'Miegamasis 4', [450, 0, 450, 520]); a.room(1, 'living', 'Viršutinė salė', [900, 0, 600, 520]); a.room(1, 'bedroom', 'Miegamasis 5', [1500, 0, 450, 520]); a.room(1, 'bedroom', 'Miegamasis 6', [1950, 0, 450, 520]);
  a.stairs(0, 'stairs-u-winder', 1030, 750, 0, 200, 250);
  a.door(0, 1200, 1200, 160, 'ext-classic', { h: 240 }); a.door(0, 500, 1000, 100, 'int-double'); a.door(0, 900, 1000, 100, 'int-double'); a.door(0, 1500, 1000, 100, 'int-double'); a.door(0, 1900, 1000, 100, 'int-double');
  a.door(0, 500, 300, 100, 'int-double'); a.door(0, 900, 300, 100, 'int-double'); a.door(0, 1500, 300, 100, 'int-double'); a.door(0, 1900, 300, 80, 'int-panel'); a.door(0, 1300, 600, 160, 'opening'); a.door(0, 2275, 600, 80, 'int-panel');
  a.door(0, 0, 745, 90, 'int-panel'); a.door(0, -400, 745, 90, 'int-panel'); a.door(0, 2400, 745, 90, 'int-panel'); a.door(0, 2800, 745, 90, 'int-panel'); a.door(0, -750, 1000, 100, 'ext-classic'); a.door(0, 3150, 1000, 100, 'ext-classic');
  a.door(1, 1200, 1200, 140, 'ext-glass', { note: 'į balkoną virš portiko' }); a.door(1, 900, 600, 110, 'opening'); a.door(1, 1500, 600, 110, 'opening'); a.door(1, 1200, 520, 160, 'opening');
  a.door(1, 275, 680, 80, 'int-panel'); a.door(1, 725, 680, 80, 'int-panel'); a.door(1, 1675, 680, 80, 'int-panel'); a.door(1, 2125, 680, 80, 'int-panel'); a.door(1, 225, 520, 80, 'int-panel'); a.door(1, 675, 520, 80, 'int-panel'); a.door(1, 1725, 520, 80, 'int-panel'); a.door(1, 2175, 520, 80, 'int-panel');
  [150, 350, 600, 800, 1000, 1400, 1600, 1800, 2050, 2250].forEach((x) => a.win(0, x, 1200, 100, 220, 60, 'double'));
  [150, 350, 700, 1050, 1200, 1350, 1700].forEach((x) => a.win(0, x, 0, 100, 220, 60, 'double')); a.win(0, 2025, 0, 60, 90, 150, 'single'); a.win(0, 2275, 0, 60, 90, 150, 'single');
  a.win(0, 0, 300, 100, 220, 60, 'double'); a.win(0, 2400, 300, 60, 90, 150, 'single');
  a.win(0, -200, 870, 150, 150, 90, 'double'); a.win(0, 2600, 870, 150, 150, 90, 'double'); [-950, -550, 2950, 3350].forEach((x) => a.win(0, x, 1000, 100, 160, 80, 'double')); [-950, -550, 2950, 3350].forEach((x) => a.win(0, x, 200, 100, 160, 80, 'double'));
  [150, 400, 725, 1000, 1400, 1675, 2000, 2250].forEach((x) => a.win(1, x, 1200, 100, 160, 80, 'double')); [150, 300, 575, 775, 1050, 1200, 1350, 1625, 1825, 2100, 2250].forEach((x) => a.win(1, x, 0, 100, 160, 80, 'double'));
  a.win(1, 0, 260, 100, 160, 80, 'double'); a.win(1, 0, 940, 100, 160, 80, 'double'); a.win(1, 2400, 260, 100, 160, 80, 'double'); a.win(1, 2400, 940, 100, 160, 80, 'double');
  a.roof({ type: 'hip', pitch: 30, overhang: 60, ridge: 'x' });
  a.part({ rooms: ['Vakarų oficina (ūkio)'], type: 'hip', pitch: 30, overhang: 50 }); a.part({ rooms: ['Rytų oficina (svečių)'], type: 'hip', pitch: 30, overhang: 50 });
  a.part({ rooms: ['Vakarų galerija'], type: 'gable', pitch: 25, overhang: 30, ridge: 'x' }); a.part({ rooms: ['Rytų galerija'], type: 'gable', pitch: 25, overhang: 30, ridge: 'x' });
  a.feat('porch', { level: 0, wall: 'south', x: 1200, y: 1200, w: 900, depth: 300, columns: 6, portico: true, pediment: true }); a.feat('balcony', { level: 1, wall: 'south', x: 1200, y: 1200, w: 900, depth: 300, note: 'balkonas virš portiko' });
  a.feat('enfilade', { doors: 8 }); a.feat('symmetry', { axis: 'x=1200' });
});

/* 39 – DVARAS SU MANSARDA VIRŠ 1 A. */
house('39-dvaras-mansarda', 'Dvaras 20 × 11 m: vienas pilnas aukštas ir mansarda po laužtiniu stogu su liukarnomis ir stoglangiais', 'dvaras su mansarda',
  ['mansarda prasideda iškart virš 1 a. (sienelė 0)', 'laužtinis stogas 70° / 25°', '5 liukarnos pietuose', '4 stoglangiai šiaurėje', 'portikas 5 × 2,5 m, 4 kolonos', '1 a. lubos 340 cm'], (a) => {
  a.level(0, 340, 35); a.level(1, 270, 30, { knee: 0 }); a.site({ w: 5000, d: 5000 });
  a.room(0, 'dining', 'Valgomasis', [0, 550, 500, 550]); a.room(0, 'office', 'Kabinetas', [500, 550, 300, 550]); a.room(0, 'hall', 'Vestibiulis', [800, 550, 400, 550]); a.room(0, 'bath', 'Vonia', [1200, 550, 300, 550]); a.room(0, 'bedroom', 'Svečių kambarys', [1500, 550, 500, 550]);
  a.room(0, 'kitchen', 'Virtuvė', [0, 0, 500, 550]); a.room(0, 'storage', 'Podėlis', [500, 0, 300, 550]); a.room(0, 'living', 'Salė', [800, 0, 700, 550]); a.room(0, 'office', 'Biblioteka', [1500, 0, 500, 550]);
  a.room(1, 'hall', 'Holas 2 a.', [800, 480, 400, 620]); a.room(1, 'corridor', 'Vakarų koridorius', [0, 480, 800, 140]); a.room(1, 'corridor', 'Rytų koridorius', [1200, 480, 800, 140]);
  a.room(1, 'bedroom', 'Miegamasis 1', [0, 620, 500, 480]); a.room(1, 'bath', 'Vonia 1', [500, 620, 300, 480]); a.room(1, 'bath', 'Vonia 2', [1200, 620, 300, 480]); a.room(1, 'bedroom', 'Miegamasis 2', [1500, 620, 500, 480]);
  a.room(1, 'bedroom', 'Miegamasis 3', [0, 0, 400, 480]); a.room(1, 'bedroom', 'Miegamasis 4', [400, 0, 400, 480]); a.room(1, 'wardrobe', 'Drabužinė', [800, 0, 400, 480]); a.room(1, 'bedroom', 'Miegamasis 5', [1200, 0, 400, 480]); a.room(1, 'bedroom', 'Miegamasis 6', [1600, 0, 400, 480]);
  a.stairs(0, 'stairs-u-winder', 915, 690, 0, 200, 250);
  a.door(0, 1000, 1100, 140, 'ext-classic', { h: 240 }); a.door(0, 500, 950, 100, 'int-double'); a.door(0, 800, 950, 100, 'int-double'); a.door(0, 1200, 950, 80, 'int-panel'); a.door(0, 1100, 550, 120, 'opening'); a.door(0, 250, 550, 100, 'int-double'); a.door(0, 500, 275, 80, 'int-panel'); a.door(0, 1500, 275, 100, 'int-double'); a.door(0, 1750, 550, 90, 'int-panel');
  a.door(1, 800, 550, 90, 'opening'); a.door(1, 1200, 550, 90, 'opening'); a.door(1, 250, 620, 80, 'int-panel'); a.door(1, 650, 620, 80, 'int-panel'); a.door(1, 1350, 620, 80, 'int-panel'); a.door(1, 1750, 620, 80, 'int-panel');
  a.door(1, 200, 480, 80, 'int-panel'); a.door(1, 600, 480, 80, 'int-panel'); a.door(1, 1000, 480, 80, 'int-panel'); a.door(1, 1400, 480, 80, 'int-panel'); a.door(1, 1800, 480, 80, 'int-panel');
  [150, 350, 650, 1350, 1650, 1850].forEach((x) => a.win(0, x, 1100, 100, 210, 70, 'double')); [150, 350, 650, 950, 1150, 1350, 1650, 1850].forEach((x) => a.win(0, x, 0, 100, 210, 70, 'double'));
  a.win(0, 0, 275, 100, 210, 70, 'double'); a.win(0, 0, 825, 100, 210, 70, 'double'); a.win(0, 2000, 275, 100, 210, 70, 'double'); a.win(0, 2000, 825, 100, 210, 70, 'double');
  a.roof({ type: 'mansard', pitch: 70, upperPitch: 25, overhang: 50, ridge: 'x' });
  a.feat('mansard-slopes', { lower: 70, upper: 25, breakH: 200 });
  [250, 650, 1000, 1350, 1750].forEach((x) => a.feat('dormer', { level: 1, x, y: 1100, w: 150, h: 140, roof: 'gable', slope: 'south' }));
  [200, 600, 1400, 1800].forEach((x) => a.feat('skylight', { level: 1, x, y: 150, w: 78, h: 118, slope: 'north' }));
  a.feat('porch', { level: 0, wall: 'south', x: 1000, y: 1100, w: 500, depth: 250, columns: 4, portico: true, pediment: true }); a.feat('symmetry', { axis: 'x=1000' });
});

/* 40 – DU PERSTUMTI KUBAI SU PRAVAŽIAVIMU */
house('40-perstumti-kubai', 'Du perstumti kubai: viršutinis 14 × 9 m tiltas virš 6 m pravažiavimo remiasi į apatinį kubą ir garažą', 'perstumti kubai su pravažiavimu',
  ['6 m pločio pravažiavimas po 2 a. (nėra 1 a. kambario)', '2 a. konsolė 1,5 m į šiaurę ir pietus', 'du atskiri 1 a. tūriai', 'terasa ant apatinio kubo stogo', 'plokšti stogai dviejuose lygiuose', 'L formos kambariai'], (a) => {
  a.level(0, 300, 35); a.level(1, 290, 30); a.site({ w: 4000, d: 4500 });
  a.room(0, 'living', 'Svetainė', [0, 0, 500, 800]); a.room(0, 'wc', 'WC', [500, 0, 150, 200]); a.room(0, 'hall', 'Holas', [[650, 0], [900, 0], [900, 450], [500, 450], [500, 200], [650, 200]]); a.room(0, 'kitchen', 'Virtuvė', [500, 450, 400, 350]); a.room(0, 'garage', 'Garažas', [1500, 0, 400, 600], { floorZ: -43 });
  a.room(1, 'corridor', 'Koridorius', [[650, -150], [900, -150], [900, 250], [1650, 250], [1650, 400], [650, 400]]); a.room(1, 'wardrobe', 'Drabužinė', [500, -150, 150, 550]); a.room(1, 'office', 'Biuras', [900, -150, 400, 400]); a.room(1, 'bath', 'Vonia 2', [1300, -150, 200, 400]);
  a.room(1, 'bedroom', 'Miegamasis 4', [[1500, -150], [1900, -150], [1900, 400], [1650, 400], [1650, 250], [1500, 250]]); a.room(1, 'bedroom', 'Tėvų miegamasis', [500, 400, 400, 350]); a.room(1, 'bath', 'Tėvų vonia', [900, 400, 200, 350]); a.room(1, 'bedroom', 'Miegamasis 2', [1100, 400, 400, 350]); a.room(1, 'bedroom', 'Miegamasis 3', [1500, 400, 400, 350]);
  a.room(1, 'terrace', 'Stogo terasa', [0, 0, 500, 800], { outdoor: true, onRoof: true, parapet: 110 });
  a.stairs(0, 'stairs-u-winder', 785, 135, 0, 200, 230);
  a.door(0, 900, 350, 100, 'ext-pivot', { note: 'įėjimas iš pravažiavimo' }); a.door(0, 500, 325, 150, 'opening'); a.door(0, 575, 200, 70, 'int-flat'); a.door(0, 700, 450, 120, 'opening'); a.door(0, 1700, 600, 300, 'garage'); a.door(0, 1500, 300, 90, 'ext-classic', { note: 'garažo durys į pravažiavimą' });
  a.door(1, 650, 325, 80, 'int-hidden'); a.door(1, 750, 400, 80, 'int-hidden'); a.door(1, 1000, 400, 80, 'int-hidden'); a.door(1, 1300, 400, 80, 'int-hidden'); a.door(1, 1575, 400, 80, 'int-hidden'); a.door(1, 1100, 250, 80, 'int-hidden'); a.door(1, 1400, 250, 80, 'int-hidden'); a.door(1, 1575, 250, 80, 'int-hidden');
  a.door(1, 500, 575, 160, 'ext-glass', { note: 'iš tėvų miegamojo į terasą' });
  a.win(0, 0, 400, 600, 260, 0, 'vitrina'); a.win(0, 250, 800, 400, 260, 0, 'vitrina'); a.win(0, 250, 0, 300, 260, 0, 'vitrina'); a.win(0, 700, 800, 300, 150, 100, 'triple'); a.win(0, 575, 0, 60, 60, 180, 'single'); a.win(0, 1900, 300, 150, 60, 180, 'double');
  a.win(1, 700, 750, 300, 250, 0, 'vitrina'); a.win(1, 1000, 750, 60, 90, 150, 'single'); a.win(1, 1300, 750, 300, 250, 0, 'vitrina'); a.win(1, 1700, 750, 300, 250, 0, 'vitrina'); a.win(1, 1900, 575, 240, 250, 0, 'vitrina'); a.win(1, 1900, 125, 300, 250, 0, 'vitrina'); a.win(1, 1700, -150, 240, 150, 85, 'triple');
  a.win(1, 1100, -150, 300, 250, 0, 'vitrina'); a.win(1, 1400, -150, 60, 90, 150, 'single'); a.win(1, 775, -150, 150, 250, 0, 'tall');
  a.roof({ type: 'flat', overhang: 0, parapet: 50 });
  a.feat('passage', { level: 0, x: 1200, y: 300, w: 600, len: 900, h: 300 }); a.feat('cantilever', { level: 1, side: 'north', depth: 150, len: 1400 }); a.feat('cantilever', { level: 1, side: 'south', depth: 150, len: 400 });
  a.feat('roof-terrace', { over: ['Svetainė'], area: 42, railing: 'stiklas' });
});
};

new Function('require', '__dirname', 'define', 'saveIndex', src.slice(0, iA) + '\ndefine(house);\n' + tail)(require, TOOLS, define, saveIndex);

/* Interjero katalogo tipai (N.IK.TYPES): kiekvienas tipas = kategorija → subkategorija → 3D konstruktorius (parts3d/d5-interjeras.js) + numatyti
   matmenys, kainų lentelės pozicija ir stiliai (parametrinių šeimų variantai).
   N.IK.classify(eilutė) – iš pavadinimo, subkategorijos ir matmenų parenka tipą ir 3D parametrus (tikroms prekėms iš CSV / parduotuvių duomenų).
   Dydžiai – cm, kampuose „plotis × gylis × aukštis“. Kainos niekada nerašomos čia: ref – kainų lentelės kodas (prices-sheet.js), mult – daugiklis.
   Raktažodžiai (re) rašomi be diakritikų, lyginama su normalizuotu tekstu (mažosios, be ąčęėįšųūž). */
(function () {
  const N = (window.N = window.N || {});
  const IK = (N.IK = N.IK || {});
  if (IK.TYPES) return;
  const T = (IK.TYPES = {});
  /** 3D konstruktoriai, kurie jau parašyti (parts3d/d5-interjeras.js). Šeimos su kitais konstruktoriais į katalogą dar nededamos (kitaip 3D rodytų atsarginį stalą). */
  IK.READY = new Set(['ikCeilingLight', 'ikPendant', 'ikWallLight', 'ikRecessed', 'ikTrack', 'ikStrip', 'ikFloorLamp', 'ikTableLamp', 'ikBollard', 'ikSofa', 'ikPouf', 'ikTable', 'ikChair', 'ikOfficeChair', 'ikBed', 'ikCabinet', 'ikShelf', 'katMattress', 'ikArt', 'ikMirror', 'ikBasin', 'ikToilet', 'ikBathtub', 'ikShower', 'ikFridge', 'ikTowel', 'ikWasher', 'ikFireplace', 'ikLounger', 'ikRug', 'ikCurtain', 'ikPlant', 'ikCushion', 'ikVase']);
  const ORDER = (IK.TYPE_ORDER = []);

  /** Normalizavimas paieškai ir raktažodžiams: mažosios, be diakritikų. */
  const norm = (IK.norm = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'));

  // add(id, { lt, grp, sub, re, dims, model, sym, ref, mult, ... , styles: [[k, pavadinimas, parametrai, kainos daugiklis?]] })
  const add = (id, o) => { T[id] = Object.assign({ id, mult: 1, styles: [] }, o); ORDER.push(id); return T[id]; };

  /* ================= ŠVIESTUVAI (grupė „Šviestuvai“) =================
     lamp: { kind: 'ceil'|'wall'|'floor'|'table'|'out'|'strip'|'rec', lm, K, W, beam } – 3D šviesai (apvalinama iš matmenų, jei nėra duomenų) */
  const LG = 'Šviestuvai';
  add('l-ceiling', { lt: 'Lubinis šviestuvas', sub: 'Lubiniai', grp: LG, re: /\b(lubin|plafon|prilipdom)/, dims: [40, 40, 10], model: 'ikCeilingLight', sym: 'light', ref: 'ELE-04', ceiling: true, light: true, lamp: { kind: 'ceil', lm: 1600, K: 3000, W: 18, beam: 120 },
    styles: [['disc', 'apvalus diskas', { shape: 'disc' }], ['square', 'kvadratinis', { shape: 'square' }, 1.05], ['drum', 'būgninis gaubtas', { shape: 'drum' }, 1.1], ['dome', 'kupolas', { shape: 'dome' }, 1.1], ['ring', 'žiedas', { shape: 'ring' }, 1.25], ['panel', 'LED panelė', { shape: 'panel' }, 0.9], ['cluster', 'trys spotai ant plokštės', { shape: 'cluster' }, 1.3]] });
  add('l-pendant', { lt: 'Pakabinamas šviestuvas', sub: 'Pakabinami', grp: LG, re: /\b(pakabin|kabam|sietyn|liustr)/, dims: [40, 40, 90], model: 'ikPendant', sym: 'light', ref: 'ELE-04', ceiling: true, light: true, lamp: { kind: 'ceil', lm: 900, K: 2700, W: 9, beam: 140 },
    styles: [['dome', 'kupolas', { shape: 'dome' }], ['cone', 'kūgis', { shape: 'cone' }], ['globe', 'rutulys', { shape: 'globe' }, 1.15], ['cylinder', 'cilindras', { shape: 'cylinder' }, 1.05], ['bowl', 'plati lėkštė', { shape: 'bowl' }, 1.1], ['bell', 'varpelis', { shape: 'bell' }, 1.05], ['basket', 'pintas gaubtas', { shape: 'basket' }, 1.2], ['cluster3', 'trys kabantys', { shape: 'cluster', n: 3 }, 2.6], ['linear', 'linijinis', { shape: 'linear' }, 2.1], ['ring', 'žiedas', { shape: 'ringp' }, 1.9]] });
  add('l-wall', { lt: 'Sieninis šviestuvas', sub: 'Sieniniai', grp: LG, re: /\b(sienin|bra\b|sconce|atrama prie sienos)/, dims: [15, 15, 25], model: 'ikWallLight', sym: 'light', ref: 'ELE-52', wall: true, z: 170, light: true, lamp: { kind: 'wall', lm: 500, K: 2700, W: 6, beam: 100 },
    styles: [['half', 'pusrutulis', { shape: 'half' }], ['cyl', 'cilindras aukštyn ir žemyn', { shape: 'cyl' }, 1.1], ['arm', 'lankstomas', { shape: 'arm' }, 1.4], ['shade', 'gaubtas su audiniu', { shape: 'shade' }, 1.2], ['bar', 'horizontalus strypas', { shape: 'bar' }, 1.2], ['dome', 'kupolas', { shape: 'wdome' }]] });
  add('l-recessed', { lt: 'Įleidžiamas šviestuvas', sub: 'Įleidžiami', grp: LG, re: /\b(ileidz|imontuo|taskin|downlight|spot)/, dims: [9, 9, 4], model: 'ikRecessed', sym: 'light', ref: 'ELE-50', ceiling: true, light: true, lamp: { kind: 'rec', lm: 450, K: 3000, W: 5, beam: 38 },
    styles: [['round', 'apvalus', { shape: 'round' }], ['square', 'kvadratinis', { shape: 'square' }, 1.1], ['gimbal', 'pasukamas', { shape: 'gimbal' }, 1.3], ['trimless', 'be rėmelio', { shape: 'trimless' }, 1.4], ['deep', 'gilus (antirefleksinis)', { shape: 'deep' }, 1.25]] });
  add('l-track', { lt: 'Bėgelinė šviestuvų sistema', sub: 'Bėgeliniai', grp: LG, re: /\b(begelin|track|bega)/, dims: [200, 6, 14], model: 'ikTrack', sym: 'light', ref: 'ELE-04', mult: 2.4, ceiling: true, light: true, lamp: { kind: 'rec', lm: 1200, K: 3000, W: 15, beam: 36 },
    styles: [['spots3', '3 spotai', { n: 3 }], ['spots5', '5 spotų', { n: 5 }, 1.5], ['mix', 'spotai ir cilindrai', { n: 4, mix: 1 }, 1.4], ['spots2', '2 spotai', { n: 2 }, 0.8], ['spots6', '6 spotų', { n: 6 }, 1.9]] });
  add('l-strip', { lt: 'LED šviesos juosta', sub: 'Šviesos juostos', grp: LG, re: /\b(led juost|juosta|profil.* led|linijin.* led|strip|girliand|lempuciu girl)/, dims: [200, 2, 2], model: 'ikStrip', sym: 'thin', ref: 'ELE-51', perM: true, wall: true, z: 140, light: true, lamp: { kind: 'strip', lm: 800, K: 3000, W: 10, beam: 120 },
    styles: [['warm', 'šilta 2700K', { K: 2700 }], ['neutral', 'neutrali 4000K', { K: 4000 }, 1.05], ['profile', 'su aliuminio profiliu', { profile: 1 }, 1.4], ['cool', 'šalta 5000K', { K: 5000 }, 1.05], ['profilewarm', 'su profiliu, šilta 2700K', { profile: 1, K: 2700 }, 1.45]] });
  add('l-floor', { lt: 'Toršeras', sub: 'Toršerai', grp: LG, re: /\b(torser|grindin|stovin|floor lamp)/, dims: [35, 35, 165], model: 'ikFloorLamp', sym: 'circle', ref: 'BAL-29', light: true, sockets: 1, lamp: { kind: 'floor', lm: 800, K: 2700, W: 9, beam: 110 },
    styles: [['arc', 'lankas', { shape: 'arc' }, 2.2], ['tripod', 'trikojis', { shape: 'tripod' }, 1.6], ['torch', 'aukštyn šviečiantis', { shape: 'torch' }, 1.3], ['reading', 'skaitymo su lanksčiu kakleliu', { shape: 'reading' }, 1.2], ['column', 'kolona su audiniu', { shape: 'column' }, 1.0]] });
  add('l-table', { lt: 'Stalinis šviestuvas', sub: 'Staliniai', grp: LG, re: /\b(stalin.* sviest|stalo lempa|naktin.* lempa|lempa|nesiojam.* sviest|neš\. led|nes\. led|naktinis (led )?sviest|skaitymo sviest|darbo sviest)/, dims: [25, 25, 50], model: 'ikTableLamp', sym: 'circle', ref: 'BAL-29', mult: 0.5, light: true, sockets: 1, z: 0, lamp: { kind: 'table', lm: 450, K: 2700, W: 5, beam: 100 },
    styles: [['drum', 'būgninis gaubtas', { shape: 'drum' }], ['cone', 'kūginis gaubtas', { shape: 'cone' }], ['globe', 'rutulys', { shape: 'globe' }, 1.2], ['desk', 'darbo (lankstoma)', { shape: 'desk' }, 1.2], ['mushroom', 'grybas', { shape: 'mushroom' }, 1.15], ['ceramic', 'keramikinis pagrindas', { shape: 'ceramic' }, 1.3]] });
  add('l-out-wall', { lt: 'Lauko sieninis šviestuvas', sub: 'Lauko', grp: LG, re: /\b(lauko|ip4|ip5|ip6).*(sienin|sviest)|\b(lauko sienin)/, dims: [14, 12, 22], model: 'ikWallLight', sym: 'light', ref: 'ELE-53', wall: true, z: 200, light: true, outdoor: false, lamp: { kind: 'out', lm: 600, K: 3000, W: 8, beam: 100 },
    styles: [['cyl', 'cilindras aukštyn ir žemyn', { shape: 'cyl' }], ['lantern', 'žibintas', { shape: 'lantern' }, 1.3], ['half', 'pusrutulis', { shape: 'half' }]] });
  add('l-bollard', { lt: 'Sodo stulpelinis šviestuvas', sub: 'Lauko', grp: LG, re: /\b(stulpelin|bollard|sodo sviest|takelio sviest)/, dims: [14, 14, 60], model: 'ikBollard', sym: 'circle', ref: 'ELE-54', light: true, outdoor: true, lamp: { kind: 'out', lm: 300, K: 3000, W: 6, beam: 180 },
    styles: [['post', 'stulpelis 60 cm', { shape: 'post' }], ['tall', 'aukštas stulpelis 90 cm', { shape: 'tall' }, 1.3], ['mushroom', 'grybukas', { shape: 'mush' }, 0.9]] });

  /* ================= SVETAINĖ ================= */
  add('sofa', { minW: 90, lt: 'Sofa', sub: 'Sofos', grp: 'Svetainė', re: /\b(sofa|sofos|sofa-lov|kampin.* sof|moduline sof)/, dims: [210, 92, 84], model: 'ikSofa', sym: 'sofa', ref: 'BAL-01', sockets: 1,
    styles: [['skand', 'skandinaviška, medinės kojos', { arm: 'slim', back: 'low', legs: 'wood' }], ['modern', 'moderni, siauros metalinės kojos', { arm: 'slim', back: 'high', legs: 'metal' }, 1.1], ['plush', 'minkšta, plačiais porankiais', { arm: 'wide', back: 'high', legs: 'plinth' }, 1.2], ['classic', 'klasikinė, rulonų porankiai', { arm: 'roll', back: 'tufted', legs: 'wood' }, 1.35], ['lowline', 'žema, be porankių', { arm: 'none', back: 'low', legs: 'sled' }, 1.0], ['chaise', 'su gulimuoju moduliu', { arm: 'slim', back: 'high', legs: 'metal', chaise: 1 }, 1.4]] });
  add('sofa-corner', { minW: 140, lt: 'Kampinė sofa', sub: 'Sofos', grp: 'Svetainė', re: /\b(kampin.* sof|l formos.* sof|u formos.* sof|modulin.* sof|sof.* modulin|sof.* kampin|sof.* l formos|sof.* u formos)/, dims: [290, 190, 85], model: 'ikSofa', sym: 'sofaL', ref: 'BAL-07', sockets: 1, corner: true,
    styles: [['skand', 'skandinaviška', { arm: 'slim', back: 'low', legs: 'wood', corner: 1 }], ['modern', 'moderni', { arm: 'slim', back: 'high', legs: 'metal', corner: 1 }, 1.1], ['plush', 'minkšta', { arm: 'wide', back: 'high', legs: 'plinth', corner: 1 }, 1.2]] });
  add('armchair', { minW: 45, lt: 'Fotelis', sub: 'Foteliai', grp: 'Svetainė', re: /\b(fotel|krasl)/, dims: [80, 85, 85], model: 'ikSofa', sym: 'armchair', ref: 'BAL-08', seats: 1,
    styles: [['skand', 'skandinaviškas', { arm: 'slim', back: 'low', legs: 'wood', seats: 1 }], ['lounge', 'poilsio, atlošiamas', { arm: 'wide', back: 'high', legs: 'plinth', seats: 1 }, 1.4], ['wing', 'su ausimis', { arm: 'roll', back: 'wing', legs: 'wood', seats: 1 }, 1.5], ['tub', 'apvalus', { arm: 'tub', back: 'high', legs: 'metal', seats: 1 }, 1.2], ['rattan', 'pintas', { arm: 'slim', back: 'rattan', legs: 'wood', seats: 1 }, 1.3]] });
  add('pouf', { lt: 'Pufas', sub: 'Pufai ir suoliukai', grp: 'Svetainė', re: /\b(pufas|puf|taburet|suolel|suoliuk|pakoja)/, dims: [50, 50, 42], model: 'ikPouf', sym: 'circle', ref: 'BAL-32',
    styles: [['round', 'apvalus', { shape: 'round' }], ['square', 'kvadratinis', { shape: 'square' }, 1.1], ['cyl', 'cilindras su dangteliu', { shape: 'cyl' }, 1.2], ['bench', 'suoliukas', { shape: 'bench' }, 1.6]] });
  add('table-coffee', { lt: 'Kavos staliukas', sub: 'Staliukai', grp: 'Svetainė', re: /\b(kavos staliuk|zurnalin|staliuk)/, dims: [100, 55, 42], model: 'ikTable', sym: 'rect', ref: 'BAL-21', kind: 'coffee',
    styles: [['rect', 'stačiakampis, 4 kojos', { shape: 'rect', legs: '4' }], ['round', 'apvalus, 3 kojos', { shape: 'round', legs: '3' }, 1.0], ['oval', 'ovalus su lentyna', { shape: 'oval', legs: 'trestle', shelf: 1 }, 1.2], ['glass', 'stiklinis viršus', { shape: 'rect', legs: 'metal4', top: 'glass' }, 1.2], ['marble', 'marmurinis viršus', { shape: 'round', legs: 'pedestal', top: 'marble' }, 1.9], ['nest', 'dviejų staliukų komplektas', { shape: 'round', legs: '3', nest: 1 }, 1.7]] });
  add('table-side', { lt: 'Šoninis staliukas', sub: 'Staliukai', grp: 'Svetainė', re: /\b(sonin.* staliuk|prie sofos|konsol|pagalbin)/, dims: [45, 45, 55], model: 'ikTable', sym: 'circle', ref: 'BAL-21', mult: 0.55, kind: 'side',
    styles: [['round', 'apvalus', { shape: 'round', legs: '3' }], ['square', 'kvadratinis su lentyna', { shape: 'square', legs: '4', shelf: 1 }, 1.1], ['tray', 'su padėklo viršumi', { shape: 'round', legs: 'metal4', top: 'tray' }, 1.2]] });
  add('console', { lt: 'Konsolė', sub: 'Staliukai', grp: 'Prieškambaris', re: /\b(konsol)/, dims: [110, 32, 80], model: 'ikTable', sym: 'rect', ref: 'BAL-21', mult: 1.2, kind: 'console', wall: true,
    styles: [['slim', 'siaura su lentyna', { shape: 'rect', legs: '4', shelf: 1 }], ['drawer', 'su stalčiumi', { shape: 'rect', legs: '4', drawers: 1 }, 1.3], ['metal4', 'juodomis metalinėmis kojomis', { shape: 'rect', legs: 'metal4', drawers: 1 }, 1.2], ['hairpin', 'metalinėmis kojomis ir lentyna', { shape: 'rect', legs: 'hairpin', shelf: 1 }, 1.2]] });
  add('tv', { lt: 'TV spintelė', sub: 'TV baldai', grp: 'Svetainė', re: /\b(tv|televiz)/, dims: [160, 40, 48], model: 'ikCabinet', sym: 'tv', ref: 'BAL-09', wall: true, sockets: 3,
    styles: [['legs', 'su kojelėmis, 2 durelės', { doors: 2, legs: 'legs', door: 'flat' }], ['wall', 'kabinama, stalčiai', { drawers: 2, cols: 2, legs: 'wall', door: 'flat' }, 1.15], ['open', 'atvira su lentyna', { doors: 0, open: 1, legs: 'legs' }, 0.85], ['slat', 'su lentelių durelėmis', { doors: 3, legs: 'plinth', door: 'slat' }, 1.3], ['glass', 'su stikliniais fasadais', { doors: 2, legs: 'legs', door: 'glass' }, 1.25]] });
  add('shelf', { lt: 'Lentyna', sub: 'Lentynos', grp: 'Svetainė', re: /\b(lentyn|stelaz|knygu spin|knygu lentyn|regal)/, dims: [80, 30, 180], model: 'ikShelf', sym: 'rect', ref: 'BAL-22', wall: true,
    styles: [['grid', 'atvira, kvadratų tinklelis', { kind: 'grid', cols: 2, shelves: 5 }], ['ladder', 'laiptelių', { kind: 'ladder', shelves: 5 }, 0.9], ['book', 'knygų spinta su durelėmis', { kind: 'book', cols: 2, shelves: 5, doors: 1 }, 1.4], ['open', 'atvira, metalinis rėmas', { kind: 'metal', shelves: 5 }, 1.0], ['low', 'žema lentyna', { kind: 'grid', cols: 3, shelves: 2 }, 0.9]] });
  add('shelf-wall', { lt: 'Sieninė lentyna', sub: 'Lentynos', grp: 'Dekoras', re: /\b(sienin.* lentyn|kabinam.* lentyn|lentynele)/, dims: [60, 20, 4], model: 'ikShelf', sym: 'thin', ref: 'BAL-44', wall: true, z: 140,
    styles: [['float', 'plokščia kabinama', { kind: 'float', shelves: 1 }], ['pair', 'dvi lentynos', { kind: 'float', shelves: 2 }, 1.7], ['bracket', 'su kronšteinais', { kind: 'bracket', shelves: 1 }, 1.2], ['thick', 'stora plokščia kabinama', { kind: 'float', shelves: 1, thick: 1 }, 1.5]] });
  add('sideboard', { lt: 'Bufetas / komoda', sub: 'Komodos ir bufetai', grp: 'Svetainė', re: /\b(bufet|indauj|vitrin|komod|stalcin|spintel)/, dims: [150, 42, 78], model: 'ikCabinet', sym: 'rect', ref: 'BAL-10', mult: 1.2, wall: true,
    styles: [['doors', 'su durelėmis', { doors: 3, legs: 'legs', door: 'flat' }], ['drawers', 'su stalčiais', { cols: 3, drawers: 2, legs: 'legs', door: 'flat' }, 1.2], ['slat', 'su lentelių durelėmis', { doors: 3, legs: 'legs', door: 'slat' }, 1.3], ['mix', 'durelės ir stalčiai', { doors: 2, cols: 1, drawers: 3, legs: 'plinth', door: 'frame' }, 1.35]] });

  /* ================= VALGOMASIS ================= */
  add('table-dining', { lt: 'Valgomojo stalas', sub: 'Stalai', grp: 'Valgomasis', re: /\b(valgomojo stal|stalas|stalo|iskleidziam.* stal)/, dims: [160, 90, 75], model: 'ikTable', sym: 'rect', ref: 'BAL-04', mult: 0.7, kind: 'dining',
    styles: [['rect4', 'stačiakampis, 4 kojos', { shape: 'rect', legs: '4' }], ['trestle', 'su ašigaliais', { shape: 'rect', legs: 'trestle' }, 1.15], ['round', 'apvalus, centrinė koja', { shape: 'round', legs: 'pedestal' }, 1.1], ['oval', 'ovalus', { shape: 'oval', legs: 'pedestal' }, 1.25], ['metal', 'metalinės kojos', { shape: 'rect', legs: 'metal4' }, 1.0], ['marble', 'marmurinis viršus', { shape: 'rect', legs: 'trestle', top: 'marble' }, 2.1]] });
  add('chair', { lt: 'Kėdė', sub: 'Kėdės', grp: 'Valgomasis', re: /\b(kede|kedes|kedziu|kedut)/, dims: [45, 52, 85], model: 'ikChair', sym: 'chair', ref: 'BAL-25',
    styles: [['slat', 'su lentelių atlošu', { back: 'slat', seat: 'wood', legs: 'tapered' }], ['solid', 'viengubo lankstyto atlošu', { back: 'bent', seat: 'wood', legs: 'tapered' }, 1.1], ['upholstered', 'minkšta', { back: 'solid', seat: 'upholstered', legs: 'tapered' }, 1.25], ['metal', 'metalinis rėmas', { back: 'rounded', seat: 'upholstered', legs: 'metal' }, 1.2], ['rattan', 'pintu atlošu', { back: 'rattan', seat: 'wood', legs: 'tapered' }, 1.35], ['arm', 'su porankiais', { back: 'solid', seat: 'upholstered', legs: 'tapered', arms: 1 }, 1.5]] });
  add('stool', { lt: 'Baro kėdė', sub: 'Baro kėdės', grp: 'Valgomasis', re: /\b(baro kede|baro taburet|baro stal|bar kede|taburet)/, dims: [40, 42, 100], model: 'ikChair', sym: 'circle', ref: 'BAL-25', mult: 1.1, stool: true,
    styles: [['low', 'su nugarėle', { back: 'rounded', seat: 'upholstered', legs: 'metal', bar: 1 }], ['open', 'be nugarėlės', { back: 'none', seat: 'wood', legs: 'tapered', bar: 1 }, 0.9], ['wood', 'medinė su atlošu', { back: 'slat', seat: 'wood', legs: 'tapered', bar: 1 }, 1.05], ['bent', 'lenkta nugarėlė, metalinės kojos', { back: 'bent', seat: 'upholstered', legs: 'metal', bar: 1 }, 1.15], ['rattan', 'pintas atlošas', { back: 'rattan', seat: 'wood', legs: 'tapered', bar: 1 }, 1.3]] });
  add('bench', { lt: 'Suolas', sub: 'Suolai', grp: 'Valgomasis', re: /\b(suol)/, dims: [130, 38, 45], model: 'ikPouf', sym: 'rect', ref: 'BAL-25', mult: 1.5,
    styles: [['wood', 'medinis', { shape: 'bench', wood: 1 }], ['upholstered', 'minkštas', { shape: 'bench' }, 1.3], ['upmetal', 'minkštas su metalinėmis kojomis', { shape: 'bench', legs: 'hairpin' }, 1.4], ['metal', 'su metalinėmis kojomis', { shape: 'bench', wood: 1, legs: 'hairpin' }, 1.1]] });

  /* ================= MIEGAMASIS ================= */
  add('bed', { minW: 70, lt: 'Lova', sub: 'Lovos', grp: 'Miegamasis', re: /\b(lova|lovos|lovelis|lovyt|dvigul|viengul)/, dims: [165, 215, 100], model: 'ikBed', sym: 'bed', ref: 'BAL-02', sockets: 2, wall: true,
    styles: [['panel', 'su medine galvūgalio plokšte', { head: 'panel', base: 'legs' }], ['upholstered', 'su minkštu galvūgaliu', { head: 'upholstered', base: 'platform' }, 1.3], ['slat', 'su lentelių galvūgaliu', { head: 'slat', base: 'legs' }, 1.1], ['storage', 'su patalynės dėžėmis', { head: 'upholstered', base: 'storage' }, 1.5], ['minimal', 'minimalistinė platforma', { head: 'none', base: 'platform' }, 0.9], ['metal', 'metalinis rėmas', { head: 'metal', base: 'metal' }, 0.85], ['wing', 'su ausimis', { head: 'wing', base: 'platform' }, 1.5]] });
  add('mattress', { minW: 60, lt: 'Čiužinys', sub: 'Čiužiniai', grp: 'Miegamasis', re: /\b(ciuzin|matras)/, dims: [160, 200, 22], model: 'katMattress', sym: 'bed', ref: 'BAL-02', mult: 0.5, wall: false, styles: [] });
  add('nightstand', { lt: 'Naktinė spintelė', sub: 'Naktinės spintelės', grp: 'Miegamasis', re: /\b(naktin.* spintel|naktinis stal)/, dims: [45, 38, 50], model: 'ikCabinet', sym: 'rect', ref: 'BAL-11', wall: true,
    styles: [['drawer2', 'su 2 stalčiais', { drawers: 2, legs: 'legs', door: 'flat' }], ['drawer1', 'su stalčiumi ir lentyna', { drawers: 1, open: 1, legs: 'legs', door: 'flat' }, 1.05], ['wall', 'kabinama', { drawers: 1, legs: 'wall', door: 'flat' }, 0.95], ['round', 'apvali', { doors: 1, legs: 'legs', door: 'flat', round: 1 }, 1.1]] });
  add('dresser', { minW: 30, lt: 'Komoda', sub: 'Komodos ir bufetai', grp: 'Miegamasis', re: /\b(komod)/, dims: [110, 45, 85], model: 'ikCabinet', sym: 'rect', ref: 'BAL-10', wall: true,
    styles: [['d4', 'su 4 stalčiais', { drawers: 4, legs: 'legs', door: 'flat' }], ['d6', 'su 6 stalčiais (2 stulpeliai)', { drawers: 3, cols: 2, legs: 'plinth', door: 'flat' }, 1.25], ['d3', 'su 3 stalčiais ir kojelėmis', { drawers: 3, legs: 'legs', door: 'frame' }, 1.1], ['tall', 'aukšta, 5 stalčiai', { drawers: 5, legs: 'plinth', door: 'flat' }, 1.2]] });
  add('wardrobe', { minW: 30, lt: 'Spinta', sub: 'Spintos', grp: 'Miegamasis', re: /\b(spinta|spintos|drabuzin|pax)/, dims: [150, 58, 230], model: 'ikCabinet', sym: 'wardrobe', ref: 'BAL-03', perM: true, wall: true, tall: true,
    styles: [['hinged', 'varstomomis durimis', { doors: 3, legs: 'plinth', door: 'flat', tall: 1 }], ['slide', 'stumdomomis durimis', { doors: 2, legs: 'plinth', door: 'slide', tall: 1 }, 1.25], ['mirror', 'su veidrodinėmis durimis', { doors: 2, legs: 'plinth', door: 'mirror', tall: 1 }, 1.4], ['frame', 'su rėminiais fasadais', { doors: 3, legs: 'plinth', door: 'frame', tall: 1 }, 1.3], ['open', 'atvira su kabykla', { open: 1, legs: 'legs', tall: 1, rail: 1 }, 0.8]] });
  add('dressing', { lt: 'Tualetinis staliukas', sub: 'Staliukai', grp: 'Miegamasis', re: /\b(tualetin|makiaz)/, dims: [100, 42, 75], model: 'ikTable', sym: 'rect', ref: 'BAL-35', kind: 'desk', wall: true,
    styles: [['drawer', 'su stalčiumi', { shape: 'rect', legs: '4', drawers: 1 }], ['metal4', 'juodomis metalinėmis kojomis', { shape: 'rect', legs: 'metal4', drawers: 1 }, 1.1], ['hairpin', 'metalinėmis kojomis', { shape: 'rect', legs: 'hairpin', drawers: 1 }, 1.15], ['wide', 'su dviem stalčiais', { shape: 'rect', legs: '4', drawers: 2 }, 1.3]] });

  /* ================= KABINETAS / VAIKŲ / PRIEŠKAMBARIS ================= */
  add('desk', { lt: 'Darbo stalas', sub: 'Rašomieji stalai', grp: 'Kabinetas', re: /\b(rasomas|darbo stal|biuro stal|stalas.*kompiuter|desk)/, dims: [140, 70, 75], model: 'ikTable', sym: 'desk', ref: 'BAL-05', kind: 'desk', sockets: 3, wall: true,
    styles: [['simple', 'su medinėmis kojomis', { shape: 'rect', legs: '4' }], ['drawers', 'su stalčių bloku', { shape: 'rect', legs: 'panel', drawers: 3 }, 1.35], ['metal', 'metalinis rėmas', { shape: 'rect', legs: 'metal4' }, 1.0], ['trestle', 'su ašigaliais', { shape: 'rect', legs: 'trestle' }, 1.15]] });
  add('chair-office', { lt: 'Biuro kėdė', sub: 'Biuro kėdės', grp: 'Kabinetas', re: /\b(biuro kede|sukam.* kede|ergonom)/, dims: [60, 60, 100], model: 'ikOfficeChair', sym: 'chair', ref: 'BAL-26',
    styles: [['mesh', 'tinklelio atlošu', { back: 'mesh' }], ['padded', 'minkšta', { back: 'padded' }, 1.1], ['high', 'aukšta su galvos atrama', { back: 'high' }, 1.5], ['task', 'be porankių', { back: 'mesh', arms: 0 }, 0.85], ['meshhead', 'tinklelio su galvos atrama', { back: 'mesh', head: 1 }, 1.35]] });
  add('shoe', { lt: 'Batų spintelė', sub: 'Prieškambaris', grp: 'Prieškambaris', re: /\b(batu|avalyn)/, dims: [80, 30, 100], model: 'ikCabinet', sym: 'rect', ref: 'BAL-12', mult: 0.4, wall: true,
    styles: [['tilt', 'su atlenkiamomis dureliomis', { doors: 2, legs: 'legs', door: 'tilt' }], ['bench', 'su suoliuku', { doors: 2, legs: 'legs', door: 'flat', low: 1 }, 0.85], ['open', 'atvira lentyna', { open: 1, legs: 'legs', shelves: 3 }, 0.6]] });
  add('coat', { lt: 'Kabykla', sub: 'Prieškambaris', grp: 'Prieškambaris', re: /\b(kabykl|drabuziu stov|kabliu)/, dims: [90, 12, 160], model: 'ikShelf', sym: 'thin', ref: 'BAL-37', wall: true, z: 0,
    styles: [['rail', 'sieninė su kabliukais', { kind: 'hooks' }], ['stand', 'su lentyna ir kabliukais', { kind: 'hooks', shelf: 1 }, 1.3]] });
  add('wardrobe-hall', { lt: 'Prieškambario spinta', sub: 'Prieškambaris', grp: 'Prieškambaris', re: /\b(prieskambar.* spinta|spinta.* prieskambar)/, dims: [120, 40, 200], model: 'ikCabinet', sym: 'wardrobe', ref: 'BAL-12', wall: true, tall: true,
    styles: [['shelf', 'su veidrodžiu', { doors: 2, legs: 'plinth', door: 'mirror', tall: 1 }]] });
  add('bed-kids', { minW: 60, lt: 'Vaikiška lova', sub: 'Vaikų baldai', grp: 'Vaikų kambarys', re: /\b(vaik.* lov|dviaukst|vaik.* kambar.* lov)/, dims: [100, 210, 90], model: 'ikBed', sym: 'bed', ref: 'BAL-23', wall: true,
    styles: [['house', 'su stogeliu', { head: 'panel', base: 'legs', kids: 1 }], ['simple', 'paprasta', { head: 'slat', base: 'legs' }, 0.9]] });

  /* ================= VONIA ================= */
  add('vanity', { lt: 'Vonios spintelė', sub: 'Vonios baldai', grp: 'Vonia', re: /\b(vonios spintel|praustuvo spintel|vonios baldai|praustuvas su spintel)/, dims: [80, 46, 55], model: 'ikCabinet', sym: 'sink', ref: 'VON-02', wall: true, vanity: true, sockets: 1,
    styles: [['wall', 'kabinama su stalčiais', { drawers: 2, legs: 'wall', door: 'flat', basin: 1 }], ['floor', 'pastatoma su durelėmis', { doors: 2, legs: 'legs', door: 'flat', basin: 1 }, 0.95], ['double', 'dvigubas praustuvas', { drawers: 2, cols: 2, legs: 'wall', door: 'flat', basin: 2 }, 1.7]] });
  add('fridge', { lt: 'Šaldytuvas', sub: 'Šaldytuvai', grp: 'Virtuvė', re: /\b(saldytuv|saldiklis|saldymo)/, dims: [60, 65, 185], model: 'ikFridge', sym: 'fridge', ref: 'VIR-03', mult: 0.25, sockets: 1, palKey: 'appl', minW: 40,
    styles: [['single', 'vienos durų', { kind: 'single' }, 0.8], ['bottom', 'su apatiniu šaldikliu', { kind: 'bottom', dims: [60, 65, 200] }], ['side', 'dvidurė (side-by-side)', { kind: 'side', dims: [91, 70, 178] }, 1.9], ['french', 'prancūziškos durys', { kind: 'french', dims: [84, 72, 178] }, 2.2], ['mini', 'po stalviršiu', { kind: 'mini', dims: [60, 60, 85] }, 0.55]] });
  add('towel', { lt: 'Rankšluosčių džiovintuvas', sub: 'Rankšluosčių džiovintuvai', grp: 'Vonia', re: /\b(rankslu.* dziov|dziovintuv.* rankslu|rankslu.* radiator)/, dims: [50, 8, 110], model: 'ikTowel', sym: 'thin', ref: 'VON-05', mult: 1, sockets: 1, wall: true, palKey: 'towel', minW: 20,
    styles: [['ladder', 'tiesus kopėčių tipo', { kind: 'ladder' }], ['curved', 'išlenkti skersiniai', { kind: 'curved' }, 1.2], ['panel', 'plokščias panelinis', { kind: 'panel', dims: [60, 6, 120] }, 1.5], ['wide', 'platus su mažiau skersinių', { kind: 'wide', dims: [60, 8, 80] }, 1.1], ['double', 'dviejų stulpų aukštas', { kind: 'double', dims: [40, 8, 150] }, 1.4]] });
  add('washer', { lt: 'Skalbimo mašina', sub: 'Skalbimo technika', grp: 'Vonia', re: /\b(skalbim.* masin|dziovykl)/, dims: [60, 60, 85], model: 'ikWasher', sym: 'washer', ref: 'VON-07', mult: 1, sockets: 1, palKey: 'applw', minW: 30,
    styles: [['front', 'priekinio įkrovimo', { kind: 'front' }], ['top', 'viršutinio įkrovimo', { kind: 'top', dims: [40, 60, 90] }, 0.9], ['tower', 'skalbyklė ir džiovyklė bokštu', { kind: 'tower', dims: [60, 64, 190] }, 2.1], ['slim', 'siaura (45 cm)', { kind: 'front', dims: [45, 45, 85] }, 0.85], ['combo', 'su dideliu iliuminatoriumi', { kind: 'combo', dims: [60, 62, 85] }, 1.3]] });
  add('fireplace', { lt: 'Židinys / krosnelė', sub: 'Židiniai', grp: 'Svetainė', re: /\b(zidin|krosnel|kamin)/, dims: [140, 60, 120], model: 'ikFireplace', sym: 'fireplace', ref: 'INZ-07', mult: 1, wall: true, palKey: 'fire', minW: 30,
    styles: [['stove', 'juoda malkinė krosnelė su kaminu', { kind: 'stove', dims: [60, 50, 200] }, 0.7], ['mantle', 'klasikinis su apdaila', { kind: 'mantle' }, 1.3], ['linear', 'modernus linijinis (stiklas)', { kind: 'linear', dims: [160, 30, 120] }, 1.8], ['bio', 'laisvai stovintis biožidinys', { kind: 'bio', dims: [60, 60, 100] }, 1.1], ['brick', 'plytų su sijomis', { kind: 'brick', dims: [150, 55, 130] }, 1.5]] });
  add('lounger', { lt: 'Lauko gultas', sub: 'Lauko baldai', grp: 'Aplinka', re: /\b(gult|sezlong|poilsio kedė)/, dims: [70, 200, 40], model: 'ikLounger', sym: 'rect', ref: 'BAL-13', mult: 0.3, outdoor: true, minW: 40,
    styles: [['slat', 'medinis lentelių', { kind: 'slat' }], ['padded', 'su čiužiniu', { kind: 'padded' }, 1.4], ['folding', 'sulankstomas su atlošu', { kind: 'folding' }, 0.8], ['daybed', 'dviejų vietų su pavėsine', { kind: 'daybed', dims: [140, 200, 170] }, 3.5]] });
  add('bathtub', { lt: 'Vonia', sub: 'Vonios ir dušai', grp: 'Vonia', re: /\b(vonia|vonios kubil)\b/, dims: [170, 75, 58], model: 'ikBathtub', sym: 'bathtub', ref: 'VON-04', mult: 1, wall: true, minW: 100,
    styles: [['rect', 'stačiakampė su apdaila', { kind: 'rect' }], ['corner', 'kampinė', { kind: 'corner', dims: [150, 150, 58], sym: 'bathCorner' }, 1.6], ['oval', 'laisvai stovinti ovali', { kind: 'oval', dims: [170, 80, 60], sym: 'bathtubOval', free: 1 }, 2.2], ['soak', 'gili kvadratinė', { kind: 'soak', dims: [110, 110, 68] }, 1.8], ['panel', 'su medine apdaila', { kind: 'panel' }, 1.3]] });
  add('shower', { lt: 'Dušo kabina', sub: 'Vonios ir dušai', grp: 'Vonia', re: /\b(dusas|dusine|dusu kabin|duso kabin|dusa)\b/, dims: [120, 90, 200], model: 'ikShower', sym: 'shower', ref: 'VON-03', mult: 1, wall: true, minW: 60,
    styles: [['walkin', 'walk-in su stikline sienele', { kind: 'walkin' }], ['sliding', 'kampinė su stumdomomis durimis', { kind: 'sliding', dims: [120, 80, 200] }, 1.25], ['quad', 'ketvirtinė (apvali)', { kind: 'quad', dims: [90, 90, 200] }, 1.3], ['frame', 'walk-in su juodu rėmu', { kind: 'frame', dims: [140, 90, 200] }, 1.5], ['curtain', 'su užuolaida ir padėklu', { kind: 'curtain', dims: [90, 90, 205] }, 0.7]] });
  add('mirror', { lt: 'Veidrodis', sub: 'Veidrodžiai', grp: 'Dekoras', re: /\b(veidrod)/, dims: [60, 3, 80], model: 'ikMirror', sym: 'thin', ref: 'BAL-43', wall: true, z: 90,
    styles: [['rect', 'stačiakampis', { shape: 'rect' }], ['round', 'apvalus', { shape: 'round' }, 1.0], ['arch', 'arkos formos', { shape: 'arch' }, 1.3], ['floor', 'grindų, aukštas', { shape: 'floor' }, 1.5], ['oval', 'ovalus', { shape: 'oval' }, 1.1]] });

  add('bath-tall', { lt: 'Aukšta vonios spintelė', sub: 'Vonios baldai', grp: 'Vonia', re: /\b(aukst.* vonios spintel|vonios (stulpel|kolon)|vonios kambario kolon)/, dims: [35, 32, 170], model: 'ikCabinet', sym: 'rect', ref: 'VON-22', wall: true, tall: true,
    styles: [['doors', 'su durelėmis', { doors: 1, legs: 'legs', door: 'flat', tall: 1 }], ['open', 'su atviromis lentynomis', { open: 1, shelves: 5, legs: 'legs', tall: 1 }, 0.85], ['mix', 'stalčiai ir durelės', { doors: 1, drawers: 2, cols: 1, legs: 'legs', door: 'frame', tall: 1 }, 1.2]] });
  add('mirror-cab', { lt: 'Veidrodinė spintelė', sub: 'Vonios baldai', grp: 'Vonia', re: /\b(veidrodin.* spintel)/, dims: [60, 15, 70], model: 'ikCabinet', sym: 'thin', ref: 'VON-09', mult: 1.3, wall: true, z: 110, sockets: 1,
    styles: [['one', 'su viena durele', { doors: 1, legs: 'wall', door: 'mirror' }], ['two', 'su dviem durelėmis', { doors: 2, legs: 'wall', door: 'mirror' }, 1.5]] });
  add('basin', { lt: 'Praustuvas', sub: 'Santechnika', grp: 'Vonia', re: /\b(praustuv|kriaukl[ėe] vonios)/, dims: [55, 45, 85], model: 'ikBasin', sym: 'sink', ref: 'VON-02', mult: 0.35, wall: true, minW: 30,
    styles: [['pedestal', 'ant kojos', { style: 'pedestal' }], ['hung', 'kabinamas mažas', { style: 'hung' }, 0.8], ['vessel', 'dubuo ant staliuko', { style: 'vessel' }, 1.7], ['counter', 'siauras kabinamas', { style: 'counter' }, 0.9]] });
  add('toilet', { lt: 'Unitazas', sub: 'Santechnika', grp: 'Vonia', re: /\b(unitaz|klozet|wc puodas)/, dims: [38, 65, 80], model: 'ikToilet', sym: 'toilet', ref: 'VON-01', mult: 0.8, wall: true, minW: 30,
    styles: [['floor', 'pastatomas su bakeliu', { style: 'floor' }], ['wall', 'kabinamas su dengtu bakeliu', { style: 'wall' }, 1.5], ['btw', 'pastatomas prie sienos', { style: 'btw' }, 1.1]] });
  add('kids-desk', { lt: 'Vaikiškas stalas', sub: 'Vaikų baldai', grp: 'Vaikų kambarys', re: /\b(vaik.* stal|mokyklin.* stal|vaik.* staliuk)/, dims: [100, 55, 60], model: 'ikTable', sym: 'rect', ref: 'BAL-05', mult: 0.5, kind: 'desk',
    styles: [['simple', 'medinis', { shape: 'rect', legs: '4' }], ['round', 'apvalus žaidimų', { shape: 'round', legs: '3' }, 0.8]] });
  add('kids-chair', { lt: 'Vaikiška kėdutė', sub: 'Vaikų baldai', grp: 'Vaikų kambarys', re: /\b(vaik.* kedut|vaik.* kede|kedute)/, dims: [32, 34, 56], model: 'ikChair', sym: 'chair', ref: 'BAL-25', mult: 0.6,
    styles: [['wood', 'medinė', { back: 'slat', seat: 'wood', legs: 'tapered' }], ['solid', 'su atlošu', { back: 'solid', seat: 'wood', legs: 'tapered' }, 1.0]] });
  add('toys', { lt: 'Žaislų lentyna', sub: 'Vaikų baldai', grp: 'Vaikų kambarys', re: /\b(zaislu|zaisl.* lentyn|zaisl.* deze)/, dims: [90, 35, 70], model: 'ikShelf', sym: 'rect', ref: 'BAL-38', wall: true,
    styles: [['low', 'žema, 3 skyriai', { kind: 'grid', cols: 3, shelves: 2, books: 0 }], ['tall', 'aukšta, 2 stulpeliai', { kind: 'grid', cols: 2, shelves: 4, books: 0 }, 1.3]] });

  /* ================= DEKORAS ================= */
  add('art', { lt: 'Paveikslas', sub: 'Paveikslai', grp: 'Dekoras', re: /\b(paveiksl|plakat|drobe|remel|nuotrauku rem|foto rem)/, dims: [70, 3, 50], model: 'ikArt', sym: 'thin', ref: 'BAL-41', wall: true, z: 135,
    styles: [['blocks', 'abstraktus – spalvų blokai', { motif: 'blocks' }], ['circles', 'abstraktus – apskritimai', { motif: 'circles' }], ['lines', 'linijinis', { motif: 'lines' }], ['land', 'peizažas – horizontai', { motif: 'land' }], ['arch', 'geometrinis – arkos', { motif: 'arches' }], ['botanic', 'botanika – lapai', { motif: 'leaves' }], ['sun', 'saulėlydis', { motif: 'sun' }, 1.1], ['dots', 'taškų raštas', { motif: 'dots' }], ['mountains', 'kalnai', { motif: 'mountains' }, 1.1], ['bars', 'stulpeliai', { motif: 'bars' }], ['orbs', 'permatomi rutuliai', { motif: 'orbs' }], ['grid', 'geometrinis – tinklelis', { motif: 'grid' }, 1.1], ['waves', 'bangos', { motif: 'waves' }], ['arcs', 'vaivorykštė', { motif: 'arcs' }]] });
  add('rug', { lt: 'Kilimas', sub: 'Kilimai', grp: 'Dekoras', re: /\b(kilim)/, dims: [200, 290, 1], model: 'ikRug', sym: 'rug', ref: 'BAL-27',
    styles: [['plain', 'vienspalvis', { pattern: 'plain' }], ['border', 'su apvadu', { pattern: 'border' }, 1.1], ['stripe', 'dryžuotas', { pattern: 'stripe' }, 1.1], ['shag', 'ilgo vilnos', { pattern: 'shag' }, 1.3], ['round', 'apvalus', { pattern: 'plain', round: 1 }, 0.9]] });
  add('curtain', { lt: 'Užuolaidos', sub: 'Užuolaidos ir žaliuzės', grp: 'Dekoras', re: /\b(uzuolaid|tiulis|portjer)/, dims: [140, 10, 250], model: 'ikCurtain', sym: 'curtain', ref: 'BAL-42', perM: true, wall: true,
    styles: [['linen', 'lininės', { kind: 'linen' }], ['sheer', 'permatomos', { kind: 'sheer' }, 0.8], ['block', 'šviesos nepraleidžiančios', { kind: 'blackout' }, 1.3]] });
  add('blind', { lt: 'Žaliuzės', sub: 'Užuolaidos ir žaliuzės', grp: 'Dekoras', re: /\b(zaliuz|rulon.* uzuol|roletai|roleta|plisuot)/, dims: [100, 8, 150], model: 'ikCurtain', sym: 'curtain', ref: 'BAL-42', mult: 0.9, wall: true, z: 60,
    styles: [['roller', 'ritinėlinės', { kind: 'roller' }], ['venetian', 'horizontalios', { kind: 'venetian' }, 1.1], ['pleat', 'plisuotos', { kind: 'pleat' }, 1.2]] });
  add('plant', { lt: 'Augalas vazone', sub: 'Augalai', grp: 'Dekoras', re: /\b(augal|gele|fikus|monster|kaktus|palme|vazon|orchid|sansevier)/, dims: [45, 45, 120], model: 'ikPlant', sym: 'plant', ref: 'BAL-28', mult: 0.7,
    styles: [['ficus', 'fikusas', { kind: 'ficus' }], ['monstera', 'monstera', { kind: 'monstera' }, 1.1], ['snake', 'sansevjera', { kind: 'snake' }, 0.7], ['palm', 'palmė', { kind: 'palm' }, 1.2], ['cactus', 'kaktusas', { kind: 'cactus' }, 0.6], ['olive', 'alyvmedis', { kind: 'olive' }, 1.5]] });
  add('cushion', { lt: 'Dekoratyvinė pagalvėlė', sub: 'Pagalvėlės', grp: 'Dekoras', re: /\bpagalvel/, dims: [50, 50, 12], model: 'ikCushion', sym: 'circle', ref: 'BAL-32', mult: 0.18, z: 45,
    styles: [['square', 'kvadratinė', { shape: 'square' }], ['lumbar', 'pailga', { shape: 'lumbar' }, 1.0], ['round', 'apvali', { shape: 'round' }, 0.9], ['bolster', 'ritinio formos', { shape: 'bolster' }, 1.1], ['quilted', 'dygsniuota', { shape: 'quilted' }, 1.25]] });
  add('vase', { lt: 'Vaza', sub: 'Vazos ir dekoras', grp: 'Dekoras', re: /\b(vaza|vazos|zvakid|zibint|zvakes laikikl|zvake\b|zvakes)/, dims: [20, 20, 40], model: 'ikVase', sym: 'circle', ref: 'BAL-44', mult: 0.5, z: 0,
    styles: [['bottle', 'butelio formos', { shape: 'bottle' }], ['bulb', 'rutulinė', { shape: 'bulb' }, 1.1], ['cyl', 'cilindrinė', { shape: 'cyl' }, 0.9], ['tall', 'aukšta siaura', { shape: 'tall' }, 1.3], ['jar', 'ąsotis', { shape: 'jar' }, 1.2]] });

  /** Šviestuvo rūšis (def.lamp.kind) → e-view.js lempų rūšis (ceil / wall / floor / out) – žr. docs/komanda/interjeras.md prašymą P. */
  IK.LAMP_KIND = { ceil: 'ceil', rec: 'ceil', strip: 'ceil', wall: 'wall', floor: 'floor', table: 'floor', out: 'out' };

  /** Tipų sąrašas pagal grupę (UI ir testams). */
  IK.typesOf = (grp) => ORDER.map((k) => T[k]).filter((t) => !grp || t.grp === grp);

  /** Tipas pagal tekstą (subkategorija + pavadinimas + tipo užuominos): pirmas atitikimas pagal ORDER specifiškumo eilę. */
  const PRIORITY = ['l-out-wall', 'l-bollard', 'l-strip', 'l-recessed', 'l-track', 'l-pendant', 'l-ceiling', 'l-wall', 'l-floor', 'l-table',
    'sofa-corner', 'sofa', 'armchair', 'mattress', 'mirror', 'art', 'bed-kids', 'bed', 'nightstand', 'dressing', 'wardrobe-hall', 'wardrobe', 'dresser', 'bath-tall', 'mirror-cab', 'vanity', 'basin', 'toilet', 'kids-desk', 'kids-chair', 'toys', 'shoe', 'coat', 'console',
    'chair-office', 'stool', 'chair', 'bench', 'tv', 'shelf-wall', 'shelf', 'sideboard', 'desk', 'table-side', 'table-coffee', 'table-dining', 'rug', 'blind', 'curtain', 'plant', 'cushion', 'vase', 'pouf'];
  IK.PRIORITY = PRIORITY;
  IK.typeOf = (text, hint) => {
    const t = norm(text);
    if (hint && T[hint]) return T[hint];
    // gaminio tipo žodis paprastai arčiausiai pavadinimo pradžios: imamas ankstyviausias atitikimas, lygiais – PRIORITY eilė
    let best = null, bi = 1e9;
    for (const k of PRIORITY) { const m = T[k].re && T[k].re.exec(t); if (m && m.index < bi) { bi = m.index; best = T[k]; } }
    if (best && !(best.id[0] === 'l' && best.id[1] === '-') && /\bsviestuv/.test(t)) { // šviestuvas, kurio pavadinime yra kito tipo žodis („Spintos LED šviestuvas“)
      let lb = null, li = 1e9;
      for (const k of PRIORITY) if (k[0] === 'l' && k[1] === '-') { const m = T[k].re.exec(t); if (m && m.index < li) { li = m.index; lb = T[k]; } }
      return lb || (/vonios|veidrod|spint/.test(t) ? T['l-wall'] : T['l-ceiling']);
    }
    return best;
  };

  /** Matmenų išskyrimas iš teksto: „160×200“, „60×80×50 cm“, „Ø40×50“, „ plotis 120 cm“. Grąžina mm masyvą [w, d, h] arba null. */
  IK.parseDims = (s) => {
    s = String(s == null ? '' : s).trim();
    if (!s) return null;
    const cmUnit = /\bcm\b/i.test(s) && !/\bmm\b/i.test(s);
    const round = /[ØøØ⌀]/.test(s) || /\bd\s*[=:]/i.test(s);
    const nums = (s.replace(/[Ø⌀]/g, '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(',', '.')));
    if (!nums.length) return null;
    const k = cmUnit ? 10 : (nums.every((v) => v < 30) && /m\b/i.test(s) && !/mm/i.test(s) ? 1000 : 1);
    const v = nums.slice(0, 3).map((x) => Math.round(x * k));
    return { mm: v, round, raw: s };
  };
})();

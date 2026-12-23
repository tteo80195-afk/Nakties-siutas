/* APDAILA: FABLE „Viskas namuose“ paviršiai (grindys / sienos / lubos) → blokas app/js/apdaila-lubu-sablonai.js (N.MAT įrašai, tex:'fable'; ten, kad tools/materials-gen.js jį matytų).
   Šaltinis: app/data/katalogas/fable-saltinis.json (FABLE; raštai – app/js/fable-tekstura.js). Kaina: bazinis kainyno kodas × daugiklis, kad
   m² kaina (PriceBook, su PVM) = FABLE „vidutinis“ orientyras (preliminari – prielaida – tikslinama; galutines kainas daro KAINOS).
   Paleidimas: node data/materials/apdaila/gen-fable.js  (reikia playwright – skaito PriceBook iš programos) */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), APP = path.join(ROOT, 'app');
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'fable-saltinis.json'), 'utf8')); // FABLE šaltinis (37 paviršių tipai)
const GROUP = { Grindys: 'floor', Sienos: 'wall', Lubos: 'ceil' };
// bazinis kainyno kodas pagal katalogo id (artimiausias esamas šios grupės kodas)
const CODE = { floor: 'GRI-17', wall: 'SAP-05', ceil: 'LUB-01' };
const CODE_ID = { 'grindys-parketo-mozaika': 'GRI-06', 'grindys-meniskas-parketas': 'GRI-06', 'grindys-masyvo-lentos': 'GRI-06', 'grindys-terasine-termomediena': 'GRI-06', 'grindys-klinkerio-plyteles': 'GRI-07', 'grindys-epoksidas-3d': 'GRI-17', 'grindys-mikrocementas': 'GRI-08', 'grindys-kilimine-danga': 'GRI-18', 'grindys-gumine-danga': 'GRI-04', 'grindys-terasine-lenta': 'GRI-06', 'grindys-teracas': 'GRI-07', 'grindys-poliruotas-betonas': 'GRI-17', 'grindys-kamstis': 'GRI-05', 'grindys-linoleumas': 'GRI-05' };
const EN_TYPE = { 'grindys-epoksidas-vienspalvis': 'Epoxy floor – solid colour', 'grindys-epoksidas-metalizuotas': 'Epoxy floor – metallic', 'grindys-epoksidas-dribsniai': 'Epoxy floor – with flakes', 'grindys-mikrocementas': 'Microcement floor', 'grindys-poliruotas-betonas': 'Polished concrete', 'grindys-teracas': 'Terrazzo floor', 'grindys-kamstis': 'Cork floor', 'grindys-gumine-danga': 'Rubber flooring (gym, garage)', 'grindys-linoleumas': 'Natural linoleum', 'grindys-kilimine-danga': 'Carpet', 'grindys-terasine-lenta': 'Decking boards (WPC or wood)', 'sienos-dekoratyvinis-tinkas': 'Venetian decorative plaster', 'sienos-mikrocementas': 'Microcement for walls', 'sienos-betono-imitacija': 'Concrete look (loft)', 'sienos-lentjuostes': 'Acoustic wood slat wall', 'sienos-plytu-apdaila': 'Clinker and brick cladding', 'sienos-3d-gipsas': '3D plaster panels', 'sienos-lankstus-akmuo': 'Flexible stone veneer', 'sienos-minkstos-plokstes': 'Soft wall panels (velvet, leather)', 'sienos-samanos': 'Preserved moss wall', 'sienos-specialus-dazai': 'Special paints (magnetic, chalk, washable)', 'lubos-itempiamos': 'Stretch ceiling', 'lubos-lentjuostes': 'Wood slat ceiling', 'lubos-akustines': 'Acoustic ceiling panels', 'lubos-kasetines': 'Coffered ceiling', 'lubos-atviras-betonas': 'Exposed concrete (lacquered)', 'lubos-dekoratyvines-sijos': 'Decorative wooden beams', 'grindys-akmens-kilimas': 'Stone carpet (marble granule coating)', 'grindys-poliuretanas': 'Poured polyurethane floor', 'grindys-bambukas': 'Bamboo floor', 'sienos-veidrodis': 'Mirror wall', 'sienos-metalo-plokstes': 'Metal panels (copper, brass, steel)', 'sienos-kamstis': 'Cork wall covering', 'sienos-stiklo-plokstes': 'Painted glass panels (kitchen, bathroom)', 'sienos-dailylentes': 'Wooden cladding boards', 'lubos-zvaigzdetas-dangus': 'Starry sky ceiling (fibre optics)', 'lubos-veidrodines': 'Mirror ceiling', 'grindys-epoksidas-3d': 'Epoxy floor – 3D effect', 'grindys-parketo-mozaika': 'Parquet mosaic (squares)', 'grindys-meniskas-parketas': 'Artistic parquet (chevron)', 'grindys-masyvo-lentos': 'Solid wood planks', 'grindys-klinkerio-plyteles': 'Clinker floor tiles', 'grindys-terasine-termomediena': 'Decking – thermowood', 'sienos-travertino-tinkas': 'Travertine plaster', 'sienos-stiklo-blokeliai': 'Glass blocks', 'sienos-fototapetai': 'Photo wallpaper (procedural scenes)' };
const EN_W = { auksinės: 'golden', aukso: 'gold', bronzinis: 'bronze', bronzinės: 'bronze', cinkas: 'zinc', corten: 'corten', dangaus: 'sky', espresso: 'espresso', grafitinis: 'graphite', grafitinės: 'graphite', karamelinis: 'caramel', marga: 'mottled', marmuras: 'marble', mediena: 'wood', nerūdijantis: 'stainless', paukščių: 'birds', plienas: 'steel', rožinio: 'pink', rusva: 'tan', sidabrinis: 'silver', sidabrinės: 'silver', smaragdinė: 'emerald', takas: 'milky way', tigrinis: 'tiger', violetinis: 'violet', šampano: 'champagne', šiltos: 'warm', žalvaris: 'brass', žvaigždės: 'stars', aksomas: 'velvet', alyvuogių: 'olive', antracitas: 'anthracite', atvertu: 'exposed', auksas: 'gold', balinta: 'bleached', balintas: 'bleached', balta: 'white', baltas: 'white', balti: 'white', baltos: 'white', baltais: 'white', betonas: 'concrete', blizgi: 'glossy', dramblio: 'ivory', kaulo: '', dribsniai: 'flakes', geltona: 'yellow', grafitas: 'graphite', ir: 'and', juoda: 'black', juodas: 'black', juodi: 'black', juodos: 'black', kambario: 'room', kedras: 'cedar', klojinio: 'formwork', konjako: 'cognac', kreminiai: 'cream', kreminiais: 'cream', kreminė: 'cream', kvarcitas: 'quartzite', kreidinė: 'chalk', magnetinė: 'magnetic', margos: 'mottled', marmurinis: 'marbled', matinė: 'matt', maumedis: 'larch', miško: 'forest', mėlyna: 'blue', mėlynai: 'blue', mėlynais: 'blue', mėlynas: 'blue', mėtinė: 'mint', natūralus: 'natural', oda: 'leather', okeano: 'ocean', perlo: 'pearl', pilka: 'grey', pilkai: 'grey', pilkais: 'grey', pilkas: 'grey', pilki: 'grey', pilkos: 'grey', plytos: 'bricks', pudros: 'powder', pušis: 'pine', raudona: 'red', raudonais: 'red', raudonos: 'red', rašoma: 'writable', riešutas: 'walnut', rožinė: 'pink', ruda: 'brown', rudi: 'brown', rudeninė: 'autumn', rūdžių: 'rust', satino: 'satin', sendintas: 'aged', senovinės: 'antique', sidabras: 'silver', sidabro: 'silver', skalūnas: 'slate', smaragdas: 'emerald', smaragdo: 'emerald', smiltainis: 'sandstone', smėlio: 'sand', su: 'with', tamsiai: 'dark', tamsus: 'dark', taupe: 'taupe', taškais: 'dots', terakota: 'terracotta', termo: 'thermo', tikmedis: 'teak', uosis: 'ash', užpildu: 'aggregate', vaikų: "kids'", varis: 'copper', vyno: 'wine', wpc: 'WPC', ąžuolas: 'oak', šalavijo: 'sage', šilta: 'warm', šiltai: 'warm', šiltas: 'warm', šviesiai: 'light', šviesus: 'light', žalia: 'green', žaliais: 'green', žalias: 'green', žalsva: 'greenish', žymėmis: 'marks' };
const enColour = (n) => n.toLowerCase().split(/([ ,]+)/).map((w) => (/^[ ,]+$/.test(w) ? w : (w in EN_W ? EN_W[w] : w))).join('').replace(/ +/g, ' ').replace(/ ,/g, ',').trim();
 const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const TONE = [
  ['šviesesnis tonas', 'lighter tone', (c) => c.map((v) => v + (255 - v) * 0.28)],
  ['tamsesnis tonas', 'darker tone', (c) => c.map((v) => v * 0.72)],
  ['šiltas tonas', 'warm tone', (c) => [c[0] * 1.07 + 6, c[1] * 1.0, c[2] * 0.88]],
  ['šaltas tonas', 'cool tone', (c) => [c[0] * 0.9, c[1] * 0.98, c[2] * 1.08 + 5]],
];
const WOODS = [['Ąžuolas', 'Oak', '#c9a27a'], ['Balintas ąžuolas', 'Bleached oak', '#e2d3bf'], ['Uosis', 'Ash', '#dcc39b'], ['Riešutmedis', 'Walnut', '#8b5e3c'], ['Klevas', 'Maple', '#e5d1a8'], ['Vyšnia', 'Cherry', '#a4563a'], ['Tikmedis', 'Teak', '#a47a52'], ['Wenge', 'Wenge', '#3b2b22'], ['Pilkas ąžuolas', 'Grey oak', '#aaa398'], ['Dūminis ąžuolas', 'Smoked oak', '#8a6547']];
const NEW = (id, kat, tipas, pav, vid, rastas, ro, me, la, vars, ex) => ({ id, kategorija: kat, tipas, pavadinimas: pav, kainos: { vidutinis: vid }, medziaga: { rastas, siurkstumas: ro, metalas: me, lakas: la }, variantai: vars, ex: ex || null });
const V3 = (list) => list.map(([n, en, c1, c2, m]) => ({ pavadinimas: n, spalva: c1, spalva2: c2 || undefined, en, m }));
const NEW_TYPES = [
  NEW('grindys-epoksidas-3d', 'Grindys', 'Epoksidinės', 'Epoksidinės grindys – 3D efektas', 120, 'metalikas', 0.1, 0.25, 1, V3([['Jūros bangos', 'Sea waves', '#1f5f8b', '#e8f4f8'], ['Juodas marmuras su auksu', 'Black marble with gold', '#161616', '#c9a84a'], ['Baltas marmuras', 'White marble', '#e9e9e6', '#9a9a9a'], ['Lava', 'Lava', '#2a2a2a', '#d2501e'], ['Aurora', 'Aurora', '#1d6b5b', '#a07ad6'], ['Smėlio kopos', 'Sand dunes', '#c9b38f', '#f1e6d0'], ['Ledas', 'Ice', '#bcd7e6', '#ffffff'], ['Raudonas žaibas', 'Red lightning', '#2b1a1a', '#c92a2a'], ['Auksinė banga', 'Golden wave', '#3a2f1c', '#e3c068'], ['Smaragdinė gelmė', 'Emerald deep', '#0f4a3a', '#5ed3a6']])),
  NEW('grindys-parketo-mozaika', 'Grindys', 'Parketas', 'Parketo mozaika (kvadratai)', 90, 'wood', 0.5, 0, 0, V3(WOODS.map(([n, en, c]) => [n, en, c])), { tex: 'wood', pat: 'squares', patN: 4, patW: 75 }),
  NEW('grindys-meniskas-parketas', 'Grindys', 'Parketas', 'Meniškas parketas (prancūziška eglutė)', 140, 'herring', 0.5, 0, 0, V3(WOODS.map(([n, en, c]) => [n, en, c])), { tex: 'herring', pat: 'chevron', patL: 6, patW: 110 }),
  NEW('grindys-masyvo-lentos', 'Grindys', 'Parketas', 'Masyvo lentos', 75, 'wood', 0.5, 0, 0, V3([['Ąžuolas', 'Oak', '#c9a27a'], ['Balintas ąžuolas', 'Bleached oak', '#e2d3bf'], ['Uosis', 'Ash', '#dcc39b'], ['Maumedis', 'Larch', '#cf9d62'], ['Pušis', 'Pine', '#d8b57e'], ['Bukas', 'Beech', '#d9b48a'], ['Riešutmedis', 'Walnut', '#7a5036'], ['Termo ąžuolas', 'Thermo oak', '#6e4a32'], ['Pilkas ąžuolas', 'Grey oak', '#aaa398'], ['Juodas ąžuolas', 'Black oak', '#2e2a27']]), { tex: 'wood' }),
  NEW('grindys-klinkerio-plyteles', 'Grindys', 'Plytelės', 'Klinkerio plytelės', 60, 'plytos', 0.8, 0, 0, V3([['Raudonas klinkeris', 'Red clinker', '#a4513a'], ['Rudas klinkeris', 'Brown clinker', '#6f5342'], ['Rudai pilkas klinkeris', 'Brown-grey clinker', '#6e655c'], ['Tamsiai rudas klinkeris', 'Dark brown clinker', '#4d3b30'], ['Šiltai pilkas klinkeris', 'Warm grey clinker', '#7d746b'], ['Smėlio klinkeris', 'Sand clinker', '#c9b08a'], ['Pilkas klinkeris', 'Grey clinker', '#8f8c88'], ['Antracito klinkeris', 'Anthracite clinker', '#4b4d50'], ['Terakota', 'Terracotta', '#b5573a'], ['Margas klinkeris', 'Mottled clinker', '#8a6a55'], ['Juodas klinkeris', 'Black clinker', '#2e2a27'], ['Kreminis klinkeris', 'Cream clinker', '#e0cfae']]), { tex: 'tile', tile: 24, tileWH: [24, 7], gloss: 'matt', tvar: 0.16 }),
  NEW('grindys-terasine-termomediena', 'Grindys', 'Terasos danga', 'Terasinės lentos – termomediena', 95, 'lentos', 0.75, 0, 0, V3([['Termo uosis', 'Thermo ash', '#7a5636'], ['Termo pušis', 'Thermo pine', '#8a6240'], ['Termo ąžuolas', 'Thermo oak', '#6e4a32'], ['Termo eglė', 'Thermo spruce', '#9a7248'], ['Termo drebulė', 'Thermo aspen', '#a98a64'], ['Termo klevas', 'Thermo maple', '#b28a5c'], ['Termo bukas', 'Thermo beech', '#8c6444'], ['Termo riešutmedis', 'Thermo walnut', '#5e3f2b'], ['Šviesi termomediena', 'Light thermowood', '#b99a6e'], ['Tamsi termomediena', 'Dark thermowood', '#4c3425']]), { tex: 'deck' }),
  NEW('sienos-travertino-tinkas', 'Sienos', 'Dekoratyvinis tinkas', 'Travertino tinkas', 70, 'tinkas', 0.6, 0, 0.1, V3([['Šviesus travertinas', 'Light travertine', '#e4d9c4', '#d2c4a8'], ['Smėlio travertinas', 'Sand travertine', '#d9c7a4', '#c4ad84'], ['Auksinis travertinas', 'Golden travertine', '#d2b27a', '#b98f55'], ['Rusvas travertinas', 'Tan travertine', '#c09a70', '#a07a52'], ['Pilkas travertinas', 'Grey travertine', '#bdb6a8', '#a39b8b'], ['Kreminis travertinas', 'Cream travertine', '#ece2cc', '#dccfb2'], ['Sidabrinis travertinas', 'Silver travertine', '#cfcabd', '#b8b2a2'], ['Raudonas travertinas', 'Red travertine', '#c4906a', '#a5704d'], ['Baltas travertinas', 'White travertine', '#f1ede3', '#e0d9c8'], ['Tamsus travertinas', 'Dark travertine', '#8f7a60', '#70604a']])),
  NEW('sienos-stiklo-blokeliai', 'Sienos', 'Stiklas', 'Stiklo blokeliai', 120, 'kasetes', 0.1, 0, 1, V3([['Skaidrus', 'Clear', '#dcebee', '#bcd3d8'], ['Šviesiai mėlynas', 'Light blue', '#bcd9ea', '#9bc2da'], ['Žalias', 'Green', '#b5d8c4', '#8fbfa3'], ['Gintaro', 'Amber', '#e0c58a', '#c9a45e'], ['Pieno', 'Milky', '#eef0ee', '#d7dcd9'], ['Pilkas', 'Grey', '#b8c0c4', '#98a3a8'], ['Rožinis', 'Pink', '#ecc9d0', '#d9a7b2'], ['Violetinis', 'Violet', '#c9b8de', '#a794c4'], ['Dūminis', 'Smoked', '#7d868b', '#5b6469'], ['Turkio', 'Turquoise', '#a7dcd9', '#7fc4c0']])),
  NEW('sienos-fototapetai', 'Sienos', 'Fototapetai', 'Fototapetai (procedūriniai paveikslai)', 35, 'mural', 0.8, 0, 0, V3([['Kalnai', 'Mountains', '#8aa2b8', null, 'kalnai'], ['Saulėlydis jūroje', 'Sunset at sea', '#e0627a', null, 'saulelydis'], ['Pušynas', 'Pine forest', '#3f6e57', null, 'miskas'], ['Tropiniai lapai', 'Tropical leaves', '#1e7a4c', null, 'tropikai'], ['Miesto siluetas', 'City skyline', '#46506e', null, 'miestas'], ['Žvaigždėtas dangus', 'Starry sky', '#1f2b5a', null, 'zvaigzdes'], ['Akvarelė', 'Watercolour', '#e8c9b8', null, 'akvarele'], ['Geometrija', 'Geometric', '#d96b4a', null, 'geometrija'], ['Gėlių pieva', 'Flower meadow', '#7fb35a', null, 'pieva'], ['Marmurinis raštas', 'Marble pattern', '#b8b4ad', null, 'marmuras'], ['Jūros bangos', 'Sea waves', '#6aa3bf', null, 'bangos']])),
  NEW('sienos-vandens-plokstes', 'Sienos', 'Šlapios patalpos', 'Vandeniui atsparios sienų plokštės (dušui / vonios sienoms, PVC / kompozitinės)', 95, 'plokste', 0.45, 0, 0.5, V3([['Baltas marmuras', 'White marble', '#ebe9e4', '#8d8d92', 'marmuras'], ['Pilkas skalūnas', 'Grey slate', '#70757a', '#2f3337', 'skalunas'], ['Betono imitacija', 'Concrete look', '#a7a7a3', '#7d7d7a', 'betonas'], ['Šviesus travertinas', 'Light travertine', '#dccdb0', '#b9a584', 'marmuras'], ['Terrazzo', 'Terrazzo', '#d6d0c6', '#7a7a7a', 'teracas'], ['Balta lygi', 'Plain white', '#f1f1ee', null, 'lygus'], ['Antracito lygi', 'Plain anthracite', '#2f3235', null, 'lygus'], ['Smėlio skalūnas', 'Sand slate', '#cdbd9f', '#8f7d5a', 'skalunas']])),
];
// FABLE jau perėmė dalį mano pasiūlytų tipų (tie patys id) – paliekamas mano 3D raštas (parketas / eglutė), kaina – iš FABLE šaltinio
const SRC_BY = new Map(SRC.irasai.map((e) => [e.id, e]));
NEW_TYPES.forEach((n) => { const o = SRC_BY.get(n.id); if (o && o.kainos) n.kainos = { vidutinis: o.kainos.vidutinis }; });
const NEW_IDS = new Set(NEW_TYPES.map((n) => n.id));
const ents = SRC.irasai.filter((e) => GROUP[e.kategorija] && !NEW_IDS.has(e.id)).concat(NEW_TYPES);
(async () => {
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const x = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[x] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(800);
  const codes = [...new Set(ents.map((e) => CODE_ID[e.id] || CODE[GROUP[e.kategorija]]))];
  const unit = await pg.evaluate((cs) => { const o = {}; cs.forEach((c) => { const u = N.Core.PriceBook.unit(c, 1); o[c] = u ? u.t : null; }); return o; }, codes);
  await b.close(); srv.close();
  const rows = [];
  for (const e of ents) {
    const code = CODE_ID[e.id] || CODE[GROUP[e.kategorija]], base = unit[code];
    if (!(base > 0)) throw new Error('nėra kainos ' + code);
    const mult = Math.round((e.kainos.vidutinis / base) * 1000) / 1000;
    const m = e.medziaga;
    let vars = e.variantai.slice(), ti = 0; // iki ≥ 10 spalvų: papildomi to paties tipo atspalviai (šviesesnis / tamsesnis / šiltas / šaltas) iš skirtingų bazinių spalvų
    while (vars.length < 10) {
      const base = e.variantai[(ti * 2) % e.variantai.length], T = TONE[ti % 4]; ti++;
      vars.push({ pavadinimas: base.pavadinimas + ' (' + T[0] + ')', spalva: toHex(T[2](hx(base.spalva))), spalva2: base.spalva2 ? toHex(T[2](hx(base.spalva2))) : undefined, en: enColour(base.pavadinimas) + ' (' + T[1] + ')' });
    }
    const vr = vars.map((v) => { // blizgesys pagal pavadinimą (įtempiamos lubos): „blizgi“ – veidrodinė, „satino“ – pusiau blizgi, „matinė“ – matinė
      let ro = m.siurkstumas, la = m.lakas; if (/blizg/i.test(v.pavadinimas)) { ro = 0.08; la = 0.95; } else if (/satin/i.test(v.pavadinimas)) { ro = 0.3; la = 0.5; } else if (/matin/i.test(v.pavadinimas) && e.id === 'lubos-itempiamos') { ro = 0.75; la = 0; }
      return [v.pavadinimas, v.spalva, v.spalva2 || null, ro, la, v.en || enColour(v.pavadinimas), v.m || null];
    });
    rows.push([e.id, GROUP[e.kategorija], e.pavadinimas, e.tipas, code, mult, m.rastas, m.siurkstumas, m.metalas, m.lakas, vr, EN_TYPE[e.id] || e.pavadinimas, e.ex || null]);
  }
  // Pasiūlymas FABLE katalogui (jų generatorius rašo app/data/katalogas/fable-*.json): nauji tipai + papildomi variantai esamiems – FABLE šaltinio schema
  const RAST = { 'grindys-epoksidas-3d': 'metalikas', 'grindys-parketo-mozaika': 'lentos', 'grindys-meniskas-parketas': 'lentos', 'grindys-masyvo-lentos': 'lentos', 'grindys-klinkerio-plyteles': 'plytos', 'grindys-terasine-termomediena': 'lentos', 'sienos-travertino-tinkas': 'tinkas', 'sienos-stiklo-blokeliai': 'kasetes', 'sienos-fototapetai': 'lygus' };
  const pap = { versija: 1, pastaba: 'APDAILA pasiūlymas FABLE šaltiniui (tools/fable-saltinis.json): naujų tipų įrašai ir papildomi variantai esamiems tipams iki ≥ 10. Generuoja data/materials/apdaila/gen-fable.js; kainos – prielaida – tikslinama.', naujiTipai: [], papildomiVariantai: {} };
  for (const e of NEW_TYPES) pap.naujiTipai.push({ id: e.id, kategorija: e.kategorija, tipas: e.tipas, pavadinimas: e.pavadinimas, vienetas: 'm2', kainos: { ekonominis: Math.round(e.kainos.vidutinis * 0.75), vidutinis: e.kainos.vidutinis, premium: Math.round(e.kainos.vidutinis * 1.5), preliminari: true }, medziaga: Object.assign({}, e.medziaga, { rastas: RAST[e.id] || e.medziaga.rastas }), variantai: e.variantai.map((v) => ({ pavadinimas: v.pavadinimas, spalva: v.spalva, spalva2: v.spalva2 })) });
  for (const r of rows) { const e0 = SRC.irasai.find((x) => x.id === r[0]); if (!e0 || r[10].length <= e0.variantai.length) continue; pap.papildomiVariantai[r[0]] = r[10].slice(e0.variantai.length).map(([n, c1, c2]) => ({ pavadinimas: n, spalva: c1, spalva2: c2 || undefined })); }
  fs.writeFileSync(path.join(ROOT, 'tools', 'apdaila-fable-papildymai.json'), JSON.stringify(pap, null, 1) + '\n');
  const block = `/* FABLE-BEGIN (GENERUOTA: node data/materials/apdaila/gen-fable.js – nerašyti rankomis) */
/* FABLE „Viskas namuose“ paviršiai – ${rows.length} tipai, ${rows.reduce((s, r) => s + r[10].length, 0)} spalvų (grindys / sienos / lubos) kaip N.MAT (id: fb-<katalogo id>-<nr>, tex 'fable').
   Šaltinis tools/fable-saltinis.json (FABLE) + papildomi tipai / atspalviai (gen-fable.js), raštai – FableTekstura (fable-tekstura.js), 3D – parts3d/a-pbr.js (pbrFable, ≤ 512 px).
   Kaina – kainyno kodas × daugiklis = FABLE „vidutinis“ orientyras (preliminari – prielaida – tikslinama; galutines kainas daro KAINOS). */
(function () {
  const N = (window.N = window.N || {});
  const M = N.MAT;
  if (!M) return;
  const A = (N.APDAILA = N.APDAILA || {});
  if (A.fableTypes) return;
  const T = ${JSON.stringify(rows)};
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  A.fableTypes = [];
  const en = (N.I18N = N.I18N || {}).en = (N.I18N.en || {});
  for (const [id, group, name, tipas, price, mult, rastas, ro0, me, la0, cols, enName, ex] of T) {
    A.fableTypes.push({ id: 'fb-' + id, katalogas: id, group, name, tipas, colors: cols.length });
    cols.forEach(([cn, c1, c2, ro, la, enc, mm], i) => {
      const o = { id: 'fb-' + id + '-' + (i + 1), group, name: name + ' – ' + lc(cn), short: tipas + ' ' + lc(cn), tex: 'fable', color: c1, price, mult,
        fam: 'fb-' + id, famName: name, colName: cn, fable: { r: rastas, m: mm || undefined, c2: c2 || null, ro: ro == null ? ro0 : ro, me, la: la == null ? la0 : la, seed: (hash(id) % 9000) + i * 7 + 1 }, prelim: true };
      if (ex) { delete o.fable; Object.assign(o, ex); if (ex.tile) o.tileWH = ex.tileWH; }
      M[o.id] = o;
      en[o.name] = enName + ' – ' + enc; en[o.short] = enName + ' ' + enc; en[name] = enName; en[cn] = en[cn] || enc.charAt(0).toUpperCase() + enc.slice(1);
    });
  }
})();
/* FABLE-END */`;
  const tf = path.join(APP, 'js', 'apdaila-lubu-sablonai.js');
  let src = fs.readFileSync(tf, 'utf8');
  const i0 = src.indexOf('/* FABLE-BEGIN'), i1 = src.indexOf('/* FABLE-END */');
  if (i0 >= 0 && i1 > i0) src = src.slice(0, i0) + block + src.slice(i1 + '/* FABLE-END */'.length);
  else src += '\n' + block + '\n';
  fs.writeFileSync(tf, src);
  console.log('apdaila-lubu-sablonai.js FABLE blokas:', rows.length, 'tipų', rows.reduce((s, r) => s + r[10].length, 0), 'spalvų', JSON.stringify(unit));
})();

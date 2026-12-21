/* APDAILA: FABLE „Viskas namuose“ paviršiai (grindys / sienos / lubos) → blokas app/js/apdaila-lubu-sablonai.js (N.MAT įrašai, tex:'fable'; ten, kad tools/materials-gen.js jį matytų).
   Šaltinis: app/data/katalogas/fable-saltinis.json (FABLE; raštai – app/js/fable-tekstura.js). Kaina: bazinis kainyno kodas × daugiklis, kad
   m² kaina (PriceBook, su PVM) = FABLE „vidutinis“ orientyras (preliminari – prielaida – tikslinama; galutines kainas daro KAINOS).
   Paleidimas: node data/materials/apdaila/gen-fable.js  (reikia playwright – skaito PriceBook iš programos) */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), APP = path.join(ROOT, 'app');
const SRC = JSON.parse(fs.readFileSync(path.join(APP, 'data', 'katalogas', 'fable-saltinis.json'), 'utf8'));
const GROUP = { Grindys: 'floor', Sienos: 'wall', Lubos: 'ceil' };
// bazinis kainyno kodas pagal katalogo id (artimiausias esamas šios grupės kodas)
const CODE = { floor: 'GRI-17', wall: 'SAP-05', ceil: 'LUB-01' };
const CODE_ID = { 'grindys-mikrocementas': 'GRI-08', 'grindys-kilimine-danga': 'GRI-18', 'grindys-gumine-danga': 'GRI-04', 'grindys-terasine-lenta': 'GRI-06', 'grindys-teracas': 'GRI-07', 'grindys-poliruotas-betonas': 'GRI-17', 'grindys-kamstis': 'GRI-05', 'grindys-linoleumas': 'GRI-05' };
const EN_TYPE = { 'grindys-epoksidas-vienspalvis': 'Epoxy floor – solid colour', 'grindys-epoksidas-metalizuotas': 'Epoxy floor – metallic', 'grindys-epoksidas-dribsniai': 'Epoxy floor – with flakes', 'grindys-mikrocementas': 'Microcement floor', 'grindys-poliruotas-betonas': 'Polished concrete', 'grindys-teracas': 'Terrazzo floor', 'grindys-kamstis': 'Cork floor', 'grindys-gumine-danga': 'Rubber flooring (gym, garage)', 'grindys-linoleumas': 'Natural linoleum', 'grindys-kilimine-danga': 'Carpet', 'grindys-terasine-lenta': 'Decking boards (WPC or wood)', 'sienos-dekoratyvinis-tinkas': 'Venetian decorative plaster', 'sienos-mikrocementas': 'Microcement for walls', 'sienos-betono-imitacija': 'Concrete look (loft)', 'sienos-lentjuostes': 'Acoustic wood slat wall', 'sienos-plytu-apdaila': 'Clinker and brick cladding', 'sienos-3d-gipsas': '3D plaster panels', 'sienos-lankstus-akmuo': 'Flexible stone veneer', 'sienos-minkstos-plokstes': 'Soft wall panels (velvet, leather)', 'sienos-samanos': 'Preserved moss wall', 'sienos-specialus-dazai': 'Special paints (magnetic, chalk, washable)', 'lubos-itempiamos': 'Stretch ceiling', 'lubos-lentjuostes': 'Wood slat ceiling', 'lubos-akustines': 'Acoustic ceiling panels', 'lubos-kasetines': 'Coffered ceiling', 'lubos-atviras-betonas': 'Exposed concrete (lacquered)', 'lubos-dekoratyvines-sijos': 'Decorative wooden beams' };
const EN_W = { aksomas: 'velvet', alyvuogių: 'olive', antracitas: 'anthracite', atvertu: 'exposed', auksas: 'gold', balinta: 'bleached', balintas: 'bleached', balta: 'white', baltas: 'white', balti: 'white', baltos: 'white', baltais: 'white', betonas: 'concrete', blizgi: 'glossy', dramblio: 'ivory', kaulo: '', dribsniai: 'flakes', geltona: 'yellow', grafitas: 'graphite', ir: 'and', juoda: 'black', juodas: 'black', juodi: 'black', juodos: 'black', kambario: 'room', kedras: 'cedar', klojinio: 'formwork', konjako: 'cognac', kreminiai: 'cream', kreminiais: 'cream', kreminė: 'cream', kvarcitas: 'quartzite', kreidinė: 'chalk', magnetinė: 'magnetic', margos: 'mottled', marmurinis: 'marbled', matinė: 'matt', maumedis: 'larch', miško: 'forest', mėlyna: 'blue', mėlynai: 'blue', mėlynais: 'blue', mėlynas: 'blue', mėtinė: 'mint', natūralus: 'natural', oda: 'leather', okeano: 'ocean', perlo: 'pearl', pilka: 'grey', pilkai: 'grey', pilkais: 'grey', pilkas: 'grey', pilki: 'grey', pilkos: 'grey', plytos: 'bricks', pudros: 'powder', pušis: 'pine', raudona: 'red', raudonais: 'red', raudonos: 'red', rašoma: 'writable', riešutas: 'walnut', rožinė: 'pink', ruda: 'brown', rudi: 'brown', rudeninė: 'autumn', rūdžių: 'rust', satino: 'satin', sendintas: 'aged', senovinės: 'antique', sidabras: 'silver', sidabro: 'silver', skalūnas: 'slate', smaragdas: 'emerald', smaragdo: 'emerald', smiltainis: 'sandstone', smėlio: 'sand', su: 'with', tamsiai: 'dark', tamsus: 'dark', taupe: 'taupe', taškais: 'dots', terakota: 'terracotta', termo: 'thermo', tikmedis: 'teak', uosis: 'ash', užpildu: 'aggregate', vaikų: "kids'", varis: 'copper', vyno: 'wine', wpc: 'WPC', ąžuolas: 'oak', šalavijo: 'sage', šilta: 'warm', šiltai: 'warm', šiltas: 'warm', šviesiai: 'light', šviesus: 'light', žalia: 'green', žaliais: 'green', žalias: 'green', žalsva: 'greenish', žymėmis: 'marks' };
const enColour = (n) => n.toLowerCase().split(/([ ,]+)/).map((w) => (/^[ ,]+$/.test(w) ? w : (w in EN_W ? EN_W[w] : w))).join('').replace(/ +/g, ' ').replace(/ ,/g, ',').trim();
 const ents = SRC.irasai.filter((e) => GROUP[e.kategorija]);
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
    const vr = e.variantai.map((v) => { // blizgesys pagal pavadinimą (įtempiamos lubos): „blizgi“ – veidrodinė, „satino“ – pusiau blizgi, „matinė“ – matinė
      let ro = m.siurkstumas, la = m.lakas; if (/blizg/i.test(v.pavadinimas)) { ro = 0.08; la = 0.95; } else if (/satin/i.test(v.pavadinimas)) { ro = 0.3; la = 0.5; } else if (/matin/i.test(v.pavadinimas) && e.id === 'lubos-itempiamos') { ro = 0.75; la = 0; }
      return [v.pavadinimas, v.spalva, v.spalva2 || null, ro, la, enColour(v.pavadinimas)];
    });
    rows.push([e.id, GROUP[e.kategorija], e.pavadinimas, e.tipas, code, mult, m.rastas, m.siurkstumas, m.metalas, m.lakas, vr, EN_TYPE[e.id] || e.pavadinimas]);
  }
  const block = `/* FABLE-BEGIN (GENERUOTA: node data/materials/apdaila/gen-fable.js – nerašyti rankomis) */
/* FABLE „Viskas namuose“ paviršiai – ${rows.length} tipai, ${rows.reduce((s, r) => s + r[10].length, 0)} spalvų (grindys / sienos / lubos) kaip N.MAT (id: fb-<katalogo id>-<nr>, tex 'fable').
   Šaltinis app/data/katalogas/fable-saltinis.json (FABLE), raštai – FableTekstura (fable-tekstura.js), 3D – parts3d/a-pbr.js (pbrFable, ≤ 512 px).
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
  for (const [id, group, name, tipas, price, mult, rastas, ro0, me, la0, cols, enName] of T) {
    A.fableTypes.push({ id: 'fb-' + id, katalogas: id, group, name, tipas, colors: cols.length });
    cols.forEach(([cn, c1, c2, ro, la, enc], i) => {
      const o = { id: 'fb-' + id + '-' + (i + 1), group, name: name + ' – ' + lc(cn), short: tipas + ' ' + lc(cn), tex: 'fable', color: c1, price, mult,
        fam: 'fb-' + id, famName: name, colName: cn, fable: { r: rastas, c2: c2 || null, ro: ro == null ? ro0 : ro, me, la: la == null ? la0 : la, seed: (hash(id) % 9000) + i * 7 + 1 }, prelim: true };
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

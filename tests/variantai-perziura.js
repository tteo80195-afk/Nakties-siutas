/* VARIANTAI: variantų peržiūra per N.KatGfx (naršyklėje, listen(0)):
   1) langų, laiptų ir turėklų generatoriaus išparsuoti parametrai = katalogo parametrai (kanoninis pavadinimas veikia);
   2) kiekvienos kategorijos variantų miniatiūros (po vieną iš kiekvieno kainos lygio) nupiešiamos ir ne tuščios;
   3) 3D modelis (langai, laiptai, turėklai, stogų dangos, grindys) sukuriamas su netuščiu Box3.
   Paleidimas: node tests/variantai-perziura.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), root = path.join(R, 'app');
const SC = ['vendor/three.min.js', 'js/katgfx/core.js', 'js/katgfx/draw.js'].concat(fs.readdirSync(path.join(root, 'js/katgfx')).filter((f) => /^(g3d|lights|tiles|paint)/.test(f)).map((f) => 'js/katgfx/' + f), ['js/variantai-vaizdai.js', 'js/variantai-katalogas.js']);
const HARNESS = '<!doctype html><meta charset="utf-8"><body><div id="host"></div>' + SC.map((s) => `<script src="/${s}"></script>`).join('') + '</body>';
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__h') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(HARNESS); }
  const p = path.join(u.startsWith('/data/') ? R : root, u);
  if (!p.startsWith(R)) { s.writeHead(403); return s.end(); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'application/json' }); s.end(d); });
}).listen(0);
let bad = 0;
const ok = (c, m, info) => { if (!c) { bad++; console.log('KLAIDA: ' + m + (info == null ? '' : ' ' + JSON.stringify(info).slice(0, 500))); } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 700, height: 500 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/__h');
  await pg.waitForFunction(() => window.N && N.KatGfx && N.Variantai, null, { timeout: 30000 });
  const R1 = await pg.evaluate(async () => {
    await N.Variantai.load('/data/katalogas/');
    const K = N.KatGfx, V = N.Variantai, out = { mism: [], n: { langai: 0, laiptai: 0, turekliai: 0 }, thumbs: [], blank: [], b3d: [], err: [] };
    const proc = (k) => V.all(k).filter((x) => x.saltinis.tipas === 'procedurinis');
    const OPENING = { fixed: 'fixed', fiksuotas: 'fixed', 'tilt-turn': 'tiltturn', turn: 'turn', varstomas: 'turn', 'lift-slide': 'hst' };
    for (const r of proc('langai')) {
      const it = K.normalize(V.toKatRow(r)), p = K.gen3d(it).params(it), z = r.vizualas.parametrai; out.n.langai++;
      const exp = { frame: z.frame, profile: z.profileMM, glass: z.glass, sashes: z.sashes, transom: !!(z.transom || z.grid), opening: OPENING[z.opening] || z.opening };
      const got = { frame: p.frame, profile: p.profile, glass: p.glass, sashes: p.sashes, transom: !!p.transom, opening: p.opening };
      if (z.opening === 'tilt-turn' || z.opening === 'varstomas-atlenkiamas') exp.opening = 'tiltturn';
      if (JSON.stringify(exp) !== JSON.stringify(got)) out.mism.push([r.pavadinimas, exp, got]);
    }
    const STT = { straight: 'straight', 'L-landing': 'L', 'L-winder': 'L', U: 'U', spiral: 'spiral', floating: 'straight' }, STM = { wood: 'wood', concrete: 'concrete', 'steel-wood': 'metal' };
    for (const r of proc('laiptai')) {
      const it = K.normalize(V.toKatRow(r)), p = K.gen3d(it).params(it), z = r.vizualas.parametrai; out.n.laiptai++;
      if (p.type !== STT[z.type] || p.material !== STM[z.structure] || p.winders !== (z.type === 'L-winder')) out.mism.push([r.pavadinimas, [STT[z.type], STM[z.structure]], [p.type, p.material, p.winders]]);
    }
    const RT = { 'glass-frame': 'glass', 'glass-frameless': 'glass', 'vertical-rods': 'vertical', 'horizontal-rods': 'horizontal', cables: 'horizontal', 'wood-balusters': 'wood', wrought: 'vertical', perforated: 'vertical' };
    for (const r of proc('turekliai')) {
      const it = K.normalize(V.toKatRow(r)), p = K.gen3d(it).params(it); out.n.turekliai++;
      if (p.type !== RT[r.vizualas.parametrai.kind]) out.mism.push([r.pavadinimas, RT[r.vizualas.parametrai.kind], p.type]);
    }
    /* miniatiūros: po vieną iš kiekvieno lygio kiekvienoje kategorijoje (ir procedūrinis, ir importuotas, jei yra) */
    const nonBlank = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 7) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4) + ',' + d[i + 3]); return s.size; };
    for (const k of V.kategorijos()) {
      for (const l of [1, 2, 3]) for (const t of ['procedurinis', 'informatorius']) {
        const r = V.filter(k, { lygis: l, saltinis: t })[0]; if (!r) continue;
        try { const it = K.normalize(V.toKatRow(r)), c = K.drawThumb(it, 96); const n = nonBlank(c); out.thumbs.push(1); if (n < 4) out.blank.push([k, l, t, r.pavadinimas, n]); } catch (e) { out.err.push([k, r.id, String(e.message)]); }
      }
    }
    /* įvairovė: pirmose 48 kortelėse (kaip rodo skydelis: unikalūs vaizdai, pagal kainą) – ≥ 10 skirtingų miniatiūrų kiekvienoje kategorijoje */
    out.div = {};
    const hash = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4) { h ^= d[i] | (d[i + 1] << 8) | (d[i + 2] << 16); h = Math.imul(h, 16777619); } return h >>> 0; };
    for (const k of ['langai', 'durys', 'stogai', 'fasadai', 'grindys', 'sienos', 'lubos', 'laiptai', 'turekliai', 'virtuves', 'vonios', 'sviestuvai', 'baldai', 'aplinka']) {
      const lst = V.filter(k, { unikalus: true }).slice(0, 48), hs = new Set();
      lst.forEach((r) => { const c = document.createElement('canvas'); c.width = c.height = 96; V.piesk(r, c, 96); hs.add(hash(c)); });
      out.div[k] = [hs.size, lst.length];
    }
    /* 3D: pirmas variantas iš kiekvieno lygio */
    for (const k of ['langai', 'laiptai', 'turekliai', 'stogai', 'grindys']) for (const l of [1, 2, 3]) {
      const r = V.filter(k, { lygis: l, saltinis: 'procedurinis' }).concat(V.filter(k, { lygis: l })).find((x) => K.gen3d(K.normalize(V.toKatRow(x)))); if (!r) { out.b3d.push([k, 'lygis ' + l, 'nėra varianto su 3D generatoriumi']); continue; }
      const it = K.normalize(V.toKatRow(r)), g = K.gen3d(it);
      if (!g) { out.b3d.push([k, r.pavadinimas, 'nėra 3D generatoriaus (cat ' + it.cat + ')']); continue; }
      try { const o = g.build(it, THREE), box = new THREE.Box3().setFromObject(o), sz = box.getSize(new THREE.Vector3()); if (!(sz.x > 0.05 && (sz.y > 0.05 || k === 'grindys'))) out.b3d.push([k, r.pavadinimas, 'tuščias Box3 ' + sz.x + '×' + sz.y]); } catch (e) { out.b3d.push([k, r.pavadinimas, String(e.message)]); }
    }
    return out;
  });
  ok(R1.n.langai >= 100 && R1.n.laiptai >= 50 && R1.n.turekliai >= 30, 'per mažai variantų peržiūrai', R1.n);
  ok(R1.mism.length === 0, 'generatoriaus parametrai ≠ katalogo parametrai (' + R1.mism.length + ')', R1.mism.slice(0, 4));
  ok(R1.thumbs.length >= 60, 'miniatiūrų nupiešta ' + R1.thumbs.length);
  ok(R1.blank.length === 0, 'tuščios miniatiūros', R1.blank.slice(0, 5));
  ok(R1.err.length === 0, 'miniatiūrų klaidos', R1.err.slice(0, 5));
  ok(R1.b3d.length === 0, '3D', R1.b3d.slice(0, 5));
  Object.entries(R1.div).forEach(([k, [d, n]]) => ok(d >= Math.min(10, n), k + ': tarp pirmų ' + n + ' kortelių tik ' + d + ' skirtingų miniatiūrų (reikia ≥ 10)'));
  ok(errs.length === 0, 'naršyklės klaidos', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? 'VARIANTAI peržiūra: ' + bad + ' klaidų' : `VARIANTAI peržiūra: OK (langai ${R1.n.langai}, laiptai ${R1.n.laiptai}, turėklai ${R1.n.turekliai} – parametrai sutampa; ${R1.thumbs.length} miniatiūrų, 3D 5 kategorijos; skirtingų miniatiūrų pirmose 48: ${Object.entries(R1.div).map(([k, v]) => k + ' ' + v[0]).join(', ')})`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('KLAIDA: ' + e.stack); process.exit(1); });

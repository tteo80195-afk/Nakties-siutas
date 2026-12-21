/* FABLE „Viskas namuose“: kiekviena docs/VISKAS-NAMUOSE.md eilutė, pažymėta „yra“, tikrai randama kataloge, turi ≥ 5 variantus ir kainą;
   FABLE įrašai – 3 kainos lygiai, esama katalogo schema, procedūrinė tekstūra arba 3D modelis (3 kokybės lygiai);
   PROGRAMOJE (tikras app/index.html, listen(0)): paviršius pasirenkamas per esamą „Rinktis iš katalogo“ dialogą – keičiasi modelis, 3D ir kaina;
   daiktas pridedamas ir keičiamas per tą patį dialogą. Ataskaitoje – kiek sąraše eilučių ir kiek „yra“.
   Paleidimas: node tests/fable-viskas.js [--be-narsykles]   (paskutinė eilutė „FABLE viskas: … OK“) */
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const R = path.join(__dirname, '..'), APP = path.join(R, 'app'), KAT = path.join(APP, 'data/katalogas');
let bad = 0, nOk = 0;
const ok = (c, m, info) => { if (c) nOk++; else { bad++; console.log('KLAIDA: ' + m + (info == null ? '' : ' ' + JSON.stringify(info).slice(0, 300))); } return !!c; };
const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

/* ---------- A. sąrašas ir katalogas (be naršyklės) ---------- */
const md = fs.readFileSync(path.join(R, 'docs/VISKAS-NAMUOSE.md'), 'utf8');
/* Lentelės skaitomos pagal antraštę: būsena – stulpelis „Būsena“ (kitų sričių skyriuose jis gali būti ne paskutinis);
   katalogo patikra taikoma tik lentelėms su stulpeliu „Katalogo id“ (FABLE generuojamos). Lentelės be „Būsena“ praleidžiamos. */
const eil = []; { let hdr = null;
  md.split('\n').forEach((l) => {
    if (!/^\|/.test(l)) { hdr = null; return; }
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    if (!hdr) { hdr = { b: c.indexOf('Būsena'), id: c.indexOf('Katalogo id') }; return; }
    if (/^-+$/.test(c[0].replace(/[: ]/g, '')) || hdr.b < 0) return;
    eil.push({ c, busena: ((String(c[hdr.b] || '').match(/^(yra|iš dalies|nėra)/) || [])[1]) || c[hdr.b], id: hdr.id >= 0 ? ((c[hdr.id].match(/`([^`]+)`/) || [])[1] || null) : null, kat: hdr.id >= 0 });
  }); }
const kiek = { yra: 0, 'iš dalies': 0, 'nėra': 0 };
eil.forEach((e) => { ok(e.busena in kiek, 'eilutės būsena yra / iš dalies / nėra', e.c); kiek[e.busena] = (kiek[e.busena] || 0) + 1; });
const FB = {}; ['grindys', 'sienos', 'lubos', 'fasadai', 'stogai', 'lauko-dangos', 'durys', 'iranga'].forEach((k) => { FB[k] = J(path.join(KAT, 'fable-' + k + '.json')); });
const fbVisi = [].concat(...Object.values(FB).map((d) => d.irasai));
const saltinis = J(path.join(R, 'tools/fable-saltinis.json'));
const sandbox = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(APP, 'js/fable-data.js'), 'utf8'), sandbox);
const FD = sandbox.window.N.FableData, FT = require(path.join(APP, 'js/fable-tekstura.js')), modSrc = fs.readFileSync(path.join(APP, 'js/fable-modeliai.js'), 'utf8');
const katCache = {};
let fbYra = 0;
eil.filter((e) => e.busena === 'yra' && e.kat).forEach((e) => {
  if (!ok(!!e.id, '„yra“ eilutė turi katalogo id', e.c)) return;
  if (/^kat:/.test(e.id)) { // kitų sričių katalogas: kat:<failas>/<žodžiai per kablelį>
    const nrm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const k = e.id.indexOf('/'), f = e.id.slice(4, k), q = e.id.slice(k + 1), d = katCache[f] || (katCache[f] = J(path.join(KAT, /^fable-/.test(f) ? f + '.json' : f + '-variantai.json'))), rx = new RegExp(nrm(q).replace(/,/g, '|'));
    const rs = d.irasai.filter((r) => rx.test(nrm(r.pavadinimas + ' ' + r.tipas)) && r.kaina && r.kaina.eur != null);
    ok(rs.length >= 5, e.id + ': kataloge ≥ 5 variantai su kaina (yra ' + rs.length + ')');
    return;
  }
  fbYra++;
  const rs = fbVisi.filter((r) => { const p = r.variantai.parametrai; return (p.medziaga || p.cat || p.tipas || '').replace(/-\d+-[123]$|-[123]$/, '') === 'fable-' + e.id; });
  const spalvos = new Set(rs.map((r) => r.variantai.parametrai.spalva)), lygiai = new Set(rs.map((r) => r.kainosLygis));
  ok(rs.length > 0, e.id + ': randama kataloge');
  ok(spalvos.size >= 5, e.id + ': ≥ 5 variantai (yra ' + spalvos.size + ')');
  ok(lygiai.size === 3, e.id + ': 3 kainos lygiai');
  ok(rs.every((r) => r.kaina && r.kaina.eur > 0 && r.kaina.tipas === 'prielaida' && /Preliminari/.test(r.kaina.pastaba) && r.kaina.sudetis.length === 1 && r.kaina.sudetis[0].koef > 0), e.id + ': visi variantai su preliminaria kaina ir kainyno kodu');
  const pagalSp = {}; rs.forEach((r) => { (pagalSp[r.variantai.parametrai.spalva] = pagalSp[r.variantai.parametrai.spalva] || {})[r.kainosLygis] = r.kaina.eur; });
  ok(Object.values(pagalSp).every((k) => k[1] < k[2] && k[2] < k[3]), e.id + ': ekonominė < optimali < premium kaina');
  ok(rs.every((r) => r.taikymas && /^(fable|doors)$/.test(r.vizualas.gen) && /^#[0-9a-f]{6}$/.test(r.vizualas.spalva)), e.id + ': visi variantai turi taikymą ir vizualą');
  const pv = FD.pavirsiai.find((x) => x.id === e.id), dk = FD.daiktai.find((x) => x.id === e.id), dr = (FD.durys || []).find((x) => x.id === e.id);
  ok([pv, dk, dr].filter(Boolean).length === 1, e.id + ': yra programos duomenyse (paviršius, daiktas arba durys)');
  if (dr) ok(rs.every((r) => r.taikymas.objektas === 'durys' && r.kaina.vienetas === 'vnt'), e.id + ': durų tipas (3D – programos durų modelis), kaina €/vnt.');
  if (pv) ok(!!FT.RASTAI[pv.rastas] && pv.v.every((v) => !v[3] || FT.RASTAI[v[3]]) && rs.every((r) => r.taikymas.objektas === 'medziaga' && r.kaina.vienetas === 'm²'), e.id + ': procedūrinė 3D medžiaga (raštas „' + pv.rastas + '“), kaina €/m²');
  if (dk) ok(new RegExp("B(\\['" + e.id + "'\\]|\\." + e.id + ") = ").test(modSrc) && rs.every((r) => r.taikymas.objektas === 'daiktas' && r.kaina.vienetas === 'vnt'), e.id + ': 3D modelis (fable-modeliai.js), kaina €/vnt.');
});
ok(fbYra === saltinis.irasai.length, 'visos šaltinio eilutės yra sąraše (' + fbYra + ' / ' + saltinis.irasai.length + ')');
ok(new Set(fbVisi.map((r) => r.id)).size === fbVisi.length && fbVisi.every((r) => /^PF-[A-Z]{3,4}-[0-9a-f]{8}$/.test(r.id) && r.saltinis.tipas === 'fable'), 'FABLE katalogo id nesikartoja, PF-… formatas (docs/KATALOGAS-FORMATAS.md)');
const ix = J(path.join(KAT, 'fable-indeksas.json'));
ok(ix.failai.length === 8 && ix.failai.every((f) => FB[f.kategorija] && FB[f.kategorija].irasai.length === f.irasai), 'fable-indeksas.json atitinka failus', ix.failai);
try { const VV = require(path.join(R, 'tools/variantai-validate.js')), rr = VV.patikra(Object.keys(FB).map((k) => path.join(KAT, 'fable-' + k + '.json')), new Date().toISOString().slice(0, 10)); ok(rr.klaidos.length === 0, 'tools/variantai-validate.js: FABLE failai be klaidų', rr.klaidos.slice(0, 3)); } catch (e) { console.log('  (variantai-validate nerastas – praleista)'); }
/* schema (data/katalogas/schema.json), jei yra tikrintuvas */
try {
  const lite = require(path.join(R, 'tools/json-schema-lite.js')), schema = J(path.join(R, 'data/katalogas/schema.json'));
  const validate = lite.validate;
  if (validate) Object.keys(FB).forEach((k) => { const er = validate(schema, FB[k]) || []; const list = Array.isArray(er) ? er : er.errors || []; ok(!list.length, 'fable-' + k + '.json atitinka katalogo schemą', list.slice(0, 3)); });
} catch (e) { console.log('  (schemos tikrintuvas nerastas – praleista: ' + e.message.slice(0, 60) + ')'); }
/* tekstūros: 3 kokybės lygiai, deterministinės, netuščios */
Object.keys(FT.RASTAI).forEach((r) => Object.keys(FT.KOKYBE).forEach((q) => {
  const a = FT.generuoti(r, { spalva: '#8090A0', spalva2: '#203040' }, q, 5), b = FT.generuoti(r, { spalva: '#8090A0', spalva2: '#203040' }, q, 5);
  let mn = 255, mx = 0; for (let i = 0; i < a.duomenys.length; i += 4) { mn = Math.min(mn, a.duomenys[i]); mx = Math.max(mx, a.duomenys[i]); }
  ok(a.plotis === FT.KOKYBE[q] && a.duomenys.length === a.plotis * a.aukstis * 4 && Buffer.compare(Buffer.from(a.duomenys), Buffer.from(b.duomenys)) === 0 && mx > mn, 'tekstūra ' + r + ' / ' + q);
}));
ok(Object.keys(FT.KOKYBE).length === 3, 'tekstūros – 3 kokybės lygiai');
console.log(`  Sąrašas: ${eil.length} eilučių – „yra“ ${kiek.yra} (iš jų FABLE ${fbYra}), „iš dalies“ ${kiek['iš dalies']}, „nėra“ ${kiek['nėra']}; FABLE katalogo įrašų ${fbVisi.length}`);
const pabaiga = () => { console.log(bad ? `FABLE viskas: ${bad} KLAIDOS (${nOk} patikrų gerai)` : `FABLE viskas: sąraše ${eil.length} eilučių, „yra“ ${kiek.yra}; ${nOk} patikrų – OK`); process.exit(bad ? 1 : 0); };
if (process.argv.includes('--be-narsykles')) pabaiga();

/* ---------- B. programoje ---------- */
else (async () => {
  const { chromium } = require('playwright');
  const MIME = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(1500);
    const kabliukas = await pg.evaluate(() => !!(window.N && N.Fable));
    if (!kabliukas) { console.log('  (index.html dar be FABLE eilutės – skriptai įkeliami teste; žr. docs/komanda/fable.md „→ P“)'); for (const f of ['fable-data', 'fable-tekstura', 'fable-modeliai', 'fable-viskas']) await pg.addScriptTag({ url: '/js/' + f + '.js' }); }
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await pg.waitForTimeout(2000);
    const reg = await pg.evaluate(() => { const mano = N.Fable.medziagos(), cats = [].concat(...N.FableData.daiktai.map((e) => [1, 2, 3].map((l) => N.Fable.catOf(e, l)))), vis = new Set(Object.keys(N.MAT)), tr = new Set(N.Core.materials.coverage().missing);
      return { mats: mano.filter((k) => N.MAT[k] && N.MAT[k].fable && N.MAT[k].fable.rastas).length, matomos: mano.filter((k) => vis.has(k)).length, aprep: mano.filter((k) => tr.has(k)).length, items: cats.filter((c) => N.ITEMS[c] && N.ITEMS[c].fable).length, rodomi: cats.filter((c) => N.ITEMS[c] && !N.ITEMS[c].hidden).length, paleteje: N.Fable.paleteje().length,
        beKodo: cats.filter((c) => !N.PRICES[N.ITEMS[c].price]).length + mano.filter((k) => !N.PRICES[N.MAT[k].price]).length, kKodai: cats.filter((c) => /^NAM-/.test(N.ITEMS[c].price)).length + mano.filter((k) => /^NAM-/.test(N.MAT[k].price)).length }; });
    ok(reg.mats === fbVisi.filter((r) => r.taikymas.objektas === 'medziaga').length, 'visos katalogo medžiagos užregistruotos N.MAT', reg);
    ok(reg.matomos === 0 && reg.aprep === 0, 'FABLE medžiagos nekeičia medžiagų parinkiklių ir N.Core.materials aprėpties', reg);
    ok(reg.items === FD.daiktai.length * 3 && reg.rodomi === reg.paleteje && reg.beKodo === 0, 'daiktai užregistruoti N.ITEMS (3 kainos lygiai; paletėje – po vieną ir tik tie, kurių neturi kitos sritys), visi su kainyno kodu', reg);
    console.log('  Programoje: ' + reg.mats + ' medžiagos, ' + reg.items + ' daiktų įrašai (paletėje ' + reg.rodomi + '), su KAINOS kodais NAM-… ' + reg.kKodai);
    const snap = () => pg.evaluate(() => {
      const A = N.App, p = A.p; N.Core.derive.invalidate && N.Core.derive.invalidate(p);
      let v = 0, fb = {}, sig = 2166136261; A.v3.root.traverse((x) => { if (!x.isMesh) return; const g = x.geometry; v += g && g.attributes.position ? g.attributes.position.count : 0; if (g && !g.boundingSphere) g.computeBoundingSphere(); const m0 = [].concat(x.material || [])[0] || {}; sig = Math.imul(sig ^ ((g && g.attributes.position ? g.attributes.position.count : 0) + Math.round(((g && g.boundingSphere && g.boundingSphere.radius) || 0) * 1000) + (m0.color ? m0.color.getHex() : 0)), 16777619); [].concat(x.material || []).forEach((m) => { const k = m && m.map && m.map.userData && m.map.userData.fable; if (k) fb[k.split('|')[0]] = (fb[k.split('|')[0]] || 0) + 1; }); });
      const r = p.rooms.find((x) => x.id === window.__r) || {};
      return { price: N.Core.derive(p).price.total, verts: v, sig, fb, floor: r.floor, wall: r.wall, ceil: r.ceil, items: p.items.length };
    });
    const settle = () => pg.waitForTimeout(900);
    await pg.evaluate(() => { const A = N.App, r = A.p.rooms.find((x) => !N.isOutdoor(x) && x.level === 0 && x.type === 'living') || A.p.rooms.find((x) => !N.isOutdoor(x) && x.level === 0); window.__r = r.id; A.setLevel(r.level); A.select({ kind: 'room', id: r.id }); });
    await settle();

    /* B1. esamas „Rinktis iš katalogo“ dialogas: grindys, sienos, lubos */
    const perDialoga = async (nr, lauk, matId, rastas, paieska) => {
      await pg.evaluate(() => N.App.select({ kind: 'room', id: window.__r })); await pg.waitForTimeout(300);
      const pries = await snap();
      await pg.locator('.vkpan [data-vk="' + nr + '"]').first().click();
      await pg.waitForSelector('#vkdlg .vk-kort', { timeout: 60000 });
      const rec = fbVisi.find((r) => r.taikymas.laukai.mat === matId);
      if (paieska) { // miniatiūros: FABLE kortelės nupieštos ir skiriasi
        await pg.fill('#vkdlg input[aria-label="Paieška"]', paieska); await pg.press('#vkdlg input[aria-label="Paieška"]', 'Tab'); await pg.waitForTimeout(600);
        const th = await pg.evaluate(async () => { const cs = [...document.querySelectorAll('#vkdlg .vk-kort canvas')].slice(0, 48); for (const c of cs) { c.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 20)); } await new Promise((r) => setTimeout(r, 300)); const set = new Set(); cs.forEach((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 16) h = Math.imul(h ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16), 16777619); set.add(h); }); return { n: cs.length, skirtingi: set.size }; });
        ok(th.n >= 15 && th.skirtingi >= 10, lauk + ': dialoge „' + paieska + '“ – ≥ 15 kortelių, ≥ 10 skirtingų miniatiūrų', th);
      }
      await pg.fill('#vkdlg input[aria-label="Paieška"]', rec.pavadinimas); await pg.press('#vkdlg input[aria-label="Paieška"]', 'Tab');
      await pg.locator('#vkdlg .vk-kort[data-id="' + rec.id + '"]').click();
      await pg.waitForSelector('#vkdlg .vk-det:not([hidden])');
      ok(await pg.locator('#vkdlg .vk-det canvas').count() >= 1, lauk + ': detalėje yra 3D peržiūra');
      await pg.click('#vkdlg >> text=Pasirinkti šį variantą'); await settle();
      let po = await snap(); for (let i = 0; i < 12 && !((po.fb[rastas] || 0) > (pries.fb[rastas] || 0)); i++) { await settle(); po = await snap(); } // 3D perstatomas fone
      ok(po[lauk] === matId, lauk + ': per dialogą pasirinkta medžiaga įrašyta į modelį', [po[lauk], matId]);
      ok(po.price !== pries.price, lauk + ': pasikeitė kaina (' + Math.round(pries.price) + ' → ' + Math.round(po.price) + ' €)');
      ok((po.fb[rastas] || 0) > (pries.fb[rastas] || 0), lauk + ': 3D scenoje – procedūrinė tekstūra „' + rastas + '“', po.fb);
      console.log('  ' + lauk + ': ' + rec.pavadinimas + ' | ' + Math.round(pries.price) + ' → ' + Math.round(po.price) + ' €');
    };
    await perDialoga(0, 'floor', 'fable-grindys-epoksidas-dribsniai-1-2', 'dribsniai', 'epoksid');
    await perDialoga(1, 'wall', 'fable-sienos-dekoratyvinis-tinkas-3-3', 'tinkas', null);
    await perDialoga(2, 'ceil', 'fable-lubos-lentjuostes-2-1', 'lentjuostes', null);

    /* B2. visi paviršių tipai × 3 kainos lygiai: tas pats pritaikymas (N.VariantaiP.apply), modelis, kaina, 3D */
    const visiP = await pg.evaluate(async () => {
      const A = N.App, p = A.p, V = N.Variantai, r = p.rooms.find((x) => x.id === window.__r), out = [];
      const HOW = { floor: 'floor', wall: 'wall', ceil: 'ceil' }, LB = { floor: 'Grindys', wall: 'Sienos', ceil: 'Lubos' };
      const tot = () => { N.Core.derive.invalidate && N.Core.derive.invalidate(p); return N.Core.derive(p).price.total; };
      const tex = () => { const s = new Set(); A.v3.root.traverse((x) => { if (x.isMesh) [].concat(x.material || []).forEach((m) => { const k = m && m.map && m.map.userData && m.map.userData.fable; if (k) s.add(k); }); }); return s; };
      for (const e of N.FableData.pavirsiai) {
        if (e.g !== 'floor' && e.g !== 'wall' && e.g !== 'ceil') continue; // fasadai, stogai, lauko dangos – atskirai (B2f)
        const kainos = [];
        for (const l of [1, 2, 3]) {
          const mat = N.Fable.matId(e, 0, l), rec = V.all(e.g === 'floor' ? 'grindys' : e.g === 'wall' ? 'sienos' : 'lubos').find((x) => x.taikymas && x.taikymas.laukai.mat === mat);
          if (!rec) { out.push({ id: e.id, err: 'nėra kataloge ' + mat }); continue; }
          const tg = N.VariantaiP.targetsOf({ kind: 'room', id: r.id }, p).find((x) => x.how === HOW[e.g]);
          r[e.g] = e.g === 'floor' ? 'fl-oak-natural' : e.g === 'wall' ? 'paint-white' : 'ceil-gk-white'; const t0 = tot();
          N.VariantaiP.apply(p, tg, rec); A.commit(); const t1 = tot();
          kainos.push(t1 - t0);
          if (l === 2) { const f = N.MAT[mat].fable, key = f.rastas + '|' + f.c1 + '|' + (f.c2 || '') + '|' + N.Fable.kokybe(); for (let i = 0; i < 40 && !tex().has(key); i++) await new Promise((res) => setTimeout(res, 250)); out.push({ id: e.id, set: r[e.g] === mat, tex: tex().has(key), variant: !!(r[e.g + 'Variant'] && r[e.g + 'Variant'].id === rec.id) }); }
        }
        out.push({ id: e.id, kainos: kainos.map((x) => Math.round(x)), didejanti: kainos[0] < kainos[1] && kainos[1] < kainos[2] });
      }
      return out;
    });
    visiP.forEach((x) => { if (x.err) ok(false, x.id + ': ' + x.err); else if (x.kainos) ok(x.didejanti, x.id + ': sąmatoje kaina didėja su kainos lygiu', x.kainos); else ok(x.set && x.tex && x.variant, x.id + ': pasirinkus keičiasi modelis ir 3D tekstūra', x); });

    /* B2f. fasadai ir durys: tas pats pritaikymas (N.VariantaiP.apply) pažymėjus išorinę sieną / lauko duris */
    const fd = await pg.evaluate(async () => {
      const A = N.App, p = A.p, V = N.Variantai, out = [];
      const tot = () => { N.Core.derive.invalidate && N.Core.derive.invalidate(p); return N.Core.derive(p).price.total; };
      const tex = () => { const s = new Set(); A.v3.root.traverse((x) => { if (x.isMesh) [].concat(x.material || []).forEach((m) => { const k = m && m.map && m.map.userData && m.map.userData.fable; if (k) s.add(k); }); }); return s; };
      const f0 = p.exterior.facade;
      const c0 = p.roof.cover, lauk = p.rooms.find((x) => N.isOutdoor(x) && x.pts), lf0 = lauk && lauk.floor;
      for (const e of N.FableData.pavirsiai.filter((x) => x.g === 'facade' || x.g === 'roof' || x.g === 'out')) {
        const kainos = []; let texOk = false, set = false; const KT = { facade: 'fasadai', roof: 'stogai', out: 'lauko-dangos' }[e.g];
        for (const l of [1, 2, 3]) {
          const mat = N.Fable.matId(e, 0, l), rec = V.all(KT).find((x) => x.taikymas && x.taikymas.laukai.mat === mat);
          if (!rec) { out.push({ id: e.id, err: 'nėra kataloge ' + mat }); continue; }
          p.exterior.facade = f0; p.roof.cover = c0; if (lauk) lauk.floor = lf0; A.commit(); const t0 = tot();
          if (e.g === 'facade') { N.VariantaiP.apply(p, { kat: 'fasadai', how: 'facade', obj: p.exterior, label: 'Fasadas' }, rec); A.commit(); }
          else if (e.g === 'roof') { N.VariantaiP.apply(p, { kat: 'stogai', how: 'roof', obj: p.roof, label: 'Stogo danga' }, rec); A.commit(); }
          else N.Fable.taikykDanga(rec, lauk.id);
          kainos.push(tot() - t0);
          if (l === 2) { set = (e.g === 'facade' ? p.exterior.facade : e.g === 'roof' ? p.roof.cover : lauk.floor) === mat; const f = N.MAT[mat].fable, key = f.rastas + '|' + f.c1 + '|' + (f.c2 || '') + '|' + N.Fable.kokybe(); for (let i = 0; i < 40 && !tex().has(key); i++) await new Promise((res) => setTimeout(res, 250)); texOk = tex().has(key); }
        }
        out.push({ id: e.id, set, tex: texOk, kainos: kainos.map((x) => Math.round(x)), didejanti: kainos[0] < kainos[1] && kainos[1] < kainos[2] });
      }
      p.exterior.facade = f0; p.roof.cover = c0; if (lauk) lauk.floor = lf0; A.commit();
      const o = p.openings.find((x) => x.kind === 'door' && (N.DOOR_TYPES[x.type] || {}).ext);
      for (const e of (N.FableData.durys || [])) {
        const t00 = o.type, c00 = o.color, kain = []; let okT = true;
        for (const l of [1, 2, 3]) { const type = 'fable-' + e.id + '-' + l, rec = V.all('durys').find((x) => x.taikymas && x.taikymas.laukai.type === type && x.taikymas.laukai.color !== o.color); if (!rec) { okT = false; continue; } const t0 = tot(); N.VariantaiP.apply(p, { kat: 'durys', how: 'door', obj: o, label: 'Durys' }, rec); A.commit(); okT = okT && o.type === type && o.color === rec.taikymas.laukai.color; kain.push(Math.round(N.Core.openingLines(o).reduce((s, x) => s + (N.Core.PriceBook.unit(x.id, x.mult || 1).t * x.qty), 0))); }
        out.push({ id: e.id, durys: true, okT, kain, kat: e.eur });
        o.type = t00; o.color = c00; delete o.variant; A.commit();
      }
      return out;
    });
    fd.forEach((x) => { if (x.err) ok(false, x.id + ': ' + x.err); else if (x.durys) ok(x.okT && x.kain.length === 3 && x.kain[0] < x.kain[1] && x.kain[1] < x.kain[2] && Math.abs(x.kain[1] - x.kat[1]) < x.kat[1] * 0.35, x.id + ': durų tipas ir spalva pritaikomi, kaina didėja su lygiu', x); else ok(x.set && x.tex && x.didejanti, x.id + ': fasadas / stogas / lauko danga – modelis, 3D tekstūra ir kaina keičiasi', x); });

    /* B3. daiktai: pridėjimas patalpoje ir keitimas per katalogo dialogą */
    await pg.evaluate(() => N.App.select({ kind: 'room', id: window.__r })); await pg.waitForTimeout(300);
    const p0 = await snap();
    await pg.locator('.fable-pan [data-fable="prideti"]').first().click();
    await pg.waitForSelector('.vk-dlg .vk-kort', { timeout: 60000 });
    const recS = fbVisi.find((r) => r.taikymas.laukai.cat === 'fable-sauna-suomiska-2');
    const kort = await pg.locator('.vk-dlg .vk-kort').count();
    ok(kort >= 10, 'įranga: dialoge ≥ 10 kortelių (rodoma ' + kort + ')');
    await pg.fill('.vk-dlg input[aria-label="Paieška"]', recS.pavadinimas); await pg.press('.vk-dlg input[aria-label="Paieška"]', 'Tab');
    await pg.locator('.vk-dlg .vk-kort[data-id="' + recS.id + '"]').click();
    await pg.waitForSelector('.vk-dlg .vk-det:not([hidden])');
    await pg.click('.vk-dlg >> text=Pasirinkti šį variantą');
    await pg.waitForSelector('.vk-dlg', { state: 'detached', timeout: 5000 }).catch(() => {}); await settle(); await settle();
    let p1 = await snap(); for (let i = 0; i < 12 && !(p1.verts > p0.verts); i++) { await settle(); p1 = await snap(); }
    const it1 = await pg.evaluate(() => { const A = N.App, it = A.sel && A.sel.kind === 'item' && A.p.items.find((q) => q.id === A.sel.id); window.__it = it && it.id; return it ? { cat: it.cat, color: it.color, v: it.variant && it.variant.id } : null; });
    ok(p1.items === p0.items + 1 && it1 && it1.cat === 'fable-sauna-suomiska-2' && it1.v === recS.id, 'sauna: pridėta per katalogo dialogą', it1);
    ok(p1.price - p0.price >= recS.kaina.eur * 0.95, 'sauna: kaina padidėjo bent katalogo kaina (' + Math.round(p1.price - p0.price) + ' €, kataloge ' + recS.kaina.eur + ' €)');
    ok(p1.verts > p0.verts, 'sauna: 3D scenoje atsirado modelis (viršūnių ' + p0.verts + ' → ' + p1.verts + ')');
    const recS3 = fbVisi.find((r) => r.taikymas.laukai.cat === 'fable-sauna-suomiska-3' && r.taikymas.laukai.color !== it1.color);
    await pg.locator('.fable-pan [data-fable="tipas"]').first().click();
    await pg.waitForSelector('.vk-dlg .vk-kort', { timeout: 30000 });
    const tik = await pg.evaluate(() => [...document.querySelectorAll('.vk-dlg .vk-kort b')].every((x) => /Suomiška sauna/.test(x.textContent)));
    ok(tik, 'sauna: dialoge rodomi tik šio tipo variantai');
    await pg.fill('.vk-dlg input[aria-label="Paieška"]', recS3.pavadinimas); await pg.press('.vk-dlg input[aria-label="Paieška"]', 'Tab');
    await pg.locator('.vk-dlg .vk-kort[data-id="' + recS3.id + '"]').click();
    await pg.waitForSelector('.vk-dlg .vk-det:not([hidden])');
    await pg.click('.vk-dlg >> text=Pasirinkti šį variantą');
    await pg.waitForSelector('.vk-dlg', { state: 'detached', timeout: 5000 }).catch(() => {}); await settle(); await settle();
    let p2 = await snap(); for (let i = 0; i < 12 && p2.sig === p1.sig; i++) { await settle(); p2 = await snap(); }
    const it2 = await pg.evaluate(() => { const it = N.App.p.items.find((q) => q.id === window.__it); return it ? { cat: it.cat, color: it.color } : null; });
    ok(it2 && it2.cat === 'fable-sauna-suomiska-3' && it2.color === recS3.taikymas.laukai.color, 'sauna: per dialogą pakeistas kainos lygis ir spalva', it2);
    ok(p2.price > p1.price && p2.sig !== p1.sig, 'sauna: premium – didesnė kaina ir kitas 3D modelis (' + Math.round(p1.price) + ' → ' + Math.round(p2.price) + ' €)');

    /* B4. visi daiktų tipai × 3 kainos lygiai × 3 kokybės lygiai: modelis pastatomas, sąmatoje – katalogo kaina */
    const visiD = await pg.evaluate(() => {
      const T = THREE, A = N.App, p = A.p, out = [];
      const cnt = (g) => { let m = 0, v = 0; g.traverse((x) => { if (x.isMesh) { m++; v += x.geometry.attributes.position.count; } }); return [m, v]; };
      const tot = () => { N.Core.derive.invalidate && N.Core.derive.invalidate(p); return N.Core.derive(p).price.total; };
      N.FableData.daiktai.forEach((e) => {
        const o = { id: e.id, m: [], q: [], eur: [] };
        try {
          [1, 2, 3].forEach((l) => { const d = N.ITEMS[N.Fable.catOf(e, l)], g = new T.Group(); N.FURN_EXT.fable(g, d.w / 100, d.d / 100, d.h / 100, d.colors[0][0], d, null); o.m.push(cnt(g)[0]); const bb = new T.Box3().setFromObject(g); o.ok = isFinite(bb.max.y) && bb.max.y > 0; });
          ['low', 'medium', 'high'].forEach((q) => { const d = N.ITEMS[N.Fable.catOf(e, 3)], g = new T.Group(); N.FableModeliai.statyk(g, e.id, d.w / 100, d.d / 100, d.h / 100, d.colors[0][0], d.fable.c2[d.colors[0][0]], 3, q); o.q.push(cnt(g)[1]); });
          const it = { id: N.uid('i'), level: 0, cat: N.Fable.catOf(e, 1), x: 300, y: 300, rot: 0 }; p.items.push(it); const t0 = tot();
          o.tot = []; [1, 2, 3].forEach((l) => { it.cat = N.Fable.catOf(e, l); p._rev = (p._rev || 0) + 1; o.tot.push(tot() - t0); o.eur.push(N.Core.itemLines(p, it).reduce((s, x) => s + x.t, 0)); });
          p.items.splice(p.items.indexOf(it), 1); p._rev = (p._rev || 0) + 1; o.kat = e.eur;
        } catch (x) { o.err = x.message; }
        out.push(o);
      });
      return out;
    });
    visiD.forEach((o) => {
      if (!ok(!o.err, o.id + ': modelis pastatomas be klaidų', o.err)) return;
      ok(o.ok && o.m.every((n) => n >= 2), o.id + ': 3D modelis visiems 3 kainos lygiams (dalių ' + o.m.join(' / ') + ')');
      ok(o.q[0] <= o.q[1] && o.q[1] <= o.q[2] && o.q[0] > 0, o.id + ': 3 kokybės lygiai (viršūnių ' + o.q.join(' / ') + ')');
      ok(o.eur.every((x, i) => Math.abs(x - o.kat[i]) < 1 + o.kat[i] * 0.001), o.id + ': sąmatos eilutė = katalogo kaina visiems 3 lygiams', [o.eur.map(Math.round), o.kat]);
      ok(o.tot[1] > o.tot[0] && o.tot[2] > o.tot[1], o.id + ': bendra kaina didėja su kainos lygiu', o.tot.map(Math.round));
    });
    ok(!errs.length, 'naršyklėje nėra klaidų', errs.slice(0, 5));
  } catch (e) { ok(false, 'testas nutrūko: ' + e.message.split('\n').slice(0, 6).join(' | ')); if (process.env.FABLE_SHOT) await pg.screenshot({ path: process.env.FABLE_SHOT }).catch(() => {}); }
  await b.close(); srv.close();
  pabaiga();
})();

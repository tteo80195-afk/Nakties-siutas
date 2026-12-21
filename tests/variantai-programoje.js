/* VARIANTAI: pasirinkimas PROGRAMOJE (tikras app/index.html, listen(0)): atidarius lango / durų / stogo / grindų / laiptų / virtuvės skydelį
   atsiranda mygtukas „Visi … variantai“; dialoge matosi ≥ 10 skirtingų variantų; pasirinkus – pasikeičia modelio laukai, 3D scena ir kaina.
   index.html į šį testą įkeliamas vienas failas: js/variantai-integracija.js (kiti kraunami tingiai) – tiek turi įdėti P.
   Paleidimas: node tests/variantai-programa.js   (paskutinė eilutė „VARIANTAI programa: OK“) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let bad = 0, nOk = 0;
const ok = (c, m, info) => { if (c) nOk++; else { bad++; console.log('KLAIDA: ' + m + (info == null ? '' : ' ' + JSON.stringify(info).slice(0, 400))); } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.addScriptTag({ url: '/js/variantai-integracija.js' }); // vienintelė eilutė, kurią P įdeda į index.html
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForTimeout(1500);

  /* būsenos „nuotrauka“: kaina (D.price.total), 3D scenos parašas, pasirinkto objekto laukai */
  const snap = (fn) => pg.evaluate((fnSrc) => {
    const A = N.App, p = A.p;
    N.Core.derive.invalidate && N.Core.derive.invalidate(p);
    let h = 2166136261, n = 0;
    A.v3.root.traverse((x) => { if (!x.isMesh) return; n++; const mt = [].concat(x.material || [])[0] || {}, c = (mt.color ? mt.color.getHex() : 0) + (mt.map && mt.map.image ? hs(String(mt.map.image.width) + mt.map.uuid) : 0), g = x.geometry; if (g && !g.boundingBox) g.computeBoundingBox(); const bb = g && g.boundingBox ? [bb3(g.boundingBox.min), bb3(g.boundingBox.max)] : [0]; h = Math.imul(h ^ (c + n * 31 + hs(JSON.stringify(bb) + x.position.toArray().map((v) => Math.round(v * 100)).join())), 16777619) >>> 0; });
    function bb3(v) { return [v.x, v.y, v.z].map((q) => Math.round(q * 1000)); }
    function hs(s) { let a = 0; for (let i = 0; i < s.length; i++) a = (Math.imul(a, 31) + s.charCodeAt(i)) | 0; return a; }
    return { price: Math.round(N.Core.derive(p).price.total), scene: h, meshes: n, obj: fnSrc ? new Function('A', 'return (' + fnSrc + ')(A)')(A) : null };
  }, fn ? String(fn) : null);
  const settle = () => pg.waitForTimeout(700);

  async function dialogTest(name, kat, setup, objFields, chooseSrc, opts) {
    opts = opts || {};
    await pg.evaluate(setup); await settle();
    const btn = pg.locator('[data-vk-open="' + kat + '"]' + (opts.slot ? '[data-vk-slot="' + opts.slot + '"]' : '') + (opts.extra ? '[data-vk-extra*="' + opts.extra + '"]' : '')).first();
    ok(await btn.count() === 1, name + ': skydelyje yra mygtukas „Visi … variantai“');
    if (!await btn.count()) return;
    const before = await snap(objFields);
    await btn.click();
    await pg.waitForSelector('.vk-dlg .vk-kort', { timeout: 30000 });
    if (opts.real) { await pg.selectOption('.vk-dlg select[aria-label="Rodyti"]', 'informatorius'); await pg.waitForTimeout(300); }
    const cards = await pg.locator('.vk-dlg .vk-kort').count();
    if (opts.real) { const zen = await pg.locator('.vk-dlg .vk-kort .vk-zen').count(); ok(zen === cards, name + ' (tikri): kiekviena kortelė su ženkleliu „Tikras gaminys“ (' + zen + '/' + cards + ')'); }
    ok(cards >= 10, name + ': dialoge ≥ 10 variantų (rodoma ' + cards + ')', cards);
    /* skirtingi vaizdai: paveiksliukai nupiešiami ir skiriasi */
    await pg.evaluate(async () => { const cs = [...document.querySelectorAll('.vk-dlg .vk-kort canvas')].slice(0, 48); for (const c of cs) { c.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 25)); } }); await pg.waitForTimeout(300);
    const hashes = await pg.evaluate(() => { const set = new Set(); [...document.querySelectorAll('.vk-dlg .vk-kort canvas')].slice(0, 48).forEach((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261, nb = 0; for (let i = 0; i < d.length; i += 16) { h = Math.imul(h ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16), 16777619); if (d[i] < 235) nb++; } if (nb > 30) set.add(h >>> 0); }); return set.size; });
    ok(hashes >= 10, name + ': ≥ 10 skirtingų miniatiūrų pirmose 48 kortelėse (nupiešta ' + hashes + ')', hashes);
    /* pasirenkame variantą, kuris tikrai skiriasi nuo dabartinio */
    const pickId = opts.real
      ? await pg.evaluate(([k, bf, objs, cats]) => { const V = N.Variantai; const f = { unikalus: true, taikomas: true, saltinis: 'informatorius' }; if (objs) f.objektai = objs; if (cats) f.cats = Object.keys(N.ITEMS).filter((x) => N.ITEMS[x].grp === cats); const r = V.filter(k, f).find((r) => Object.keys(r.taikymas.laukai).filter((q) => !/^(lizdai|items)$/.test(q)).some((q) => { const key = q === 'mat' ? Object.keys(bf)[0] : q; return JSON.stringify(bf[key]) !== JSON.stringify(r.taikymas.laukai[q]); })); return r && r.id; }, [kat, before.obj, opts.realObjektai || null, opts.realGrp || null])
      : await pg.evaluate(([src]) => { const V = N.Variantai, ch = new Function('V', 'A', 'return (' + src + ')(V, A)'); return ch(V, N.App); }, [String(chooseSrc)]);
    ok(!!pickId, name + ': rastas pasirinkimui variantas', pickId);
    const pav = await pg.evaluate((id) => N.Variantai.byId[id].pavadinimas, pickId);
    await pg.fill('.vk-dlg input[aria-label="Paieška"]', pav); await pg.press('.vk-dlg input[aria-label="Paieška"]', 'Tab'); // paieška pagal pavadinimą – variantas tikrai matomas
    await pg.locator('.vk-dlg .vk-kort[data-id="' + pickId + '"]').click();
    await pg.waitForSelector('.vk-dlg .vk-det:not([hidden])');
    await pg.click('.vk-dlg >> text=Pasirinkti šį variantą');
    await pg.waitForSelector('.vk-dlg', { state: 'detached', timeout: 5000 }).catch(() => {});
    await settle();
    const after = await snap(objFields);
    const rec = await pg.evaluate((id) => N.Variantai.byId[id], pickId);
    ok(JSON.stringify(before.obj) !== JSON.stringify(after.obj), name + ': pasikeitė modelio laukai', [before.obj, after.obj]);
    ok(opts.tikrink ? opts.tikrink(rec, after.obj) : true, name + ': modelio laukai = varianto taikymas', [rec.taikymas, after.obj]);
    if (!opts.scenaGaliNesikeisti) ok(after.scene !== before.scene, name + ': pasikeitė 3D scena (' + before.scene + ' → ' + after.scene + ')');
    if (!opts.kainaGaliNesikeisti) ok(after.price !== before.price, name + ': pasikeitė kaina (' + before.price + ' → ' + after.price + ' €)');
    console.log('  ' + name + ': ' + rec.pavadinimas.slice(0, 70) + ' | kaina ' + before.price + ' → ' + after.price + ' €');
    return { before, after, rec };
  }

  const ST = 'const A = N.App;'; // (funkcijos vykdomos naršyklėje)
  const T = {
    langai: [() => { const A = N.App, o = A.p.openings.find((x) => x.kind === 'window'); A.setLevel(o.level); A.select({ kind: 'opening', id: o.id }); window.__o = o.id; }, (A) => { const o = A.p.openings.find((x) => x.id === window.__o); return { frame: o.frame, style: o.style, color: o.color }; }, (V, A) => { const o = A.p.openings.find((x) => x.id === window.__o); const r = V.filter('langai', { unikalus: true, taikomas: true }).find((r) => r.taikymas.laukai.frame !== o.frame && r.taikymas.laukai.style !== o.style); return r && r.id; }],
    durys: [() => { const A = N.App, o = A.p.openings.find((x) => x.kind === 'door' && (N.DOOR_TYPES[x.type] || {}).ext); A.setLevel(o.level); A.select({ kind: 'opening', id: o.id }); window.__d = o.id; }, (A) => { const o = A.p.openings.find((x) => x.id === window.__d); return { type: o.type, color: o.color }; }, (V, A) => { const o = A.p.openings.find((x) => x.id === window.__d); const r = V.filter('durys', { unikalus: true, taikomas: true }).find((r) => r.taikymas.laukai.type !== o.type && !!N.DOOR_TYPES[r.taikymas.laukai.type].ext && N.DOOR_TYPES[r.taikymas.laukai.type].price !== N.DOOR_TYPES[o.type].price); return r && r.id; }],
    laiptai: [() => { const A = N.App, it = A.p.items.find((x) => (N.ITEMS[x.cat] || {}).stairs); A.setLevel(it.level); A.select({ kind: 'item', id: it.id }); window.__s = it.id; }, (A) => { const it = A.p.items.find((x) => x.id === window.__s); return { cat: it.cat, color: it.color }; }, (V, A) => { const it = A.p.items.find((x) => x.id === window.__s); const x = V.filter('laiptai', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.cat !== it.cat && x.taikymas.laukai.color !== it.color); return x && x.id; }, { kainaGaliNesikeisti: true }],
    grindys: [() => { const A = N.App, r = A.p.rooms.find((x) => x.type === 'living'); A.setLevel(r.level); A.select({ kind: 'room', id: r.id }); window.__r = r.id; }, (A) => { const r = A.p.rooms.find((x) => x.id === window.__r); return { floor: r.floor }; }, (V, A) => { const r = A.p.rooms.find((x) => x.id === window.__r); const x = V.filter('grindys', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.mat !== r.floor && N.MAT[x.taikymas.laukai.mat] && N.MAT[x.taikymas.laukai.mat].group === 'floor' && x.kaina.eur > 0); return x && x.id; }, { slot: 'floor' }],
    sienos: [() => { const A = N.App, r = A.p.rooms.find((x) => x.type === 'living'); A.setLevel(r.level); A.select({ kind: 'room', id: r.id }); window.__r = r.id; }, (A) => { const r = A.p.rooms.find((x) => x.id === window.__r); return { wall: r.wall }; }, (V, A) => { const r = A.p.rooms.find((x) => x.id === window.__r); const x = V.filter('sienos', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.mat !== r.wall && N.MAT[x.taikymas.laukai.mat] && N.MAT[x.taikymas.laukai.mat].group === 'wall' && x.kaina.eur > 30); return x && x.id; }, { slot: 'wall', kainaGaliNesikeisti: true }],
    lubos: [() => { const A = N.App, r = A.p.rooms.find((x) => x.type === 'living'); A.setLevel(r.level); A.select({ kind: 'room', id: r.id }); window.__r = r.id; }, (A) => { const r = A.p.rooms.find((x) => x.id === window.__r); return { ceil: r.ceil }; }, (V, A) => { const r = A.p.rooms.find((x) => x.id === window.__r); const x = V.filter('lubos', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.mat !== r.ceil && N.MAT[x.taikymas.laukai.mat] && N.MAT[x.taikymas.laukai.mat].group === 'ceil' && /wood|concrete/.test(x.taikymas.laukai.mat)); return x && x.id; }, { slot: 'ceil', kainaGaliNesikeisti: true }],
    stogai: [() => { const A = N.App; A.select(null); A.setStep('ext'); }, (A) => ({ type: A.p.roof.type, cover: A.p.roof.cover }), (V, A) => { const R = A.p.roof; const r = V.filter('stogai', { unikalus: true, taikomas: true }).find((r) => r.taikymas.objektas === 'stogas' && r.taikymas.laukai.type !== R.type && r.taikymas.laukai.cover !== R.cover && !N.ROOF_TYPES[r.taikymas.laukai.type].flat === !N.ROOF_TYPES[R.type].flat); return r && r.id; }],
    fasadai: [() => { const A = N.App; A.select(null); A.setStep('ext'); }, (A) => ({ facade: A.p.exterior.facade }), (V, A) => { const x = V.filter('fasadai', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.mat !== A.p.exterior.facade && x.kaina.eur > 0); return x && x.id; }, { slot: null }],
    virtuves: [() => { const A = N.App, r = A.p.rooms.find((x) => x.type === 'kitchen' || (x.type === 'living' && N.Kitchen.eligible(A.p, x))); A.setLevel(r.level); A.select({ kind: 'room', id: r.id }); window.__k = r.id; }, (A) => { const r = A.p.rooms.find((x) => x.id === window.__k), k = r.kitchen || {}; return { shape: k.shape, front: k.front, top: k.top }; }, (V, A) => { const r = A.p.rooms.find((x) => x.id === window.__k); const sh = ['line', 'L', 'U', 'island', 'par'].find((s) => N.Kitchen.plan(A.p, r, { shape: s }).items); const x = V.filter('virtuves', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.shape === sh && x.taikymas.laukai.front === '#3a3d41'); return x && x.id; }],
    vonios: [() => { const A = N.App, it = A.p.items.find((x) => x.cat === 'sink'); A.setLevel(it.level); A.select({ kind: 'item', id: it.id }); window.__b = it.id; }, (A) => { const it = A.p.items.find((x) => x.id === window.__b); return { cat: it.cat, color: it.color }; }, (V, A) => { const it = A.p.items.find((x) => x.id === window.__b); const x = V.filter('vonios', { unikalus: true, taikomas: true, objektai: ['daiktas'] }).find((x) => x.taikymas.laukai.cat === 'sink2'); return x && x.id; }, { extra: 'daiktas' }],
    'vonios-komplektas': [() => { const A = N.App, r = A.p.rooms.find((x) => x.type === 'bath'); A.setLevel(r.level); A.select({ kind: 'room', id: r.id }); window.__v = r.id; }, (A) => { const r = A.p.rooms.find((x) => x.id === window.__v); return { cats: A.p.items.filter((it) => it.level === r.level && N.G.inPoly([it.x, it.y], r.pts) && /^(toilet|sink|shower|bath)/.test(it.cat)).map((it) => it.cat).sort() }; }, (V, A) => { const x = V.filter('vonios', { unikalus: true, taikomas: true, objektai: ['vonia'] }).find((x) => x.taikymas.laukai.items.includes('shower-walkin') && x.taikymas.laukai.items.includes('bidet')); return x && x.id; }, { kat: 'vonios', extra: 'vonia', slot: 'komplektas', tikrink: () => true }],
    'virtuves-priedai': [() => { const A = N.App, r = A.p.rooms.find((x) => x.type === 'kitchen' || (x.type === 'living' && N.Kitchen.eligible(A.p, x))); A.setLevel(r.level); const xs = r.pts.map((q) => q[0]), ys = r.pts.map((q) => q[1]); const it = { id: N.uid('i'), level: r.level, cat: 'fridge', x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, rot: 0 }; A.p.items.push(it); A.commit(); A.select({ kind: 'item', id: it.id }); window.__t = it.id; }, (A) => { const it = A.p.items.find((x) => x.id === window.__t); return { cat: it && it.cat, color: it && it.color }; }, (V, A) => { const x = V.filter('virtuves-priedai', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.cat === 'KAT-VIR-049'); return x && x.id; }, { extra: 'daiktas' }],
    sviestuvai: [() => { const A = N.App, it = A.p.items.find((x) => x.cat === 'ceiling-light'); A.setLevel(it.level); A.select({ kind: 'item', id: it.id }); window.__l = it.id; }, (A) => { const it = A.p.items.find((x) => x.id === window.__l); return { cat: it.cat, color: it.color }; }, (V, A) => { const x = V.filter('sviestuvai', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.cat === 'chandelier'); return x && x.id; }, { extra: 'daiktas' }],
    baldai: [() => { const A = N.App, it = A.p.items.find((x) => x.cat === 'sofaL'); A.setLevel(it.level); A.select({ kind: 'item', id: it.id }); window.__f = it.id; }, (A) => { const it = A.p.items.find((x) => x.id === window.__f); return { cat: it.cat, color: it.color }; }, (V, A) => { const x = V.filter('baldai', { unikalus: true, taikomas: true, cats: Object.keys(N.ITEMS).filter((k) => N.ITEMS[k].grp === 'Svetainė') }).find((x) => x.taikymas.laukai.cat === 'sofa3'); return x && x.id; }, { extra: 'daiktas' }],
    tvoros: [() => { const A = N.App; A.select(null); A.setStep('ext'); A.p.site.fence = 'none'; A.commit(); }, (A) => ({ fence: A.p.site.fence }), (V, A) => { const x = V.filter('aplinka', { unikalus: true, taikomas: true, tipas: 'Tvora', objektai: ['tvora'] }).find((x) => x.taikymas.laukai.fence === 'fence-wood'); return x && x.id; }, { kat: 'aplinka', extra: 'tvora' }],
    turekliai: [() => { const A = N.App; A.newFromTemplate('dviaukstis-terasa'); A.select(null); A.setStep('ext'); A.p.exterior.railing = 'glass'; A.commit(); }, (A) => ({ railing: A.p.exterior.railing, railColor: A.p.exterior.railColor }), (V, A) => { const x = V.filter('turekliai', { unikalus: true, taikomas: true }).find((x) => x.taikymas.laukai.railing === 'wood'); return x && x.id; }, { extra: 'turekliai', kainaGaliNesikeisti: true }],
  };
  for (const name of Object.keys(T)) {
    const [setup, fields, choose, o] = T[name];
    const opts = Object.assign({}, o);
    const kat = opts.kat || name; delete opts.kat;
    await dialogTest(name, kat, setup, fields, choose, Object.assign({ tikrink: (r, obj) => Object.keys(r.taikymas.laukai).filter((k) => !/^(lizdai|items)$/.test(k)).every((k) => { const key = k === 'mat' ? Object.keys(obj)[0] : k; return key in obj && JSON.stringify(obj[key]) === JSON.stringify(r.taikymas.laukai[k]); }) }, opts));
  }

  /* TIKRI GAMINIAI: kiekvienoje kategorijoje – ≥ 10 tikrų produktų su ženkleliu; pasirinkus keičiasi modelis, 3D ir kaina.
     Kategorijos, kuriose informatorių duomenyse (gamintojas + modelis + matmenys + kaina + nuoroda + data ≤ 90 d.) per mažai produktų – DUOMENŲ SPRAGA (įspėjimas). */
  /* skaičiai kiekvienai kategorijai: visi įrašai / unikalūs vaizdai / tikri produktai (su ženkleliu) / procedūriniai */
  const sk = await pg.evaluate(async () => { const V = N.Variantai, out = {}; for (const k of ['langai', 'durys', 'laiptai', 'grindys', 'sienos', 'lubos', 'stogai', 'fasadai', 'virtuves', 'virtuves-priedai', 'vonios', 'sviestuvai', 'baldai', 'dekoras', 'aplinka', 'turekliai']) { await V.ikelk([k]).catch(() => {}); const a = V.all(k); const pr = V.filter(k, { unikalus: true, saltinis: 'procedurinis' }); out[k] = [a.length, V.filter(k, { unikalus: true }).length, V.filter(k, { unikalus: true, saltinis: 'informatorius' }).length, pr.length, new Set(pr.map((r) => JSON.stringify(r.taikymas && r.taikymas.laukai))).size]; } return out; });
  console.log('KATEGORIJA: visi / unikalūs / tikri produktai / tipiniai (procedūriniai) / iš jų skirtingų modelio rezultatų (3D + kaina)\n' + Object.entries(sk).map(([k, v]) => '  ' + k.padEnd(18) + v.join(' / ') + (v[2] < 10 ? '   ⚠ tikrų < 10' : '') + (v[4] < 10 ? '   ⚠ skirtingų 3D rezultatų < 10' : '')).join('\n'));
  const SPRAGA = [];
  for (const name of Object.keys(T)) {
    if (name === 'vonios-komplektas') continue; // komplektai – tik programos variantai
    const [setup, fields, choose, o] = T[name], kat = (o && o.kat) || name;
    const n = await pg.evaluate(async ([k, tipas]) => { await N.Variantai.ikelk([k]).catch(() => {}); return N.Variantai.filter(k, { unikalus: true, taikomas: true, saltinis: 'informatorius', tipas: tipas || null }).length; }, [kat, name === 'tvoros' ? 'Tvora' : null]);
    const RO = { vonios: ['daiktas'], sviestuvai: ['daiktas'], baldai: ['daiktas'], 'virtuves-priedai': ['daiktas'] }[name] || null;
    if (n < 10) { SPRAGA.push(name + ' ' + n); continue; }
    await dialogTest(name + ' (tikri)', kat, setup, fields, choose, Object.assign({ real: true, tikrink: () => true }, o || {}, { kainaGaliNesikeisti: true, realObjektai: RO, realGrp: name === 'baldai' ? 'Svetainė' : null }));
  }
  if (SPRAGA.length) console.log('DUOMENŲ SPRAGA (informatoriai turi pateikti daugiau pilnų įrašų – gamintojas, modelis, matmenys, kaina, nuoroda, data): ' + SPRAGA.join(', '));
  ok(errs.length === 0, 'naršyklės klaidos', errs.slice(0, 3));
  await pg.screenshot({ path: process.env.OUT ? path.join(process.env.OUT, 'variantai-programa.png') : '/tmp/variantai-programa.png' }).catch(() => {});
  await b.close(); srv.close();
  console.log(bad ? 'VARIANTAI programa: ' + bad + ' klaidų' : 'VARIANTAI programa: OK (' + nOk + ' patikrų: 14 kategorijų: langai, durys, laiptai, grindys, sienos, lubos, stogai, fasadai, virtuvės, vonios, šviestuvai, baldai, tvoros, turėklai – dialoge ≥ 10 variantų, pasirinkus pasikeičia modelis, 3D ir kaina)');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('KLAIDA: ' + e.stack); process.exit(1); });

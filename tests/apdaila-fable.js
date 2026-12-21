// APDAILA (A): FABLE „Viskas namuose“ paviršiai (grindys / sienos / lubos) – N.MAT, paieška, kaina, 3D (PBR ≤ 512 px).
// Paleidimas: node tests/apdaila-fable.js  (paskutinė eilutė „APDAILA FABLE: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const x = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }[x] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 800, height: 520 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1000);
  const src = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'fable-saltinis.json'), 'utf8')).irasai.filter((e) => ['Grindys', 'Sienos', 'Lubos'].includes(e.kategorija));
  const nVar = src.reduce((s, e) => s + e.variantai.length, 0);
  const a = await pg.evaluate(() => { const T = N.APDAILA.fableTypes || [], ms = Object.values(N.MAT).filter((m) => m.tex === 'fable'); return { types: T.length, mats: ms.length, groups: [...new Set(ms.map((m) => m.group))].sort().join(','), noPrice: ms.filter((m) => !(N.Core.PriceBook.unit(m.price, m.mult).t > 0)).length, ft: !!window.FableTekstura }; });
  chk(a.types >= src.length && a.mats >= nVar - 60, `visi FABLE paviršių tipai ir spalvos įkelti kaip N.MAT (šaltinyje ${src.length} tipų, ${nVar} spalvų; programoje ${a.types} / ${a.mats})`, JSON.stringify(a));
  const per = await pg.evaluate(() => (N.APDAILA.fableTypes || []).map((t) => [t.id, t.colors]).filter(([, n]) => n < 10));
  chk(per.length === 0, 'kiekvienas paviršiaus tipas turi ≥ 10 skirtingų variantų', JSON.stringify(per.slice(0, 5)));
  const ids8 = await pg.evaluate(() => ['grindys-epoksidas-3d', 'grindys-parketo-mozaika', 'grindys-meniskas-parketas', 'grindys-masyvo-lentos', 'grindys-klinkerio-plyteles', 'grindys-terasine-termomediena', 'sienos-travertino-tinkas', 'sienos-stiklo-blokeliai', 'sienos-fototapetai'].filter((id) => !(N.APDAILA.fableTypes || []).some((t) => t.katalogas === id)));
  chk(ids8.length === 0, 'papildomi tipai (epoksidas 3D, parketo mozaika, meniškas parketas, masyvo lentos, klinkeris, termomediena, travertinas, stiklo blokeliai)', JSON.stringify(ids8));
  chk(a.groups === 'ceil,floor,wall' && a.noPrice === 0 && a.ft, 'grupės floor / wall / ceil, visos turi kainą, FableTekstura įkelta', JSON.stringify(a));
  const pr = await pg.evaluate((ids) => ids.map((id) => { const m = N.MAT['fb-' + id + '-1'], u = N.Core.PriceBook.unit(m.price, m.mult); return [id, Math.round(u.t * 10) / 10]; }), src.map((e) => e.id));
  const bad = pr.filter(([id, t], i) => Math.abs(t - src[i].kainos.vidutinis) > Math.max(0.6, src[i].kainos.vidutinis * 0.01));
  chk(!bad.length, 'kaina (kainynas × daugiklis) = FABLE „vidutinis“ orientyras ±1 %', JSON.stringify(bad.slice(0, 3)));
  const se = await pg.evaluate(() => { const S = N.Apdaila.search, o = {}; for (const sl of ['floor', 'wall', 'ceil']) { const l = S.list(sl, { limit: 5000 }); o[sl] = l.filter((x) => x.id.startsWith('fb-')).length; } o.q = S.list('floor', { q: 'teraco', limit: 50 }).filter((x) => x.id.startsWith('fb-')).length; o.fac = S.facets('wall').types.length; return o; });
  chk(se.floor > 0 && se.wall > 0 && se.ceil > 0 && se.q >= 1, 'paieška apdailos skydelyje randa FABLE paviršius (grindys / sienos / lubos; „teraco“)', JSON.stringify(se));
  // 3D: kiekvienas tipas pritaikomas kambariui, tekstūros ≤ 512 px, be klaidų
  await pg.evaluate(() => {
    N.App.newFromTemplate('dviaukstis-180'); const p = N.App.p, T = N.APDAILA.fableTypes, rooms = p.rooms.filter((r) => !N.isOutdoor(r) && (r.level || 0) === 0);
    const fl = T.filter((t) => t.group === 'floor'), wl = T.filter((t) => t.group === 'wall'), cl = T.filter((t) => t.group === 'ceil');
    rooms.forEach((r, i) => { r.floor = fl[i % fl.length].id + '-2'; r.wall = wl[i % wl.length].id + '-1'; r.ceil = cl[i % cl.length].id + '-1'; });
    window.__fabIds = rooms.flatMap((r) => [r.floor, r.wall, r.ceil]);
    const dv = document.createElement('div'); dv.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:520px;z-index:99999'; document.body.appendChild(dv);
    window.V = new N.View3D(dv, { onPick() {}, onWalk() {}, onExitWalk() {} }); V.setProject(p); V.rebuild();
  });
  let r3 = null;
  for (let i = 0; i < 40; i++) { await pg.waitForTimeout(1000); r3 = await pg.evaluate(() => { const ids = [...new Set(window.__fabIds)], o = { n: ids.length, ready: 0, big: 0, sizes: [] }; for (const id of ids) { const set = N.pbrSet(N.MAT[id]); if (set && set.map.image && set.map.image.width > 8) { o.ready++; o.sizes.push(set.map.image.width); if (set.map.image.width > 512 || set.normalMap.image.width > 512) o.big++; } } return o; }); if (r3.ready === r3.n) break; }
  chk(r3.n >= 9 && r3.ready === r3.n && r3.big === 0, `FABLE paviršių tekstūros sugeneruotos (≤ 512 px): ${r3.ready} / ${r3.n}`, JSON.stringify({ ready: r3.ready, n: r3.n, max: Math.max(...r3.sizes) }));
  const mt = await pg.evaluate(() => { const o = { metal: null, rough: null, map: 0 }; V.root.traverse((m) => { if (m.isMesh && m.material && m.material.userData && m.material.userData.apFab) { o.map++; if (m.material.metalness > 0.3) o.metal = m.material.metalness; } }); return o; });
  chk(mt.map >= 3, '3D medžiagos su FABLE tekstūromis (PBR) naudojamos grindims / sienoms / luboms', JSON.stringify(mt));
  chk(errs.length === 0, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('APDAILA FABLE: ' + (failN ? 'KLAIDA ' : 'OK ') + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})();

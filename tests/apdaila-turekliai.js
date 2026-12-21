// APDAILA (A): turėklai – tik atvirose kritimo pusėse (parts3d/apdaila-3d3.js, apdaila-3d2.js).
// Tikrinama: laiptai laisvoje vietoje (visi tipai) – aptvaras atvirose pusėse; siauras koridorius (abi pusės prie sienų) – aptvaro nėra,
// tik rankena ant sienos (it.rail.sides: open → viena, both → dvi, none → nieko); rūsio laiptų anga 1 aukšte; vidinė nuovaža – aptvarai plokštės šonuose ir angoje;
// aptvarų aukštis ≤ 1,1 m virš grindų, nieko po grindimis (nekybo / negramzdina); konsolė švari.
// Paleidimas: node tests/apdaila-turekliai.js  (paskutinė eilutė „APDAILA TURĖKLIAI: OK n/n“)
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
  const wait3d = async (fn, arg, n = 40) => { let r; for (let i = 0; i < n; i++) { await pg.waitForTimeout(1000); r = await pg.evaluate(fn, arg); if (r && r.ok) return r; } return r; };
  const open = (tpl, mut) => pg.evaluate(([tpl, mut]) => {
    N.App.newFromTemplate(tpl); const p = N.App.p; N.Apdaila.railStats = {};
    new Function('p', 'N', mut || '')(p, N); p._rev = (p._rev || 0) + 1;
    if (!window.V) { const dv = document.createElement('div'); dv.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:520px;z-index:99999'; document.body.appendChild(dv); window.V = new N.View3D(dv, { onPick() {}, onWalk() {}, onExitWalk() {} }); }
    V.setProject(p); V.rebuild(); return true;
  }, [tpl, mut]);
  const box = `const bx=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]; const X0=3000,Y0=-200;`;

  // 1) laisvoje vietoje: visi tipai – aptvaras atvirose pusėse, sienos rankenų nėra
  await open('dviaukstis-180', box + `p.items=p.items.filter((it)=>!(N.ITEMS[it.cat]||{}).stairs);
    p.rooms.push({id:N.uid('r'),level:0,type:'living',name:'T0',pts:bx(X0,Y0,X0+1900,Y0+500)}); p.rooms.push({id:N.uid('r'),level:1,type:'living',name:'T1',pts:bx(X0,Y0,X0+1900,Y0+500)});
    ['stairs-straight','stairs-l','stairs-u','stairs-spiral'].forEach((c,i)=>p.items.push({id:'t'+i,cat:c,x:X0+250+i*440,y:Y0+250,rot:0,level:0}));`);
  const a = await wait3d(() => { const s = N.Apdaila.railStats || {}; return { ok: ['t0', 't1', 't2', 't3'].every((k) => s[k]), s }; });
  for (const [k, nm] of [['t0', 'tiesūs'], ['t1', 'L'], ['t2', 'U'], ['t3', 'sraigtiniai']]) chk(a.s[k] && a.s[k].open >= 1 && a.s[k].wall === 0, 'laisvi ' + nm + ' laiptai: aptvaras atvirose pusėse, be sienos rankenų', JSON.stringify(a.s[k]));
  const geo = await pg.evaluate(() => {
    const out = {}; let bad = 0, n = 0;
    ['t0', 't1', 't2', 't3'].forEach((id) => {
      const g = V.ctx.pick.get(id); if (!g) return;
      let minY = 9, maxY = -9, cnt = 0;
      V.root.traverse((m) => {
        if (!m.isMesh || !m.material || !(m.material.userData && (m.material.userData.apRail || m.material.userData.apKeep)) || m.userData.disposable) return;
      });
      g.traverse((m) => { if (m.isMesh && m.material && m.material.userData && (m.material.userData.apRail || m.material.userData.apKeep)) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; minY = Math.min(minY, bb.min.y); maxY = Math.max(maxY, bb.max.y); cnt++; } });
      out[id] = { minY: +minY.toFixed(2), maxY: +maxY.toFixed(2), cnt };
    });
    return out;
  });
  // instancijuoti daiktai: tinklelių grupėje gali nebūti – tikriname per V.root
  const geo2 = await pg.evaluate(() => {
    const out = {};
    V.root.traverse((m) => {
      if (m.isInstancedMesh && m.userData.instIds && m.material && m.material.userData && (m.material.userData.apRail || m.material.userData.apKeep)) {
        m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
        m.userData.instIds.forEach((id) => { const o = out[id] || (out[id] = { minY: 9, maxY: -9, cnt: 0 }); o.minY = Math.min(o.minY, bb.min.y); o.maxY = Math.max(o.maxY, bb.max.y); o.cnt++; });
      }
    });
    return out;
  });
  const gg = Object.assign({}, geo, geo2);
  const anyG = Object.keys(gg).some((k) => gg[k] && gg[k].cnt > 0);
  chk(anyG, 'aptvarų tinkleliai su pažymėtomis medžiagomis egzistuoja', JSON.stringify(gg));
  const rise = await pg.evaluate(() => N.levelZ(N.App.p, 1) / 100 - N.levelZ(N.App.p, 0) / 100);
  chk(Object.values(gg).every((o) => !o.cnt || (o.minY >= -0.06 && o.maxY <= rise + 1.12)), 'aptvarai nuo grindų iki ≤ 1,1 m virš viršutinių grindų (neįgramzdinti, nekybo)', JSON.stringify(gg) + ' rise=' + rise);

  // aptvarai – kliūtys figūrai: railSegs API ir wd.segs (P _collide)
  const sg = await pg.evaluate(() => { const p = N.App.p, a = N.Apdaila.railSegs(p, 1), wd = V.wd && V.wd.get(1); return { api: a.length, inWd: wd ? wd.segs.filter((s) => s.rail).length : -1, kinds: [...new Set(a.map((s) => s.kind))].join(',') }; });
  chk(sg.api >= 4 && sg.inWd === sg.api, 'aptvarų atkarpos: N.Apdaila.railSegs ir wd.segs (figūros susidūrimai)', JSON.stringify(sg));

  // 2) siauras koridorius: abi pusės prie sienų
  const corr = (rail) => box + `p.items=p.items.filter((it)=>!(N.ITEMS[it.cat]||{}).stairs);
    p.rooms.push({id:N.uid('r'),level:0,type:'hall',name:'K0',pts:bx(X0,Y0,X0+112,Y0+400)}); p.rooms.push({id:N.uid('r'),level:1,type:'hall',name:'K1',pts:bx(X0,Y0,X0+112,Y0+400)});
    p.items.push({id:'c0',cat:'stairs-straight',x:X0+56,y:Y0+200,rot:0,level:0${rail ? ',rail:{sides:"' + rail + '"}' : ''}});`;
  const stat1 = async (mut) => { await open('dviaukstis-180', mut); return (await wait3d(() => { const s = (N.Apdaila.railStats || {}).c0; return { ok: !!s, s }; })).s; };
  const c1 = await stat1(corr(null)), c2 = await stat1(corr('both')), c3 = await stat1(corr('none'));
  chk(c1 && c1.open === 0 && c1.wall === 1, 'abi pusės prie sienų, režimas „atvirose“: aptvaro nėra, viena rankena ant sienos', JSON.stringify(c1));
  chk(c2 && c2.open === 0 && c2.wall === 2, 'režimas „abiejose“: rankenos ant sienos abiejose pusėse', JSON.stringify(c2));
  chk(c3 && c3.open === 0 && c3.wall === 0, 'režimas „be turėklų“: nieko', JSON.stringify(c3));

  // 3) rūsio laiptų anga 1 aukšte (57273HA: U laiptai L-1 → aptvaras L0)
  await pg.evaluate((f) => { const p = JSON.parse(f); N.App.setProject(p, true); V.setProject(N.App.p); V.rebuild(); }, fs.readFileSync(path.join(__dirname, '..', 'data', 'etalonai-10', '07-57273ha.json'), 'utf8'));
  const e1 = await wait3d(() => { let n0 = 0, nm1 = 0; V.root.traverse((m) => { const u = m.userData || {}; if (u.part === 'guard' && m.children && m.children.length) { if (u.level === 0) n0++; if (u.level === -1) nm1++; } }); return { ok: n0 >= 1, n0, nm1 }; });
  chk(e1 && e1.n0 >= 1, 'rūsio laiptų anga 1 aukšte aptverta (aukštas virš rūsio)', JSON.stringify(e1));

  // 4) vidinė nuovaža: aptvarai plokštės šonuose (L−1) ir angoje (L0)
  await open('seimos-100', `const G=N.G; if(!p.levels.some((l)=>l.idx===-1)) p.levels.push({idx:-1,height:280,slab:30}); N.sortLevels(p);
    const g0=p.rooms.filter((r)=>r.level===0&&!N.isOutdoor(r)), bb=G.bbox(g0.flatMap((r)=>r.pts)); const bx2=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    p.rooms.push({id:N.uid('r'),level:0,type:'garage',name:'Garažas V',pts:bx2(bb.x1,bb.y0,bb.x1+600,bb.y1)}); const cy=Math.round((bb.y0+bb.y1)/2);
    p.rooms.push({id:N.uid('r'),level:-1,type:'garage',name:'Apatinis',pts:bx2(bb.x1-2000,cy-475,bb.x1+600,cy+475)});
    const res=N.Nuovaza.makeInside(p,0,G.centroid(p.rooms.find((r)=>r.name==='Garažas V').pts),300); p.ramps=(p.ramps||[]).concat([res.r]);`);
  const r1 = await wait3d(() => { const o = { n0: 0, nm1: 0, hm1: 0, h0: 0 }; V.root.traverse((m) => { const u = m.userData || {}; if (u.part === 'guard' && m.children && m.children.length) { m.children.forEach((c) => { c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox; if (u.level === 0) { o.n0++; o.h0 = Math.max(o.h0, bb.max.y - bb.min.y); } if (u.level === -1) { o.nm1++; o.hm1 = Math.max(o.hm1, bb.max.y - bb.min.y); } }); } }); o.ok = o.n0 >= 1 && o.nm1 >= 1; return o; });
  chk(r1 && r1.nm1 >= 1 && r1.hm1 > 2.0, 'vidinė nuovaža: aptvarai abiejuose plokštės šonuose (kyla kartu su nuolydžiu)', JSON.stringify(r1));
  chk(r1 && r1.n0 >= 1 && r1.h0 > 0.9 && r1.h0 < 1.15, 'vidinė nuovaža: anga perdangoje aptverta (1 m)', JSON.stringify(r1));

  // 5) sraigtiniai laiptai lauke į stogo terasą: turėklas
  await open('kubas-160', `const bb=N.G.bbox(p.rooms.filter((r)=>r.level===0).flatMap((r)=>r.pts)); p.items.push({id:'rs1',cat:'stairs-spiral-roof',level:0,x:bb.x1+140,y:(bb.y0+bb.y1)/2,rot:0});`);
  const s5 = await wait3d(() => { const s = (N.Apdaila.railStats || {}).rs1; return { ok: !!s, s }; });
  chk(s5 && s5.s && s5.s.open >= 1, 'lauko sraigtiniai laiptai į stogą turi turėklą', JSON.stringify(s5 && s5.s));
  chk(errs.length === 0, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('APDAILA TURĖKLIAI: ' + (failN ? 'KLAIDA ' : 'OK ') + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})();

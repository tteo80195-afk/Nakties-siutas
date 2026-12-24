#!/usr/bin/env node
/* NAUJI NAMAI 37–44: tai, ko tools/aruodas-kopija.js nebando ir į rezultatą neįrašo – parapeto aukštis, fasadas aukštui (per Išorės skydelio valdiklius),
   konsolės ir pravažiavimas (matuojama 3D spinduliu iš apačios), kiekvieno aukšto fasado medžiaga, perdangos apačios medžiaga.
   Ima docs/aruodas/projektai/<id>.json (įrašo kopijavimas); rezultatas – docs/aruodas/matas-37-44/<id>-ypatybes.json, kadras kadrai/<id>-fasadas.jpg.
   Paleidimas: node tests/nauji-namai-ypatybes.js 37-kabantis-kubas[,40-…] */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'docs', 'aruodas'), OUT = path.join(DIR, 'matas-37-44');
const read = (d, id) => JSON.parse(fs.readFileSync(path.join(DIR, d, id + '.json'), 'utf8'));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg;
  const wait = async () => { await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(1200); };
  for (const id of (process.argv[2] || '').split(',').filter(Boolean)) {
    const S = read('namai', id), R = [], add = (kind, status, want, got, via) => R.push({ kind, status, want, got, via });
    await pg.evaluate((q) => N.App.setProject(q), read('projektai', id)); await wait();
    await pg.evaluate(() => { const e = document.getElementById('start'); if (e) e.hidden = true; }); // pradžios ekranas (kopijavimo metu jo jau nebūna)
    await pg.click('[data-step="out"]', { timeout: 8000 }); await pg.waitForTimeout(700);
    const tryDo = async (kind, want, via, f) => { try { add(kind, ...(await f()), via); } catch (e) { add(kind, 'nepavyko', want, e.message.split('\n')[0].slice(0, 160), via); } };
    if (S.roof && S.roof.parapet != null) await tryDo('parapetas', S.roof.parapet, 'Išorė → Stogas → „Parapeto aukštis, cm“', async () => {
      const q = '#f-rparap'; await pg.locator(q).first().fill(String(S.roof.parapet), { timeout: 5000 }); await pg.locator(q).first().press('Enter'); await wait();
      const g = await pg.evaluate(() => N.App.p.roof.parapet); return [g === S.roof.parapet ? 'ok' : 'netikslu', S.roof.parapet, g]; });
    if (S.roof && S.roof.type === 'mansard') await tryDo('mansardos šlaitai', `${S.roof.pitch}° / ${S.roof.upperPitch}°`, 'Išorė → Stogas → „Mansardos šlaitai“ laukai #f-mlow, #f-mup, #f-mh1 = 0 (automatinis lūžis)', async () => {
      for (const [q, v] of [['#f-mlow', S.roof.pitch], ['#f-mup', S.roof.upperPitch], ['#f-mh1', 0]]) { await pg.evaluate((z) => { const e = document.querySelector(z); if (!e) throw new Error('nėra lauko ' + z); for (let k = e.parentElement; k; k = k.parentElement) if (k.tagName === 'DETAILS') k.open = true; e.scrollIntoView({ block: 'center' }); }, q); await pg.locator(q).first().fill(String(v), { timeout: 5000 }); await pg.locator(q).first().press('Enter'); await wait(); }
      const g = await pg.evaluate(() => [document.querySelector('#f-mlow').value, document.querySelector('#f-mup').value].map(Number)); return [g[0] === S.roof.pitch && g[1] === S.roof.upperPitch ? 'ok' : 'netikslu', `${S.roof.pitch}° / ${S.roof.upperPitch}°`, `${g[0]}° / ${g[1]}°`]; });
    const F = S.features.find((f) => f.kind === 'facade-level');
    if (F) await tryDo('fasadas aukštui', `${F.mat} tik ${F.level + 1} a.`, 'Išorė → Fasadas → „Viršutinių aukštų fasadas“', async () => {
      await pg.getByText('Fasadas', { exact: true }).first().click({ timeout: 5000 }); await pg.waitForTimeout(500);
      await pg.evaluate(() => { const d = document.querySelector('#fac-upper'); d.scrollIntoView(); if (!d.open) d.querySelector('summary').click(); }); await pg.waitForTimeout(500);
      const b = pg.locator('#fac-upper [data-upper="fac-wood-thermo"]').first(), n = await b.count(); if (!n) throw new Error('termomedienos mygtuko „Viršutinių aukštų fasadas“ sąraše nėra: ' + (await pg.evaluate(() => [...document.querySelectorAll('#fac-upper [data-upper]')].map((x) => x.dataset.upper).join(',').slice(0, 120))));
      await pg.evaluate(() => { const e = document.querySelector('#fac-upper [data-upper="fac-wood-thermo"]'); for (let q = e.parentElement; q; q = q.parentElement) if (q.tagName === 'DETAILS') q.open = true; e.scrollIntoView({ block: 'center' }); }); await b.click({ timeout: 5000 }); await wait();
      const g = await pg.evaluate(() => N.App.p.levels.map((l) => [l.idx, N.Core.facade.levelMat(N.App.p, l.idx)])), bad = g.filter(([i, m]) => (m === 'fac-wood-thermo') !== (i === F.level));
      return [bad.length ? 'netikslu' : 'ok', `termomediena tik ${F.level + 1} a.`, g.map(([i, m]) => `${i + 1} a. ${m}`).join('; ')]; });
    // geometrija
    const geo = await pg.evaluate((S) => {
      const v = N.App.v3, p = N.App.p, T = THREE, rc = new T.Raycaster(), ms = [], vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }; v.root.updateMatrixWorld(true); v.root.traverse((o) => { if (o.isMesh && vis(o)) ms.push(o); });
      const bb = (rs) => { const q = rs.flatMap((r) => r.pts); return { x0: Math.min(...q.map((a) => a[0])), y0: Math.min(...q.map((a) => a[1])), x1: Math.max(...q.map((a) => a[0])), y1: Math.max(...q.map((a) => a[1])) }; };
      const inn = (l) => bb(p.rooms.filter((r) => (r.level || 0) === l && !N.isOutdoor(r))), sp = bb(S.rooms.filter((r) => r.level === 0 && !r.outdoor)), me = inn(0), dx = me.x0 - sp.x0, dy = me.y0 - sp.y0;
      const up = (x, y) => { const g = N.Terrain ? N.Terrain.ground(p, x, y) / 100 : 0; rc.set(new T.Vector3(x / 100, g + 0.3, y / 100), new T.Vector3(0, 1, 0)); rc.far = 12; const h = rc.intersectObjects(ms, false).find((q) => q.face); if (!h) return null; const u = h.object.userData, m = [].concat(h.object.material)[0]; return { h: Math.round((h.point.y - g) * 100), zona: [u.stage, u.part, u.zone].filter(Boolean).join('/'), med: m.name || (m.userData && (m.userData.id || m.userData.mat)) || '#' + (m.color ? m.color.getHexString() : '?') }; };
      return S.features.filter((f) => f.kind === 'cantilever' || f.kind === 'passage').map((f) => {
        if (f.kind === 'passage') return { f, up: up(f.x + dx, f.y + dy), rooms: p.rooms.filter((r) => (r.level || 0) === 0 && N.G.inPoly([f.x + dx, f.y + dy], r.pts)).length };
        const hi = inn(f.level), lo = f.x == null ? inn(f.level - 1) : bb(p.rooms.filter((r) => (r.level || 0) === f.level - 1 && !N.isOutdoor(r) && bb([r]).x0 < f.x + dx && bb([r]).x1 > f.x + dx)), k = { west: lo.x0 - hi.x0, east: hi.x1 - lo.x1, north: lo.y0 - hi.y0, south: hi.y1 - lo.y1 }[f.side];
        const c = { west: [hi.x0 + k / 2, (hi.y0 + hi.y1) / 2], east: [hi.x1 - k / 2, (hi.y0 + hi.y1) / 2], north: [(lo.x0 + lo.x1) / 2, hi.y0 + k / 2], south: [(lo.x0 + lo.x1) / 2, hi.y1 - k / 2] }[f.side];
        return { f, k: Math.round(k), up: up(...c) }; });
    }, S);
    for (const g of geo) if (g.f.kind === 'passage') add('pravažiavimas', g.rooms === 0 && g.up ? 'ok' : 'netikslu', `6 m, ~${g.f.h} cm, be 1 a. kambario`, `kambarių ${g.rooms}, viršuje ${JSON.stringify(g.up)}`, '3D spindulys'); else add('konsolė ' + g.f.side, Math.abs(g.k - g.f.depth) <= 10 && g.up ? 'ok' : 'netikslu', g.f.depth + ' cm', `${g.k} cm; iš apačios ${JSON.stringify(g.up)}`, 'planas + 3D spindulys');
    const over = await pg.evaluate(() => { const v = N.App.v3, p = N.App.p, T = THREE, rc = new T.Raycaster(), ms = [], vis = (q) => { for (let z = q; z; z = z.parent) if (z.visible === false) return false; return true; }; v.root.updateMatrixWorld(true); v.root.traverse((q) => { if (q.isMesh && vis(q) && q.userData.stage !== 'landscape') ms.push(q); });
      let n = 0, w = 0; for (const r of p.rooms.filter((z) => !N.isOutdoor(z))) { const hi = p.rooms.some((z) => (z.level || 0) > (r.level || 0) && N.G.inPoly(N.G.centroid(r.pts), z.pts)); if (hi) continue; const X = r.pts.map((a) => a[0]), Y = r.pts.map((a) => a[1]); for (let x = Math.min(...X) + 30; x < Math.max(...X); x += 25) for (let y = Math.min(...Y) + 30; y < Math.max(...Y); y += 25) { if (!N.G.inPoly([x, y], r.pts) || p.rooms.some((z) => (z.level || 0) > (r.level || 0) && N.G.inPoly([x, y], z.pts))) continue; rc.set(new T.Vector3(x / 100, 40, y / 100), new T.Vector3(0, -1, 0)); rc.far = 60; const h = rc.intersectObjects(ms, false).find((z) => z.face); n++; if (h && /^shell/.test(h.object.userData.stage || '')) w++; } } return { n, w }; });
    add('sienos virš stogo', over.w ? 'netikslu' : 'ok', '0 taškų', `${over.w} iš ${over.n}`, 'spinduliai iš viršaus kas 25 cm');
    const url = await pg.evaluate(async () => { const v = N.App.v3, o = v.orbit; if (v.setMode) v.setMode('orbit'); if (v.fitView) v.fitView(); o.theta = 0.6; o.phi = 1.42; v._applyOrbit(); await new Promise((z) => setTimeout(z, 1500)); return v.snapshot(1100, 750); }).catch(() => null);
    if (url) fs.writeFileSync(path.join(DIR, 'kadrai', id + '-fasadas.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(OUT, id + '-ypatybes.json'), JSON.stringify(R, null, 1) + '\n'); console.log(id); R.forEach((r) => console.log('  ', r.status, '|', r.kind, '| nori', r.want, '| gauta', r.got));
  }
  await A.close();
})().catch((e) => { console.log('lūžo', e.stack); process.exit(1); });

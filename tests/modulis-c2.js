// Modulis C, 2 etapas (agentas MC): fasado taisyklės N.Core.Rules formatu (R-FAC-COMBO, R-ROOF-SNOW, R-WIN-HST-WALL) su „Pataisyti“,
// lapas „Fasadų zonos“ (fasadai su zonomis, medžiaga, m², kaina), U pagal akcentų zonas, išorės konfigūratorius (stilius → variantai su kainos pokyčiu).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.facade && N.Core.Rules, null, { timeout: 60000 });
  let ok = 0, bad = 0;
  const chk = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ ' + m); } };

  /* 1) taisyklės N.Core.Rules formatu */
  const r1 = await pg.evaluate(() => {
    const F = N.Core.facade, R = N.Core.Rules, out = {};
    out.registered = (N.RULES_DATA.facade || []).map((r) => r.id + ':' + r.level + ':' + r.scope);
    out.otherKept = Object.keys(N.RULES_DATA).filter((k) => k !== 'facade');
    out.listed = R.list('facade').map((r) => r.id);
    // R-FAC-COMBO: akcentas tos pačios spalvos (nesimato) + šviesus cokolis po tamsiu fasadu
    N.App.newFromTemplate('jaukus-80');
    let p = N.App.p;
    Object.assign(p.exterior, { facade: 'fac-plaster-white', accent: 'fac-paint-white', accentOn: 'gables', plinth: '#e5e1d8' }); p._rev++;
    const v1 = R.check('facade', { p }).violations.filter((v) => v.id === 'R-FAC-COMBO');
    p.exterior.facade = 'fac-plaster-anthracite'; p._rev++;
    const v1b = R.check('facade', { p }).violations.filter((v) => v.id === 'R-FAC-COMBO');
    out.combo = v1.map((v) => v.msg).concat(v1b.map((v) => v.msg));
    out.comboN = v1.length + v1b.length;
    v1b.forEach((v) => R.fix(v, { p })); p._rev++;
    out.comboAfter = R.check('facade', { p }).violations.filter((v) => v.id === 'R-FAC-COMBO').length;
    // R-ROOF-SNOW: įėjimas po karnizu → warn; „Pataisyti“ → sniego užtvarai + sąmatos eilutė STD-25
    N.App.newFromTemplate('seimos-100');
    p = N.App.p;
    const s0 = R.check('facade', { p }).violations.filter((v) => v.id === 'R-ROOF-SNOW');
    const e0 = N.estimate(p).lines.filter((l) => l.id === 'STD-25').length;
    s0.slice(0, 1).forEach((v) => R.fix(v, { p }));
    const s1 = R.check('facade', { p }).violations.filter((v) => v.id === 'R-ROOF-SNOW');
    const l25 = N.estimate(p).lines.filter((l) => l.id === 'STD-25');
    out.snow = { before: s0.length, after: s1.length, est0: e0, est1: l25.length, qty: l25[0] && l25[0].qty, b: l25[0] && l25[0].b && l25[0].b.f, exp: F.snowGuards(p).list.filter((x) => x.eave).reduce((s, x) => s + x.len, 0), src: (N.Core.PriceBook.get('STD-25') || {}).src, msg: s0[0] && s0[0].msg };
    // šablonai: kiek R-ROOF-SNOW (šlaitiniai stogai su įėjimu po karnizu) ir ar plokšti stogai be jos
    let flatSnow = 0;
    for (const t of N.TEMPLATES) { N.App.newFromTemplate(t.id); const q = N.App.p; if ((N.ROOF_TYPES[q.roof.type] || {}).flat && R.check('facade', { p: q }).violations.some((v) => v.id === 'R-ROOF-SNOW')) flatSnow++; }
    out.flatSnow = flatSnow;
    // R-WIN-HST-WALL: HST langas per aukštas (sąrama) → block; UI neleidžia pasirinkti; „Pataisyti“ → leidžiama
    N.App.newFromTemplate('seimos-100');
    p = N.App.p;
    const L0 = N.getLevel(p, 0);
    const w = p.openings.find((o) => o.kind === 'window' && o.level === 0 && o.w >= 150) || p.openings.find((o) => o.kind === 'window');
    w.style = 'hst'; w.sill = 0; w.w = 300; w.h = L0.height + L0.slab - 10; p._rev++;
    const h0 = R.check('facade', { p }).violations.filter((v) => v.id === 'R-WIN-HST-WALL');
    out.hst = { n: h0.length, level: h0[0] && h0[0].level, msg: h0[0] && h0[0].msg, allowed: R.allowed('facade', { p }) };
    // UI blokas: stilius HST negalimas langui su per aukšta anga
    const w2 = Object.assign({}, w, { style: 'single' });
    const q2 = N.clone(p); const qo = q2.openings.find((o) => o.id === w.id); qo.style = 'single';
    out.hst.uiBlock = !F.winStyleOk(q2, qo, 'hst').ok;
    out.hst.uiOkNormal = F.winStyleOk(q2, Object.assign(qo, { h: 220 }), 'hst').ok;
    void w2;
    h0.forEach((v) => R.fix(v, { p }));
    const h1 = R.check('facade', { p }).violations.filter((v) => v.id === 'R-WIN-HST-WALL');
    out.hst.after = h1.length; out.hst.w = w.w; out.hst.h = w.h; out.hst.allowedAfter = R.allowed('facade', { p });
    return out;
  });
  chk(r1.registered.length === 3 && r1.registered.every((x) => /:facade$/.test(x)) && r1.listed.length === 3, 'N.RULES_DATA.facade: ' + r1.registered.join(', ') + (r1.otherKept.length ? ' (kitos dalys lieka: ' + r1.otherKept.join(', ') + ')' : ''));
  chk(r1.comboN >= 2 && r1.comboAfter === 0, `R-FAC-COMBO: ${r1.comboN} radiniai („${(r1.combo[0] || '').slice(0, 70)}…“), po „Pataisyti“ – ${r1.comboAfter}`);
  chk(r1.snow.before >= 1 && r1.snow.after === 0 && r1.snow.est0 === 0 && r1.snow.est1 === 1 && Math.abs(r1.snow.qty - r1.snow.exp) < 0.06 && /R-ROOF-SNOW/.test(r1.snow.b || '') && r1.snow.src === 'est', `R-ROOF-SNOW: ${r1.snow.before} įėjimai po karnizu → „Pataisyti“ → 0; sąmatoje STD-25 ${r1.snow.qty} m (src ${r1.snow.src}); plokštiems stogams radinių ${r1.flatSnow}`);
  chk(r1.flatSnow === 0, 'R-ROOF-SNOW netaikoma plokštiems stogams');
  chk(r1.hst.n === 1 && r1.hst.level === 'block' && !r1.hst.allowed && r1.hst.uiBlock && r1.hst.uiOkNormal && r1.hst.after === 0 && r1.hst.allowedAfter, `R-WIN-HST-WALL: block („${r1.hst.msg}“), UI stiliaus neleidžia; „Pataisyti“ → ${r1.hst.w}×${r1.hst.h}, leidžiama`);

  /* 2) lapas „Fasadų zonos“ */
  const r2 = await pg.evaluate(() => {
    const out = [];
    for (const id of ['seimos-100', 'atriumas-170', 'dviaukstis-180', 'kubas-160']) {
      N.App.newFromTemplate(id);
      const p = N.App.p, D = N.Drawings, F = N.Core.facade;
      const listed = D.sheetList(p).some((s) => s.kind === 'fzones');
      const r = D.sheetSVG(p, 'fzones', 0);
      const b = D.kinds.fzones.build(p, 0, 100);
      const T = N.FacadeSheet.table(p), Z = F.zones(p);
      const zs = Z.walls.concat(Z.gables).reduce((s, w) => s + w.net, 0);
      const bySide = T.rows.reduce((s, x) => s + x.bySide.S + x.bySide.E + x.bySide.N + x.bySide.W, 0);
      const est = N.estimate(p).lines.filter((l) => l.stage === 'facade' && (/^Fasadas: |^Cokolis/.test(l.name || '') || l.id === 'FAS-06')).reduce((s, l) => s + l.t, 0);
      const dxf = N.DXF && N.DXF.fromProject ? N.DXF.fromProject(p, { sheets: [{ kind: 'fzones', arg: 0 }] }) : null;
      out.push({ id, listed, svg: r.svg.length, hasTitle: /Fasadų zonos/.test(r.svg), rows: T.rows.length, roles: [...new Set(T.rows.map((x) => x.role))], area: T.area, zs, bySide, cost: T.cost, est, sides: b.info.fzones.sides, polys: b.out.a.filter((e) => e.t === 'pl' && e.f).length, dxf: dxf ? (typeof dxf === 'string' ? dxf : dxf.text || '').length : -1 });
    }
    return out;
  });
  r2.forEach((x) => chk(x.listed && x.hasTitle && Math.abs(x.area - x.zs) < 0.01 && Math.abs(x.bySide - x.area) < 0.01 && Math.abs(x.cost - x.est) <= 0.5 + 0.01 * x.est && x.sides.every((s) => s.faces > 0) && x.polys > 20,
    `lapas „Fasadų zonos“ ${x.id}: ${x.rows} eil. (${x.roles.join(', ')}), ${x.area.toFixed(1)} m² = zonos, pagal fasadus ${x.bySide.toFixed(1)} m², ${Math.round(x.cost)} € (sąmatos apdailos eilutės ${Math.round(x.est)} €), 4 fasadai ${x.sides.map((s) => s.s + ':' + s.faces).join(' ')}, DXF ${x.dxf > 0 ? 'yra' : x.dxf}`));

  /* 3) U pagal akcentų zonas */
  const r3 = await pg.evaluate(() => {
    const F = N.Core.facade;
    N.App.newFromTemplate('jaukus-80');
    const p = N.App.p;
    const e0 = N.Norms.energy(p);
    const U0 = F.uLevel(p, 0, (c) => c === 'FAS-01' ? 1 : 0, 'FAS-01');
    Object.assign(p.exterior, { accent: 'fac-larch-grey', accentOn: 'entrance' }); p._rev++;
    const sh = F.uShares(p, 0);
    const e1 = N.Norms.energy(p);
    // rankinis: Σ dalis × U(kodas) iš norms (uWallOf per insulOf): akcentui – kita šiltinimo rūšis
    const ins = N.insulOf(p, 'FAS-09'), ins0 = N.insulOf(p, 'FAS-01');
    p.exterior.accent = null; p._rev++;
    const e2 = N.Norms.energy(p);
    return { U0, sh, C1: [e0.C1, e1.C1, e2.C1], type: [ins0.type, ins.type], cls: [e0.cls, e1.cls] };
  });
  const accShare = (r3.sh.find((x) => x.code === 'FAS-09') || {}).share || 0;
  chk(r3.U0 === 1 && accShare > 0.05 && accShare < 0.5 && r3.C1[1] !== r3.C1[0] && Math.abs(r3.C1[2] - r3.C1[0]) < 1e-12 && r3.type[0] !== r3.type[1],
    `U pagal zonas: įėjimo siena maumedžiu – ${(accShare * 100).toFixed(1)} % sienų ploto (${r3.type[1]} vietoj ${r3.type[0]}), C1 ${r3.C1[0].toFixed(4)} → ${r3.C1[1].toFixed(4)}, pašalinus akcentą – vėl ${r3.C1[2].toFixed(4)}; klasė ${r3.cls.join(' → ')}`);

  /* 4) išorės konfigūratorius: stilius → variantai, rodomas pokytis = tikras */
  const r4 = await pg.evaluate(async () => {
    const F = N.Core.facade, out = { bad: [], n: 0, groups: [] };
    for (const id of ['seimos-100', 'kubas-160']) {
      N.App.newFromTemplate(id);
      const p0 = N.clone(N.App.p);
      const st = F.styleOptions(N.App.p);
      // pasirenkamas stilius, tada kiekvienas variantas
      const key = st[3].key;
      const p = N.clone(p0); p._rev = 9100;
      F.applyPalette(p, key); p.style = key; p._rev++;
      const base = N.estimate(p).total;
      const V = F.variants(p, { base });
      out.groups.push(id + ': ' + V.map((g) => g.key + ' ' + g.options.length).join(', '));
      for (const g of V) for (const o of g.options) {
        const q = N.clone(p); q._rev = p._rev + 50 + out.n;
        F.applyVariant(q, g.key, o.id);
        const real = N.estimate(q).total - base;
        out.n++;
        if (Math.abs(real - o.delta) > 0.01) out.bad.push(`${id} ${g.key} ${o.id}: rodoma ${o.delta.toFixed(2)}, tikra ${real.toFixed(2)}`);
      }
      if (!(V.length >= 3 && V.every((g) => g.options.length >= 3 && g.options.length <= 4))) out.bad.push(id + ': grupės ' + V.map((g) => g.key + ':' + g.options.length).join(','));
      if (V.some((g) => g.key === 'roof' && g.options.some((o) => !F.coverOk(p, o.id).ok))) out.bad.push(id + ': stogo variantas už nuolydžio ribų');
    }
    // UI: išskleidus konfigūratorių pokyčiai įrašomi į mygtukus, paspaudus – pritaikoma
    N.App.newFromTemplate('seimos-100');
    N.App.setStep('ext'); N.FacadeUI.openCfg = true; N.App.renderPanel();
    await new Promise((r) => setTimeout(r, 2500));
    const spans = [...document.querySelectorAll('[data-fd]')];
    out.ui = { spans: spans.length, filled: spans.filter((e) => /€/.test(e.textContent)).length };
    const btn = document.querySelector('[data-fvar^="plinth|fac-brick-red"]');
    const shown = btn ? btn.querySelector('[data-fd]').textContent : '';
    const before = N.estimate(N.App.p).total;
    if (btn) btn.click();
    await new Promise((r) => setTimeout(r, 400));
    out.ui.applied = N.App.p.exterior.plinthMat;
    out.ui.shown = shown; out.ui.real = N.estimate(N.App.p).total - before;
    N.FacadeUI.openCfg = false;
    return out;
  });
  chk(!r4.bad.length && r4.n >= 20, `konfigūratorius: ${r4.groups.join(' · ')}; ${r4.n} variantų – rodomas pokytis = tikras${r4.bad.length ? ' ✗ ' + r4.bad.slice(0, 3).join('; ') : ''}`);
  const shownV = +String(r4.ui.shown).replace(/[^\d−+-]/g, '').replace('−', '-');
  chk(r4.ui.spans > 15 && r4.ui.filled === r4.ui.spans && r4.ui.applied === 'fac-brick-red' && Math.abs(Math.abs(shownV) - Math.abs(Math.round(r4.ui.real))) <= 1, `UI: ${r4.ui.filled}/${r4.ui.spans} pokyčių įrašyta; „Klinkeris“ rodė ${r4.ui.shown}, pritaikius ${Math.round(r4.ui.real)} €`);

  const e2 = errs.filter((e) => !/deprecated|GPU stall|favicon|404/.test(e));
  chk(!e2.length, 'be JS klaidų' + (e2.length ? ': ' + e2.slice(0, 3).join(' | ') : ''));
  console.log(`MODULIS C2: ${ok} ✓, ${bad} ✗`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

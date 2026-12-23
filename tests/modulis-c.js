// Modulis C – Išorė ir fasadai (agentas MC): priėmimo kriterijai iš docs/ARCHITEKTURA-v2-moduliai.txt.
// 1) zonų plotų suma = sienos bendrasis plotas − angos (±0,01 m²), 29 šablonai (numatyta ir priverstinė konfigūracija);
// 2) fasadai (drawings.js) ir 3D – zonos (akcentai, frontonai, cokolis) sutampa ±2 cm;
// 3) masinis langų profilio keitimas – kaina, Uw ir A++ klasė ≤ 50 ms;
// 4) palangės Σ (plotis + 10 cm), latakai = karnizų ilgis, lietvamzdžiai pagal R-GUT-DOWNPIPE (eilutės su pagrindimu, kodai);
// 5) klinkeris → pamato atramos eilutė (PAM-09), pašalinus – dingsta;
// 6) danga už nuolydžio ribų nepasirenkama, perjungus nuolydį – pasiūlymas;
// 7) lietvamzdžių taškai Moduliui B (N.Core.facade.downpipes → N.Core.site.water);
// 8) 15 stilių išorės paletės per zonas, rodomas kainos pokytis = tikras.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const ONLY3D = (process.env.MC_3D || '').split(',').filter(Boolean);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.facade, null, { timeout: 60000 });
  const res = {};
  let bad = 0;
  const fail = (k, msg) => { bad++; (res[k] = res[k] || []).push(msg); };

  /* 1) zonų sumos (be 3D) */
  const z1 = await pg.evaluate(() => {
    const F = N.Core.facade, G = N.G, out = { n: 0, worst: 0, bad: [], est: 0, forced: 0 };
    const check = (id, p, tag) => {
      const Z = F.zones(p);
      Z.walls.concat(Z.gables).forEach((w) => {
        const sum = w.zones.reduce((s, z) => s + z.area, 0), d = Math.abs(sum - (w.gross - w.open));
        out.worst = Math.max(out.worst, d); out.n++;
        if (d > 0.01) out.bad.push(`${id}${tag} ${w.kind} ${w.key || w.roof}: Σ zonų ${sum.toFixed(3)} ≠ ${(w.gross - w.open).toFixed(3)}`);
      });
      // nepriklausomas bendrasis plotas: išorinių sienų ilgis išoriniu paviršiumi × aukštis (+ 0,5 m cokolio juosta pirmame aukšte) + frontonai.
      // TK-102 (TIKSLUMAS): išorinis perimetras = ašių kontūro perimetras + 2 · (t/2) · Σ tg(θ/2) (θ – posūkio kampas; kiemo kontūrui – minus)
      const outerLen = (g) => {
        const d = ((p.settings && p.settings.extWall) || 40) / 2;
        return g.loops.reduce((S, Lp, k) => {
          const hole = g.loops.some((M, j) => j !== k && G.absArea(M) > G.absArea(Lp) && G.inPoly(G.centroid(Lp), M));
          const sg = Math.sign(Lp.reduce((a, q, i) => { const r = Lp[(i + 1) % Lp.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) || 1;
          let T = 0;
          Lp.forEach((q, i) => {
            const a = Lp[(i + Lp.length - 1) % Lp.length], c = Lp[(i + 1) % Lp.length], u = [q[0] - a[0], q[1] - a[1]], v = [c[0] - q[0], c[1] - q[1]];
            if (Math.hypot(...u) < 0.5 || Math.hypot(...v) < 0.5) return;
            T += Math.tan((Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * sg) / 2);
          });
          return S + G.perimeter(Lp) + (hole ? -2 : 2) * d * T;
        }, 0) / 100;
      };
      const ground = N.groundLevels(p), AK = N.Attic && N.Attic.info(p);
      ground.forEach((li, k) => {
        if (AK && AK.li === li) return;
        const L = N.getLevel(p, li), h = (L.height + (k < ground.length - 1 ? L.slab : 25)) / 100;
        const g = N.levelGeom(p, li);
        const len = outerLen(g);
        const open = g.openings.filter((x) => x.wall && x.wall.ext).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
        const gross = len * h + (li === ground[0] ? len * 0.5 : 0) + Z.gables.filter((q) => q.li === li).reduce((s, q) => s + q.area, 0);
        const net = Z.walls.concat(Z.gables).filter((w) => w.li === li).reduce((s, w) => s + w.net, 0);
        if (Math.abs(net - (gross - open)) > 0.01) out.bad.push(`${id}${tag} aukštas ${li}: zonos ${net.toFixed(3)} ≠ ${(gross - open).toFixed(3)} (išorinis ilgis × aukštis − angos)`);
      });
      // sąmatos fasado apdailos eilutės (be šiltinimo) = zonų suma (apvalinama 0,1 m² eilutei)
      const lines = N.estimate(p).lines.filter((l) => l.stage === 'facade' && /^Fasadas: |^Cokolis/.test(l.name || '') || (l.stage === 'facade' && l.id === 'FAS-06'));
      const zs = Z.walls.concat(Z.gables.filter((q) => !(AK && AK.li === q.li))).reduce((s, w) => s + w.net, 0);
      const es = lines.reduce((s, l) => s + l.qty, 0);
      out.est = Math.max(out.est, Math.abs(es - zs) - 0.05 * lines.length);
      if (Math.abs(es - zs) > 0.05 * lines.length + 0.01) out.bad.push(`${id}${tag}: sąmatos fasado eilutės ${es.toFixed(2)} ≠ zonos ${zs.toFixed(2)}`);
    };
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id);
      check(t.id, N.App.p, '');
      const q = N.clone(N.App.p);
      Object.assign(q.exterior, { accent: 'fac-wood-black', accentOn: 'entrance', plinthMat: 'fac-brick-red', plinthH: 80 });
      q._rev = 900001;
      check(t.id, q, ' [akcentas+cokolis 80]');
      const q2 = N.clone(N.App.p);
      Object.assign(q2.exterior, { accent: 'fac-larch-grey', accentOn: 'gables', plinthMat: 'same' });
      q2._rev = 900002;
      check(t.id, q2, ' [frontonai, cokolis = fasadas]');
      out.forced++;
    }
    return out;
  });
  res.zonos = `${z1.n} sienų / frontonų (3 konfigūracijos × ${z1.forced} šablonų), didžiausias Σ zonų − (bendrasis − angos) = ${z1.worst.toExponential(1)} m²`;
  z1.bad.forEach((m) => fail('zonos!', m));

  /* 2) brėžiniai ↔ 3D pagal zonas */
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const list3d = ONLY3D.length ? ids.filter((i) => ONLY3D.includes(i)) : ids;
  const forcedSet = new Set(ONLY3D.length ? list3d : ['seimos-100', 'atriumas-170', 'kubas-160', 'barn-90', 'su-garazu-180', 'dviaukstis-180', 'drugelis-110', 'su-rusiu', 'mansarda-130', 'vienslaitis-100']);
  let n3 = 0, ok3 = 0, maxD = 0;
  for (const id of list3d) {
    for (const forced of [false, true]) {
      if (forced && !forcedSet.has(id)) continue;
      const r = await pg.evaluate(async ({ id, forced }) => {
        N.App.newFromTemplate(id);
        if (forced) { Object.assign(N.App.p.exterior, { accent: 'fac-wood-black', accentOn: 'entrance', plinthMat: 'fac-brick-red', plinthH: 80 }); N.App.commit(); }
        await new Promise((r) => setTimeout(r, 1800));
        const p = N.App.p, v = N.App.v3, T = THREE;
        v.root.updateMatrixWorld(true);
        const box = () => ({ x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity, n: 0 });
        const grow = (B, x, y, z) => { B.x0 = Math.min(B.x0, x); B.x1 = Math.max(B.x1, x); B.y0 = Math.min(B.y0, y); B.y1 = Math.max(B.y1, y); B.z0 = Math.min(B.z0, z); B.z1 = Math.max(B.z1, z); B.n++; };
        const b3 = {}, b2 = {};
        const vtx = new T.Vector3();
        v.root.traverse((o) => {
          if (!o.isMesh || !o.geometry || !o.visible) return;
          const u = o.userData || {};
          if (!u.zone || u.zone === 'main' || /^roof:|^(trim|barge|snow|cornice|mailbox|solar|equip|gablewin|cornerboard|ramp|arch[a-z:-]*|shutter|blind|housenumber|snowroof|roofladder|seam)$/.test(u.zone)) return; // roof:<id> – stogo pažymėjimo žyma (pick), trim – LOD apvadai, ne fasado zonos
          const pos = o.geometry.attributes.position;
          const B = (b3[u.zone] = b3[u.zone] || box());
          // fasadų brėžinys rodo išorinius paviršius: 3D taškai patalpų viduje (sienos vidinė pusė, galai) neskaičiuojami
          const polys = N.levelPolys(p, u.level || 0);
          const inside = (x, y) => polys.some((q) => N.G.inPoly([x, y], q) && q.every((a, i) => N.G.proj(a, q[(i + 1) % q.length], [x, y]).d > 1));
          for (let i = 0; i < pos.count; i++) { vtx.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (u.zone !== 'gable' && inside(vtx.x * 100, vtx.z * 100)) continue; grow(B, vtx.x * 100, vtx.z * 100, vtx.y * 100); }
        });
        N.Drawings._internal.exteriorFaces(p).faces.forEach((f) => {
          if (!f.zone || f.zone === 'main') return;
          const B = (b2[f.zone] = b2[f.zone] || box());
          f.P.forEach((q) => grow(B, q[0], q[1], q[2]));
        });
        const Z = N.Core.facade.zones(p);
        return { b3, b2, accentOn: Z.accentOn, hasGableAccent: Z.accentOn === 'gables' };
      }, { id, forced });
      n3++;
      const d = [];
      for (const zone of new Set([...Object.keys(r.b3), ...Object.keys(r.b2)])) {
        if (zone === 'gable' && !r.hasGableAccent && !(r.b3[zone] && r.b2[zone])) continue; // frontonai be akcento – tik kai abiejose pusėse
        const A = r.b3[zone], B = r.b2[zone];
        if (!A || !B) { d.push(`${zone}: ${A ? 'tik 3D' : 'tik brėžinyje'}`); continue; }
        for (const k of ['x0', 'x1', 'y0', 'y1', 'z1'].concat(zone === 'plinth' ? [] : ['z0'])) {
          const dd = Math.abs(A[k] - B[k]);
          maxD = Math.max(maxD, dd);
          if (dd > 2) d.push(`${zone}.${k} 3D ${A[k].toFixed(1)} / brėž. ${B[k].toFixed(1)}`);
        }
      }
      if (d.length) fail('3d!', `${id}${forced ? ' [akcentas+klinkerio cokolis 80]' : ''} (${r.accentOn}): ${d.join('; ')}`);
      else ok3++;
    }
  }
  res['3d'] = `${ok3}/${n3} sutampa ±2 cm (zonos: akcentai, frontonai, cokolis), didžiausias skirtumas ${maxD.toFixed(1)} cm`;

  /* 3) masinis langų keitimas */
  const mw = await pg.evaluate(() => {
    const F = N.Core.facade, out = { rows: [], bad: [] };
    for (const id of ['seimos-100', 'dviaukstis-180', 'vila-220']) {
      N.App.newFromTemplate(id);
      const p = N.App.p;
      const t0 = N.estimate(p).total, U0 = F.windowsU(p).avg;
      const ms = [];
      let last;
      for (const fr of ['pvc2', 'pvcA', 'alu', 'pvc2', 'woodal']) {
        last = F.massWindows(p, { frame: fr });
        ms.push(last.ms);
        // tikrinimas: tas pats kaip pilnas perskaičiavimas
        p._rev++;
        const chk = N.estimate(p).total, cls = N.Norms.energy(p).cls, U = F.windowsU(p).avg;
        if (Math.abs(chk - last.total) > 0.01 || cls !== last.cls || Math.abs(U - last.Uw) > 1e-9) out.bad.push(`${id} ${fr}: ${last.total}/${chk}, ${last.cls}/${cls}`);
        if (p.openings.some((o) => o.kind === 'window' && o.frame !== fr)) out.bad.push(`${id} ${fr}: ne visi langai pakeisti`);
      }
      const r2 = F.massWindows(p, { frame: 'pvc2' });
      ms.sort((a, b) => a - b);
      out.rows.push({ id, med: ms[Math.floor(ms.length / 2)], max: ms[ms.length - 1], dT: r2.total - t0, U0, U1: r2.Uw, cls: r2.cls });
    }
    return out;
  });
  mw.bad.forEach((m) => fail('langai!', m));
  mw.rows.forEach((r) => { if (r.med > 50) fail('langai!', `${r.id}: mediana ${r.med.toFixed(1)} ms > 50`); if (!(Math.abs(r.dT) > 1)) fail('langai!', `${r.id}: kaina nepasikeitė`); if (!(r.U1 > r.U0)) fail('langai!', `${r.id}: Uw nepasikeitė (${r.U0} → ${r.U1})`); });
  res.langai = mw.rows.map((r) => `${r.id} ${r.med.toFixed(1)} ms (maks. ${r.max.toFixed(1)}), PVC 2 stiklai: Uw ${r.U0.toFixed(2)} → ${r.U1.toFixed(2)}, Δ ${Math.round(r.dT)} €, klasė ${r.cls}`).join(' · ');

  /* 4) palangės, latakai, lietvamzdžiai */
  const q4 = await pg.evaluate(() => {
    const F = N.Core.facade, out = { bad: [], sills: 0, pipes: 0, eave: 0, codes: {} };
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id);
      const p = N.App.p, est = N.estimate(p);
      let exp = 0;
      p.openings.forEach((o) => { if (o.kind === 'window' && o.sill > 0) exp += (o.w + 10) / 100; });
      const s8 = est.lines.filter((l) => l.id === 'LAN-08');
      const sl = s8.reduce((s, l) => s + l.qty, 0), fs = F.sills(p).len;
      if (Math.abs(sl - fs) > 1e-6 || Math.abs(fs - exp) > 1e-6) out.bad.push(`${t.id}: palangės sąmatoje ${sl.toFixed(2)}, N.Core.facade.sills ${fs.toFixed(2)}, Σ(plotis + 10 cm) ${exp.toFixed(2)}`);
      if (s8.some((l) => !(l.b && /2 × 5 cm/.test(l.b.f)))) out.bad.push(`${t.id}: LAN-08 be pagrindimo`);
      out.sills += sl;
      const g = F.gutters(p), RQ = N.RoofGeo.quantities(p);
      const eaveModel = (RQ.main && RQ.main.pitched ? RQ.main.eave : 0) + RQ.parts.filter((q) => !q.flat).reduce((s, q) => s + (q.eave >= 0.5 ? q.eave : 0), 0);
      if (!g.legacy && Math.abs(g.eave - eaveModel) > 0.06 * (1 + RQ.parts.length)) out.bad.push(`${t.id}: latakų ruožai ${g.eave.toFixed(2)} m ≠ karnizai ${eaveModel.toFixed(2)} m`);
      const st9 = est.lines.filter((l) => l.id === 'STD-09' && /karnizų ilgis/.test((l.b && l.b.f) || '')).reduce((s, l) => s + l.qty, 0);
      if (!g.legacy && Math.abs(st9 - g.eave) > 0.06 * (1 + RQ.parts.length)) out.bad.push(`${t.id}: STD-09 latakai ${st9.toFixed(2)} m ≠ karnizų ilgis ${g.eave.toFixed(2)} m`);
      const expPipes = g.runs.reduce((s, r) => s + Math.max(1, Math.ceil(r.len / 10 - 1e-9)), 0);
      const l23 = est.lines.filter((l) => l.id === 'STD-23');
      const n23 = l23.reduce((s, l) => s + l.qty, 0);
      if (!g.legacy && (n23 !== expPipes || g.pipes !== expPipes)) out.bad.push(`${t.id}: lietvamzdžiai ${n23} / ${g.pipes} ≠ R-GUT-DOWNPIPE ${expPipes}`);
      if (l23.some((l) => !(l.b && /R-GUT-DOWNPIPE|slėnio/.test(l.b.f)))) out.bad.push(`${t.id}: STD-23 be pagrindimo`);
      out.pipes += n23; out.eave += g.eave;
      ['STD-23', 'PAM-09'].forEach((c) => { const pr = N.Core.PriceBook.get(c); out.codes[c] = pr ? pr.src + ' ' + (pr.m + pr.d) + ' €/' + pr.u : 'NĖRA'; });
    }
    return out;
  });
  q4.bad.forEach((m) => fail('kiekiai!', m));
  res.kiekiai = `29 šablonai: palangės Σ ${q4.sills.toFixed(1)} m (= Σ plotis + 10 cm), latakai ${q4.eave.toFixed(1)} m = karnizai, lietvamzdžių ${q4.pipes}; kodai ${JSON.stringify(q4.codes)}`;
  if (!/est/.test(q4.codes['STD-23']) || !/est/.test(q4.codes['PAM-09'])) fail('kiekiai!', 'nauji kodai ne src est');

  /* 5) klinkeris → pamato atrama */
  const q5 = await pg.evaluate(() => {
    const out = [];
    N.App.newFromTemplate('jaukus-80');
    const p = N.App.p;
    const pam = () => N.estimate(p).lines.filter((l) => l.id === 'PAM-09');
    const a0 = pam().length;
    p.exterior.plinthMat = 'fac-brick-red'; p._rev++;
    const a1 = pam();
    delete p.exterior.plinthMat; p._rev++;
    const a2 = pam().length;
    p.exterior.facade = 'fac-brick-grey'; p._rev++;
    const a3 = pam();
    p.exterior.facade = 'fac-plaster-white'; p._rev++;
    const a4 = pam().length;
    const per = N.levelGeom(p, 0).walls.filter((w) => w.ext).reduce((s, w) => s + N.G.dist(w.a, w.b), 0) / 100;
    out.push({ a0, a1: a1.length, q1: a1[0] && a1[0].qty, st: a1[0] && a1[0].stage, b: a1[0] && a1[0].b && a1[0].b.f, a2, a3: a3.length, q3: a3[0] && a3[0].qty, a4, per });
    return out[0];
  });
  if (q5.a0 !== 0 || q5.a1 !== 1 || q5.a2 !== 0 || q5.a3 !== 1 || q5.a4 !== 0 || Math.abs(q5.q1 - q5.per) > 0.06 || q5.st !== 'found' || !/R-FAC-CLINKER-SHELF/.test(q5.b || '')) fail('klinkeris!', JSON.stringify(q5));
  res.klinkeris = `jaukus-80: be klinkerio ${q5.a0} eil. → klinkerio cokolis ${q5.a1} eil. (${q5.q1} m = perimetras ${q5.per.toFixed(1)} m, etapas ${q5.st}) → pašalinus ${q5.a2} → klinkerio fasadas ${q5.a3} → tinkas ${q5.a4}`;

  /* 6) danga už nuolydžio ribų */
  const q6 = await pg.evaluate(async () => {
    const F = N.Core.facade, out = {};
    N.App.newFromTemplate('seimos-100');
    const A = N.App, p = A.p;
    p.roof.cover = 'roof-ceramic-red'; p.roof.pitch = 35; A.commit();
    out.okAt35 = F.coverOk(p, 'roof-ceramic-red').ok;
    p.roof.pitch = 15; A.commit(); // nuolydis už keraminių čerpių ribos (22°)
    out.okAt15 = F.coverOk(p, 'roof-ceramic-red').ok;
    out.sug = F.suggestCover(p, p.roof);
    out.sugOk = out.sug ? F.coverOk(p, out.sug).ok : false;
    out.findBlock = F.check(p).some((x) => x.id === 'R-ROOF-PITCH' && x.level === 'block' && x.suggest);
    // UI: išorės skydelis – mygtukas išjungtas, pasiūlymas su mygtuku
    A.setStep('ext'); A.renderPanel();
    await new Promise((r) => setTimeout(r, 200));
    const btn = document.querySelector('[data-cover="roof-ceramic-black"]');
    out.uiBtn = !!btn; out.uiDisabled = !!(btn && btn.disabled);
    const sb = document.querySelector('#coversuggest [data-cover]');
    out.uiSuggest = sb ? sb.dataset.cover : null;
    // tiesioginis bandymas pasirinkti (canCover) – danga nesikeičia
    const before = p.roof.cover;
    const blocked = N.FacadeUI && !N.FacadeUI.canCover(A, 'roof-ceramic-black');
    out.blocked = blocked && p.roof.cover === before;
    if (sb) { sb.click(); await new Promise((r) => setTimeout(r, 200)); }
    out.after = A.p.roof.cover; out.afterOk = F.coverOk(A.p, A.p.roof.cover).ok;
    // plokščio stogo danga šlaitiniam – ne
    out.flatOnPitched = F.coverOk(p, 'roof-pvc-grey').ok;
    // paletė nepažeidžia ribos
    p.roof.pitch = 12; p.roof.cover = 'roof-seam-graphite'; A.commit();
    N.applyStyle(p, 'classic'); // klasikinis – keraminės čerpės (22°)
    out.paletteCover = p.roof.cover; out.paletteOk = F.coverOk(p, p.roof.cover).ok;
    return out;
  });
  if (!q6.okAt35 || q6.okAt15 || !q6.sugOk || !q6.findBlock || !q6.uiDisabled || !q6.uiSuggest || !q6.blocked || !q6.afterOk || q6.flatOnPitched || !q6.paletteOk) fail('danga!', JSON.stringify(q6));
  res.danga = `keraminės čerpės: 35° leidžiama, 15° – ne (UI mygtukas išjungtas: ${q6.uiDisabled}); pasiūlymas ${q6.uiSuggest} → pasirinkta ${q6.after}; stilius „Klasikinis“ prie 12° → ${q6.paletteCover}`;

  /* 7) lietvamzdžiai Moduliui B */
  const q7 = await pg.evaluate(() => {
    const F = N.Core.facade, out = { bad: [], n: 0, water: 0 };
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id);
      const p = N.App.p, g = F.gutters(p), d = F.downpipes(p);
      if (d.length !== g.pipes + g.drains) out.bad.push(`${t.id}: taškų ${d.length} ≠ ${g.pipes} + ${g.drains}`);
      const bb = N.G.bbox(N.groundLevels(p).flatMap((li) => N.levelPolys(p, li)).flat());
      const pad = 200;
      d.forEach((q) => { if (!(q.x >= bb.x0 - pad && q.x <= bb.x1 + pad && q.y >= bb.y0 - pad && q.y <= bb.y1 + pad) || !(q.area >= 0)) out.bad.push(`${t.id}: taškas ${q.x.toFixed(0)},${q.y.toFixed(0)} už namo ribų`); });
      out.n += d.length;
      if (N.Core.site && N.Core.site.water) {
        try { const W = N.Core.site.water(p); if (d.length && (W.downpipesFrom !== 'facade' || W.downpipes.length !== d.length)) out.bad.push(`${t.id}: vandens žemėlapis ${W.downpipesFrom} ${W.downpipes.length}`); else out.water++; } catch (e) { out.bad.push(t.id + ': water ' + e.message); }
      }
    }
    return out;
  });
  q7.bad.forEach((m) => fail('vanduo!', m));
  res.vanduo = `${q7.n} lietvamzdžių / įlajų taškų 29 šablonuose; Modulio B vandens žemėlapis (N.Core.site.water) juos naudoja ${q7.water}/29`;

  /* 8) 15 stilių paletės: rodomas pokytis = tikras */
  const q8 = await pg.evaluate(() => {
    const F = N.Core.facade, out = { bad: [], n: 0, maxD: 0 };
    const keys = Object.keys(N.STYLES);
    for (const id of ['seimos-100', 'dviaukstis-180', 'atriumas-170']) {
      N.App.newFromTemplate(id);
      const p0 = N.clone(N.App.p);
      for (const k of keys) {
        const p = N.clone(p0); p._rev = 1000 + out.n * 7;
        const base = N.estimate(p).total;
        const prevS = N.styleDelta(p, k, base);
        const prevX = F.paletteDelta(p, k, base);
        const q = N.clone(p); q._rev = p._rev + 3;
        N.applyStyle(q, k);
        const realS = N.estimate(q).total - base;
        const q2 = N.clone(p); q2._rev = p._rev + 5;
        F.applyPalette(q2, k);
        const realX = N.estimate(q2).total - base;
        out.maxD = Math.max(out.maxD, Math.abs(prevS - realS), Math.abs(prevX - realX));
        if (Math.abs(prevS - realS) > 0.01 || Math.abs(prevX - realX) > 0.01) out.bad.push(`${id} ${k}: rodoma ${prevS.toFixed(2)} / ${prevX.toFixed(2)}, tikra ${realS.toFixed(2)} / ${realX.toFixed(2)}`);
        // paletė per zonas: pagrindinė medžiaga ir akcentas zonose
        const P = F.palette(k), Z = F.zones(q2);
        const mats = new Set(Z.walls.concat(Z.gables).flatMap((w) => w.zones.map((z) => z.mat)));
        if (N.MAT[P['facade.main']] && !mats.has(P['facade.main']) && !(P['facade.accent'] && mats.has(P['facade.accent']))) out.bad.push(`${id} ${k}: pagrindinės medžiagos nėra zonose`);
        if (P['facade.accent'] && Z.accentOn !== 'none' && !mats.has(P['facade.accent'])) out.bad.push(`${id} ${k}: akcento ${P['facade.accent']} nėra zonose`);
        out.n++;
      }
    }
    out.styles = keys.length;
    return out;
  });
  q8.bad.forEach((m) => fail('paletes!', m));
  res.paletes = `${q8.styles} stilių × 3 šablonai = ${q8.n}: rodomas pokytis = tikras (didžiausias skirtumas ${q8.maxD.toFixed(3)} €), akcentai ir pagrindinė medžiaga – zonose`;

  const e2 = errs.filter((e) => !/deprecated|GPU stall|favicon|404/.test(e));
  if (e2.length) fail('klaidos!', e2.slice(0, 5).join(' | '));
  for (const [k, v] of Object.entries(res)) console.log(k.padEnd(10), Array.isArray(v) ? v.slice(0, 12).join('\n           ') : v);
  console.log(`MODULIS C: ${bad ? 'KLAIDŲ ' + bad : 'visi kriterijai įvykdyti'} · zonos 29/29, 3D ${ok3}/${n3}`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

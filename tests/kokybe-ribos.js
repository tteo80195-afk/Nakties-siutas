/* KOKYBĖ 3: joks keitimas neperkelia sienos už sklypo (kritika K1, K2, P1, P3).
   (A) Skydelio laukai: pažymėtam kambariui „Plotis, m“ / „Ilgis, m“ = 45, 60, 200; „Kairysis kraštas X“ / „Viršutinis Y“ = −50, 150 m.
       Po kiekvieno – visi kambariai sklype (p.site). Jei keitimas atmestas ar apribotas – ekrane turi būti paaiškinimas (P3).
   (B) Tempimas pele plane: dukart spustelėjus kambarį, tempiama 60 m už sklypo; taip pat kampo viršūnė.
   (C) „Greitas namas“ (N.TplPlus.wizard): formos × aukštai × rūsiai × miegamieji × plotas – namas sklype, be normų
       klaidų ir įspėjimų (P1), o jei plotas skiriasi > 15 % nuo prašyto – pateiktas paaiškinimas (r.note).
   (D) Sklypo rodikliai (K2): išstūmus vieną šoną už ribos neigiamas tik tos pusės atstumas (N.Norms.siteReg).
   Greitai: 4 šablonai, 30 vedlio derinių (~1,5 min). Visi: KOKYBE_VISI=1 (12 šablonų, visi vedlio deriniai). */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-ribos');
const TPLS = L.GREITAI ? ['jaukus-80', 'dviaukstis-180'] : L.VISI ? ['jaukus-80', 'seimos-100', 'dviaukstis-180', 'su-rusiu', 'miesto-3', 'l-150', 'vila-220', 'kubas-160', 'cabin-40', 'atriumas-170', 'mini-barn-60', 'dvibutis'] : ['jaukus-80', 'dviaukstis-180', 'su-rusiu', 'cabin-40'];

const OUTSIDE = () => {
  const p = N.App.p, s = p.site || {}, t = 2, o = [];
  if (!s.w) return ['nėra sklypo'];
  const inS = (q) => q[0] >= s.x - t && q[0] <= s.x + s.w + t && q[1] >= s.y - t && q[1] <= s.y + s.d + t;
  p.rooms.forEach((r) => { if (r.pts.some((q) => !inS(q))) o.push(`„${r.name || r.type}“ (${r.level})`); });
  return o;
};
const MSG = () => [...document.querySelectorAll('.toast, #toast, [role="alert"], [role="status"], .note.warn, .fieldmsg, .err, [data-msg]')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => e.textContent.trim().slice(0, 120));

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const pg = A.pg;
  const errs0 = A.log.err.length;
  // (A) laukai
  const fieldBad = [], silent = [];
  for (const id of TPLS) {
    await L.openTpl(pg, id);
    const rooms = await pg.evaluate(() => { const p = N.App.p; const rs = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length === 4 && r.level >= 0); rs.sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts)); const hall = rs.find((r) => /hall|corr|entry/.test(r.type)); return [...new Set([hall, rs[0]].filter(Boolean).map((r) => r.id))]; });
    for (const rid of rooms) {
      for (const [fid, val] of [['f-rw', '45'], ['f-rw', '60'], ['f-rh', '200'], ['ui-x', '-50'], ['ui-y', '150']]) {
        await pg.evaluate(() => N.App.undo && N.App.hist && N.App.hist.u.length && 0); // be atšaukimų – keitimai kaupiasi kaip žmogaus
        const r = await pg.evaluate(async ({ rid, fid, val }) => {
          N.App.select({ kind: 'room', id: rid }); if (N.App.renderPanel) N.App.renderPanel();
          const el = document.getElementById(fid);
          if (!el || !el.offsetParent) return { skip: 'nėra lauko ' + fid };
          const before = JSON.stringify(N.App.p.rooms.find((r) => r.id === rid).pts);
          el.focus(); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur();
          await new Promise((r) => setTimeout(r, 350));
          const rm = N.App.p.rooms.find((r) => r.id === rid);
          const after = rm ? JSON.stringify(rm.pts) : '';
          const el2 = document.getElementById(fid);
          return { changed: before !== after, shown: el2 ? el2.value : '', name: rm ? rm.name || rm.type : '?' };
        }, { rid, fid, val });
        if (r.skip) continue;
        const out = await pg.evaluate(OUTSIDE);
        const msg = await pg.evaluate(MSG);
        if (out.length) fieldBad.push(`${id} „${r.name}“ ${fid}=${val}: už sklypo ${out.slice(0, 2).join(', ')}`);
        const want = String(val).replace('.', ',');
        if (!out.length && r.shown.replace('.', ',') !== want && !msg.length) silent.push(`${id} „${r.name}“ ${fid}=${val} → laukas „${r.shown}“, paaiškinimo nėra`);
      }
    }
  }
  R.chk(!fieldBad.length, `(A) skydelio laukai neišveda kambario už sklypo (${TPLS.length} šablonai)`, 'P', fieldBad.slice(0, 4).join(' | '));
  R.chk(!silent.length, `(A) atmestas ar apribotas laukas – su paaiškinimu ekrane (P3)`, 'P', silent.slice(0, 4).join(' | '));

  // (B) tempimas pele
  const dragBad = [];
  for (const id of TPLS.slice(0, L.VISI ? 6 : 2)) {
    await L.openTpl(pg, id);
    await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && N.Shell.swapped()) N.Shell.setSwap(false); });
    const tg = await pg.evaluate(() => {
      const p = N.App.p, r = p.rooms.filter((x) => x.level === N.App.level && !N.isOutdoor(x) && x.pts.length >= 3).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0];
      const svg = document.getElementById('svg'); if (!svg || !svg.getScreenCTM()) return null;
      const g = svg.querySelector('g') || svg, m = g.getScreenCTM(), pt = svg.createSVGPoint();
      const scr = (q) => { pt.x = q[0]; pt.y = q[1]; const s = pt.matrixTransform(m); return [s.x, s.y]; };
      const c = N.G.centroid(r.pts), bb = svg.getBoundingClientRect();
      return { id: r.id, c: scr(c), v: scr(r.pts[0]), box: [bb.left, bb.top, bb.right, bb.bottom], m: m.a };
    });
    if (!tg) { R.chk(false, `(B) ${id}: planas nematomas`, 'P'); continue; }
    for (const what of ['kambarys', 'viršūnė']) {
      const from = what === 'kambarys' ? tg.c : tg.v;
      const far = [tg.box[2] + 400, tg.box[3] + 300]; // už plano lango
      await pg.mouse.dblclick(tg.c[0], tg.c[1]); await pg.waitForTimeout(250);
      await pg.mouse.move(from[0], from[1]); await pg.mouse.down();
      for (let i = 1; i <= 12; i++) await pg.mouse.move(from[0] + ((far[0] - from[0]) * i) / 12, from[1] + ((far[1] - from[1]) * i) / 12);
      await pg.mouse.up(); await pg.waitForTimeout(300);
      const out = await pg.evaluate(OUTSIDE);
      if (out.length) dragBad.push(`${id} ${what}: ${out.slice(0, 2).join(', ')}`);
      await pg.evaluate(() => N.App.undo && N.App.undo());
    }
  }
  R.chk(!dragBad.length, '(B) tempiant pele kambarys ir viršūnė neišeina už sklypo', 'P', dragBad.join(' | '));

  // (D) sklypo rodikliai: išstumiamas tik rytinis šonas
  await L.openTpl(pg, 'jaukus-80');
  const sd = await pg.evaluate(() => {
    const p = N.App.p, s = p.site;
    const read = () => { p._rev = (p._rev || 0) + 1; if (N.invalidate) N.invalidate(); const r = N.Norms.siteReg(p); return r && r.edges ? r.edges.map((e) => ({ dir: e.dir, d: e.d })) : null; };
    const before = read();
    const xs = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).map((r) => Math.max(...r.pts.map((q) => q[0])));
    const maxX = Math.max(...xs), r = p.rooms.find((r) => r.level === 0 && !N.isOutdoor(r) && Math.max(...r.pts.map((q) => q[0])) === maxX);
    const dx = s.x + s.w - maxX + 300; // 3 m už rytinės ribos
    r.pts.forEach((q) => { if (q[0] > maxX - 1) q[0] += dx; });
    return { before, after: read() };
  });
  if (!sd.after) R.chk(false, '(D) N.Norms.siteReg(p).edges nerasta', 'P');
  else {
    const neg = sd.after.filter((e) => e.d != null && e.d < 0);
    R.chk(neg.length === 1 && neg[0].dir === 'E', `(D) išstūmus rytinį šoną neigiamas tik rytų atstumas (K2; neigiami: ${neg.map((e) => e.dir + ' ' + e.d).join(', ') || 'nė vieno'})`, 'P', { pries: sd.before, po: sd.after });
  }
  await pg.evaluate(() => N.App.undo && N.App.undo());

  // (C) Greitas namas
  const FORMS = ['rect', 'row', 'L', 'T', 'U', 'atrium'], FL = ['1', '1.5', '2', '3'];
  const combos = [];
  for (const form of FORMS) for (const fl of FL) for (const bas of [0, 1, 2]) for (const bed of [1, 3, 6]) for (const area of [40, 90, 180, 400]) combos.push({ form, fl, bas, bed, area });
  let st = 7; const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return st / 2147483648; };
  const list = L.VISI ? combos : Array.from({ length: L.GREITAI ? 16 : 30 }, () => combos[Math.floor(rnd() * combos.length)]);
  const wz = await pg.evaluate((list) => {
    const out = { site: [], norms: [], note: [], crash: [], codes: {} };
    for (const o of list) {
      const tag = `${o.form}/${o.fl}a/${o.bas}r/${o.bed}m/${o.area}m²`;
      let r;
      try { r = N.TplPlus.wizard(o); } catch (e) { out.crash.push(tag + ': ' + e.message); continue; }
      const p = r.p, s = p.site;
      if (s && s.w) { const bad = p.rooms.filter((x) => x.pts.some((q) => q[0] < s.x - 2 || q[0] > s.x + s.w + 2 || q[1] < s.y - 2 || q[1] > s.y + s.d + 2)); if (bad.length) out.site.push(tag); }
      let ns = []; try { ns = (N.Norms.check(p) || []).filter((n) => n.severity === 'klaida' || n.severity === 'įspėjimas'); } catch (e) { ns = [{ code: 'EXC ' + e.message }]; }
      if (ns.length) { out.norms.push(tag + ' ' + ns.length); ns.forEach((n) => { out.codes[n.code] = (out.codes[n.code] || 0) + 1; }); }
      const got = r.meta && r.meta.area;
      if (!o.bas && got && Math.abs(got - o.area) / o.area > 0.15 && !r.note) out.note.push(`${tag} → ${Math.round(got)} m² be paaiškinimo`);
    }
    return out;
  }, list);
  R.chk(!wz.crash.length, `(C) Greitas namas: ${list.length} derinių be lūžimų`, 'P', wz.crash.slice(0, 3).join(' | '));
  R.chk(!wz.site.length, `(C) Greitas namas: namas sklype (pažeista ${wz.site.length}/${list.length})`, 'P', wz.site.slice(0, 5).join(', '));
  R.chk(!wz.norms.length, `(C) Greitas namas: be normų klaidų ir įspėjimų (pažeista ${wz.norms.length}/${list.length})`, 'P', Object.entries(wz.codes).map(([k, v]) => k + '×' + v).join(', ') + ' | ' + wz.norms.slice(0, 4).join(', '));
  R.chk(!wz.note.length, `(C) Greitas namas: plotas pakeistas > 15 % – su paaiškinimu (pažeista ${wz.note.length})`, 'P', wz.note.slice(0, 4).join(', '));
  R.chk(A.log.err.length === errs0, `0 konsolės klaidų keičiant (yra ${A.log.err.length - errs0})`, 'P', A.log.err.slice(errs0, errs0 + 3).join(' | '));
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-RIBOS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

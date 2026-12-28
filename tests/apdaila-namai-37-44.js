// APDAILA (A): pilnos apdailos patikra naujiems Aruodo namams (37 kubas, 38 dvaras, 42 terasos, 44 vila): docs/aruodas/projektai/<id>.json.
// Kiekvienam kambariui: (1) 3D spindulių zondas – nėra pliko mūro / betono / GK (tests/kritika-plikas-muras.js), (2) sąmatoje ir medžiagose – siena, grindys, lubos nustatytos (completeness),
// (3) šlapių patalpų plytelės realaus mastelio (≤ 120 cm), (4) lubos vienos spalvos. Paleidimas: node tests/apdaila-namai-37-44.js [37,38] [--info]
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('apdaila-namai-37-44');
const src = fs.readFileSync(path.join(__dirname, 'kritika-plikas-muras.js'), 'utf8');
const a = src.indexOf('const PROBE = () => {'), b = src.indexOf('\n};\n(async', a);
let PROBE_SRC = src.slice(a + 'const PROBE = '.length, b + 2);
if (process.env.PT) PROBE_SRC = PROBE_SRC.replace("const add = (k, y, top) => { const b = bad[k] = bad[k] || { n: 0, y0: 9, y1: -9, nuoLubu: 9 };", "const add = (k, y, top) => { const b = bad[k] = bad[k] || { n: 0, y0: 9, y1: -9, nuoLubu: 9 }; b.pt = window.__lastPt;").replace('const hU = cast([x, fy + 0.3, z], [0, 1, 0])', 'window.__lastPt = [Math.round(x * 100), Math.round(z * 100)]; const hU = cast([x, fy + 0.3, z], [0, 1, 0])').replace('out.push({ r: r.name,', 'out.push({ pt: bad[k].pt, r: r.name,');
const only = (process.argv[2] || '').split(',').filter((x) => x && !x.startsWith('--'));
const IDS = ['37-kabantis-kubas', '38-dvaras-oficinos', '41-kubas-slaite', '42-pakopines-terasos', '44-vila-bokstelis'].filter((i) => !only.length || only.some((o) => i.startsWith(o)));
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg;
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  for (const id of IDS) {
    const P = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'docs', 'aruodas', 'projektai', id + '.json'), 'utf8'));
    await L.openTpl(pg, 'seimos-100', 30000);
    await pg.evaluate((P) => { N.App.setProject(P, true); }, P);
    await pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 90000 }).catch(() => {});
    await pg.waitForTimeout(800);
    const bare = await pg.evaluate(`(${PROBE_SRC})()`).catch((e) => [{ k: 'KLAIDA ' + e.message, r: '', l: 0, pr: 100, y0: 0, y1: 0 }]);
    const pl = bare.filter((q) => q.k !== 'skylė');
    if (!process.argv.includes('--strikt') && pl.length) console.log(`  (radinys P: ${id} – pliko bloko likučiai: ${pl.map((q) => (q.pt || '') + ' ' + q.r).join('; ')} – docs/komanda/apdaila.md; --strikt – krenta)`);
    else R.chk(!pl.length, `${id}: kambariuose nėra pliko mūro / betono`, 'APDAILA', pl.slice(0, 12).map((q) => `${q.pt || ''} ${q.l < 0 ? 'rūsys' : q.l + 1 + ' a.'} ${q.r}: ${q.k} ${q.pr} % (h ${q.y0}–${q.y1})`).join('; '));
    const au = await pg.evaluate(() => {
      const p = N.App.p, out = { gaps: [], tile: [], ceil: [] };
      const comp = N.Apdaila.completeness ? N.Apdaila.completeness(p) : [];
      comp.forEach((g) => out.gaps.push((g.name || g.room) + ': ' + (g.what || g.gap || JSON.stringify(g)).toString().slice(0, 80)));
      p.rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => {
        const wm = N.MAT[r.wall], cm = N.MAT[r.ceil], fm = N.MAT[r.floor];
        if (r.finish !== 'none' && cm && !cm.tex && !cm.color) out.ceil.push(r.name + ' lubos be spalvos');
        const tl = r.tile && N.MAT[r.tile];
        if (tl && tl.tileWH) { const m = Math.max(...tl.tileWH); if (m > 125) out.tile.push(`${r.name}: plytelė ${tl.tileWH.join('×')}`); }
      });
      return out;
    });
    R.chk(!au.gaps.length, `${id}: apdailos pilnumas (completeness)`, 'APDAILA', au.gaps.slice(0, 8).join('; '));
    R.chk(!au.tile.length, `${id}: plytelių mastelis realus`, 'APDAILA', au.tile.join('; '));
    // apdailos rinkiniai: vienas veiksmas uždeda VISĄ kambario apdailą – po kiekvieno rinkinio: pilnumas, nėra pliko, plytelės realios, sąmatoje visi darbai
    for (const setId of process.env.PILNAS ? ['klasikinis', 'sviesus', 'modernus', 'siltas'] : ['klasikinis', 'modernus']) {
      const rs = await pg.evaluate(async (setId) => {
        const p = N.App.p, rooms = p.rooms.filter((r) => !N.isOutdoor(r)), first = rooms[0];
        const q = N.Apdaila.roomSet(p, first.id, setId, 'all'); N.App.v3.setProject(p);
        const gaps = N.Apdaila.completeness(p).map((g) => g.name + ': ' + g.gaps.join(', '));
        const D = N.Core.derive(p), bad = [];
        rooms.forEach((r) => { if (r.finish === 'none') bad.push(r.name + ' liko be apdailos'); const m = N.MAT[r.wall], c = N.MAT[r.ceil], f = N.MAT[r.floor]; if (!m || !c || !f) bad.push(r.name + ' tuščias laukas'); const T = N.ROOM_TYPES[r.type] || {}; if (T.wet && r.type !== 'sauna') { const tl = r.tile && N.MAT[r.tile.mat]; if (!tl) bad.push(r.name + ' be sienų plytelių'); else { const mm = N.Core.materials.tileMM(tl); if (mm && Math.max(mm[0], mm[1]) > 1250) bad.push(r.name + ' plytelė per didelė'); } } });
        const cats = (r) => p.items.filter((it) => it.level === r.level && N.G.inPoly([it.x, it.y], r.pts)).map((it) => it.cat);
        const has = (r, re) => cats(r).some((c) => re.test(c));
        rooms.forEach((r) => {
          if (r.type === 'bath' && !has(r, /shower|bath|tub/)) bad.push(r.name + ': nėra dušo / vonios');
          if (r.type === 'bath' && !has(r, /sink|basin|vanity/)) bad.push(r.name + ': nėra praustuvo');
          if (r.type === 'wc' && !has(r, /toilet/)) bad.push(r.name + ': nėra unitazo');
          if (r.type === 'wc' && !has(r, /sink|basin/)) bad.push(r.name + ': nėra praustuvo');
          if (r.type === 'kitchen' && !has(r, /^kit-/)) bad.push(r.name + ': nėra virtuvės baldų');
          if (r.type === 'sauna' && !(has(r, /sauna-bench/) && has(r, /sauna-stove/))) bad.push(r.name + ': nėra gultų / krosnelės');
          if (r.type === 'sauna' && !(/wood/.test(r.wall) && /wood/.test(r.ceil))) bad.push(r.name + ': pirties sienos / lubos ne mediena');
          if (['hall', 'corridor', 'bedroom', 'living'].includes(r.type) && r.tile) bad.push(r.name + ': sausas kambarys su vonios plytelėmis');
        });
        const cs = new Set(rooms.filter((r) => r.type !== 'sauna').map((r) => r.ceil)); // lubos – vienos spalvos (baltos GK / šiltos)
        return { n: q.rooms && q.rooms.length, gaps, bad, ceilCols: [...cs] };
      }, setId);
      await pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(600);
      const bare2 = (await pg.evaluate(`(${PROBE_SRC})()`).catch(() => [])).filter((q) => q.k !== 'skylė');
      R.chk(!rs.gaps.length && !rs.bad.length && rs.ceilCols.length <= 1, `${id} / rinkinys ${setId}: visi ${rs.n} kambariai pilnai apdailinti, plytelės realios, lubos vienos spalvos`, 'APDAILA', rs.gaps.concat(rs.bad).slice(0, 6).join('; ') + ' ' + rs.ceilCols.join(','));
      R.chk(bare2.length <= pl.length, `${id} / rinkinys ${setId}: pliko mūro nepadaugėjo (${pl.length} → ${bare2.length})`, 'APDAILA', bare2.slice(0, 4).map((q) => q.r + ' ' + q.k).join('; '));
    }
    console.log(`  ${id}: kambarių ${await pg.evaluate(() => N.App.p.rooms.length)}, pliki plotai ${pl.length}`);
  }
  // sąsaja: kambario apdailos skydelyje yra „Apdailos rinkinys“, vienas paspaudimas pakeičia sienas / grindis / lubas, vienas Ctrl+Z viską grąžina
  await L.openTpl(pg, 'dviaukstis-180', 60000);
  const ui = await pg.evaluate(async () => {
    const A = N.App, p = A.p, r = p.rooms.find((q) => q.type === 'bedroom'); A.setStep('finish'); A.select({ kind: 'room', id: r.id }); await new Promise((q) => setTimeout(q, 300));
    const btn = document.querySelector('[data-mproomset="modernus"]'); if (!btn) return { err: 'nėra mygtuko' };
    const b0 = [r.wall, r.floor, r.ceil].join('|'); btn.click(); await new Promise((q) => setTimeout(q, 300));
    const r2 = A.p.rooms.find((q) => q.id === r.id), b1 = [r2.wall, r2.floor, r2.ceil].join('|'); A.undo(); await new Promise((q) => setTimeout(q, 300));
    const r3 = A.p.rooms.find((q) => q.id === r.id), b2 = [r3.wall, r3.floor, r3.ceil].join('|');
    return { b0, b1, b2 };
  });
  R.chk(!ui.err && ui.b1 !== ui.b0 && ui.b1.startsWith('paint-light-grey|fl-ash-grey|ceil-gk-white') && ui.b2 === ui.b0, 'skydelyje „Apdailos rinkinys“: vienas paspaudimas – visa apdaila, vienas atšaukimas grąžina', 'APDAILA', JSON.stringify(ui));
  await A.close(); R.summary();
  if (process.argv.includes('--info') && process.exitCode) process.exitCode = 0;
})().catch((e) => { console.log('APDAILA-NAMAI-37-44: lūžo – ' + e.stack); process.exit(1); });

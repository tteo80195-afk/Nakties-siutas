/* KOKYBĖ 11: kiekvienas kambarys pasiekiamas pėsčiomis nuo įėjimo (su baldais) ir pro atidarytas slaptas duris įeinama
   (koordinatoriaus užduotis; kritikas: 296 / 4048 kambarių nepasiekiami, 139 / 323 šablonų, be baldų – 19; slaptos durys 66 / 118).
   Paieška platyn (15 cm žingsnis, 8 kryptys) nuo kiekvienų lauko durų (70 cm lauke) per tikrą vaikščiojimo kodą:
   N.App.v3._collide (sienos, durų tarpai, baldai – V4) ir _floorAt (laiptai, 0,6 m pakopos taisyklė) – kaip vaikščiotų žmogus.
   (1) Su baldais: kiekvienas vidaus kambarys (ne tuštuma / pastogė, ne slaptas) pasiekiamas. Kas nepasiekiama –
       kartojama be baldų: be baldų pasiekiama → kaltė baldai (I, autofurnish), ir be baldų nepasiekiama → planas (P).
   (2) Slaptas kambarys (N.Slaptas.apply mažam kambariui su vidaus kaimynu, kaip vartotojas): uždarytos slaptos durys nepraleidžia,
       atidarius (v3._openDoors, kaip paspaudus E) – kambarys pasiekiamas (N2). Kartu – N1: durys tarp slapto ir vidaus kambario.
   Greitai: 16 šablonų (~2 min); KOKYBE_VISI=1 – visi 323 (~25 min). */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-pasiekiamumas');

const REACH = require('./kokybe/reach.js');

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const pg = A.pg;
  const all = await pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  const list = process.env.PAS_IDS ? process.env.PAS_IDS.split(',') : L.VISI ? all : all.filter((_, i) => i % Math.ceil(all.length / (L.GREITAI ? 8 : 16)) === 0);
  let rooms = 0, bad = 0, badT = 0, furnOnly = 0, noEntry = 0, stairLv = 0, wallRm = 0; const byType = {}, ex = { I: [], P: [] };
  let sN = 0, sClosed = 0, sOpen = 0, sN1 = 0; const sEx = [];
  for (const id of list) {
    A.log.ctx = id;
    await L.openTpl(pg, id);
    const r = await pg.evaluate(REACH, {});
    if (!r.start) { noEntry++; ex.P.push(`${id}: nėra lauko durų`); continue; }
    const miss = r.rooms.filter((x) => !x.ok && !x.secret);
    rooms += r.rooms.filter((x) => !x.secret).length;
    if (miss.length) {
      badT++; bad += miss.length;
      const r2 = await pg.evaluate(REACH, { noFurn: true });
      for (const m of miss) {
        const okNoF = (r2.rooms.find((x) => x.id === m.id) || {}).ok;
        const who = okNoF ? 'I' : 'P'; if (okNoF) furnOnly++;
        else { const lv = (r2.rooms.find((x) => x.id === m.id) || {}).lvl; if (lv) wallRm++; else stairLv++; }
        byType[m.t] = (byType[m.t] || 0) + 1;
        if (ex[who].length < 8) ex[who].push(`${id}: „${m.n}“ (${m.l})`);
      }
    }
    // (2) slaptas kambarys
    const sec = await pg.evaluate(() => {
      const p = N.App.p, G = N.G;
      const cand = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !N.isSpace(r) && !r.secret && G.absArea(r.pts) >= 3e4 && G.absArea(r.pts) <= 12e4);
      for (const r of cand) {
        const g = N.levelGeom(p, 0);
        const nb = g.walls.some((w) => { const rs = (w.rooms || []).map((x) => (typeof x === 'string' ? p.rooms.find((q) => q.id === x) : x)).filter(Boolean); return rs.some((x) => x.id === r.id) && rs.some((x) => x.id !== r.id && !N.isOutdoor(x)); });
        if (!nb) continue;
        N.Slaptas.apply(p, r.id, 'bookcase'); N.App.commit();
        return { id: r.id, n: r.name || r.type };
      }
      return null;
    });
    if (sec) {
      await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const info = await pg.evaluate((rid) => { const p = N.App.p, g = N.levelGeom(p, 0); const ds = g.openings.filter((at) => at.o.secretOf === rid); const okN1 = ds.length && ds.every((at) => { const rs = (at.wall.rooms || []).map((x) => (typeof x === 'string' ? p.rooms.find((q) => q.id === x) : x)).filter(Boolean); return rs.some((x) => x.id === rid) && rs.some((x) => x.id !== rid && !N.isOutdoor(x)); }); return { ids: ds.map((at) => at.o.id), okN1 }; }, sec.id);
      const closed = await pg.evaluate(REACH, {});
      const opened = await pg.evaluate(REACH, { open: info.ids });
      const c = (closed.rooms.find((x) => x.id === sec.id) || {}).ok, o = (opened.rooms.find((x) => x.id === sec.id) || {}).ok;
      sN++; if (c) sClosed++; if (o) sOpen++; if (info.okN1) sN1++;
      if ((!o || c || !info.okN1) && sEx.length < 8) sEx.push(`${id} „${sec.n}“: durų ${info.ids.length}${info.okN1 ? '' : ' (ne tarp vidaus kambarių)'}, uždarius ${c ? 'PRAEINAMA' : 'nepraeinama'}, atidarius ${o ? 'įeinama' : 'NEĮEINAMA'}`);
    }
  }
  const pc = (a, b) => (b ? ((a / b) * 100).toFixed(1) : '0') + ' %';
  console.log(`kambarių ${rooms}, nepasiekiama ${bad} (${pc(bad, rooms)}), šablonų su nepasiekiamais ${badT}/${list.length}; dėl baldo ${furnOnly}; ne dėl baldo ${bad - furnOnly}: visas aukštas nepasiekiamas (laiptai / laiptų anga) ${stairLv}, atskiras kambarys (sienos, durys, angos) ${wallRm}; pagal tipą: ${Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')}`);
  R.chk(!noEntry, `įėjimas (lauko durys) yra: be įėjimo ${noEntry}/${list.length}`, 'P', ex.P.filter((x) => /lauko/.test(x)).join(', '));
  R.chk(!furnOnly, `(1) baldai neužtveria kambarių: ${furnOnly} kambarių nepasiekiami tik dėl baldų`, 'I', ex.I.join(' | '));
  R.chk(bad === furnOnly, `(1) planas: ${bad - furnOnly} kambarių nepasiekiami ir be baldų`, 'P', ex.P.filter((x) => !/lauko/.test(x)).join(' | '));
  R.chk(sN > 0 && sOpen === sN, `(2) N2: pro atidarytas slaptas duris įeinama ${sOpen}/${sN}`, 'P', sEx.join(' | '));
  R.chk(!sClosed, `(2) uždarytos slaptos durys nepraleidžia (praeinama ${sClosed}/${sN})`, 'P', sEx.join(' | '));
  R.chk(sN1 === sN, `(2) N1: slaptos durys tarp slapto ir vidaus kambario ${sN1}/${sN}`, 'P', sEx.join(' | '));
  require('fs').writeFileSync(require('path').join(process.env.OUT || require('path').join(require('os').tmpdir(), 'namas-test-out'), 'kokybe-pasiekiamumas-skaiciai.json'), JSON.stringify({ rooms, bad, badT, n: list.length, furnOnly, stairLv, wallRm, byType, sN, sClosed, sOpen, sN1 }));
  console.log(`šablonų ${list.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-PASIEKIAMUMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

/* KOKYBĖ (e1230): vienas praėjimas per VISUS šablonus – greitų vartų dalis. Kiekvienam šablonui:
   kaina „Kaina dabar“ skydelyje = viršaus juostelė = sąmata (kaip tests/p-kaina-skydelyje.js), nepasiekiami kambariai (reach.js),
   konsolės klaidos ir įspėjimai, sąmatos suma (palyginimui su paskelbta). Paleidimas: node tests/kokybe/sweep.js <k>/<n> | id,id…
   Rezultatas: $OUT/sweep-<k>.json */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const REACH = require('./reach.js');
(async () => {
  const a = process.argv[2] || '0/1';
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg;
  let ids = await pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  let k = 0;
  if (/^\d+\/\d+$/.test(a)) { const [i, n] = a.split('/').map(Number); k = i; ids = ids.filter((_, j) => j % n === i); } else ids = a.split(',');
  const res = {}, out = process.env.OUT || path.join(require('os').tmpdir(), 'namas-test-out'), f = path.join(out, `sweep-${k}.json`);
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  for (const id of ids) {
    const e0 = A.log.err.length, w0 = A.log.warn.length, x = (res[id] = {});
    A.log.ctx = id;
    try {
      // saugykla valoma prieš kiekvieną šabloną: 323 projektai netilptų, ir įspėjimas „saugykla pilna“ priklausytų nuo eilės
      await pg.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.startsWith('nk-p')) localStorage.removeItem(key); });
      await L.openTpl(pg, id);
      await pg.waitForFunction(() => N.Shell._price.pid === N.App.p.id && document.querySelector('#pstrip').dataset.rev === String(N.App.p._rev || 0), null, { timeout: 20000 }).catch(() => {});
      const read = () => pg.evaluate(() => { const n = (s) => +String(s || '').replace(/[^\d]/g, ''), e = document.querySelector('#pb [data-estlive="total"]') || [...document.querySelectorAll('#pb h2')].filter((h) => h.textContent === 'Kaina dabar').map((h) => h.parentNode.querySelector('.big'))[0]; return { pb: e ? n(e.textContent) : null, top: n(document.querySelector('#psum').textContent), est: Math.round(N.App.est().total) }; });
      let r = await read();
      if (r.pb !== r.top || r.top !== r.est) { await pg.waitForTimeout(3000); r = await read(); }
      Object.assign(x, r);
      const reach = await pg.evaluate(REACH, {});
      const rooms = reach.rooms.filter((q) => !q.secret);
      x.rooms = rooms.length; x.start = reach.start;
      const miss = rooms.filter((q) => !q.ok);
      x.miss = miss.map((q) => `${q.n} (${q.l})`);
      if (miss.length) { const r2 = await pg.evaluate(REACH, { noFurn: true }); x.missNoFurn = miss.filter((m) => !(r2.rooms.find((q) => q.id === m.id) || {}).ok).map((q) => `${q.n} (${q.l})`); }
      else x.missNoFurn = [];
      // suma palyginimui su paskelbta: programa šviestuvų modelį parenka pagal atsitiktinį kambario id (autofurnish.js lightRoom),
      // tad ta pati programa duotų vis kitą sumą – čia modeliai suvienodinami (kitos kainos lieka), kitos eilutės tikrina tikrą namą
      x.cmp = await pg.evaluate(() => { const p = N.App.p, one = { pendant: 'ik-l-pendant-bowl', ceiling: 'ik-l-ceiling-dome', wall: 'ik-l-wall-dome' }; for (const it of p.items) { const m = /^ik-l-(pendant|ceiling|wall)-/.exec(it.cat); if (m) it.cat = one[m[1]]; } p._rev = (p._rev || 0) + 1; N.Core.derive.invalidate(p); return Math.round(N.App.est().total); });
    } catch (e) { x.crash = String(e.message).slice(0, 300); }
    x.err = A.log.err.slice(e0).map((s) => s.slice(0, 200));
    x.warn = A.log.warn.slice(w0).map((s) => s.slice(0, 200));
    if (Object.keys(res).length % 10 === 0) { fs.writeFileSync(f, JSON.stringify(res)); console.log(`${Object.keys(res).length}/${ids.length} ${Math.round((Date.now() - t0) / 1000)} s`); }
  }
  fs.writeFileSync(f, JSON.stringify(res));
  console.log(`SWEEP ${k}: ${ids.length} šablonų, ${Math.round((Date.now() - t0) / 1000)} s`);
  await A.close(); process.exit(0);
})().catch((e) => { console.log('SWEEP lūžo: ' + e.message); process.exit(1); });

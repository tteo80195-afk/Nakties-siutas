/* R48: Kiemo katalogo baseinas – pridėtas toks, koks parašytas kortelėje (vandens paviršius, gylis), kortelėje matomas namo sąmatos pokytis;
   netelpant – aiškiai pasakoma, o pilno dydžio baseinas nededamas ant terasos ar už sklypo. */
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open(), pg = A.pg, c = L.checker('ekranas-r48');
  for (const tpl of ['mansarda-130', 'kompaktiskas-110']) for (const size of ['6 × 3 m', '8 × 4 m', '12 × 6 m']) {
    await L.openTpl(pg, tpl);
    await pg.evaluate(() => N.Kiemas.open('pools')); await pg.waitForSelector('#ekKiemas [data-kcat]', { timeout: 30000 });
    await pg.evaluate(() => { const b = document.querySelector('#ekKiemas [data-kmore]'); if (b) b.click(); }); await pg.waitForTimeout(300);
    const r = await pg.evaluate((size) => {
      const card = [...document.querySelectorAll('#ekKiemas [data-kat]')].find((e) => e.querySelector('b').textContent.includes(size));
      const kh = (card.querySelector('.ek-kh') || {}).textContent || '', sm = (card.querySelector('.ek-ksmall') || {}).textContent || '';
      const tot = () => N.estimate(N.App.p).total, t0 = tot(), n0 = N.App.p.items.length;
      const res = N.Kiemas.katAdd(card.dataset.kat), tx = document.getElementById('toast').textContent;
      if (!res) return { added: false, same: N.App.p.items.length === n0, sm, kh, tx };
      const it = res.item, p = N.App.p, apr = Math.max(50, Math.min(100, 0.14 * Math.min(it.w, it.d))), water = [it.w - 2 * apr - 60, it.d - 2 * apr - 60];
      const inP = (q, P) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < ((P[j][0] - P[i][0]) * (q[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };
      const rot = (it.rot || 0) % 180 !== 0, hw = (rot ? it.d : it.w) / 2 - 2, hd = (rot ? it.w : it.d) / 2 - 2, pts = [];
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) pts.push([it.x - hw + (2 * hw * i) / 8, it.y - hd + (2 * hd * j) / 8]);
      const poly = N.sitePolygon(p), rooms = p.rooms.filter((r) => (r.level || 0) === 0 && r.pts && r.pts.length > 2);
      return { added: true, shr: !!res.shrunk, water: water.map((v) => Math.round(v)), depth: it.depth, kh, sm, tx, delta: Math.round(tot() - t0),
        outside: pts.filter((q) => !inP(q, poly)).length, on: rooms.filter((r) => pts.some((q) => inP(q, r.pts))).map((r) => r.name) };
    }, size);
    const tag = tpl + ' ' + size, want = size.match(/\d+/g).map((v) => v * 100);
    if (!r.added) { c.chk(r.same && /nėra laisvos vietos/.test(r.tx) && /nėra laisvos vietos/.test(r.sm), tag + ': netelpa – nepridėta ir pasakyta kortelėje bei pranešime', 'EKRANAS', r); }
    else {
      c.chk(!r.outside && !r.on.length, tag + ': sklype, ne ant terasos, įvažiavimo ar namo', 'EKRANAS', r);
      c.chk(r.shr ? /vandens paviršius bus/.test(r.sm) && /Tiek vietos kieme nėra/.test(r.tx) : Math.abs(r.water[0] - want[0]) <= 2 && Math.abs(r.water[1] - want[1]) <= 2, tag + (r.shr ? ': sumažintas – pasakyta kortelėje ir pranešime' : ': vandens paviršius kaip kortelėje'), 'EKRANAS', r);
      c.chk(r.depth === 150 && Math.abs(+r.kh.replace(/[^\d]/g, '') - Math.abs(r.delta)) <= 1, tag + ': gylis 150 cm, kortelės „Namo sąmatoje“ = tikras pokytis', 'EKRANAS', r);
    }
    await pg.evaluate(() => N.Kiemas.close());
  }
  await A.close(); c.summary();
})().catch((e) => { console.error(e); process.exit(1); });

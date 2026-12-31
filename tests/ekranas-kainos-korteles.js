/* R48 / R35 / R49: po 5 gaminius iš kiekvienos kategorijos – kortelė = skydelis = sąmatos pokytis ±1 €
   (arba aiškiai parašyta „Namo sąmatoje“); sąmatos eilučių pavadinimai nesikartoja. */
const L = require('./kokybe/lib.js');
const num = (s) => { const m = /([+−-])?\s*([\d\s\u00a0]+(?:,\d+)?)\s*€/.exec(s || ''); if (!m) return null; const v = +m[2].replace(/[\s\u00a0]/g, '').replace(',', '.'); return m[1] === '−' || m[1] === '-' ? -v : v; };
(async () => {
  const A = await L.open(), pg = A.pg, c = L.checker('ekranas-kainos-korteles');
  await L.openTpl(pg, 'mansarda-130');
  const snap = await pg.evaluate(() => JSON.stringify(N.App.p));
  const restore = () => pg.evaluate((s) => { const p = JSON.parse(s); p._rev = (N.__tr = (N.__tr || 1000) + 100); N.App.setProject(p); }, snap);

  /* A. Kiemo katalogas („Iš katalogo“) */
  const yard = await pg.evaluate(async () => {
    N.Kiemas.open('pools'); for (let i = 0; i < 300 && !(N.Variantai && N.Variantai.all('kiemas').length); i++) await new Promise((r) => setTimeout(r, 100));
    N.Kiemas.close();
    const types = ['Baseinas', 'Kubilas / SPA', 'Lauko kubilas', 'Trinkelės ir dangos', 'Terasinės lentos', 'Gultai', 'Pergola / pavėsinė', 'Lauko dušas', 'Lauko virtuvė su kepsnine', 'Lauko pirtis (namelis)', 'Lauko šviestuvai'];
    const tab = { Baseinas: 'pools', 'Kubilas / SPA': 'pools', 'Lauko kubilas': 'pools', 'Trinkelės ir dangos': 'paving', 'Terasinės lentos': 'paving', 'Lauko šviestuvai': 'lights' };
    const out = [];
    types.forEach((tp) => { const all = N.Variantai.all('kiemas').filter((r) => r.tipas === tp && r.taikymas && r.taikymas.laukai); const step = Math.max(1, Math.floor(all.length / 5)); for (let i = 0; i < all.length && out.filter((o) => o.tp === tp).length < 5; i += step) out.push({ tp, id: all[i].id, name: all[i].pavadinimas, tab: tab[tp] || 'rest' }); });
    return out;
  });
  const bad = [];
  let done = 0, skipped = 0;
  for (const y of yard) {
    await restore();
    const r = await pg.evaluate(async (y) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      N.Kiemas.open(y.tab); await wait(30);
      if (!document.querySelector(`#ekKiemas [data-kat="${y.id}"]`)) { const m = document.querySelector('#ekKiemas [data-kmore]'); if (m) { m.click(); await wait(30); } }
      const card = document.querySelector(`#ekKiemas [data-kat="${y.id}"]`);
      if (!card) return { none: 'nėra kortelės' };
      const kh = (card.querySelector('.ek-kh') || {}).textContent || '';
      const t0 = N.estimate(N.App.p).total;
      const res = N.Kiemas.katAdd(y.id); N.Kiemas.close();
      if (!res) return { none: 'nepridėta', kh };
      const delta = N.estimate(N.App.p).total - t0, ent = res.item || res.obj;
      if (!ent) return { none: 'nėra objekto', kh, delta };
      if (!res.item) N.App.setStep('plan'); N.App.select(res.item ? { t: 'item', kind: 'item', id: ent.id } : { kind: 'siteobj', id: ent.id }); await wait(60);
      const pb = document.querySelector('#pb'), ex = pb.querySelector('.cu-kh'), head = pb.querySelector('h3 + p.mu'), site = /sąmatoje\s+([^.]*€)/.exec(pb.textContent);
      return { kh, delta, panel: ex ? ex.textContent : res.item ? (head || {}).textContent : site ? site[1] : '', head: (head || {}).textContent || '' };
    }, y);
    if (r.none) { if (!/nepridėta/.test(r.none)) bad.push({ y: y.name, why: r.none }); skipped++; continue; }
    done++; if (process.env.V) console.log(done, y.tp, r.kh, r.panel, Math.round(r.delta));
    const card = num(r.kh), panel = num(r.panel), d = Math.round(r.delta);
    if (card == null || Math.abs(Math.abs(card) - Math.abs(d)) > 1 || panel == null || Math.abs(Math.abs(panel) - Math.abs(d)) > 1) bad.push({ tp: y.tp, name: y.name, card, panel, delta: d });
  }
  c.chk(!bad.length, `kiemo katalogas: kortelė = skydelis = sąmatos pokytis (${done} gaminių, ${skipped} netilpo; nesutampa ${bad.length})`, 'EKRANAS', bad.slice(0, 12));

  /* B. Vidaus katalogas (N.ITEMS grupės) */
  await restore();
  const bad2 = [];
  const inner = await pg.evaluate(() => {
    const by = {};
    Object.keys(N.ITEMS).forEach((k) => { const c = N.ITEMS[k]; if (c.price && !c.stairs && !c.noPrice && c.grp && c.grp !== 'Aplinka') (by[c.grp] = by[c.grp] || []).push(k); });
    const out = [];
    Object.keys(by).sort().forEach((g) => { const a = by[g], step = Math.max(1, Math.floor(a.length / 5)); for (let i = 0, n = 0; i < a.length && n < 5; i += step, n++) out.push({ g, cat: a[i] }); });
    return out;
  });
  for (const x of inner) {
    await restore();
    const r = await pg.evaluate(async (x) => {
      const p = N.App.p, c = N.ITEMS[x.cat], room = p.rooms.find((r) => r.type === 'living') || p.rooms[0], b = N.G.bbox(room.pts);
      const it = { id: 'qkat1', level: room.level || 0, cat: x.cat, x: Math.round(b.x0 + b.w / 2), y: Math.round(b.y0 + b.h / 2), rot: 0 };
      if (c.colors) it.color = c.colors[0][0];
      const card = N.catalogQuote(x.cat, it.color ? { color: it.color } : {});
      const t0 = N.estimate(p).total;
      p.items.push(it); p._rev = (p._rev || 0) + 1;
      const delta = N.estimate(p).total - t0;
      N.App.select({ t: 'item', kind: 'item', id: it.id }); await new Promise((r) => setTimeout(r, 60));
      const pb = document.querySelector('#pb'), ex = pb.querySelector('.cu-kh'), head = pb.querySelector('h3 + p.mu');
      return { card, delta, head: (head || {}).textContent || '', extra: ex ? ex.textContent : '' };
    }, x);
    const head = num(r.head), extra = num(r.extra), d = Math.round(r.delta);
    const okCard = head != null && Math.abs(head - Math.round(r.card)) <= 1; // skydelio antraštė = kortelė
    const okDelta = Math.abs(Math.round(r.card) - d) <= 1 || (extra != null && Math.abs(Math.abs(extra) - Math.abs(d)) <= 1); // = sąmata arba aiškiai parašyta
    if (!okCard || !okDelta) bad2.push({ g: x.g, cat: x.cat, card: Math.round(r.card), head, extra, delta: d });
  }
  c.chk(!bad2.length, `vidaus katalogas: kortelė = skydelis = sąmata (${inner.length} gaminių; nesutampa ${bad2.length})`, 'catalog', bad2.slice(0, 15));

  /* C. Sąmatos eilučių pavadinimai (R49): baseinas ir kubilas – kiekviena eilutė suprantama atskirai */
  await restore();
  await pg.evaluate(async () => { N.Kiemas.open('pools'); await new Promise((r) => setTimeout(r, 30)); const b = document.querySelector('#ekKiemas [data-kadd="pool-comp"]'); b.click(); document.querySelector('#ekKiemas [data-kadd="tub"]').click(); N.Kiemas.close(); });
  const names = await pg.evaluate(async () => {
    N.App.setStep('cost'); await new Promise((r) => setTimeout(r, 200));
    const e = N.estimate(N.App.p); const out = [];
    for (const s of e.stages) { if (!s.lines.some((l) => /^POOL-/.test(l.id))) continue; N.App.openStage = s.key; N.App.renderPanel(); await new Promise((r) => setTimeout(r, 100)); document.querySelectorAll('#pb .lines > div > :first-child').forEach((n) => out.push(n.textContent.trim())); }
    return out;
  });
  const dup = names.filter((n, i) => /basein|kubil/i.test(n) && names.indexOf(n) !== i);
  c.chk(names.some((n) => /basein/i.test(n)) && !dup.length, `sąmatoje baseino eilučių pavadinimai nesikartoja (${names.filter((n) => /basein|kubil/i.test(n)).length} eil., pasikartoja ${dup.length})`, 'app', dup.slice(0, 8));
  await A.close(); c.summary();
})().catch((e) => { console.error(e); process.exit(1); });

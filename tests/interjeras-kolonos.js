/* BAIGTA 10a (VIDUS): pastūmus kolonas (N.settleSupports) konstrukcijų patikra ir kaina nepablogėja.
   Visi šablonai su kolonomis atidaromi du kartus – su pataisa ir be jos. Lyginama: str-* radiniai, kolonų / sijų kiekis, profiliai,
   sąmatos eilutės, išskyrus kolonas ir jų pamatus
   (KOL-*: kolonos skerspjūvis parenkamas pagal apkrovą, pastūmus koloną jis perskaičiuojamas) bendras paslaugas (GRF-*, nuo sumos).
   Elektros ir inžinerijos trasų ilgiai priklauso nuo daiktų vietos – jų eilutėms leidžiama ±10 % (bent 35 €). node tests/interjeras-kolonos.js */
const L = require('./kokybe/lib.js');
const R = L.checker('interjeras-kolonos');
(async () => {
  const A = await L.open();
  const r = await A.pg.evaluate(() => {
    const ids = [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))], out = { n: 0, worse: [], cost: [], sup: [], doors: [], total: 0 };
    if (N.App.v3) N.App.v3._kokPause = true;
    const snap = () => {
      const p = N.App.p, str = {};
      p._rev = (p._rev || 0) + 1;
      N.Norms.check(p).filter((x) => /^str-/.test(x.code) && x.severity !== 'info').forEach((x) => { str[x.code] = (str[x.code] || 0) + 1; });
      const lines = {};
      N.estimate(p).lines.forEach((x) => { if (/^(KOL|GRF)-/.test(x.id || '')) return; lines[x.id + ' ' + x.level] = (lines[x.id + ' ' + x.level] || 0) + x.t; });
      return { str, lines, sup: (p.supports || []).map((s) => s.kind + ':' + s.product).sort().join(), doors: p.openings.filter((o) => o.kind === 'door').length, cols: (p.supports || []).filter((s) => s.kind === 'column').length };
    };
    const on = { s: N.settleSupports, c: N.Span.settleColumns };
    for (const id of ids) {
      N.settleSupports = on.s; N.Span.settleColumns = on.c;
      N.App.newFromTemplate(id);
      if (!(N.App.p.supports || []).some((s) => s.kind === 'column')) continue;
      out.n++;
      const a = snap();
      N.settleSupports = () => 0; N.Span.settleColumns = () => 0;
      N.App.newFromTemplate(id);
      const b = snap();
      for (const k in a.str) if (a.str[k] > (b.str[k] || 0)) out.worse.push(`${id}: ${k} ${b.str[k] || 0} → ${a.str[k]}`);
      const dl = [...new Set(Object.keys(a.lines).concat(Object.keys(b.lines)))].filter((k) => Math.abs((a.lines[k] || 0) - (b.lines[k] || 0)) > (/^(ELE|INZ)-/.test(k) ? Math.max(35, 0.1 * (b.lines[k] || 0)) : 1));
      if (dl.length) out.cost.push(`${id}: ${dl.slice(0, 4).map((k) => k + ' ' + Math.round(b.lines[k] || 0) + '→' + Math.round(a.lines[k] || 0)).join(', ')}`);
      if (a.sup !== b.sup) out.sup.push(id);
      if (a.doors !== b.doors) out.doors.push(id);
    }
    N.settleSupports = on.s; N.Span.settleColumns = on.c;
    return out;
  });
  R.chk(r.n > 20, `šablonų su kolonomis: ${r.n}`, 'INTERJERAS');
  R.chk(!r.worse.length, `konstrukcijų radinių nepadaugėjo (${r.worse.length})`, 'INTERJERAS', r.worse.slice(0, 8).join(' | '));
  R.chk(!r.sup.length, `sijų ir kolonų kiekis bei profiliai tie patys (${r.sup.length} skiriasi)`, 'INTERJERAS', r.sup.slice(0, 8).join(', '));
  R.chk(!r.doors.length, `durų skaičius tas pats (${r.doors.length})`, 'INTERJERAS', r.doors.slice(0, 8).join(', '));
  R.chk(!r.cost.length, `sąmatos eilutės (be kolonų) tos pačios (${r.cost.length} šablonų skiriasi)`, 'INTERJERAS', r.cost.slice(0, 8).join(' | '));
  R.summary();
  await A.close();
})().catch((e) => { console.log('INTERJERAS-KOLONOS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

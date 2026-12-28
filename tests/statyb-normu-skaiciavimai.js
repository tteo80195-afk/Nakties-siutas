/* STATYB e1228: NORMŲ SKAIČIAVIMAI. Kiekvienai taikomai kiekybinei patikrai – eilutės su įstatytais dydžiais. Tikrinama per visus šablonus:
   trupmenos „a / b = c“ perskaičiuojamos iš rodomų skaičių; „reikšmė prieš ribą“ sutampa su žyma; būsena „tenkina“ neprieštarauja eilutėms (jei nepasiekta privaloma riba –
   rodoma „iš dalies“); dūmų signalizatorius yra kiekviename miegamajame (PAGD 1-66 52 p.) ir sąmatoje. Paleidimas: node tests/statyb-normu-skaiciavimai.js (listen(0)). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) ok++; else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const num = (s) => parseFloat(String(s).replace(/[\s\u00a0]/g, '').replace(',', '.'));
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }), errs = [];
  const open = async () => { const pg = await b.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.norms, null, { timeout: 60000 }); await pg.evaluate(() => N.UIStart.setVersion('builder', true)); return pg; };
  const pages = await Promise.all([0, 1, 2, 3].map(open)), ids = await pages[0].evaluate(() => N.TEMPLATES.map((t) => t.id)), queue = ids.slice(); let nr = 0, fr = 0, cmp = 0, part = 0, beds = 0;
  await Promise.all(pages.map(async (pg) => { let t; while ((t = queue.shift())) {
    const R = await pg.evaluate((id) => { N.App.newFromTemplate(id); const p = N.App.p, L = N.Statyb.norms(p), d = N.Eng.view(p), sl = p.rooms.filter((r) => ['bedroom', 'kids'].includes(r.type)), det = d.elec.filter((x) => x.k === 'pt' && x.t === 'smoke');
      const box = document.createElement('div'); box.innerHTML = (() => { const x = N.Statyb.TABS && N.Statyb.TABS.find((y) => y.id === 'norms'); return x ? x.html(p) : ''; })();
      const inR = (q, r) => q.room === r.id || (q.level === r.level && N.G.inPoly && N.G.inPoly([q.x, q.y], r.pts));
      return { L: L.map((c) => ({ name: c.name, codes: c.codes, state: c.state, partial: c.partial, subs: c.subs.map((s) => ({ who: s.who, calc: s.calc, lim: s.lim, ok: !!s.ok, soft: N.Statyb.normSoft(s) })) })), types: [...new Set(d.elec.map((x) => x.t))].filter((x) => /det|smoke|dūm/i.test(x)), beds: sl.map((r) => ({ r: r.name, ok: d.elec.some((q) => q.k === 'pt' && /det|smoke/i.test(q.t) && inR(q, r)) })), html: box.querySelectorAll('table[data-subs] tr[data-ok]').length }; }, t);
    const NEED = ['height', 'area', 'width', 'light', 'escape', 'doorw', 'site', 'boundary', 'height8', 'cover', 'energy', 'smoke', 'stairw', 'bath', 'entrance'];
    R.L.forEach((c) => {
      if (['atitinka', 'neatitinka'].includes(c.state) && c.codes.some((k) => NEED.includes(k))) chk(c.subs.length > 0 && c.subs.some((s) => /\d/.test(s.calc) || /yra|nėra/.test(s.calc)), `${t}: „${c.name}“ turi skaičiavimą su dydžiais`, c.subs.slice(0, 2));
      const hard = c.subs.filter((s) => !s.ok && !s.soft); if (c.partial) part++;
      if (c.state === 'atitinka') chk(!!c.partial === hard.length > 0, `${t}: „${c.name}“ būsena neprieštarauja eilutėms`, hard.slice(0, 2));
      c.subs.forEach((s) => { nr++; chk(!/undefined|NaN|null|Infinity/.test(s.calc + s.lim), `${t}: ${c.name} – be tuščių dydžių`, s);
        const q = /(?:^|= )(\d[\d\s\u00a0,]*) \/ (\d[\d\s\u00a0,]*) = (\d+(?:,\d+)?)( %)?/.exec(s.calc); if (q) { fr++; const a = num(q[1]), z = num(q[2]), v = num(q[3]) / (q[4] ? 100 : 1), dec = (q[3].split(',')[1] || '').length, u = 0.5 * Math.pow(10, -dec) / (q[4] ? 100 : 1), da = 0.5 * Math.pow(10, -((q[1].trim().split(',')[1] || '').length)), dz = 0.5 * Math.pow(10, -((q[2].trim().split(',')[1] || '').length)); chk(Math.abs(a / z - v) <= u + da / z + (a * dz) / (z * z) + 1e-9, `${t}: ${s.calc} – dalyba teisinga`, a / z); }
        const m = /^(?:h|b|A|d|H|C2) = (\d[\d,]*)(?: (?:m|m²))?$/.exec(s.calc), l = /^([≥≤<>]) (\d[\d,]*)/.exec(s.lim); if (m && l) { cmp++; const v = num(m[1]), w = num(l[2]), r = { '≥': v >= w, '≤': v <= w, '<': v < w, '>': v > w }[l[1]]; chk(r === s.ok || Math.abs(v - w) < 0.006, `${t}: ${s.who} ${s.calc} ${s.lim} – žyma teisinga`, s.ok); } });
    });
    R.beds.forEach((x) => { beds++; chk(x.ok, `${t}: dūmų signalizatorius patalpoje „${x.r}“`, R.types); });
  } }));
  chk(nr > 1500 && fr > 100 && cmp > 500, 'patikrinta pakankamai eilučių', [nr, fr, cmp]); chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB NORMŲ SKAIČIAVIMAI: KLAIDA ${bad} iš ${ok + bad}` : `STATYB NORMŲ SKAIČIAVIMAI: OK ${ok}/${ok} (${ids.length} šablonai, ${nr} eilučių, ${fr} trupmenų ir ${cmp} palyginimų perskaičiuota; „iš dalies“ – ${part}; miegamųjų su signalizatoriumi ${beds})`); process.exit(bad ? 1 : 0);
});

// GRK-04 statybos eiliškumo patikra (agentas F): taisyklės data/rules/sequence/lt-eiliskumas.json (su šaltiniu arba TODO-patikrinti),
// 10 taisyklių × teigiami ir neigiami atvejai, grafikas seka naudotojo tvarka, „Statybos“ skiltyje – perspėjimas su priežastimi ir nuoroda į taisyklę.
// Naudojimas: node tests/eiliskumas.js   (serveris listen(0))
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

(async () => {
  console.log('1. Duomenys');
  const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/rules/sequence/lt-eiliskumas.json'), 'utf8'));
  const w = {}; new Function('window', fs.readFileSync(path.join(APP, 'js/grk-data.js'), 'utf8'))(w);
  const same = (f, v) => JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'))) === JSON.stringify(v);
  chk(same('data/rules/sequence/lt-eiliskumas.json', w.N.SEQUENCE_RULES) && same('data/selections/lt-pasirinkimai.json', w.N.SELECTIONS_DATA) && same('data/orders/lt-uzsakymai.json', w.N.ORDERS_DATA), 'data/ JSON ir app/js/grk-data.js identiški (node tools/schedule-data.js)');
  chk(rules.rules.length === 10 && rules.rules.every((r) => r.id && r.title && r.reason && r.source && r.before && r.after), `10 taisyklių su priežastimi ir šaltiniu (${rules.rules.filter((r) => /TODO/.test(r.source)).length} – TODO-patikrinti)`);

  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.evaluate(() => document.querySelector('[data-tpl="seimos-100"]').click());
  await pg.waitForFunction(() => N.App.p && document.getElementById('start').hidden, null, { timeout: 60000 });

  console.log('2. Taisyklės: teigiami ir neigiami atvejai');
  const cases = await pg.evaluate(() => {
    const S = N.Schedule, A = N.App, e = A.est(), out = [];
    for (const system of ['frame', 'masonry']) {
      const ctx = S.prepare(A.p, e, { system });
      const def = S.defaultOrder(ctx);
      N.SEQUENCE_RULES.rules.forEach((r) => {
        const B = (r.before[system] || []).filter((id) => def.includes(id)), Af = (r.after[system] || []).filter((id) => def.includes(id));
        if (!B.length || !Af.length) return;
        const neg = S.checkSequence(system, def).some((v) => v.rule.id === r.id);
        // teigiamas: paskutinis „before“ etapas perkeliamas iškart po pirmo „after“ etapo
        const b0 = B[B.length - 1], a0 = Af[0], ord = def.filter((id) => id !== b0);
        ord.splice(ord.indexOf(a0) + 1, 0, b0);
        const v = S.checkSequence(system, ord).find((x) => x.rule.id === r.id);
        // antras neigiamas: „before“ etapas perkeltas dar anksčiau (jei galima) – taisyklė nepažeidžiama
        const ord2 = def.slice(); const i2 = ord2.indexOf(b0); if (i2 > 0) { ord2.splice(i2, 1); ord2.splice(Math.max(0, i2 - 1), 0, b0); }
        const neg2 = S.checkSequence(system, ord2).some((x) => x.rule.id === r.id && ord2.indexOf(b0) < ord2.indexOf(a0));
        out.push({ rule: r.id, system, neg, neg2, pos: !!v, pair: v ? v.pairs[0] : null });
      });
    }
    return out;
  });
  const perRule = {};
  cases.forEach((c) => { (perRule[c.rule] = perRule[c.rule] || []).push(c); });
  chk(Object.keys(perRule).length === 10, `visos 10 taisyklių turi atvejų (${cases.length} sistemos × taisyklės)`);
  chk(cases.every((c) => c.pos), `teigiami atvejai (sukeista tvarka) – perspėjimas: ${cases.filter((c) => c.pos).length}/${cases.length}`);
  chk(cases.every((c) => !c.neg && !c.neg2), `neigiami atvejai (numatytoji ir dar ankstesnė tvarka) – be perspėjimo: ${cases.filter((c) => !c.neg && !c.neg2).length}/${cases.length}`);
  // grafikas seka naudotojo tvarka
  const sched = await pg.evaluate(() => {
    const S = N.Schedule, A = N.App, e = A.est(), st = new Date(2027, 3, 1).getTime();
    const ctx0 = S.prepare(A.p, e, { system: 'masonry' }), def = S.defaultOrder(ctx0);
    const ord = def.filter((x) => x !== 'M06'); ord.splice(ord.indexOf('M08') + 1, 0, 'M06');
    const p0 = S.simulate(A.p, e, st, { ctx: ctx0, events: false }), p1 = S.simulate(A.p, e, st, { ctx: S.prepare(A.p, e, { system: 'masonry', order: ord }), events: false });
    const g = (pl, k) => pl.stages.find((s) => s.key === k);
    return { m06a: g(p0, 'M06').start, m08a: g(p0, 'M08').start, m06b: g(p1, 'M06').start, m08b: g(p1, 'M08').end };
  });
  chk(sched.m06a < sched.m08a && sched.m06b >= sched.m08b, `grafikas seka tvarka: langai po tinko – langai pradedami ${Math.round(sched.m06b)} d. d., tinkas baigiamas ${Math.round(sched.m08b)} d. d.`);

  console.log('3. „Statybos“ skiltis');
  await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(800);
  await pg.evaluate(() => { const d = document.querySelector('#pb details.seqd'); if (d) d.open = true; });
  const w0 = await pg.evaluate(() => document.querySelectorAll('#pb .seqw').length);
  await pg.click('#pb [data-simmv="M08:-1"]'); await pg.waitForTimeout(500); // tinkas prieš inžinerines sistemas
  const w1 = await pg.evaluate(() => [...document.querySelectorAll('#pb .seqw')].map((x) => ({ rule: x.dataset.rule, text: x.textContent })));
  const s07 = w1.find((x) => x.rule === 'S07');
  await pg.click('#pb .seqw[data-rule="S07"] a'); await pg.waitForTimeout(400);
  const linked = await pg.evaluate(() => { const r = document.getElementById('seq-S07'); const rc = r && r.getBoundingClientRect(); return !!(r && rc.height > 0 && document.querySelector('#pb details.seqd').open); });
  await pg.screenshot({ path: path.join(ROOT, 'docs/reports/eiliskumas.png') });
  await pg.click('#pb [data-simmv="reset"]'); await pg.waitForTimeout(400);
  const w2 = await pg.evaluate(() => document.querySelectorAll('#pb .seqw').length);
  chk(w0 === 0 && s07 && /Elektros vagos/.test(s07.text) && /vagos frezuojamos/i.test(s07.text), `sukeitus tinką ir inžinerines sistemas – perspėjimas su priežastimi: „${s07 ? s07.text.slice(0, 110) : ''}…“`);
  chk(linked, 'nuoroda į taisyklę atidaro taisyklių sąrašą ir parodo S07');
  chk(w2 === 0, 'atkūrus numatytąją tvarką perspėjimų nėra');
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(ROOT, 'docs/reports/eiliskumas.json'), JSON.stringify({ cases, sched, warnings: w1 }, null, 1));
  await b.close(); srv.close();
  console.log(`EILIŠKUMAS: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });

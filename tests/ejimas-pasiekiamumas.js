// ĖJIMAS 33 → KOKYBĖ: pasiekiamumo ataskaita tuo pačiu maršrutų ieškikliu, kuriuo eina gyventojai ir „spustelėk ir eik“
// (P _routeIn / _gridRoute, atkarpos tikrinamos _clearPath; į kitą aukštą – laiptais). N.Ejimas.reachReport(v): nuo įėjimo (lauko durys,
// pirmiausia ne garažo) iki kiekvieno vidaus kambario + gyventojų ratas (virtuvė ↔ sofa ↔ miegamasis). Nepasiekiama – kartojama be baldų:
// pasiekiama → kaltė „baldai“, ne → „planas“. Rezultatas: docs/reports/ejimas33/pasiekiamumas-npc.md ir .json.
// Greitai – 18 šablonų; EJ_VISI=1 – visi. Tikrinama: be išimčių, su-garazu-180 visi kambariai pasiekiami, be vidaus durų – randama (planas).
// Paleidimas: node tests/ejimas-pasiekiamumas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const all = await pg.evaluate(() => N.TEMPLATES.map((t) => ({ id: t.id, name: t.name })));
  const must = ['su-garazu-180', 'dviaukstis-180'];
  const list = process.env.EJ_VISI ? all : must.map((id) => all.find((t) => t.id === id)).filter(Boolean).concat(all.filter((t) => !must.includes(t.id)).slice(0, 16));
  const open = async (id) => {
    await pg.evaluate((t) => N.App.newFromTemplate(t), id);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 60000 });
    await pg.evaluate(() => N.App.setCamType('third'));
    await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 30000 });
  };
  const res = [];
  for (const t of list) {
    const t0 = Date.now();
    try {
      await open(t.id);
      const r = await pg.evaluate(() => N.Ejimas.reachReport(N.App.v3));
      res.push({ id: t.id, name: t.name, ms: Date.now() - t0, ...r });
      const bad = r.rooms.filter((q) => !q.ok), lbad = r.life.filter((q) => !q.ok);
      console.log((bad.length || lbad.length ? 'INFO ' : '     ') + t.id + ': kambarių ' + (r.rooms.length - bad.length) + '/' + r.rooms.length + (bad.length ? ' (nepasiekiama: ' + bad.map((q) => q.name + ' – ' + q.why + ' [' + q.blame + ']').join('; ') + ')' : '') + (lbad.length ? ', gyventojų rato: ' + lbad.map((q) => q.who + ' ' + q.from + '→' + q.to).join(', ') : '') + ', ' + (Date.now() - t0) + ' ms');
    } catch (e) { res.push({ id: t.id, name: t.name, error: String(e.message || e).slice(0, 200) }); console.log('KLAIDA ' + t.id + ': ' + e.message); }
  }
  chk(res.every((q) => !q.error), 'ataskaita be išimčių (' + res.length + ' šablonų)', res.filter((q) => q.error));
  const sg = res.find((q) => q.id === 'su-garazu-180');
  chk(sg && sg.entry && !sg.entry.garage && sg.rooms.length >= 10 && sg.rooms.every((q) => q.ok) && sg.life.every((q) => q.ok), 'su-garazu-180: įėjimas pro lauko duris, visi kambariai ir gyventojų ratas pasiekiami', sg && { entry: sg.entry, bad: sg.rooms.filter((q) => !q.ok) });
  const dv = res.find((q) => q.id === 'dviaukstis-180');
  chk(dv && dv.rooms.some((q) => q.level === 1 && q.ok && q.m > 5), 'dviaukstis-180: 2 aukšto kambariai pasiekiami laiptais', dv && dv.rooms.filter((q) => q.level === 1).map((q) => [q.name, q.ok, q.m]));
  // kontrolinis: be vidaus durų – nepasiekiama, kaltė „planas“
  await open('su-garazu-180');
  await pg.evaluate(() => { const p = N.App.p; p.openings = p.openings.filter((o) => !(o.kind === 'door' && !(N.Arch && N.Arch.isGarageDoor(o)) && !((N.DOOR_TYPES[o.type] || {}).ext))); N.App.commit(); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 }); await pg.waitForTimeout(600);
  const ctl = await pg.evaluate(() => N.Ejimas.reachReport(N.App.v3));
  const cb = ctl.rooms.filter((q) => !q.ok);
  chk(cb.length >= 3 && cb.every((q) => q.blame === 'planas'), 'kontrolinis (be vidaus durų): randama, kaltė „planas“', cb.map((q) => q.name + ':' + q.blame));
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  // ataskaita
  const ok = res.filter((q) => !q.error);
  const nR = ok.reduce((a, q) => a + q.rooms.length, 0), nB = ok.reduce((a, q) => a + q.rooms.filter((r) => !r.ok).length, 0);
  const nL = ok.reduce((a, q) => a + q.life.length, 0), nLB = ok.reduce((a, q) => a + q.life.filter((r) => !r.ok).length, 0);
  const md = ['# Pasiekiamumas gyventojų maršrutų ieškikliu (ĖJIMAS 33 → Kokybė)', '',
    'Generuoja `node tests/ejimas-pasiekiamumas.js` (EJ_VISI=1 – visi šablonai). Tas pats ieškiklis, kuriuo eina gyventojai ir „spustelėk ir eik“ (P `_routeIn` → `_gridRoute`; atkarpos tikrinamos `_clearPath` su 16 cm atstumu nuo sienų ir baldų; kiti aukštai – laiptais). Nuo įėjimo (lauko durys, pirmiausia ne garažo) iki laisvos vietos kiekviename vidaus kambaryje. Nepasiekiama – kartojama be baldų: pasiekiama → **baldai**, ne → **planas**.', '',
    'Skirtumas nuo `kokybe-pasiekiamumas` (paieška platyn 15 cm tinkleliu per `_collide`): čia – tikras maršrutas, kurį figūra ar gyventojas nueitų; jei platyn pasiekiama, o čia ne – ieškiklio (P) klaida.', '',
    `Šablonų: ${ok.length}; kambarių: ${nR - nB}/${nR} pasiekiami; gyventojų rato maršrutų: ${nL - nLB}/${nL}.`, '',
    '| Šablonas | Kambariai | Nepasiekiami (priežastis, kaltė) | Gyventojų ratas |', '|---|---|---|---|'];
  for (const q of res) {
    if (q.error) { md.push(`| ${q.id} | – | klaida: ${q.error} | – |`); continue; }
    const bad = q.rooms.filter((r) => !r.ok), lb = q.life.filter((r) => !r.ok);
    md.push(`| ${q.id} | ${q.rooms.length - bad.length}/${q.rooms.length} | ${bad.map((r) => `${r.name} (${r.level + 1} a.; ${r.why}; ${r.blame})`).join('; ') || '–'} | ${q.life.length ? (lb.length ? lb.map((r) => `${r.who}: ${r.from} → ${r.to}`).join('; ') : 'visi ' + q.life.length) : 'nėra tikslų'} |`);
  }
  fs.writeFileSync(path.join(OUT, 'pasiekiamumas-npc.md'), md.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'pasiekiamumas-npc.json'), JSON.stringify(res.map((q) => ({ id: q.id, entry: q.entry, rooms: q.rooms, life: q.life, error: q.error })), null, 1));
  console.log('EJIMAS-PASIEKIAMUMAS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN) + ' (kambarių ' + (nR - nB) + '/' + nR + ', gyventojų rato ' + (nL - nLB) + '/' + nL + ')');
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

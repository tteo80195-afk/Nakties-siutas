/* STATYB: skirtukas „Normos“ – kiekviena N.Norms.checklist patikra su teisės akto punkto nuoroda ir skaičiavimu; paprastoje versijoje nieko nesikeičia.
   Tikrinama: visos patikros turi nuorodą; būsenos = N.Norms būsenos; energijos skaičiavimo grandinė suveda (Htr = Σ U·A + tilteliai, H = Htr + Hve,
   Qh = nuostoliai − η·pritekėjimai, C1 = QPRn / QNPRn, Kers = ren / neren); pažeidimas rodomas su reikšme ir riba. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.norms && N.Norms, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1500);
  const L = await pg.evaluate(() => { const p = N.App.p, L = N.Statyb.norms(p), cl = N.Norms.checklist(p), e = N.Norms.energy(p); const en = L.find((c) => c.codes.includes('energy')), E = e.el;
    return { n: L.length, ncl: cl.length, same: L.every((c, i) => c.state === cl[i].state && c.name === cl[i].name), refs: L.filter((c) => c.ref && c.ref.length > 15).length, str: L.filter((c) => /STR \d\.\d\d\.\d\d/.test(c.ref)).length, todo: L.some((c) => /TODO/.test(JSON.stringify(c))), calc: L.filter((c) => c.calc).map((c) => c.codes[0]), states: L.map((c) => c.state),
      en: en && { lines: en.calc.lines.length, rows: en.calc.rows.length, c1: en.calc.lines.find((x) => /^7\./.test(x)), last: en.calc.lines[en.calc.lines.length - 1] },
      id: { htr: Math.abs(Object.keys(E).reduce((s, k) => s + (E[k].ua || 0), 0) + e.Hbridge - e.Htr), h: Math.abs(e.Htr + e.Hve - e.H), qh: Math.abs(e.loss - e.util * e.gains - e.Qh), c1: Math.abs(e.QPRn / e.QNPRn - e.C1), kers: Math.abs(e.renP / e.nrenP - e.Kers) },
      height: L.find((c) => c.codes.includes('height')).calc, area: L.find((c) => c.codes.includes('area')).calc, site: L.find((c) => c.codes.includes('cover')).calc, rooms: p.rooms.filter((r) => !N.isOutdoor(r)).length }; });
  chk(L.n === L.ncl && L.n >= 30 && L.same, `visos ${L.n} patikros iš N.Norms.checklist, būsenos tos pačios`, [L.n, L.ncl]);
  chk(L.refs === L.n && L.str >= L.n - 8 && !L.todo, `kiekviena patikra turi teisės akto nuorodą (${L.refs} / ${L.n}; iš jų su STR punktu ${L.str}), be kūrėjų žymų`, L);
  chk(L.calc.includes('energy') && L.calc.includes('height') && L.calc.includes('area') && L.calc.includes('cover') && L.calc.length >= 6, `skaičiavimo išklotinės: ${L.calc.join(', ')}`);
  chk(L.id.htr < 0.01 && L.id.h < 0.01 && L.id.qh < 0.5 && L.id.c1 < 1e-6 && L.id.kers < 1e-6, 'energijos grandinė suveda: Htr = Σ U·A + tilteliai, H = Htr + Hve, Qh = nuostoliai − η × pritekėjimai, C1 = QPRn / QNPRn, Kers = ren / neren', L.id);
  chk(L.en && L.en.lines >= 10 && L.en.rows >= 6 && /C1 = QPRn \/ QNPRn = [\d ]+ \/ [\d ]+ = 0,\d{3}/.test(L.en.c1) && /ne energinio naudingumo sertifikatas/.test(L.en.last), 'energinė klasė: atitvarų lentelė (A, U, U·A) ir 10 žingsnių su skaičiais; pažymėta „ne sertifikatas“', L.en);
  chk(L.height.rows.length === L.rooms && L.height.rows.every((r) => /^\d,\d\d/.test(r[1]) && /≥ 2,[25]0/.test(r[2])) && L.area.rows.length >= 4 && L.area.rows.every((r) => /≥/.test(r[2])), `patalpų aukščiai (${L.height.rows.length}) ir plotai (${L.area.rows.length}) su ribomis`, [L.height.rows[0], L.area.rows[0]]);
  chk(L.site.rows.length >= 6 && L.site.rows.some((r) => /Užstatymo tankis/.test(r[0]) && /%/.test(r[1]) && /≤/.test(r[2])), 'sklypo rodikliai: užstatymo tankis, atstumai iki ribų su ribomis', L.site.rows.slice(0, 3));
  // langas
  await pg.evaluate(() => N.Statyb.open(N.App, 'norms')); await pg.waitForTimeout(500);
  const D = await pg.evaluate(() => ({ tab: [...document.querySelectorAll('.statyb [role="tab"]')].some((x) => x.textContent === 'Normos'), det: document.querySelectorAll('.statyb details[data-norm]').length, refs: [...document.querySelectorAll('.statyb [data-ref]')].filter((x) => x.textContent.length > 15).length, calc: document.querySelectorAll('.statyb [data-calc]').length, pre: /ne ekspertizė/.test(document.querySelector('.statyb .st-pre').textContent), flags: document.querySelectorAll('.statyb details > summary .st-flag').length }));
  chk(D.tab && D.det === L.n && D.refs === L.n && D.calc >= 6 && D.flags === L.n && D.pre, `lange: ${D.det} patikros, visos su nuoroda ir būsena, ${D.calc} su skaičiavimu; pažymėta „ne ekspertizė“`, D);
  // pažeidimas: miegamasis susiaurinamas – radinys su reikšme ir riba, patikra išskleista
  const V = await pg.evaluate(async () => { const A = N.App, p = A.p, r = p.rooms.find((x) => x.type === 'bedroom' || x.type === 'kids'); const xs = r.pts.map((q) => q[0]), ys = r.pts.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); r.pts = [[x0, y0], [x0 + 200, y0], [x0 + 200, y0 + 300], [x0, y0 + 300]]; A.commit(); await new Promise((q) => setTimeout(q, 900)); N.Statyb.open(A, 'norms'); await new Promise((q) => setTimeout(q, 400));
    const L = N.Statyb.norms(p), badL = L.filter((c) => c.state === 'neatitinka'); return { bad: badL.map((c) => ({ name: c.name, items: c.items.map((f) => [f.title, f.val, f.lim]) })), open: [...document.querySelectorAll('.statyb details[data-state="neatitinka"]')].every((d) => d.open), finds: document.querySelectorAll('.statyb table[data-finds] tbody tr').length, clBad: N.Norms.checklist(p).filter((c) => c.state === 'neatitinka').length }; });
  chk(V.bad.length >= 1 && V.bad.length === V.clBad && V.finds >= 1 && V.open, `per mažas kambarys (2 × 3 m): ${V.bad.map((x) => x.name).join('; ')} – „neatitinka“, patikra išskleista, radiniai lentelėje`, V);
  chk(V.bad.some((c) => c.items.some((f) => f[1] && f[2])), 'radinys rodomas su išmatuota reikšme ir riba', V.bad.map((c) => c.items));
  // paprasta versija: skirtuko nėra; N.Norms sąrašas tas pats (vienas paprastas sakinys „plain“ kiekvienai patikrai)
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('simple', true); }); await pg.waitForTimeout(600);
  const SM = await pg.evaluate(() => { const cl = N.Norms.checklist(N.App.p); return { menu: getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display, dlg: !!document.querySelector('.statyb'), plain: cl.every((c) => c.plain && c.plain.length > 20), bad: cl.filter((c) => c.state === 'neatitinka').length }; });
  chk(SM.menu === 'none' && SM.plain && SM.bad === V.clBad, 'paprastoje versijoje: statybininko skirtuko nėra, patikros tos pačios, kiekviena turi vieną paprastą sakinį', SM);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB NORMOS: KLAIDA ${bad}` : `STATYB NORMOS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}

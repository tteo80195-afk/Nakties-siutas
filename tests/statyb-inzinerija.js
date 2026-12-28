/* STATYB: skirtukas „Inžinerija“ – suvestinė iš N.Eng (engineering.js). Tikrinama, kad esamas modelis dengia visą sąrašą (šildymas, vėdinimas,
   vandentiekis ir nuotekos, elektra), suvestinės kiekiai = modelio kiekiai, taškai perkeliami, kiekiai patenka į sąmatą (KAINOS), sluoksniai
   įjungiami atskirai plane ir 3D, o paprastoje versijoje skirtuko nėra. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.mep && N.Eng, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1500);
  const M = await pg.evaluate(() => { const p = N.App.p, M = N.Statyb.mep(p), d = N.Eng.view(p); const q = (id, re) => { const r = M.systems.find((s) => s.id === id).rows.find((x) => re.test(x.name)); return r ? r.qty : null; }; const cnt = (k, t) => d[k].filter((x) => x.k === 'pt' && x.t === t).length;
    return { ids: M.systems.map((s) => s.id), src: q('heat', /šaltinis/), man: q('heat', /kolektoriai/), loops: q('heat', /kontūrai/), loopM: q('heat', /vamzdis/), rads: q('heat', /Radiatoriai/), unit: q('vent', /Rekuperatorius/), supM: q('vent', /Tiekimo ortakiai/), extM: q('vent', /Ištraukimo ortakiai/), supP: q('vent', /Tiekimo taškai/), extP: q('vent', /Ištraukimo taškai/),
      stack: q('plumb', /stovai Ø110/), fix: q('plumb', /Prietaisų/), cold: q('plumb', /Šalto/), sewer: q('plumb', /Nuotekų vamzdžiai/), panel: q('elec', /skydas/), grp: q('elec', /Grupės/), sock: q('elec', /Rozetės/), sw: q('elec', /Jungikliai/), li: q('elec', /Šviestuvų/),
      raw: { man: cnt('heat', 'hman'), loopRooms: cnt('heat', 'loop'), unit: cnt('vent', 'unit'), supP: cnt('vent', 'sup'), extP: cnt('vent', 'ext'), stack: cnt('plumb', 'stack'), fix: cnt('plumb', 'fix'), panel: cnt('elec', 'panel'), circ: d.circuits.length, lightGroups: d.circuits.filter((c) => c.kind === 'light').length, sewerLen: d.plumb.filter((x) => x.k === 'ln' && x.t === 'sewer').reduce((s, x) => s + x.len, 0) / 100 },
      rooms: M.rooms, slope: /Ø50 – 2 %, Ø110 – perdangoje 1 %, grunte po žemiausio aukšto grindimis 2 %/.test(M.systems[2].calc), est: M.est, types: p.rooms.map((r) => r.type) }; });
  chk(M.ids.join() === 'heat,vent,plumb,elec', 'keturios sistemos: šildymas, vėdinimas, vandentiekis ir nuotekos, elektra', M.ids);
  chk(M.src === 1 && M.man === M.raw.man && M.man >= 1 && M.loops >= M.raw.loopRooms && M.loopM > 100 && M.rads != null, `šildymas: šaltinis, kolektoriai ${M.man}, grindinio šildymo kontūrai ${M.loops} (${M.loopM} m), radiatoriai ${M.rads}`, M);
  chk(M.unit === 1 && M.supM > 5 && M.extM > 5 && M.supP === M.raw.supP && M.extP === M.raw.extP && M.supP >= 3 && M.extP >= 3, `vėdinimas: rekuperatorius, ortakiai ${M.supM.toFixed(1)} + ${M.extM.toFixed(1)} m, tiekimo taškai ${M.supP}, ištraukimo ${M.extP}`);
  chk(M.stack === M.raw.stack && M.stack >= 1 && M.fix === M.raw.fix && M.fix >= 5 && M.cold > 5 && Math.abs(M.sewer - M.raw.sewerLen) < 0.01 && M.slope, `vandentiekis ir nuotekos: stovai ${M.stack}, prietaisų taškai ${M.fix}, nuotekų ${M.sewer.toFixed(1)} m, nuolydžiai nurodyti`);
  chk(M.panel === 1 && M.grp === M.raw.circ && M.grp >= 8 && M.sock >= 20 && M.sw >= 5 && M.li >= 8 && M.raw.lightGroups >= 2, `elektra: skydas, grupės ${M.grp} (šviestuvų grupės ${M.raw.lightGroups}), rozetės ${M.sock}, jungikliai ${M.sw}, šviestuvai ${M.li}`);
  // pagal kambarių paskirtį: tiekimas – gyvenamosiose, ištraukimas – šlapiose; kontūrai, rozetės ir jungikliai – kiekviename kambaryje
  const byType = (re) => M.rooms.filter((r, i) => re.test(M.types[i] || ''));
  const R = await pg.evaluate(() => { const p = N.App.p, M = N.Statyb.mep(p); return M.rooms.map((r) => Object.assign({ type: p.rooms.find((x) => x.id === r.id).type }, r)); });
  const bed = R.filter((r) => r.type === 'bedroom' || r.type === 'living'), wet = R.filter((r) => r.type === 'bath' || r.type === 'wc');
  chk(bed.length >= 2 && bed.every((r) => r.sup >= 1) && wet.length >= 1 && wet.every((r) => r.ext >= 1 && r.sup === 0), 'vėdinimo taškai pagal paskirtį: gyvenamosiose – tiekimas, vonioje ir WC – ištraukimas', R.map((r) => [r.type, r.sup, r.ext]));
  chk(bed.every((r) => r.loops >= 1 && r.sockets >= 2 && r.switches >= 1 && r.lights >= 1) && wet.every((r) => r.fix >= 1), 'kiekviename gyvenamajame kambaryje – šildymo kontūras, rozetės, jungiklis, šviestuvas; šlapiose patalpose – vandens taškai', R.map((r) => [r.type, r.loops, r.sockets, r.switches, r.lights, r.fix]));
  // kiekiai sąmatoje (KAINOS): inžinerijos eilutės iš to paties modelio; pašalinus rozetę – sąmata mažėja; perkėlus – taškas lieka perkeltas
  const E = await pg.evaluate(() => { const A = N.App, p = A.p; const tot = () => N.estimate(p, { extras: false }).lines.filter((l) => /^ELE-/.test(l.id || '')).reduce((s, l) => s + (+l.t || 0), 0), dif = () => (N.estimate(p, { extras: false }).lines.find((l) => l.id === 'INZ-73') || {}).qty; const e0 = tot(), d0 = dif(); const lines = N.estimate(p, { extras: false }).lines.filter((l) => /^ELE-|^INZ-|^VED-|^VAN-/.test(l.id || '')).length;
    p.eng = N.Eng.regen(p); A.commit(); const d = p.eng, s = d.elec.filter((x) => x.t === 'socket').pop(); const before = [s.x, s.y];
    N.Eng.dragTo(p, { id: s.id, orig: [s.x, s.y], start: [s.x, s.y] }, [s.x + 60, s.y], true); A.commit(); const s2 = N.Eng.find(p, s.id), moved = [s2.x, s2.y];
    const e1 = tot(); N.Eng.remove(p, s.id); A.commit(); const e2 = tot(); const M2 = N.Statyb.mep(p);
    return { e0, e1, e2, d0, d2: dif(), lines, before, moved, edited: M2.edited, sockPts: p.eng.elec.filter((x) => x.t === 'socket').length, est: M2.est }; });
  chk(E.lines >= 15 && M.est && M.est.total > 5000, `kiekiai sąmatoje per KAINAS: ${E.lines} inžinerijos eilutės, etapas „Inžinerinės sistemos“ ${Math.round(M.est.total)} €`, E);
  chk(Math.abs(E.moved[0] - E.before[0]) > 10 || Math.abs(E.moved[1] - E.before[1]) > 10, 'tašką galima perkelti (rozetė pasislinko)', E);
  chk(E.e2 < E.e1 && E.e1 === E.e0 && E.edited, `pašalinus rozetę elektros eilutės sąmatoje sumažėja (${Math.round(E.e1)} → ${Math.round(E.e2)} €), suvestinė rodo „pakeista rankomis“`, E);
  chk(E.d2 === E.d0, `pašalinus rozetę difuzorių (INZ-73) kiekis nesikeičia (${E.d0} → ${E.d2}) – P pataisė Eng.remove`, E);
  // langas: skirtukas, lentelės, mygtukai įjungia TIK tos sistemos sluoksnį plane ir 3D
  await pg.evaluate(() => N.Statyb.open(N.App, 'mep')); await pg.waitForTimeout(400);
  const D = await pg.evaluate(() => ({ tabs: [...document.querySelectorAll('.statyb [role="tab"]')].map((x) => x.textContent), tables: [...document.querySelectorAll('.statyb table[data-mep]')].map((x) => x.dataset.mep + ':' + x.querySelectorAll('tbody tr').length), pre: /ne darbo projektas/.test(document.querySelector('.statyb .st-pre').textContent), btn: document.querySelectorAll('.statyb [data-sx]:not([data-sx="sheet"]):not([data-sx="lapai"])').length, sheets: document.querySelectorAll('.statyb [data-sx="sheet"]').length, pdf: document.querySelectorAll('.statyb [data-sx="lapai"]').length }));
  chk(D.tabs.includes('Inžinerija') && ['heat', 'vent', 'plumb', 'elec', 'rooms'].every((k) => D.tables.some((t) => t.indexOf(k + ':') === 0)) && D.btn === 8 && D.sheets >= 9 && D.pdf === 1 && D.pre, 'lange – skirtukas „Inžinerija“: 4 sistemų lentelės, lentelė pagal kambarius, pažymėta „pasiūlymas, ne darbo projektas“', D);
  await pg.click('.statyb [data-sx="plan"][data-sys="vent"]'); await pg.waitForTimeout(700);
  const P1 = await pg.evaluate(() => ({ open: document.getElementById('dlg').open, on: N.App.engOn, L: N.App.engLayers, svg: document.getElementById('svg').innerHTML.length }));
  chk(!P1.open && P1.on && P1.L.vent && !P1.L.elec && !P1.L.plumb && !P1.L.heat, '„Rodyti plane“ – įjungtas tik vėdinimo sluoksnis', P1);
  await pg.evaluate(() => N.Statyb.open(N.App, 'mep')); await pg.waitForTimeout(300);
  await pg.click('.statyb [data-sx="v3"][data-sys="heat"]'); await pg.waitForTimeout(1500);
  const P3 = await pg.evaluate(() => { const m = N.App.v3.mep; return m ? { on: m.on, L: m.L } : null; });
  chk(P3 && P3.on && P3.L.heat && !P3.L.water && !P3.L.vent && !P3.L.cable, '„Rodyti 3D“ – įjungtas tik šildymo sluoksnis', P3);
  // paprasta versija: statybininko lango (ir skirtuko) mygtukų nėra; inžinerijos modelis ir kaina tie patys
  const eB = await pg.evaluate(() => Math.round(N.estimate(N.App.p, { extras: false }).total * 100));
  await pg.evaluate(() => { N.App.v3.mepSet({ on: false }); N.UIStart.setVersion('simple', true); }); await pg.waitForTimeout(600);
  const Sm = await pg.evaluate(() => ({ menu: getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display, est: Math.round(N.estimate(N.App.p, { extras: false }).total * 100), pts: N.App.p.eng.elec.length }));
  chk(Sm.menu === 'none' && Sm.est === eB, 'paprastoje versijoje statybininko lango nėra, inžinerijos modelis ir kaina tie patys', [Sm, eB]);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB INŽINERIJA: KLAIDA ${bad}` : `STATYB INŽINERIJA: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}

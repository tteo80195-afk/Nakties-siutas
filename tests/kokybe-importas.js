#!/usr/bin/env node
/* KOKYBĖ (e1228): svetimas ar sugadintas projektas (importas, #perziura nuoroda, pastabų failas, pilna saugykla).
   Žyma nekenksminga – tik nustato window.__xss. Paleidimas: node tests/kokybe-importas.js */
const fs = require('fs'), path = require('path');
const L = require('./kokybe/lib');
const R = L.checker('kokybe-importas');
const tag = (k) => `"><img src=x onerror="window.__xss=(window.__xss||'')+'${k};'">`;
(async () => {
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden', 'projects', 'mansarda.json')));
  const copy = () => JSON.parse(JSON.stringify(base));
  const A = await L.open(), pg = A.pg; pg.setDefaultTimeout(0);
  const hit = () => pg.evaluate(() => window.__xss || '');
  const ready = async () => { await pg.waitForFunction(() => window.N && N.App && N.Store && N.Store.ready, null, { timeout: 120000 }); await pg.waitForTimeout(2500); };
  const imp = async (obj) => {
    await pg.evaluate((t) => { if (!N.App.p) N.App.setProject(N.newProject(), true); N.App.showStart(false); N.App.jsonDialog(); document.querySelector('#d-json').value = t; document.querySelector('#dlg button[value="load"]').click(); }, JSON.stringify(obj));
    await pg.waitForTimeout(2500);
  };
  // 1: elemento id iš importuoto failo
  for (const kind of ['items', 'rooms', 'openings']) {
    await pg.evaluate(() => { window.__xss = ''; localStorage.clear(); }); await pg.reload(); await ready();
    const q = copy(); if (!q[kind] || !q[kind].length) continue; q[kind][0].id = tag(kind);
    await imp(q); const now = await hit(); await pg.reload(); await ready(); const after = await hit();
    // vertinama tik šio atvejo žyma – ankstesnis projektas lieka saugykloje (įrašomas prieš perkrovimą)
    const n1 = now.includes(kind + ';'), n2 = after.includes(kind + ';');
    R.chk(!n1 && !n2, `importas: ${kind}[0].id nevykdo JS (importuojant ${n1 ? 'VYKDO' : 'ne'}, po perkrovimo ${n2 ? 'VYKDO' : 'ne'})`, 'P');
  }
  // 2: peržiūros nuoroda
  const v = copy(); v.id = 'pv'; v.items[0].id = tag('link');
  await pg.evaluate(() => localStorage.clear());
  await pg.goto(A.url + '#perziura=j' + Buffer.from(JSON.stringify(v)).toString('base64url')); await pg.reload(); await ready(); await pg.waitForTimeout(2000);
  const h2 = await hit(); R.chk(!h2.includes('link;'), `nuoroda #perziura: daikto id nevykdo JS (${h2.includes('link;') ? 'VYKDO' : 'ne'})`, 'P');
  await pg.goto(A.url); await pg.evaluate(() => { localStorage.clear(); window.__xss = ''; }); await pg.reload(); await ready();
  // 3: svečio pastabų failas
  const h3 = await pg.evaluate(async ([b, pay]) => {
    const app = N.App; app.setProject(b, true); app.showStart(false); const r = app.p.rooms[0];
    N.RFI.importJSON(app.p, JSON.stringify({ notes: [{ id: 'g1', nr: pay, ref: { kind: 'room', id: r.id, level: 0 }, state: 'atvira', text: 't', author: 'a', created: 1, log: [] }] }));
    N.RFI.dialog(app); await new Promise((s) => setTimeout(s, 800)); return window.__xss || '';
  }, [copy(), tag('rfiNr')]);
  R.chk(!h3.includes('rfiNr;'), `pastabų failas: notes[].nr nevykdo JS (${h3.includes('rfiNr;') ? 'VYKDO' : 'ne'})`, 'P');
  await pg.reload(); await ready();
  // 4: pilna saugykla – negali būti rodoma „išsaugota“
  const q4 = await pg.evaluate(async (b) => {
    const app = N.App; b.name = 'SENAS'; b.id = 'pq'; app.setProject(b, true); app.showStart(false); await new Promise((s) => setTimeout(s, 1500)); const id = app.p.id;
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, val) { if (k.startsWith('nk-p-')) throw new DOMException('full', 'QuotaExceededError'); return orig.call(this, k, val); };
    app.p.name = 'NAUJAS'; app.commit(); app.save(); await new Promise((s) => setTimeout(s, 1800));
    Storage.prototype.setItem = orig;
    return { ui: (document.querySelector('#saved') || {}).textContent || '', stored: JSON.parse(localStorage.getItem('nk-p-' + id)).name };
  }, copy());
  R.chk(q4.stored === 'NAUJAS' || !/išsaugota/i.test(q4.ui) || /neišsaugota|nepavyko/i.test(q4.ui), `pilna saugykla: ekrane „${q4.ui}“, saugykloje „${q4.stored}“`, 'P');
  // 5: pakeitimas ir iškart kitas projektas
  const q5 = await pg.evaluate(async ([a, c]) => {
    const app = N.App, w = (m) => new Promise((s) => setTimeout(s, m));
    a.id = 'pa'; a.name = 'A-senas'; c.id = 'pb'; c.name = 'B'; app.setProject(a, true); await w(1500);
    app.p.name = 'A-pakeistas'; app.commit(); await w(100); app.setProject(c, true); await w(1800);
    return JSON.parse(localStorage.getItem('nk-p-pa')).name;
  }, [copy(), copy()]);
  R.chk(q5 === 'A-pakeistas', `perjungus projektą per 0,1 s pakeitimas išlieka (saugykloje „${q5}“)`, 'P');
  R.summary(); await A.close();
})().catch((e) => { console.log('KOKYBE-IMPORTAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

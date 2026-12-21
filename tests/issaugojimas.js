// Išsaugojimas (11 sritis, agentas F): automatinis išsaugojimas (laikas), atkūrimas perkrovus, versijos (pavadinta, automatinė,
// palyginimas, atkūrimas), „Išsaugota paskyroje“ kelias (claude.ai artefakto db – testuose nepasiekiama, todėl imituojama
// window.claude.use('db' | 'user') su tuo pačiu API: collection().get(), doc().get/set/delete) ir konfliktai (dvi kortelės / kitas įrenginys).
// Naudojimas: node tests/issaugojimas.js   (serveris listen(0))
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const res = {};

// claude.ai db imitacija: duomenys localStorage rakte „__mockdb“ (išlieka perkrovus), kiekvienas kreipinys – 120 ms delsa
const MOCK = () => {
  const KEY = '__mockdb', LAT = 120;
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const put = (o) => localStorage.setItem(KEY, JSON.stringify(o));
  const wait = (v) => new Promise((r) => setTimeout(() => r(v), LAT));
  window.__mockOps = [];
  const db = {
    collection(path) {
      return {
        async get() { window.__mockOps.push('list ' + path); const o = all(); return wait({ docs: Object.keys(o).filter((k) => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map((k) => ({ id: k.slice(path.length + 1), data: () => o[k] })) }); },
        doc(id) {
          const k = path + '/' + id;
          return {
            async get() { window.__mockOps.push('get ' + k); const o = all(); return wait({ exists: k in o, data: () => o[k], metadata: {} }); },
            async set(v) { window.__mockOps.push('set ' + k); const o = all(); o[k] = JSON.parse(JSON.stringify(v)); put(o); return wait(true); },
            async delete() { window.__mockOps.push('del ' + k); const o = all(); delete o[k]; put(o); return wait(true); },
          };
        },
      };
    },
  };
  window.claude = { use: async (what) => (what === 'db' ? db : what === 'user' ? { id: async () => 'u-test' } : null) };
};

async function open(ctx, port) {
  const pg = await ctx.newPage({ viewport: { width: 1440, height: 900 } });
  pg._errs = [];
  pg.on('pageerror', (e) => pg._errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) pg._errs.push(m.text()); });
  await pg.goto(`http://localhost:${port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => N.App && N.Store && N.Store.ready, null, { timeout: 90000 });
  return pg;
}
const savedText = (pg) => pg.evaluate(() => document.getElementById('saved').textContent);
// keičia pirmos patalpos pavadinimą ir matuoja, per kiek laiko pakeitimas pasiekia saugyklą
async function editAndTime(pg, name, cloud) {
  return pg.evaluate(async ({ name, cloud }) => {
    const A = N.App, id = A.p.id, t0 = performance.now();
    A.p.rooms[0].name = name; A.commit();
    const s0 = document.getElementById('saved').textContent;
    const stored = () => {
      if (cloud) { try { const o = JSON.parse(localStorage.getItem('__mockdb') || '{}'); const d = o['data/users/u-test/' + id]; return d && JSON.parse(d.json).rooms[0].name === name; } catch (e) { return false; } }
      const l = N.LS.get('nk-p-' + id); return l && l.rooms[0].name === name;
    };
    while (!stored() && performance.now() - t0 < 10000) await new Promise((r) => setTimeout(r, 20));
    const ms = performance.now() - t0;
    while (/Saugoma/.test(document.getElementById('saved').textContent) && performance.now() - t0 < 10000) await new Promise((r) => setTimeout(r, 20));
    return { ms: Math.round(ms), during: s0, after: document.getElementById('saved').textContent, id };
  }, { name, cloud });
}

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

  /* ---------- 1. Naršyklė (be paskyros) ---------- */
  console.log('1. Naršyklė');
  const ctx = await b.newContext();
  let pg = await open(ctx, port);
  await pg.evaluate(() => { localStorage.clear(); });
  await pg.reload(); await pg.waitForFunction(() => N.App && N.Store && N.Store.ready, null, { timeout: 90000 });
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 }); // šablonų kortelės sukuriamos po pirmo pradžios ekrano kadro (FABLE-A krovimas)
  await pg.evaluate(() => document.querySelector('[data-tpl="seimos-100"]').click());
  await pg.waitForFunction(() => N.App.p && document.getElementById('start').hidden, null, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  const e1 = await editAndTime(pg, 'Svetainė A', false);
  res.local = e1;
  chk(/Saugoma/.test(e1.during) && /naršyklėje/.test(e1.after) && e1.ms < 2000, `automatinis išsaugojimas: „${e1.during}“ → „${e1.after}“ per ${e1.ms} ms (atidėjimas 0,9 s nuo paskutinio pakeitimo)`);
  // kelis pakeitimus iš eilės sujungia į vieną įrašą
  const burst = await pg.evaluate(async () => {
    const A = N.App, id = A.p.id; let writes = 0;
    const orig = N.Store.save.bind(N.Store); N.Store.save = async (p) => { writes++; return orig(p); };
    for (let i = 0; i < 6; i++) { A.p.rooms[0].name = 'Svetainė B' + i; A.commit(); await new Promise((r) => setTimeout(r, 150)); }
    await new Promise((r) => setTimeout(r, 1600));
    N.Store.save = orig;
    return { writes, name: N.LS.get('nk-p-' + id).rooms[0].name };
  });
  chk(burst.writes === 1 && burst.name === 'Svetainė B5', `6 pakeitimai per 0,9 s – vienas įrašas (${burst.writes}), išsaugota paskutinė būsena`);
  // perkrovus – atkuriamas tas pats projektas
  const before = await pg.evaluate(() => ({ id: N.App.p.id, rooms: N.App.p.rooms.length, name: N.App.p.rooms[0].name }));
  await pg.reload(); await pg.waitForFunction(() => N.App.p && !document.getElementById('start').hidden && document.querySelector('#start .us-contb'), null, { timeout: 90000 }); await pg.click('#start .us-contb'); await pg.waitForFunction(() => document.getElementById('start').hidden); // kritikas 4 (1): pradžia lieka – „Tęsti projektą …“
  const after = await pg.evaluate(() => ({ id: N.App.p.id, rooms: N.App.p.rooms.length, name: N.App.p.rooms[0].name, saved: document.getElementById('saved').textContent }));
  chk(after.id === before.id && after.rooms === before.rooms && after.name === 'Svetainė B5', `perkrovus atkurta: ${after.rooms} patalpos, „${after.name}“, ${after.saved}`);

  // versijos: pavadinta → pakeitimas → palyginimas → atkūrimas
  await pg.evaluate(() => N.App.versionsDialog());
  await pg.waitForSelector('#d-vl');
  await pg.fill('#d-vl', 'Prieš keičiant planą');
  await pg.click('#dlgf [value="save"]');
  await pg.waitForTimeout(500);
  const nRooms0 = await pg.evaluate(() => N.App.p.rooms.length);
  await pg.evaluate(() => { const A = N.App; const i = A.p.rooms.findIndex((r) => r.type === 'bedroom'); A.p.rooms.splice(i, 1); A.commit(); });
  await pg.waitForTimeout(1300);
  await pg.evaluate(() => N.App.versionsDialog());
  await pg.waitForSelector('#dlgf .vr');
  const vlist = await pg.evaluate(() => [...document.querySelectorAll('#dlgf .vr b')].map((x) => x.textContent));
  const vid = await pg.evaluate(() => { const r = [...document.querySelectorAll('#dlgf .vr')].find((x) => /Prieš keičiant planą/.test(x.textContent)); return r && r.querySelector('[value^="c:"]').value; });
  await pg.click(`#dlgf [value="${vid}"]`);
  await pg.waitForSelector('#dlgf table.cmp', { timeout: 5000 });
  const cmp = await pg.evaluate(() => { const rows = [...document.querySelectorAll('#dlgf table.cmp tr')].map((tr) => [...tr.children].map((td) => td.textContent.trim())); return { patalpos: rows.find((r) => r[0] === 'Patalpos'), trukme: rows.find((r) => /trukmė/.test(r[0])), kaina: rows.find((r) => r[0] === 'Kaina') }; });
  await pg.click('#dlgf [value="r"]');
  await pg.waitForTimeout(1500);
  const rest = await pg.evaluate(async () => ({ rooms: N.App.p.rooms.length, vers: (await N.Store.listVersions(N.App.p.id)).map((v) => v.label) }));
  chk(vlist.some((x) => /Prieš keičiant planą/.test(x)), `pavadinta versija sąraše: ${vlist.join(' | ')}`);
  chk(cmp.patalpos && cmp.patalpos[1] !== cmp.patalpos[2] && cmp.trukme && /P50|Statybų trukmė/.test(cmp.trukme[0]) /* paprastoje versijoje be „P50“ žargono (kritikas 1 (14)) */, `palyginimas: patalpos ${cmp.patalpos && cmp.patalpos.slice(1).join(' → ')}, ${cmp.trukme && cmp.trukme.join(' ')}`);
  chk(rest.rooms === nRooms0 && rest.vers.some((l) => /Prieš atkuriant/.test(l)), `atkurta (${rest.rooms} patalpos), prieš tai išsaugota „Prieš atkuriant …“`);
  // automatinė kopija – ne dažniau kaip kas 20 min.
  const auto = await pg.evaluate(async () => {
    const A = N.App, id = A.p.id, n0 = (await N.Store.listVersions(id)).filter((v) => v.auto).length;
    A.p.rooms[0].name = 'Auto 1'; A.commit(); await new Promise((r) => setTimeout(r, 1500));
    const n1 = (await N.Store.listVersions(id)).filter((v) => v.auto).length;
    N.Store._lastV[id] = Date.now() - 21 * 60 * 1000; // „praėjo“ 21 min.
    A.p.rooms[0].name = 'Auto 2'; A.commit(); await new Promise((r) => setTimeout(r, 1500));
    const n2 = (await N.Store.listVersions(id)).filter((v) => v.auto).length;
    return { n0, n1, n2 };
  });
  chk(auto.n1 === auto.n0 && auto.n2 === auto.n1 + 1, `automatinė kopija: per 20 min. naujos nėra (${auto.n0} → ${auto.n1}), po 21 min. – yra (${auto.n2})`);

  // konfliktas: antra kortelė su tuo pačiu projektu
  const pg2 = await open(ctx, port);
  await pg2.waitForFunction(() => N.App.p && document.querySelector('#start .us-contb'), null, { timeout: 90000 }); await pg2.click('#start .us-contb'); await pg2.waitForFunction(() => document.getElementById('start').hidden); // kritikas 4 (1)
  await pg.waitForTimeout(500);
  await editAndTime(pg, 'Pirmos kortelės pakeitimas', false);
  const e2 = await pg2.evaluate(async () => {
    const A = N.App, id = A.p.id;
    let toast = '';
    const ot = A.toast.bind(A); A.toast = (m, ...x) => { toast = m; return ot(m, ...x); };
    A.p.rooms[1].name = 'Antros kortelės pakeitimas'; A.commit();
    await new Promise((r) => setTimeout(r, 2000));
    const v = await N.Store.listVersions(id), c = v.find((x) => /Kitos kortelės/.test(x.label));
    const stored = N.LS.get('nk-p-' + id);
    return { toast, conflictVer: c && c.label, theirs: c && JSON.parse(c.json).rooms[0].name, finalR0: stored.rooms[0].name, finalR1: stored.rooms[1].name };
  });
  res.conflictLocal = e2;
  chk(/kita kortelė/.test(e2.toast) && e2.conflictVer && e2.theirs === 'Pirmos kortelės pakeitimas', `konfliktas: antra kortelė perspėjama („${e2.toast.slice(0, 60)}…“), pirmos variantas išsaugotas versija „${e2.conflictVer}“`);
  chk(e2.finalR1 === 'Antros kortelės pakeitimas', `paskutinis įrašas – antros kortelės (paskutinis laimi, bet niekas neprarasta)`);
  res.errsLocal = pg._errs.concat(pg2._errs);
  await ctx.close();

  /* ---------- 2. „Išsaugota paskyroje“ (imituota claude.ai db) ---------- */
  console.log('2. Paskyra (imituota db)');
  const cctx = await b.newContext();
  await cctx.addInitScript(MOCK);
  pg = await open(cctx, port);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForFunction(() => N.App && N.Store && N.Store.ready, null, { timeout: 90000 });
  const mode = await pg.evaluate(() => N.Store.mode);
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 }); // šablonų kortelės sukuriamos po pirmo pradžios ekrano kadro (FABLE-A krovimas)
  await pg.evaluate(() => document.querySelector('[data-tpl="kubas-160"]').click());
  await pg.waitForFunction(() => N.App.p && document.getElementById('start').hidden, null, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  const c1 = await editAndTime(pg, 'Debesis A', true);
  res.cloud = c1;
  chk(mode === 'cloud' && /paskyroje/.test(c1.after) && c1.ms < 3000, `paskyra: režimas ${mode}, „${c1.after}“, įrašas db per ${c1.ms} ms (su 120 ms imituota delsa)`);
  await pg.evaluate(async () => { await N.Store.saveVersion(N.App.p, 'Debesies versija', false); });
  const dbKeys = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('__mockdb') || '{}')));
  chk(dbKeys.some((k) => /^data\/users\/u-test\/p/.test(k)) && dbKeys.some((k) => /^data\/users\/u-test\/v\//.test(k)), `db įrašai: projektas ir versijos (${dbKeys.length} raktai)`);
  // perkrovus be naršyklės kopijos – projektas iš paskyros
  await pg.evaluate(() => { Object.keys(localStorage).filter((k) => k.startsWith('nk-') && k !== 'nk-last').forEach((k) => localStorage.removeItem(k)); });
  await pg.reload(); await pg.waitForFunction(() => N.App.p && !document.getElementById('start').hidden && document.querySelector('#start .us-contb'), null, { timeout: 90000 }); await pg.click('#start .us-contb'); await pg.waitForFunction(() => document.getElementById('start').hidden); // kritikas 4 (1): pradžia lieka – „Tęsti projektą …“
  const cr = await pg.evaluate(async () => ({ name: N.App.p.rooms[0].name, saved: document.getElementById('saved').textContent, vers: (await N.Store.listVersions(N.App.p.id)).map((v) => v.label) }));
  chk(cr.name === 'Debesis A' && /paskyroje/i.test(cr.saved) && cr.vers.includes('Debesies versija'), `perkrovus (naršyklės kopija ištrinta) – atkurta iš paskyros: „${cr.name}“, versijos ${cr.vers.length}`);
  // kitas įrenginys pakeitė projektą paskyroje → šio įrenginio išsaugojimas perspėja ir išsaugo kito variantą
  const cc = await pg.evaluate(async () => {
    const A = N.App, id = A.p.id, k = 'data/users/u-test/' + id;
    const o = JSON.parse(localStorage.getItem('__mockdb'));
    const other = JSON.parse(o[k].json); other.rooms[0].name = 'Kito įrenginio pakeitimas'; other.updated = Date.now() + 5;
    o[k] = Object.assign({}, o[k], { updated: other.updated, json: JSON.stringify(other) });
    localStorage.setItem('__mockdb', JSON.stringify(o));
    let toast = ''; const ot = A.toast.bind(A); A.toast = (m, ...x) => { toast = m; return ot(m, ...x); };
    A.p.rooms[1].name = 'Šio įrenginio pakeitimas'; A.commit();
    await new Promise((r) => setTimeout(r, 2500));
    const v = await N.Store.listVersions(id), c = v.find((x) => /Kitos kortelės/.test(x.label));
    return { toast, ver: c && c.label, theirs: c && JSON.parse(c.json).rooms[0].name, ops: window.__mockOps.length };
  });
  res.conflictCloud = cc;
  chk(/kita kortelė ar įrenginys/.test(cc.toast) && cc.theirs === 'Kito įrenginio pakeitimas', `konfliktas paskyroje: perspėjimas ir kito įrenginio variantas versijose („${cc.ver}“)`);
  res.errsCloud = pg._errs;
  await cctx.close();

  const errs = (res.errsLocal || []).concat(res.errsCloud || []);
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'issaugojimas.json'), JSON.stringify(res, null, 1));
  await b.close();
  srv.close();
  console.log(`IŠSAUGOJIMAS: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });

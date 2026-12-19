// N1 UI dizaino sistema: viršutinė navigacija pagal zonas (Planas, Vidus, Išorė, Aplinka, Sąmata, Statyba, Dokumentai),
// zonų įrankiai ir skirtukai, bendras ženkliukas N.UI.badge (Trūksta kainos / prielaida – tikslinama / Nepatikrinta / parduotuvė),
// dizaino žetonai (CSS kintamieji). Ekrano nuotraukos – docs/reports/ui-zonos/.
// Paleidimas: node tests/ui-zonos.js  (paskutinė eilutė „UI ZONOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'ui-zonos');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const N_ok = (E) => ['in', 'out', 'site', 'cost', 'docs'].every((z) => E[z] && E[z].z === z && E[z].b >= 1 && E[z].b <= 2);
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { localStorage.setItem('nk-mission-off', '1'); N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1200);
  const st = () => pg.evaluate(() => ({ step: N.App.step, zone: document.body.dataset.zone, on: [...document.querySelectorAll('#steps li.on')].map((li) => li.dataset.zone), tab: (document.querySelector('#pb .extnav button.on') || {}).dataset ? (document.querySelector('#pb .extnav button.on') || { dataset: {} }).dataset.extab : null, dock: [...document.querySelectorAll('#dock button[data-tool]')].map((x) => x.dataset.tool + (x.classList.contains('oz') ? '*' : '')), dz: document.querySelector('#dock').dataset.zone, labs: [...document.querySelectorAll('#pb .extnav .zlab')].map((x) => x.textContent) }));
  const click = async (sel, ms = 600) => { await pg.click(sel); await pg.waitForTimeout(ms); };
  const shot = (n) => pg.screenshot({ path: path.join(REP, n + '.png') });

  // 1. Juosta
  const nav = await pg.evaluate(() => [...document.querySelectorAll('#steps li')].map((li) => li.dataset.zone + ':' + [...li.childNodes].filter((n) => !(n.classList && (n.classList.contains('zc') || n.classList.contains('nbad')))).map((n) => n.textContent).join('').trim()));
  chk(nav.join(',') === 'plan:1Planas,in:2Vidus,out:3Išorė,site:4Aplinka,cost:5Sąmata,build:6Statyba,docs:7Dokumentai', 'viršutinė juosta: Planas, Vidus, Išorė, Aplinka, Sąmata, Statyba, Dokumentai', nav.join(', '));
  let s = await st();
  chk(s.step === 'plan' && s.on.join() === 'plan' && s.zone === 'plan', 'pradžioje aktyvi zona „Planas“', JSON.stringify(s));
  await shot('1-planas');
  // 2. Vidus
  await click('#steps [data-zone="in"]'); s = await st();
  chk(s.step === 'finish' && s.on.join() === 'in' && s.zone === 'in', 'Vidus → apdailos žingsnis, aktyvi zona „Vidus“', JSON.stringify(s));
  await shot('2-vidus');
  // 3. Išorė
  await click('#steps [data-zone="out"]'); s = await st();
  chk(s.step === 'ext' && s.on.join() === 'out' && ['roof', 'fac', 'eng'].includes(s.tab), `Išorė → skirtukas „${s.tab}“, aktyvi zona „Išorė“`, JSON.stringify(s));
  chk(s.dz === 'out' && s.dock[0] === 'select' && s.dock[1] === 'window' && s.dock.some((x) => x === 'zone*'), 'Išorės įrankiai pirmi (langas, durys, stoglangis), aplinkos – pritemdyti po skyrikliu', s.dock.join(' '));
  chk(s.labs.join() === 'Aplinka,Išorė', 'skirtukai sugrupuoti: Aplinka | Išorė', s.labs.join());
  await shot('3-isore');
  await click('#pb .extnav [data-extab="fac"]', 400);
  await click('#steps [data-zone="cost"]'); await click('#steps [data-zone="out"]'); s = await st();
  chk(s.tab === 'fac' && s.on.join() === 'out', 'grįžus į Išorę – paskutinis zonos skirtukas (Fasadas)', JSON.stringify(s));
  // 4. Aplinka
  await click('#steps [data-zone="site"]'); s = await st();
  chk(s.step === 'ext' && s.on.join() === 'site' && s.tab === 'site' && s.dock[1] === 'zone' && s.dz === 'site', 'Aplinka → skirtukas „Sklypas“, aplinkos įrankiai pirmi', JSON.stringify(s));
  await shot('4-aplinka');
  // zona seka skirtuką
  await click('#pb .extnav [data-extab="roof"]', 400); s = await st();
  chk(s.on.join() === 'out' && s.dz === 'out', 'paspaudus „Stogas“ juostoje aktyvi „Išorė“, įrankiai perjungti', JSON.stringify(s));
  // senas selektorius ir programinis žingsnis
  await click('#steps [data-step="plan"]'); await click('#steps [data-step="ext"]'); s = await st();
  chk(s.step === 'ext' && s.tab === 'site' && s.on.join() === 'site', 'senas selektorius #steps [data-step="ext"] → Aplinka (Sklypas), kaip anksčiau', JSON.stringify(s));
  await pg.evaluate(() => N.App.setStep('cost')); await pg.waitForTimeout(300); s = await st();
  chk(s.step === 'cost' && s.on.join() === 'cost', 'programinis setStep(cost) → aktyvi „Sąmata“', JSON.stringify(s));
  await shot('5-samata');
  // 5. Dokumentai
  await click('#steps [data-zone="docs"]'); s = await st();
  const docs = await pg.evaluate(() => ({ n: document.querySelectorAll('#pb .doc-b').length, m: [...document.querySelectorAll('#pb [data-docm]')].map((x) => x.dataset.docm), bd: document.querySelectorAll('#pb .doc-st .bdg').length, bottom: getComputedStyle(document.getElementById('bottom')).display }));
  chk(s.step === 'docs' && s.on.join() === 'docs' && docs.n >= 12 && ['pdf', 'drawings', 'pp', 'ppzip', 'ifc', 'glb'].every((k) => docs.m.includes(k)), `Dokumentai: ${docs.n} dokumentų mygtukai (PDF, brėžiniai, PP, ZIP, IFC, GLB…)`, JSON.stringify(docs));
  chk(docs.bd >= 1, 'Dokumentuose – normų būsena ženkliukais (nepatikrinta)', docs.bd);
  await shot('6-dokumentai');
  await click('#pb [data-docm="json"]', 500);
  const dlg = await pg.evaluate(() => { const d = document.getElementById('dlg'); return !!(d && d.open); });
  chk(dlg, 'dokumento mygtukas atlieka tą patį veiksmą kaip meniu (Projekto JSON → dialogas)');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);

  // 6. Ženkliukai
  const B = await pg.evaluate(() => ['noprice', 'assume', 'unchecked', 'shop', 'xxx'].map((k) => { const d = document.createElement('div'); d.innerHTML = N.UI.badge(k); const e = d.firstChild; document.body.appendChild(d); const cs = getComputedStyle(e); const r = { k, cls: e.className, txt: e.textContent, bg: cs.backgroundColor, col: cs.color }; d.remove(); return r; }));
  chk(B[0].txt === 'Trūksta kainos' && B[1].txt === 'prielaida – tikslinama' && B[2].txt === 'Nepatikrinta' && B[3].txt === 'parduotuvė' && B[4].cls.includes('bdg-assume'), 'N.UI.badge: 4 rūšys su numatytu tekstu; nežinoma – kaip „prielaida“', B.map((x) => x.txt).join(' | '));
  chk(new Set(B.slice(0, 4).map((x) => x.bg)).size === 4, 'ženkliukų fonai skirtingi (raudonas, pilkas, geltonas, mėlynas)', B.map((x) => x.bg).join(' '));
  // naudojimas: sąmata, katalogas, medžiagos, normos
  const use = await pg.evaluate(async () => {
    const A = N.App, w = () => new Promise((r) => setTimeout(r, 150)), o = {};
    A.setStep('cost'); A.normsOpen = false; A.renderPanel(); await w();
    for (const bar of [...document.querySelectorAll('#pb [data-ost]')]) { bar.click(); await w(); if (document.querySelector('#pb .lines .bdg')) break; }
    o.est = [...document.querySelectorAll('#pb .lines .bdg')].map((x) => x.dataset.bdg);
    o.estOld = document.querySelectorAll('#pb .lines .est').length;
    A.normsOpen = true; A.renderPanel(); await w();
    o.nu = document.querySelectorAll('#pb .nf.nk-u').length; o.nuB = document.querySelectorAll('#pb .nf.nk-u .bdg-unchecked').length;
    A.normsOpen = false; A.setStep('plan'); A.setTool('furniture'); await w();
    const q = document.querySelector('#pb input[type=search], #pb .cat-q, #pb input');
    if (q) { q.value = 'sofa'; q.dispatchEvent(new Event('input', { bubbles: true })); await w(); await w(); }
    o.cat = [...document.querySelectorAll('#pb [data-cat] .bdg')].map((x) => x.dataset.bdg);
    A.setTool('select'); A.setStep('out'); await w();
    const fac = document.querySelector('#pb [data-extab="fac"]'); if (fac) { fac.click(); await w(); }
    document.querySelectorAll('#pb details.mp-d').forEach((d) => { d.open = true; }); await w();
    o.mp = document.querySelectorAll('#pb .mp').length; o.mpB = [...document.querySelectorAll('#pb .mp .bdg')].map((x) => x.dataset.bdg);
    return o;
  });
  chk(use.est.length >= 1 && use.estOld === use.est.length, `sąmatos eilutėse – ženkliukai (${[...new Set(use.est)].join(', ')}), senoji klasė .est išlaikyta`, JSON.stringify({ est: use.est.length, old: use.estOld }));
  chk(use.nu >= 1 && use.nuB === use.nu, `normose – „Nepatikrinta“ ženkliukas kiekvienoje nepatikrintoje taisyklėje (${use.nuB}/${use.nu})`);
  chk(use.cat.length >= 1, `katalogo kortelėse – ženkliukai (${[...new Set(use.cat)].join(', ')}: ${use.cat.length})`);
  chk(use.mp >= 1, `medžiagų parinkiklis rodomas; ženkliukų ${use.mpB.length} (${[...new Set(use.mpB)].join(', ') || 'visos medžiagos su kaina'})`);
  await shot('7-isore-fasadas-zenkliukai');
  await pg.evaluate(async () => { N.App.setStep('cost'); N.App.normsOpen = true; N.App.renderPanel(); const e = document.querySelector('#pb .nf.nk-u'); if (e) e.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(300); await shot('8-normos-nepatikrinta');
  await pg.evaluate(() => { N.App.normsOpen = false; N.App.renderPanel(); });

  // 6b. Zonų skaitikliai „Trūksta kainos“ / „Nepatikrinta“ ir filtras
  await pg.evaluate(() => { N.App.setStep('plan'); });
  await pg.waitForTimeout(300);
  const zc = await pg.evaluate(() => {
    const v = N.App.zoneIssues(), cl = N.Norms.checklist(N.App.p), D = N.Core.derive(N.App.p);
    const miss = (D.cost.lines || []).filter((l) => l.src === 'missing' || N.PriceUnc.status(l) === 'missing').length;
    const shown = {}; document.querySelectorAll('#steps .zc').forEach((b) => { shown[b.dataset.zc] = parseInt(b.textContent, 10); /* E1: „2 be kainos“ – skaičius + žodis */ });
    const tot = Object.values(v).reduce((a, x) => a + x.price.length + x.norm.length, 0);
    return { shown, tot, want: cl.filter((c) => c.state === 'nepatikrinta').length + miss, sum: Object.values(shown).reduce((a, n) => a + n, 0) };
  });
  chk(zc.sum >= 1 && zc.sum === zc.tot && zc.tot === zc.want, `zonų skaitikliai: ${JSON.stringify(zc.shown)} – suma ${zc.sum} = nepatikrintos taisyklės + eilutės be kainos (${zc.want})`);
  const zk = Object.keys(zc.shown)[0];
  await click(`#steps .zc[data-zc="${zk}"]`, 500);
  const zf = await pg.evaluate(() => ({ step: N.App.step, n: +((document.querySelector('#pb [data-zfn]') || {}).dataset || {}).zfn, rows: document.querySelectorAll('#pb .zi-p, #pb .zi-u').length, f: N.App.zoneFilter }));
  chk(zf.f === zk && zf.n === zc.shown[zk] && zf.rows === zf.n && zf.step === 'plan', `spustelėjus skaitiklį „${zk}“ – sąrašas filtruojamas pagal zoną (${zf.rows} eil.), žingsnis nekeičiamas`, JSON.stringify(zf));
  await shot('9-zonos-filtras');
  await click('#pb [data-zfilter]', 400);
  chk(await pg.evaluate(() => !N.App.zoneFilter && !document.querySelector('#pb [data-zfn]')), '„← Visi“ – filtras nuimamas');
  // 6c. Tuščios zonos
  await pg.evaluate(() => { const b = document.querySelector('#menu [data-m="new"]'); b.click(); });
  await pg.waitForTimeout(600);
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d && d.open) { const ok = d.querySelector('button[value="ok"], .pri'); if (ok) ok.click(); } });
  await pg.waitForTimeout(600);
  const E = {};
  for (const z of ['in', 'out', 'site', 'cost', 'docs']) {
    await click(`#steps [data-zone="${z}"]`, 400);
    E[z] = await pg.evaluate(() => { const e = document.querySelector('#pb .zempty'); return e ? { z: e.dataset.zempty, b: e.querySelectorAll('button').length } : null; });
  }
  chk(N_ok(E), 'tuščias projektas: kiekviena zona rodo, ką daryti pirmiausia (1–2 mygtukai)', JSON.stringify(E));
  await click('#steps [data-zone="out"]', 400); await shot('10-tuscia-isore');
  await click('#pb .zempty [data-zgo="plan"]', 500);
  chk(await pg.evaluate(() => N.App.step === 'plan'), 'tuščios zonos mygtukas „Braižyti planą“ → Planas');
  // 7. Žetonai
  const tok = await pg.evaluate(() => { const cs = getComputedStyle(document.documentElement); return ['--sp-1', '--sp-3', '--sp-5', '--fs-xs', '--fs-md', '--fs-xl', '--r-md', '--r-pill', '--warn', '--zone-in', '--zone-out', '--zone-site'].map((k) => k + '=' + cs.getPropertyValue(k).trim()); });
  chk(tok.every((x) => /=\S/.test(x)), 'dizaino žetonai CSS kintamuosiuose (tarpai, šriftai, spinduliai, būsenų ir zonų spalvos)', tok.join(' '));

  const real = errs.filter((e) => !/favicon|404/.test(e));
  chk(!real.length, 'be konsolės klaidų', real.slice(0, 3).join(' | '));
  console.log(failN ? `UI ZONOS: KLAIDA ${failN} iš ${okN + failN}` : `UI ZONOS: OK ${okN}/${okN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('UI ZONOS: KRITO ' + e.message); process.exit(2); });

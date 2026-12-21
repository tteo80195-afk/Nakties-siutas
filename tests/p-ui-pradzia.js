// E1.3 (KELIONE 1 p.; kritikas 1: 4, 5, 13, 14): ramus pradžios ekranas – „Pradėti nuo šablono“ / „Tuščias lapas“, versija „Paprasta / Statybininkams“
// (saugoma projekte p.ui.version, numatytoji naujiems – localStorage, keičiama bet kada antraštės jungikliu; „Statybininkams“ = N.Pro.on),
// „Mano projektai“ pasiekiami iš pradžios ekrano. Ekrano nuotraukos – docs/reports/e1/.
// Paleidimas: node tests/p-ui-pradzia.js  (paskutinė eilutė „P UI PRADŽIA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'e1');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|fonts\.g|net::ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  const url = 'http://localhost:' + srv.address().port + '/';
  const shot = (n) => pg.screenshot({ path: path.join(REP, n + '.png') });
  const vis = (sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sel);
  const st = () => pg.evaluate(() => {
    const A = N.App, s = document.querySelector('#start');
    return { start: !s.hidden, view: s.dataset.view, ver: A.p && A.p.ui ? A.p.ui.version : null, pro: !!(N.Pro && N.Pro.on), def: localStorage.getItem('nk-ui-version'), rooms: A.p ? A.p.rooms.length : -1, id: A.p && A.p.id, tpl: A.p && A.p.template,
      hdr: [...document.querySelectorAll('#us-ver [data-usver]')].map((x) => x.dataset.usver + ':' + x.getAttribute('aria-pressed')).join(','), body: document.body.dataset.ver };
  });

  const uiOf = () => pg.evaluate(async () => {
    const d = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).display : 'nėra'; };
    return { body: document.body.className, ifcM: d('#menu [data-m="ifc"]'), ppM: d('#menu [data-m="pp"]'), pdfM: d('#menu [data-m="pdf"]'), ifcD: d('[data-docm="ifc"]'), pdfD: d('[data-docm="pdf"]') };
  });

  // 1. Pirmas apsilankymas: ramus pradžios ekranas
  await pg.goto(url);
  await pg.waitForSelector('#start .us-home .us-card', { timeout: 60000 });
  await pg.waitForTimeout(1200);
  let s = await st();
  chk(s.start && s.view === 'home', 'pirmą kartą rodomas pradžios ekranas (vaizdas „home“)', JSON.stringify(s));
  const home = await pg.evaluate(() => {
    const t = (sel) => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    const btns = [...document.querySelectorAll('#start .us-home button')].filter((x) => x.getBoundingClientRect().width > 0);
    return { tpl: t('#start [data-act="templates"]'), blank: t('#start [data-act="newblank"]'), simple: t('#start .us-version [data-usver="simple"]'), builder: t('#start .us-version [data-usver="builder"]'),
      unnamed: btns.filter((x) => !(x.textContent.trim() || x.getAttribute('aria-label'))).length, n: btns.length, tplCards: [...document.querySelectorAll('#start [data-tpl]')].filter((x) => x.getBoundingClientRect().width > 0).length,
      h1: t('#start .us-home h1') };
  });
  chk(/Pradėti nuo šablono/.test(home.tpl) && await vis('#start [data-act="templates"]'), 'matomas pasirinkimas „Pradėti nuo šablono“', home.tpl);
  chk(/Tuščias lapas/.test(home.blank) && await vis('#start [data-act="newblank"]'), 'matomas pasirinkimas „Tuščias lapas“', home.blank);
  chk(/Paprasta/.test(home.simple) && /Statybininkams/.test(home.builder) && await vis('#start .us-version [data-usver="builder"]'), 'matomas versijos pasirinkimas „Paprasta / Statybininkams“', home.simple + ' | ' + home.builder);
  chk(home.tplCards === 0 && !(await vis('#st-tpl')), 'ramus ekranas: šablonų kortelės ir filtrai nerodomi, kol nepasirinkta „Pradėti nuo šablono“', 'matomų kortelių ' + home.tplCards);
  chk(home.unnamed === 0 && home.n >= 5, `visi pradžios ekrano mygtukai pavadinti (${home.n})`);
  chk(await pg.locator('#start [data-act="genwish"]').count() === 1, '„Namas pagal norus“ (genui.js) yra tarp pasirinkimų');
  const ms = await pg.evaluate(() => { const o = document.querySelector('#start .ms-offer'); if (!o) return { none: true }; const cs = getComputedStyle(o); return { inLinks: !!o.closest('.us-links'), border: cs.borderTopWidth, bg: cs.backgroundColor, desc: getComputedStyle(o.querySelector('span')).display }; });
  chk(ms.none || (ms.inLinks && ms.border === '0px' && ms.desc === 'none'), 'gido pasiūlymas – rami nuoroda tarp nuorodų, ne reklaminis blokas', JSON.stringify(ms));
  chk(s.hdr === 'simple:true,builder:false' && s.def === null, 'antraštės jungiklis: numatyta „Paprasta“', s.hdr);
  await shot('e1-3-pradzia');

  // 2. Tuščias lapas → tuščias projektas
  await pg.click('#start [data-act="newblank"]'); await pg.waitForTimeout(800);
  s = await st();
  chk(!s.start && s.rooms === 0 && s.ver === 'simple' && !s.pro, 'tuščias lapas atidaro tuščią projektą (versija „Paprasta“)', JSON.stringify(s));
  chk(await vis('#us-ver [data-usver="builder"]'), 'versijos jungiklis matomas antraštėje');
  await pg.evaluate(() => N.App.setStep('docs')); await pg.waitForTimeout(500);
  let ui = await uiOf();
  chk(/\bv-simple\b/.test(ui.body) && ui.ifcM === 'none' && ui.ppM === 'none' && ui.ifcD === 'none' && ui.pdfM !== 'none' && ui.pdfD !== 'none', 'paprasta versija: STR paketas, IFC/BIM paslėpti meniu ir dokumentuose, PDF – liko', JSON.stringify(ui));

  // 3. Versija keičiama bet kada: antraštėje → projekte, numatytoji, statybininko režimas; išlieka po perkrovimo
  await pg.click('#us-ver [data-usver="builder"]'); await pg.waitForTimeout(1500);
  s = await st();
  const id1 = s.id;
  chk(s.ver === 'builder' && s.pro && s.def === '"builder"' && s.hdr === 'simple:false,builder:true' && s.body === 'builder', '„Statybininkams“: p.ui.version, N.Pro.on, numatytoji naujiems ir jungiklis', JSON.stringify(s));
  ui = await uiOf();
  chk(/\bv-builder\b/.test(ui.body) && ui.ifcM !== 'none' && ui.ppM !== 'none' && ui.ifcD !== 'none', 'statybininko versija: IFC/BIM ir STR paketas matomi', JSON.stringify(ui));
  await pg.evaluate(() => N.App.setStep('cost')); await pg.waitForTimeout(600);
  await pg.screenshot({ path: path.join(REP, 'e1-3-antraste.png'), clip: { x: 0, y: 0, width: 1440, height: 60 } });
  await pg.reload(); await pg.waitForTimeout(2500);
  // kritikas 4 (1): perkrovus pradžia lieka (paskutinis projektas paruoštas po ja) – „Tęsti projektą …“
  s = await st();
  chk(s.start && s.view === 'home' && s.id === id1 && await vis('#start .us-contb'), 'po perkrovimo pradžia lieka, matomas „Tęsti projektą …“', JSON.stringify(s));
  await pg.click('#start .us-contb'); await pg.waitForTimeout(600);
  s = await st();
  chk(!s.start && s.id === id1 && s.ver === 'builder' && s.pro && s.hdr === 'simple:false,builder:true', 'po perkrovimo atidarytas tas pats projektas, versija „Statybininkams“ išliko', JSON.stringify(s));
  const saved = await pg.evaluate(async (id) => { const p = await N.Store.load(id); return p && p.ui && p.ui.version; }, id1);
  chk(saved === 'builder', 'versija išsaugota projekto JSON (p.ui.version)', saved);
  const val = await pg.evaluate(() => N.Core.validate(N.App.p));
  chk(val.ok && !val.warnings.some((w) => /^ui/.test(w)), 'schema: p.ui tinkamas', JSON.stringify(val.warnings.slice(0, 3)));

  // 4. Pradžios ekranas iš antraštės: „Mano projektai“ ir šablonas
  await pg.click('#home'); await pg.waitForTimeout(900);
  s = await st();
  const rec = await pg.evaluate((id) => !!document.querySelector(`#start .us-recent [data-open="${id}"]`), id1);
  chk(s.start && s.view === 'home' && rec, 'pradžios ekrane matomi „Mano projektai“ (paskutinis projektas)', JSON.stringify(s));
  chk(await pg.evaluate(() => document.querySelector('#start .us-version [data-usver="builder"]').getAttribute('aria-pressed')) === 'true', 'pradžios ekrane pažymėta projekto versija „Statybininkams“');
  await pg.click('#start [data-usv="projects"]'); await pg.waitForTimeout(300);
  chk(await vis('#start .us-sp [data-delp]') && !(await vis('#st-tpl')) && !(await vis('#start .us-home')), '„Visi projektai“ – projektų sąrašas su „Ištrinti“');
  await pg.click('#start .us-sp [data-delp]'); await pg.waitForTimeout(400);
  const del = await pg.evaluate(() => ({ dlg: !!(document.querySelector('#dlg') || {}).open, txt: (document.querySelector('#dlg') || {}).textContent || '' }));
  chk(del.dlg && /Ištrinti projektą\?/.test(del.txt), '„Ištrinti“ klausia patvirtinimo', del.txt.slice(0, 80));
  await pg.click('#dlg button[value="no"]'); await pg.waitForTimeout(500);
  chk(await pg.evaluate(async (id) => (await N.Store.list()).some((x) => x.id === id), id1), 'atšaukus – projektas neištrintas');
  await pg.click('#start [data-usv="home"]'); await pg.waitForTimeout(300);
  chk(await vis('#start .us-home .us-card'), '„Atgal į pradžią“ grąžina ramų ekraną');
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(900);
  s = await st();
  const tv = await pg.evaluate(() => { const h = document.querySelector('#st-tpl').getBoundingClientRect(); return { top: h.top, cards: [...document.querySelectorAll('#start [data-tpl]')].filter((x) => x.getBoundingClientRect().width > 0).length }; });
  chk(s.view === 'templates' && tv.cards >= 5 && tv.top >= 0 && tv.top < 300 && await vis('#start [data-tag]') && !(await vis('#start .us-sp')), `„Pradėti nuo šablono“ atidaro šablonų pasirinkimą (${tv.cards} kortelės, filtrai)`, JSON.stringify(tv));
  chk(await pg.evaluate(() => { const w = document.querySelector('#start details.wiz'); return !!w && !w.open; }), 'šablonų filtrai „Padėsime išsirinkti“ suskleisti (ramus vaizdas)');
  await shot('e1-3-sablonai');
  await pg.click('#start [data-tpl="seimos-100"]'); await pg.waitForTimeout(2500);
  s = await st();
  chk(!s.start && s.rooms > 3 && s.id !== id1 && s.ver === 'builder' && s.pro, 'šablonas atidarytas; naujam projektui – paskutinė pasirinkta versija', JSON.stringify(s));

  // 5. Atgal į paprastą; atšaukimas versijos negrąžina; statybininko režimo dialogas sinchronizuoja versiją
  await pg.click('#us-ver [data-usver="simple"]'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const A = N.App; A.p.rooms[0].name = 'Bandymas'; A.commit(); A.undo(); });
  s = await st();
  chk(s.ver === 'simple' && !s.pro && s.hdr === 'simple:true,builder:false', '„Paprasta“: statybininko režimas išjungtas; atšaukus plano veiksmą versija lieka', JSON.stringify(s));
  const costTxt = await pg.evaluate(async () => { N.App.setStep('cost'); await new Promise((r) => setTimeout(r, 900)); const el = document.querySelector('#pb'); if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('.kpi-dur').forEach((x) => x.remove()); document.body.appendChild(c); c.style.cssText = 'position:absolute;left:-9999px;width:360px'; const tx = c.innerText; c.remove(); return tx; }); // .kpi-dur (simui.js, K) – prašymas K
  chk(costTxt.length > 50 && !/P50|P90|PERT|IFC|BIM/.test(costTxt), 'paprasta versija: sąmatos skydelyje viena kaina, be P50/P90/PERT', (costTxt.match(/.{0,40}(P50|P90|PERT|IFC|BIM).{0,40}/) || [''])[0]);
  // kritikas 2 (14): versija – tik antraštės jungiklis; meniu „Statybininko režimas“ jos nebedubliuoja (įmonės duomenys – tik „Statybininkams“)
  const mp = await pg.evaluate(() => { const m = document.querySelector('#menu [data-m="pro"]'); return { disp: m ? getComputedStyle(m).display : 'nėra', dup: [...document.querySelectorAll('#menu button')].some((x) => /Statybininko režimas/.test(x.textContent)) }; });
  chk(mp.disp === 'none' && !mp.dup, 'meniu nebedubliuoja versijos jungiklio („Statybininko režimas“ nebėra; įmonės duomenys – tik „Statybininkams“)', JSON.stringify(mp));
  await pg.click('#us-ver [data-usver="builder"]'); await pg.waitForTimeout(1200);
  await pg.click('#mbtn'); await pg.click('#menu [data-m="pro"]'); await pg.waitForTimeout(300);
  const pon = await pg.evaluate(() => !!document.querySelector('#dlg #d-pon'));
  await pg.click('#dlg button[value="ok"]'); await pg.waitForTimeout(500);
  s = await st();
  chk(!pon && s.ver === 'builder' && s.pro && s.hdr === 'simple:false,builder:true', '„Įmonės duomenys ir antkainis“ išsaugojus – versija lieka „Statybininkams“ (dialoge jungiklio nėra)', JSON.stringify(s));
  await pg.click('#us-ver [data-usver="simple"]'); await pg.waitForTimeout(1500);
  await pg.reload(); await pg.waitForTimeout(2500);
  s = await st();
  chk(s.ver === 'simple' && !s.pro && s.hdr === 'simple:true,builder:false', 'po perkrovimo – „Paprasta“', JSON.stringify(s));

  // 6. Senas projektas be p.ui atsidaro nepakeisdamas statybininko režimo
  const old = await pg.evaluate(() => { const p = N.newProject('Senas'); p.id = N.uid('p'); delete p.ui; N.Pro.s.on = true; N.Pro.apply(); N.App.setProject(p); const r = { ver: N.App.p.ui.version, pro: N.Pro.on }; N.Pro.s.on = false; N.Pro.apply(); return r; });
  chk(old.ver === 'builder' && old.pro, 'senas projektas be p.ui – versija pagal esamą statybininko režimą', JSON.stringify(old));

  chk(!errs.length, 'naršyklės konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(`P UI PRADŽIA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

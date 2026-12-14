// STR aprėpties auditas (sritis 21, agentas B): naujos taisyklės winguard / doorh / garagegate ir ataskaitos lentelės kodai.
//  - šablonuose šių radinių nėra; kiekviena suveikia sugadintame projekte; „Pataisyti“ ją pašalina;
//  - kiekvienas docs/reports/str-aprepties-auditas.md lentelėje paminėtas kodas (`kodas`) yra N.Norms.RULE_LIST.
// Naudojimas: node tests/str-auditas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const MD = fs.readFileSync(path.join(__dirname, '../docs/reports/str-aprepties-auditas.md'), 'utf8');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
const CODES = [...new Set(MD.split('\n').filter((l) => l.startsWith('|')).flatMap((l) => [...l.matchAll(/(?:įgyvendinta|dalinai)[^|]*/g)]).flatMap((m) => [...m[0].matchAll(/`([a-z0-9-]+)`/g)].map((x) => x[1])))];
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  const R = await pg.evaluate((CODES) => {
    const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
    const tpl = (id) => N.normalize(N.TEMPLATES.find((t) => t.id === id).build());
    const app = (p) => ({ p, commit() { p._rev = (p._rev || 0) + 1; }, renderAll() {}, render() {}, toast() {} });
    const NEW = ['winguard', 'doorh', 'garagegate'];
    // 0. ataskaitos kodai ↔ taisyklių sąrašas
    const all = new Set(N.Norms.RULE_LIST.flatMap((c) => c[1]));
    const missing = CODES.filter((c) => !all.has(c));
    chk(CODES.length >= 30 && !missing.length, `ataskaitos lentelės kodai yra RULE_LIST (${CODES.length})`, missing.join(', '));
    NEW.forEach((k) => { const r = N.Norms.RULE_LIST.find((c) => c[1].includes(k)); chk(r && /STR 2\.02\.12:2026 (35\.1|35\.6|59) p\./.test(r[2]) && r[4].length > 30, 'taisyklė „' + k + '“ su šaltiniu ir paaiškinimu', r && r[2]); });
    // 1. šablonai be naujų radinių ir be klaidų
    const bad = N.TEMPLATES.map((T) => { const f = N.Norms.check(N.normalize(T.build())); return [T.id, f.filter((x) => NEW.includes(x.code) || x.severity === 'klaida').map((x) => x.code)]; }).filter((x) => x[1].length);
    chk(!bad.length, `${N.TEMPLATES.length} šablonai be winguard / doorh / garagegate ir be klaidų`, JSON.stringify(bad));
    // 2. winguard: 2 aukšto langas su 85 cm palange → įspėjimas; pataisymas pakelia palangę
    const p1 = tpl('dviaukstis-180');
    const w1 = p1.openings.find((o) => o.kind === 'window' && o.level === 1 && (N.WIN_STYLES[o.style] || {}).opens && o.sill >= 85);
    w1.sill = 85; w1.h += 5;
    const f1 = N.Norms.check(p1).find((x) => x.code === 'winguard');
    chk(f1 && f1.severity === 'įspėjimas' && f1.fx && f1.fx.k === 'sill', '2 aukšte palangė 85 cm → „Žema palangė be aptvaro“', f1 && f1.title);
    if (f1) { N.Norms.applyFix(app(p1), f1); chk(w1.sill === 90 && !N.Norms.check(p1).some((x) => x.code === 'winguard'), 'pataisymas: palangė 90 cm, radinys dingsta', w1.sill + ' / ' + w1.h); }
    // pirmame aukšte toks pat langas – be radinio
    const p1b = tpl('dviaukstis-180'); const w0 = p1b.openings.find((o) => o.kind === 'window' && o.level === 0 && (N.WIN_STYLES[o.style] || {}).opens); w0.sill = 60;
    chk(!N.Norms.check(p1b).some((x) => x.code === 'winguard'), '1 aukšte žema palangė – aptvaro nereikia');
    // langas iki grindų 2 aukšte be aptvaro → pataisymas „įrengti aptvarą“
    const p2 = tpl('vila-220'); const w2 = p2.openings.find((o) => o.kind === 'window' && o.level === 1 && o.guard);
    if (w2) {
      w2.guard = false;
      const f2 = N.Norms.check(p2).find((x) => x.code === 'winguard');
      chk(f2 && f2.fx && f2.fx.k === 'guard', 'langas iki grindų 2 aukšte be aptvaro → siūloma įrengti aptvarą', f2 && N.Norms.fixLabel(p2, f2));
      if (f2) { N.Norms.applyFix(app(p2), f2); chk(w2.guard === true && !N.Norms.check(p2).some((x) => x.code === 'winguard'), 'pažymėjus aptvarą radinys dingsta'); }
    } else chk(false, 'vila-220 neturi lango iki grindų 2 aukšte su aptvaru');
    // neatidaromas langas – aptvaro nereikia
    const p3 = tpl('dviaukstis-180'); const w3 = p3.openings.find((o) => o.kind === 'window' && o.level === 1); w3.sill = 40; w3.style = 'fixed'; w3.guard = false;
    chk(!N.Norms.check(p3).some((x) => x.code === 'winguard'), 'neatidaromas langas su žema palange – be radinio');
    // 3. doorh: lauko durys 190 cm
    const p4 = tpl('seimos-100'); const d4 = p4.openings.find((o) => o.kind === 'door' && /^ext/.test(o.type)); d4.h = 190;
    const f4 = N.Norms.check(p4).find((x) => x.code === 'doorh');
    chk(f4 && f4.severity === 'įspėjimas', 'lauko durys 190 cm → „Per žemos lauko durys“', f4 && f4.text);
    if (f4) { N.Norms.applyFix(app(p4), f4); chk(d4.h >= 200 && !N.Norms.check(p4).some((x) => x.code === 'doorh'), 'pataisymas: durys ≥ 200 cm', d4.h); }
    // 4. garagegate: vartai 220 cm
    const p5 = tpl('su-garazu-120'); const g5 = p5.openings.find((o) => o.kind === 'door' && (N.DOOR_TYPES[o.type] || {}).style === 'garage');
    if (g5) {
      g5.w = 220;
      const f5 = N.Norms.check(p5).find((x) => x.code === 'garagegate');
      chk(f5 && f5.severity === 'įspėjimas', 'garažo vartai 2,2 m → „Siauri garažo vartai“', f5 && f5.text);
      if (f5) { N.Norms.applyFix(app(p5), f5); chk(g5.w >= 230 && !N.Norms.check(p5).some((x) => x.code === 'garagegate'), 'pataisymas: vartai ≥ 2,3 m', g5.w); }
    } else chk(false, 'su-garazu-120 neturi garažo vartų');
    // 5. šablonų viršutinių aukštų atidaromi langai: palangė ≥ 90 cm arba aptvaras
    const low = [];
    N.TEMPLATES.forEach((T) => { const p = N.normalize(T.build()); p.openings.filter((o) => o.kind === 'window' && o.level >= 1 && (N.WIN_STYLES[o.style] || {}).opens && o.sill < 90 && !o.guard).forEach((o) => low.push(T.id + ' ' + o.sill)); });
    chk(!low.length, 'šablonuose viršutinių aukštų atidaromi langai – palangė ≥ 90 cm arba aptvaras', low.slice(0, 5).join(', '));
    // 6. stairrail (STR 2.02.12 35.3, 71.1 p.): laiptai be turėklų / žemas turėklas → klaida; pataisymas – turėklas 90 cm atvirose pusėse
    const tr = N.TEMPLATES.filter((T) => N.Norms.check(N.normalize(T.build())).some((x) => x.code === 'stairrail')).map((T) => T.id);
    chk(!tr.length, 'šablonų laiptai su turėklais (be „stairrail“)', tr.join(', '));
    const p6 = tpl('kompaktiskas-110'), s6 = p6.items.find((it) => (N.ITEMS[it.cat] || {}).stairs);
    chk(s6 && N.stairGeom(s6, p6).rail && N.stairGeom(s6, p6).rail.ok, 'kompaktiskas-110 laiptai: rail.ok', s6 && JSON.stringify(N.stairGeom(s6, p6).rail));
    s6.rail = { sides: 'none' }; p6._rev = 1;
    const f6 = N.Norms.check(p6).find((x) => x.code === 'stairrail');
    chk(f6 && f6.severity === 'klaida' && f6.fx && f6.fx.k === 'rail', 'be turėklų → raudona klaida „Laiptai be turėklo“', f6 && f6.text);
    if (f6) { N.Norms.applyFix(app(p6), f6); chk(N.stairGeom(s6, p6).rail.ok && !N.Norms.check(p6).some((x) => x.code === 'stairrail'), 'pataisymas: turėklas atvirose pusėse, 90 cm', JSON.stringify(s6.rail)); }
    s6.rail = { sides: 'both', h: 80 }; p6._rev = 9;
    const f7 = N.Norms.check(p6).find((x) => x.code === 'stairrail');
    chk(f7 && /80 cm/.test(f7.text), 'turėklas 80 cm → klaida su aukščiu', f7 && f7.val);
    if (f7) { N.Norms.applyFix(app(p6), f7); chk(s6.rail.sides === 'both' && s6.rail.h === 90 && !N.Norms.check(p6).some((x) => x.code === 'stairrail'), 'pataisymas pakelia turėklą iki 90 cm (abu šonai lieka)'); }
    // 7. „Nėra vonios“ – patarimas mini dušą WC
    const p8 = tpl('cabin-40'); p8.rooms = p8.rooms.filter((r) => r.type !== 'bath'); p8.items = p8.items.filter((it) => !['shower', 'shower-sq', 'bathtub'].includes(it.cat));
    const f8 = N.Norms.check(p8).find((x) => x.code === 'bath' && x.title === 'Nėra vonios');
    chk(f8 && /dušą WC/.test(f8.fix), '„Nėra vonios“ – „…arba dušą WC“', f8 && f8.fix);
    return out;
  }, CODES);
  R.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.join(' | '));
  const ok = R.every((c) => c.ok) && !errs.length;
  console.log(ok ? `STR AUDITAS: OK ${R.length}/${R.length}` : `STR AUDITAS: KLAIDA ${R.filter((c) => !c.ok).length}/${R.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();

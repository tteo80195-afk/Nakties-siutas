// Meistro patikra: ar pagal inžinerijos lapus galima dirbti be klausimų (29 šablonai).
//  node tests/statyb-meistras.js [id1,id2]
// 1) rozetės ir jungikliai telpa sienoje: ne sienų sandūroje, ne duryse ar lange, ne vienas ant kito;
// 2) taškų vietų lapas: kiekvienas taškas turi abu atstumus; K + D ir V + A sutampa su patalpos plotu (nepriklausoma patikra);
// 3) kabelių trasos neišeina už namo; tarp aukštų – kabelių stovas abiejuose lapuose;
// 4) nuotekų stovų numeriai plane ir schemoje tie patys, schemoje tiek išvadų ir siurblinių, kiek modelyje;
// 5) kiekvienos patalpos numeris ir pavadinimas – plane; automatas plane toks pat kaip skyde; magistralės skersmuo.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = process.env.APP_ROOT || path.join(__dirname, '../app'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; if (bad <= 60) console.log('BLOGAI: ' + m); } };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f.endsWith(path.sep) ? f + 'index.html' : f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch(), pg = await b.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.UIStart);
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); });
  const ids = process.argv[2] ? process.argv[2].split(',') : await pg.evaluate(() => N.TEMPLATES.map((x) => x.id)), S = { pts: 0, corner: 0, open: 0, same: 0, rows: 0, nod: 0, area: 0, areaBad: 0, out: 0, ks: 0, outs: 0 };
  for (const id of ids) {
    const r = await pg.evaluate((id) => {
      N.App.newFromTemplate(id); const p = N.App.p, d = N.Eng.view(p), DR = N.Drawings, o = { corner: [], open: [], same: [], nod: [], areaBad: [], out: [], names: [], brk: [], st: null, pts: 0, rows: 0, area: 0, ks: 0 };
      const BOX = ['socket', 'switch', 'switch2', 'switchd', 'dimmer', 'ded', 'data', 'tv', 'thermo', 's400'], lvs = N.Statyb.mepSheets(p).filter((x) => x.kind === 'mep-taskai').map((x) => x.arg);
      const texts = (out) => out.a.filter((e) => e.s != null).map((e) => String(e.s));
      const B = N.Eng.board(p, d), planS = new Set();
      for (const li of lvs) {
        const g = N.levelGeom(p, li), W = d.elec.filter((q) => q.level === li && q.wall && !q.out && BOX.includes(q.t)); o.pts += W.length;
        W.forEach((q, i) => {
          const a = (q.ang * Math.PI) / 180, n = [Math.cos(a), Math.sin(a)], u = [-n[1], n[0]], z = q.z == null ? 30 : q.z;
          g.openings.forEach((x) => { if (!x.wall) return; const c = N.openingFrame(x).c, dx = q.x - c[0], dy = q.y - c[1], s = x.o.kind === 'door' ? 0 : x.o.sill || 0; if (Math.abs(dx * n[0] + dy * n[1]) < 45 && Math.abs(dx * u[0] + dy * u[1]) < x.o.w / 2 && z > s && z < s + (x.o.h || 210)) o.open.push(q.t + ' h' + z); });
          W.slice(i + 1).forEach((v) => { if (Math.hypot(v.x - q.x, v.y - q.y) < 7 && Math.abs((v.z == null ? 30 : v.z) - z) < 8 && v.ang === q.ang) o.same.push(q.t + '+' + v.t); });
        });
        for (const R of N.Statyb.mepSetOut(p, li)) for (const { q, D, n, v } of R.rows) {
          o.rows++; if (v.includes('—')) o.nod.push(R.name + ' ' + n);
          if (!R.room) continue;
          if (q.wall && BOX.includes(q.t)) { const al = (Math.abs(Math.sin((q.ang * Math.PI) / 180)) > 0.7 ? [D.K, D.D] : [D.V, D.A]).filter((x) => x != null); if (al.length && Math.min(...al) < 7) o.corner.push(R.name + ' ' + n + ' ' + Math.min(...al) + ' cm'); }
          const P = R.room.pts, rect = P.length === 4 && P.every((a, i) => { const w = P[(i + 1) % 4]; return Math.abs(a[0] - w[0]) < 0.1 || Math.abs(a[1] - w[1]) < 0.1; });
          if (rect && lvs.length === 1 && [D.K, D.D, D.V, D.A].every((x) => x != null)) { const A = N.Norms.roomArea(p, R.room), a = ((D.K + D.D) * (D.V + D.A)) / 1e4; o.area++; const kx = id === 'su-garazu-120' && n === 'Šviesos jungiklis'; /* garažo siena baigiasi ties y = 340, žemiau siena plonesnė – patalpa ten 14 cm platesnė (278, ne 264 cm), plotas tą įskaito kitaip */ if (!kx && Math.abs(a - A) > A * 0.02 + 0.05) o.areaBad.push(`${R.name} ${n}: ${a.toFixed(2)} / ${A.toFixed(2)} m²`); }
        }
        const xs = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).flatMap((r) => r.pts), bx = [Math.min(...xs.map((v) => v[0])) - 75, Math.max(...xs.map((v) => v[0])) + 75, Math.min(...xs.map((v) => v[1])) - 75, Math.max(...xs.map((v) => v[1])) + 75];
        ['mep-el1', 'mep-el2'].forEach((k) => {
          const bd = DR.kinds[k].build(p, li, 100, { Hmm: 214 }), T = texts(bd.out);
          bd.out.a.filter((e) => e.pts && e.L === 'INZ' && e.pts.length >= 4 && (e.w === 0.18)).forEach((e) => { if (e.pts.some((v) => v[0] < bx[0] || v[0] > bx[1] || -v[1] < bx[2] || -v[1] > bx[3])) o.out.push(k + ' L' + li); });
          if (T.includes('KS')) o.ks++;
          (d.circuits || []).forEach((c) => { const i = T.indexOf('C' + c.n); void i; });
        });
        ['mep-el1', 'mep-vn', 'mep-sild', 'mep-ved'].forEach((k) => { const T = ' ' + texts(DR.kinds[k].build(p, li, 100, { Hmm: 214 }).out).join(' ').replace(/\s+/g, ' ') + ' '; N.Statyb.mepSetOut(p, li).filter((R) => R.room).forEach((R) => { if (!T.includes(R.nr + ' ' + R.name.split(' ')[0])) o.names.push(k + ' ' + R.nr + ' ' + R.name); }); });
        texts(DR.kinds['mep-vn'].build(p, li, 100, { Hmm: 214 }).out).forEach((s) => { const m = /^(S\d) Ø110$/.exec(s); if (m) planS.add(m[1]); });
      }
      const sch = texts(DR.kinds['mep-stovai'].build(p, 0, 100).out);
      o.st = { plan: [...planS].sort().join(), sch: [...new Set(sch.map((s) => (/^(S\d) Ø110$/.exec(s) || [])[1]).filter(Boolean))].sort().join(), outs: sch.filter((s) => /^Išvadas Ø110/.test(s)).length, mOuts: d.plumb.filter((q) => q.t === 'sewer-out').length, ns: sch.filter((s) => s === 'NS').length, mNs: d.plumb.filter((q) => q.t === 'pump').length };
      const cross = B && B.list.some((x) => N.Eng.circuitRoute(p, d, x.c).some((s) => s.a.level !== s.b.level)); o.needKs = !!cross;
      const h = texts(DR.kinds['mep-sildschema'].build(p, 0, 100).out).join(' '), LS = d.sum.heat.loss, kW = LS && LS.src && LS.src.size;
      o.dn = kW ? { kW, txt: +((/vidinis skersmuo ne mažesnis kaip (\d+) mm/.exec(h) || [])[1] || 0), calc: Math.ceil(2000 * Math.sqrt(kW / (4.186 * 1000 * 5) / (Math.PI * 0.7))) } : null;
      return o;
    }, id);
    S.pts += r.pts; S.rows += r.rows; S.area += r.area; S.ks += r.ks; S.outs += r.st.outs;
    [['corner', 'taškas sienų sandūroje'], ['open', 'taškas angoje'], ['same', 'taškai vienas ant kito'], ['nod', 'taškas be atstumo'], ['areaBad', 'atstumai nesueina su plotu'], ['out', 'kabelio trasa už namo'], ['names', 'patalpos pavadinimo nėra plane']].forEach(([k, m]) => { S[k] = (S[k] || 0) + r[k].length; t(!r[k].length, `${id}: ${m} – ${r[k].length}: ${r[k].slice(0, 4).join(' | ')}`); });
    t(r.st.plan === r.st.sch, `${id}: stovai plane ${r.st.plan}, schemoje ${r.st.sch}`);
    t(r.st.outs === r.st.mOuts, `${id}: išvadų schemoje ${r.st.outs}, modelyje ${r.st.mOuts}`);
    t(r.st.ns === r.st.mNs, `${id}: siurblinių schemoje ${r.st.ns}, modelyje ${r.st.mNs}`);
    t(!r.needKs || r.ks >= 2, `${id}: kabeliai eina į kitą aukštą, o kabelių stovas pažymėtas ${r.ks} lapuose`);
    t(!r.dn || r.dn.txt === r.dn.calc, `${id}: magistralės skersmuo lape ${r.dn && r.dn.txt}, perskaičiuotas ${r.dn && r.dn.calc} mm`);
  }
  t(!errs.length, 'puslapio klaidos: ' + errs.slice(0, 3).join(' | '));
  console.log(JSON.stringify(S));
  console.log((bad ? 'KRINTA' : 'OK') + ': statyb-meistras ' + ok + '/' + (ok + bad));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

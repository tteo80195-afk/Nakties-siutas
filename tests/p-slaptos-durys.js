// N2 (P, kritika 31 „Nuo nulio“): slapto kambario lentyna ėjimo režime – uždaryta nepraleidžia (su W kiaurai nepereinama),
// priėjus rodoma „E – atidaryti“, E atidaro (lentyna pasisuka ant vyrių), tada galima įeiti į slaptą kambarį ir grįžti, neišeinant iš pirmo asmens;
// N4: slaptame 3 × 3 m kambaryje trečiu asmeniu – pirmo asmens vaizdas (figūra neuždengia vaizdo). Paleidimas: node tests/p-slaptos-durys.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0, run);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1300, height: 850 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 30000 });
  // mažiausias vidaus kambarys su vidine siena – slaptas su lentyna
  const s0 = await pg.evaluate(async () => {
    const A = N.App, p = A.p;
    const cand = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !['bath', 'wc'].includes(r.type)).sort((a, b) => N.G.absArea(a.pts) - N.G.absArea(b.pts));
    for (const r of cand) {
      const res = N.Slaptas.apply(p, r.id, 'bookcase');
      if (res.ok && res.door) { A.commit(); await new Promise((q) => setTimeout(q, 1500)); const o = p.openings.find((x) => x.id === res.door); return { rid: r.id, door: o && { id: o.id, x: o.x, y: o.y, w: o.w } }; }
    }
    return null;
  });
  chk(!!(s0 && s0.door), 'slaptas kambarys su lentyna sukurtas', JSON.stringify(s0));
  if (s0 && s0.door) {
    await pg.waitForFunction(() => N.App.v3.wd && N.App.v3.wd.get(0) && N.App.v3.wd.get(0).segs.some((s) => s.door), null, { timeout: 20000 }).catch(() => {});
    const r = await pg.evaluate(async (s0) => {
      const A = N.App, v = A.v3, p = A.p, room = p.rooms.find((q) => q.id === s0.rid);
      A.setCamType('first'); await new Promise((q) => setTimeout(q, 600));
      const seg = v.wd.get(0).segs.find((s) => s.door === s0.door.id);
      const u = [seg.b[0] - seg.a[0], seg.b[1] - seg.a[1]], L = Math.hypot(u[0], u[1]), n = [-u[1] / L, u[0] / L], c = [(seg.a[0] + seg.b[0]) / 2, (seg.a[1] + seg.b[1]) / 2];
      const inSec = (q) => N.G.inPoly(q, room.pts);
      const sg = inSec([c[0] + n[0] * 50, c[1] + n[1] * 50]) ? -1 : 1; // viešoji pusė
      const P = [c[0] + n[0] * 70 * sg, c[1] + n[1] * 70 * sg], w = v.walk;
      v.walkStart(P[0], P[1], 0); w.yaw = Math.atan2(-n[1] * sg, -n[0] * sg); w.turn = null;
      const wd0 = v.wd.get(0), nBox = wd0.boxes.length; wd0.boxes = wd0.boxes.filter((bx) => !inSec(bx.c)); // baldai slaptame kambaryje (pvz. drabužinės spintos) netrukdo patikrinti durų
      const push = (k) => { for (let i = 0; i < k; i++) v._walkTry(w.x - n[0] * sg * 8, w.y - n[1] * sg * 8); };
      push(30);
      const blocked = !inSec([w.x, w.y]);
      v._dt = 0.05; v._doorsTick(0.05);
      const hint = !!v._nearSec;
      v._h.kd({ code: 'KeyE', target: {}, preventDefault() {} });
      for (let i = 0; i < 40; i++) v._doorsTick(0.05);
      const open = v._openDoors && v._openDoors.has(s0.door.id);
      push(30);
      const inside = inSec([w.x, w.y]);
      // N4: trečiu asmeniu slaptame kambaryje – pirmo asmens vaizdas, figūra paslėpta
      A.setCamType('third'); await new Promise((q) => setTimeout(q, 600)); w.x = N.G.centroid(room.pts)[0]; w.y = N.G.centroid(room.pts)[1]; v._dt = 0.1; for (let i = 0; i < 10; i++) v._applyWalkCam();
      const fp = !!v.third.fp, cur = v.third.cur, figOn = v._figPre ? !!v._figPre() : false; if (v._fig) v.scene.remove(v._fig);
      // atgal: pirmu asmeniu išeiti
      A.setCamType('first'); await new Promise((q) => setTimeout(q, 400));
      w.x = P[0] - n[0] * sg * 140; w.y = P[1] - n[1] * sg * 140;
      for (let i = 0; i < 40; i++) v._walkTry(w.x + n[0] * sg * 8, w.y + n[1] * sg * 8);
      const back = !inSec([w.x, w.y]);
      return { blocked, hint, open, inside, fp, cur, figOn, back, at: [Math.round(w.x), Math.round(w.y)], c: c.map(Math.round), nBox };
    }, s0);
    chk(r.blocked, 'N2: uždaryta lentyna nepraleidžia (su W kiaurai nepereinama)', JSON.stringify(r));
    chk(r.hint, 'N2: priėjus – „E – atidaryti“', JSON.stringify(r));
    chk(r.open && r.inside, 'N2: E atidaro lentyną, galima įeiti į slaptą kambarį', JSON.stringify(r));
    chk(r.back, 'N2: grįžtama atgal neišeinant iš pirmo asmens', JSON.stringify(r));
    chk(r.fp || !r.figOn || r.cur >= 0.8, 'N4: slaptame kambaryje trečiu asmeniu – kamera atitraukta ≥ 0,8 m arba (ankštai) pirmo asmens vaizdas, figūra neuždengia', JSON.stringify(r));
  }
  // 2a: paverčiant kambarį slaptu nelieka paprastų durų į jį (uždarius slaptas – neįeinama); su „Palikti paprastas“ – grąžinamos
  const a2 = await pg.evaluate(() => {
    const DT = N.DOOR_TYPES, out = { n: 0, bad: [], keep: 0 };
    for (const t of N.TEMPLATES.slice(0, 40)) {
      let p0; try { p0 = t.build(); } catch (e) { continue; }
      for (const r0 of p0.rooms.filter((q) => !N.isOutdoor(q) && q.pts && q.pts.length >= 3).slice(0, 4)) {
        const p = JSON.parse(JSON.stringify(p0)), r = p.rooms.find((q) => q.id === r0.id);
        const res = N.Slaptas.apply(p, r.id, 'bookcase');
        if (!res.ok || !res.door) continue;
        out.n++;
        p._rev = (p._rev || 0) + 1;
        const plain = N.Slaptas.doorsOf(p, r).filter((x) => !(DT[x.o.type] || {}).secret && !(x.o.secretOf && x.o.secretOf !== r.id));
        const toSecret = plain.filter((x) => { const ids = (x.wall.rooms || []).filter((id) => id !== r.id); return ids.length && ids.every((id) => (p.rooms.find((q) => q.id === id) || {}).secret); });
        if (plain.length > toSecret.length && out.bad.length < 5) out.bad.push(t.id + ':' + r.id + ':' + plain.map((x) => x.o.type).join(','));
        if (res.others && res.others.length) out.keep++;
      }
    }
    return out;
  });
  chk(a2.n >= 40 && !a2.bad.length, '2a: paverčiant kambarį slaptu jo paprastos durys tampa slaptomis (' + a2.n + ' kambarių, iš jų ' + a2.keep + ' su pasirinkimu „Palikti paprastas“)', JSON.stringify(a2));
  chk(!errs.length, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(`SLAPTOS DURYS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
}

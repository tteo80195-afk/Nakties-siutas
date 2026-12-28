#!/usr/bin/env node
/* e1228: šablonų laiptų ir durų vietų paieška, kad visi kambariai būtų pasiekiami (be 3D piešimo, ~5–25 s šablonui).
   node tools/laiptu-paieska/paieska.js <id,id,…> <rezultatas.jsonl> [ms]     – ieško (eilutė: r0 – nepasiekiami prieš, bad – po, st – laiptai, mv – durys)
   node tools/laiptu-paieska/paieska.js --tikrinti <id,id,…>                  – tik suskaičiuoja nepasiekiamus
   python3 tools/laiptu-paieska/irasyti.py . <rezultatas.jsonl>               – įrašo ok:true į fix.stairs / fix.ops (p-sablonai-gen.js, p-sablonai-inf.js)
   Sąlygos: sienų ir durų zonų pažeidimų, normų radinių nedaugėja, galvos aukštis mansardoje ≥ 197 cm arba ne mažesnis nei buvo. Pabaigoje tikrinti tikrame 3D. */
const fs = require('fs'), path = require('path');
const HOOK = "N.__fast = { segs(p) { AP_SEGS.clear(); const fl = ap3Flush; ap3Flush = () => {}; const A = N.App, op = A.p; try { ap3Guards({ p, root: new T.Group(), ap3Geom: null }); for (const it of p.items) { const def = N.ITEMS[it.cat]; if (!def || !def.stairs || def.stairs === 'straight') continue; const d = N.itemDims(it); const up = N.getLevel(p, (it.level || 0) + 1); const rise = up ? M(N.levelZ(p, it.level + 1) - N.levelZ(p, it.level)) : M(N.getLevel(p, it.level).height + N.getLevel(p, it.level).slab); ap3StairRails(new T.Group(), it, def, M(d.w), M(d.d), rise, N.stairGeom(it, p), p); } } finally { ap3Flush = fl; } }, wd(p) { this.segs(p); return walkData(p); } };";
// laikina programos kopija su atidengtu walkData / aptvarų skaičiavimu (view3d.js), app/ nekeičiama
const app = path.join(__dirname, '..', '..', 'app'), tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'laiptai-'));
fs.cpSync(process.env.APP_ROOT || app, tmp, { recursive: true });
const f = path.join(tmp, 'js', 'view3d.js'), a = '(N.Apdaila = N.Apdaila || {}).railSegs = (p, li) =>', src = fs.readFileSync(f, 'utf8');
if (src.split(a).length !== 2) throw new Error('view3d.js: nerasta įterpimo vieta');
fs.writeFileSync(f, src.replace(a, () => HOOK + '\n  ' + a));
process.env.APP_ROOT = tmp;
const L = require('../../tests/kokybe/lib.js');
(async () => {
  const A = await L.open(), pg = A.pg; pg.setDefaultTimeout(0);
  for (const q of ['pasiekiamumas', 'paieska']) await pg.evaluate(fs.readFileSync(path.join(__dirname, q + '.browser.js'), 'utf8'));
  const chk = process.argv[2] === '--tikrinti', ids = process.argv[chk ? 3 : 2].split(',');
  for (const id of ids) {
    if (chk) { console.log(id, await pg.evaluate((id) => FAST.reach(SOLVE.build(id), { open: 1 }).bad.map((r) => (r.name || r.type) + ' ' + r.level).join(', ') || 'visi pasiekiami', id)); continue; }
    let r; try { r = await pg.evaluate(([id, ms]) => SOLVE.solve(id, ms), [id, +(process.argv[4] || 20000)]); } catch (e) { r = { id, err: String(e.message).slice(0, 400) }; }
    fs.appendFileSync(process.argv[3], JSON.stringify(r) + '\n');
    console.log(id, r.err || '', (r.r0 || []).length, '→', r.ok ? 0 : (r.bad || r.r0 || []).length, JSON.stringify({ st: r.st, mv: r.mv, bandyta: r.hist }));
  }
  fs.rmSync(tmp, { recursive: true, force: true }); process.exit(0);
})();

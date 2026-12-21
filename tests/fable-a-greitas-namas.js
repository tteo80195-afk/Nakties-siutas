// FABLE-A: „Greitas namas“ be normų klaidų ir įspėjimų (BAIGTA 7a) – ta pati imtis kaip tests/kokybe-ribos.js (C) (30 derinių, tas pats
// atsitiktinių skaičių pradmuo) + mažų namų kampas (40 m² su 3 ir 6 miegamaisiais, visos formos): kiekvienas sukurtas namas – be normų
// klaidų ir įspėjimų, o jei plotas nuo prašyto skiriasi > 15 % – su paaiškinimu (r.note).
// Naudojimas: node tests/fable-a-greitas-namas.js
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open({});
  const pg = A.pg;
  const FORMS = ['rect', 'row', 'L', 'T', 'U', 'atrium'], FL = ['1', '1.5', '2', '3'];
  const combos = [];
  for (const form of FORMS) for (const fl of FL) for (const bas of [0, 1, 2]) for (const bed of [1, 3, 6]) for (const area of [40, 90, 180, 400]) combos.push({ form, fl, bas, bed, area });
  let st = 7; const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return st / 2147483648; };
  const list = Array.from({ length: 30 }, () => combos[Math.floor(rnd() * combos.length)]);
  for (const form of FORMS) for (const bed of [3, 6]) list.push({ form, fl: '1', bas: 0, bed, area: 40 });
  const wz = await pg.evaluate((list) => {
    const out = { norms: [], note: [], crash: [], codes: {} };
    for (const o of list) {
      const tag = `${o.form}/${o.fl}a/${o.bas}r/${o.bed}m/${o.area}m²`;
      let r;
      try { r = N.TplPlus.wizard(o); } catch (e) { out.crash.push(tag + ': ' + e.message); continue; }
      let ns = []; try { ns = (N.Norms.check(r.p) || []).filter((n) => n.severity === 'klaida' || n.severity === 'įspėjimas'); } catch (e) { ns = [{ code: 'EXC ' + e.message }]; }
      if (ns.length) { out.norms.push(tag + ' ' + ns.map((n) => n.code).join(',')); ns.forEach((n) => { out.codes[n.code] = (out.codes[n.code] || 0) + 1; }); }
      const got = r.meta && r.meta.area;
      if (!o.bas && got && Math.abs(got - o.area) / o.area > 0.15 && !r.note) out.note.push(`${tag} → ${Math.round(got)} m² be paaiškinimo`);
    }
    return out;
  }, list);
  let bad = 0; const chk = (c, m, x) => { console.log((c ? '  ✓ ' : '  ✗ KLAIDA: ') + m + (c || !x ? '' : ' – ' + x)); if (!c) bad++; };
  chk(!wz.crash.length, `Greitas namas: ${list.length} derinių be lūžimų`, wz.crash.slice(0, 3).join(' | '));
  chk(!wz.norms.length, `Greitas namas: be normų klaidų ir įspėjimų (pažeista ${wz.norms.length} / ${list.length})`, JSON.stringify(wz.codes) + ' | ' + wz.norms.slice(0, 6).join('; '));
  chk(!wz.note.length, `Greitas namas: pakeistas plotas – su paaiškinimu (be paaiškinimo ${wz.note.length})`, wz.note.slice(0, 4).join('; '));
  console.log(`FABLE-A GREITAS NAMAS: ${bad ? 'KLAIDA' : 'OK'} · su normų įspėjimais ${wz.norms.length} / ${list.length}`);
  await A.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

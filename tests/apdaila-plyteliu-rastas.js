/* VIDUS 4 (PL F7): plytelės 3D – plytelių piešinys su 1,5–3 mm siūle ir dydžiu kaip pavadinime ±5 % (ne lauko akmenų mūras, ne
   lygus betonas, ne dailylentės). Tikrinamas TIKRAS 3D raštas (N._pbrSpec), ne tik medžiagos žyma. node tests/apdaila-plyteliu-rastas.js */
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-plyteliu-rastas');
(async () => {
  const A = await L.open();
  const r = await A.pg.evaluate(() => {
    const out = { n: 0, gen: [], grout: [], size: [], metro: [] };
    for (const [id, m] of Object.entries(N.MAT)) {
      const nm = m.name || id;
      // m.fable – atskiras FABLE rašto generatorius (teraco grindys, travertino tinkas), F7 jį leidžia
      if (m.fable || !/^(floor|wall|tile)$/.test(m.group || '') || !(/plytel|metro|teraco|mozaik|travert|tile/i.test(id + ' ' + nm) || /-ak-(skalunas|travertinas|granitas|kalkakmenis)/.test(id)) || /laminat|parket|vinil|akmens imitac|dekoratyvin|medžio imitac|klinker/i.test(nm)) continue;
      out.n++;
      const s = N._pbrSpec(m) || {};
      if (!/^(tiles|hexTiles|tileHerring|bricks)$/.test(s.gen || '')) { out.gen.push(`${id} (${s.gen || 'be PBR rašto'})`); continue; }
      const grout = s.groutMM != null ? s.groutMM : (s.mortarPx / s.S) * s.world * 1000;
      if (!(grout >= 1.5 - 0.01 && grout <= 3 + 0.01)) out.grout.push(`${id} ${(+grout).toFixed(1)} mm`);
      const sz = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(nm);
      if (sz && s.tileMM && !/mozaik|eglut|šešiakamp/i.test(nm)) { const u = /[×x]\s*\d+(?:[.,]\d+)?(?:\s*[×x]\s*\d+(?:[.,]\d+)?)?\s*mm\b/i.test(nm) ? 1 : 10, want = Math.max(+sz[1].replace(',', '.'), +sz[2].replace(',', '.')) * u, got = Math.max(...s.tileMM); if (Math.abs(got - want) > want * 0.05) out.size.push(`${id}: 3D ${got} mm, pavadinime ${want} mm`); }
      // „10 vnt.“ – lipnios dekoratyvinės plokštelės, ne klojamos plytelės
      if (/metro/i.test(nm) && /tile/.test(m.group) && !/vnt\./i.test(nm)) { const rows = s.gen === 'tiles' ? s.layout === 'offset' : s.gen === 'bricks'; if (!rows) out.metro.push(`${id} (${s.gen}/${s.layout || 'tiesiai'})`); }
    }
    return out;
  });
  const flat = r.metro.filter((x) => !/sm-metro-t/.test(x)); // „Metro plytelės, tiesiai“ – tiesus klojimas pagal pavadinimą
  R.chk(r.n > 100, `tikrinta plytelių medžiagų: ${r.n}`, 'APDAILA');
  R.chk(!r.gen.length, `3D plytelių piešinys: ne plytelės ${r.gen.length} iš ${r.n}`, 'APDAILA', r.gen.slice(0, 6).join(' | '));
  R.chk(!r.grout.length, `siūlė 1,5–3 mm: netinka ${r.grout.length}`, 'APDAILA', r.grout.slice(0, 6).join(' | '));
  R.chk(!r.size.length, `3D plytelės dydis kaip pavadinime ±5 %: netinka ${r.size.length}`, 'APDAILA', r.size.slice(0, 6).join(' | '));
  R.chk(!flat.length, `„metro“ plytelės klojamos perstumtai: netinka ${flat.length}`, 'APDAILA', flat.slice(0, 4).join(' | '));
  R.chk(!A.log.err.length, `konsolėje klaidų: ${A.log.err.length}`, 'APDAILA', A.log.err.slice(0, 3).join(' | '));
  R.summary();
  await A.close();
})().catch((e) => { console.log('APDAILA-PLYTELIU-RASTAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

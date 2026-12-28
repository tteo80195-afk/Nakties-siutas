/* KOKYBĖ e1228 (RADINIAI-0835):
   (R3)  po kiekvieno „Atšaukti“ / „Grąžinti“ viršaus kaina ir trukmė = „Sąmata“;
   (R17) vartotojui matomame tekste nėra vidinių užrašų. node tests/kokybe-kaina-uzrasai.js */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-kaina-uzrasai');
const VIDINIAI = 'dar nėra|TODO|FIXME|undefined|NaN|\\[object|tikrinti-|lorem';
(async () => {
  const A = await L.open(), pg = A.pg;
  for (const id of ['seimos-100', 'su-rusiu']) {
    await L.openTpl(pg, id); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(async (RE) => {
      const W = (t) => new Promise((q) => setTimeout(q, t)), re = new RegExp(RE);
      const ready = async () => { await W(1200); for (let k = 0; k < 60; k++) { const S = N.Shell, e = document.querySelector('#pstrip'); if (e && +e.dataset.rev === (N.App.p._rev || 0) && S._price && S._price.durKey === S._price.key) return true; await W(150); } return false; };
      const txt = (s) => (document.querySelector(s) || {}).innerText || '';
      const norm = (s) => s.replace(/\s+/g, ' ').trim();
      const snap = async (kada) => {
        N.App.setStep('interior'); await ready();
        const head = norm(txt('#psum')), dur = norm(txt('#pdur'));
        N.App.setStep('cost'); await ready();
        // „Sąmatos“ tekstas be viršaus juostelės
        const el = document.querySelector('#pstrip'), was = el.style.display; el.style.display = 'none'; const body = norm(document.body.innerText); el.style.display = was;
        const money = (head.match(/[\d ]{3,}€/) || [head])[0].trim(), d = (dur.match(/\d+([–-]\d+)?\s*mėn/) || [dur])[0].trim();
        return { kada, money, d, okM: !!money && body.includes(money), okD: !!d && body.includes(d) };
      };
      const out = { kaina: [], uzrasai: [] };
      const type = N.App.p.roof.type;
      out.kaina.push(await snap('pradžia'));
      N.App.p.roof.type = type === 'hip' ? 'gable' : 'hip'; N.App.commit(); out.kaina.push(await snap('pakeitus stogą'));
      for (const k of [1, 2]) { N.App.undo(); out.kaina.push(await snap('Atšaukti ' + k)); N.App.redo(); out.kaina.push(await snap('Grąžinti ' + k)); }
      for (const s of ['plan', 'interior', 'exterior', 'site', 'cost', 'docs']) {
        try { N.App.setStep(s); } catch (e) { continue; } await W(900);
        document.body.innerText.split('\n').filter((l) => re.test(l)).forEach((l) => out.uzrasai.push(s + ': ' + l.trim().slice(0, 90)));
      }
      return out;
    }, VIDINIAI);
    const bad = r.kaina.filter((x) => !x.okM || !x.okD);
    R.chk(!bad.length, `(R3) ${id}: viršaus kaina ir trukmė = „Sąmata“ (${r.kaina.length - bad.length}/${r.kaina.length})`, 'P', bad.map((x) => `${x.kada}: ${x.money} ${x.okM ? '' : '✗'} ${x.d} ${x.okD ? '' : '✗'}`).join(' | '));
    R.chk(!r.uzrasai.length, `(R17) ${id}: vidinių užrašų nematyti (${r.uzrasai.length})`, 'I', [...new Set(r.uzrasai)].slice(0, 5).join(' | '));
  }
  R.summary(); await A.close();
})().catch((e) => { console.log('KOKYBE-KAINA-UZRASAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

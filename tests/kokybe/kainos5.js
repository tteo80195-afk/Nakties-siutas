/* KOKYBĖ (e1230): sąmata = viršus = CSV = PDF (klientui ir pilnas) – 6 baziniai namai. Paleidimas: node tests/kokybe/kainos5.js */
const L = require('./lib.js');
const R = L.checker('kokybe-kainos5');
(async () => {
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg;
  for (const id of ['dviaukstis-180', 'seimos-100', 'vila-220', 'su-rusiu', 'barn-15', 'mansarda-130']) {
    A.log.ctx = id;
    await L.openTpl(pg, id);
    await pg.waitForFunction(() => N.Shell._price.pid === N.App.p.id && document.querySelector('#pstrip').dataset.rev === String(N.App.p._rev || 0), null, { timeout: 30000 }).catch(() => {});
    const x = await pg.evaluate(async () => {
      const num = (s) => +String(s).replace(/[^\d]/g, ''), p = N.App.p, est = N.App.est().total;
      const csv = N.estimateCSV(p), line = csv.split('\n').find((l) => l.startsWith('"Iš viso, € (su PVM)"') || l.startsWith('Iš viso, € (su PVM)'));
      const want = N.Core.money(est, 'doc').replace(/[^\d]/g, ''), pdf = {};
      if (!window.pdfjsLib) await N.App.loadScript('vendor/pdf.min.js', () => window.pdfjsLib);
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
      for (const kind of ['client', 'full']) {
        const blob = await N.exportPDF(p, N.App.v3, { kind, galerija: false, preview: false });
        const d = await pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        let txt = '';
        for (let i = 1; i <= d.numPages; i++) txt += (await (await d.getPage(i)).getTextContent()).items.map((q) => q.str).join(' ') + '\n';
        // skaičiai su tarpais (tūkstančiai) – lyginami be tarpų
        const nums = (txt.match(/\d[\d \u00a0\u202f]*(?=\s*€)|€\s*\d[\d \u00a0\u202f]*/g) || []).map((s) => s.replace(/[^\d]/g, ''));
        pdf[kind] = { ok: nums.includes(want), pages: d.numPages, sample: nums.slice(0, 12) };
      }
      return { est: Math.round(est), top: num(document.querySelector('#psum').textContent), csv: line ? Math.round(parseFloat(line.split(';').pop().replace(',', '.'))) : null, want, pdf };
    });
    R.chk(x.top === x.est, `${id}: viršus ${x.top} = sąmata ${x.est}`, 'P');
    R.chk(x.csv === x.est, `${id}: CSV ${x.csv} = sąmata ${x.est}`, 'P');
    R.chk(x.pdf.client.ok, `${id}: kliento PDF yra suma ${x.want} €`, 'P', x.pdf.client.sample);
    R.chk(x.pdf.full.ok, `${id}: pilname PDF yra suma ${x.want} €`, 'P', x.pdf.full.sample);
  }
  R.chk(!A.log.err.length, `konsolėje klaidų ${A.log.err.length}`, 'P', A.log.err.slice(0, 3));
  R.summary(); await A.close(); process.exit(process.exitCode || 0);
})().catch((e) => { console.log('KOKYBE-KAINOS5: KRENTA – testas lūžo: ' + e.message); process.exit(1); });

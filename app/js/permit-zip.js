/* Namo konfigūratorius — „Statybos leidimo paketas (ZIP)“ (SCN-05): vienas atsisiunčiamas failas su
   projektinių pasiūlymų PDF (pdf-pp.js), DXF brėžiniais (dxf.js), IFC modeliu (ifc.js), sąmata Excel (xlsx.js)
   ir README su kontroliniu sąrašu (STR 1.04.04:2017 8 priedas + prašymo priedai A1–A11).
   ZIP – be bibliotekų: vietinės antraštės + centrinis katalogas, CRC-32; glaudinimas DEFLATE per naršyklės
   CompressionStream('deflate-raw'), jei jo nėra – STORE. Failų vardai UTF-8 (bendrosios paskirties bitas 11). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);

  /* ---------- ZIP ---------- */
  const CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function deflateRaw(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    try {
      const cs = new CompressionStream('deflate-raw');
      const out = new Response(new Blob([u8]).stream().pipeThrough(cs));
      return new Uint8Array(await out.arrayBuffer());
    } catch (e) { return null; }
  }
  /** files: [{name, data: Uint8Array | string, store?: bool}] → Uint8Array (ZIP). */
  async function zip(files, o = {}) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let off = 0;
    const d = o.date || new Date();
    const dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const stats = [];
    for (const f of files) {
      const nb = enc.encode(f.name), raw = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(raw);
      let data = raw, method = 0;
      if (!f.store && raw.length > 256) { const z = await deflateRaw(raw); if (z && z.length < raw.length) { data = z; method = 8; } }
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
      h.setUint16(10, dosT, true); h.setUint16(12, dosD, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nb, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
      c.setUint16(12, dosT, true); c.setUint16(14, dosD, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, raw.length, true);
      c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nb);
      off += 30 + nb.length + data.length;
      stats.push({ name: f.name, size: raw.length, packed: data.length, method: method ? 'deflate' : 'store', crc });
    }
    const csize = central.reduce((s, a) => s + a.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const all = parts.concat(central, [new Uint8Array(e.buffer)]);
    const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
    let k = 0; all.forEach((a) => { out.set(a, k); k += a.length; });
    zip.last = stats;
    return out;
  }

  /* ---------- README ir kontrolinis sąrašas ---------- */
  const fmtKB = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' kB');
  function readme(p, files, PL) {
    const date = new Date().toLocaleDateString(N.LOCALE || 'lt-LT');
    const L = [];
    L.push(`# ${p.name || 'Namas'} – statybos leidimo paketas (juodraštis)`, '');
    L.push(`Sugeneruota ${date} programa „Namo konfigūratorius“. Tai projektinių pasiūlymų juodraštis: jį peržiūri, pataiso ir pasirašo atestuotas projekto vadovas, tada pateikia per IS „Infostatyba“.`, '');
    L.push('## Failai', '');
    files.forEach((f) => L.push(`- ${f.name} – ${f.desc} (${fmtKB(f.size)})`));
    L.push('', '## STR 1.04.04:2017 8 priedo kontrolinis sąrašas', '', 'Būsena: yra – sugeneruota iš modelio; dalinai – sugeneruota, bet reikia architekto duomenų; trūksta – pridedama atskirai.', '');
    (PL && PL.annex ? PL.annex : []).forEach((a) => L.push(`- [${a.st === 'yra' ? 'x' : ' '}] ${a.pt} ${a.name} – ${a.st}${a.ref && a.ref.length ? ' (' + a.ref.join(', ') + ')' : ''}${a.why ? ' – ' + a.why : ''}`));
    L.push('', '## Prašymo priedai (Statybos įstatymo 27 str. 5 d.) – pateikia statytojas ar projekto vadovas', '');
    const S = p.site || {};
    [
      ['A1', 'Prašymas išduoti statybą leidžiantį dokumentą (IS „Infostatyba“)', 'pildo statytojas'],
      ['A2', 'Projektiniai pasiūlymai', 'šiame pakete (juodraštis) – pasirašo projekto vadovas'],
      ['A4', 'Projektuotojo civilinės atsakomybės draudimas', 'kai privaloma'],
      ['A6', 'Bendraturčių rašytinis sutikimas', 'kai sklypas bendrosios nuosavybės'],
      ['A7', 'Kaimyno sutikimas arba servitutas', S.consent ? 'PAŽYMĖTA „Bus kaimyno sutikimas“ – pridėti' : 'kai atstumas iki ribos mažesnis už normatyvinį'],
      ['A8', 'Įgaliojimas', 'kai teikia įgaliotas asmuo'],
      ['A9', 'Specialiųjų žemės naudojimo sąlygų sutikimai', 'kai sklypas patenka į zoną'],
    ].forEach(([k, n, w]) => L.push(`- [ ] ${k} ${n} – ${w}`));
    L.push('', '## Ką dar turi atlikti architektas', '');
    ['Pasirašyti projektinius pasiūlymus kaip projekto vadovas (kvalifikacinis atestatas).',
      'Gauti ne senesnį kaip 3 metų topografinį planą (LKS-94 / LAS-07) ir perkelti sklypo planą ant jo.',
      'Situacijos planą papildyti topografiniu pagrindu iš REGIA / Geoportal.',
      'Patikrinti punktus, pažymėtus „patikrinti“ ir „prielaida – tikslinama“.',
      'Konstrukcijų skaičiavimai, geologiniai tyrimai, inžinerinės dalys – techniniame darbo projekte; ekspertizė – kai privaloma.'].forEach((s, i) => L.push(`${i + 1}. ${s}`));
    L.push('', 'DXF ir IFC – informaciniai (brėžiniai ir modelis iš to paties 3D modelio); sąmata – orientacinė.', '');
    return L.join('\n');
  }

  /* ---------- Paketas ---------- */
  async function build(app, o = {}) {
    const p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' ');
    const step = o.onStep || (() => {});
    const files = [];
    step(t('Projektiniai pasiūlymai (PDF)…'));
    const pdf = await N.exportPPPDF(p, o.view3d === undefined ? app.v3 : o.view3d, Object.assign({ frames: o.frames || 10 }, o.ppOpts || {}));
    files.push({ name: '01 Projektiniai pasiūlymai.pdf', data: new Uint8Array(await pdf.arrayBuffer()), desc: t('projektiniai pasiūlymai su spaudais, aiškinamuoju raštu ir brėžiniais'), store: true });
    const PL = N.PP && N.PP.last;
    step(t('DXF brėžiniai…'));
    if (N.DXF) files.push({ name: '02 Brėžiniai.dxf', data: N.DXF.toBytes(N.DXF.fromProject(p)), desc: t('visi brėžiniai (AutoCAD 2000, sluoksniai, matmenys)') });
    step(t('IFC modelis…'));
    if (N.IFC) files.push({ name: '03 Modelis.ifc', data: N.IFC.build(p).text, desc: t('BIM modelis IFC4 (Revit, ArchiCAD)') });
    step(t('Sąmata (Excel)…'));
    if (N.XLSX) files.push({ name: '04 Sąmata.xlsx', data: N.XLSX.build(p), desc: t('sąmata su formulėmis, medžiagų kiekiai, etapai'), store: true });
    files.forEach((f) => { f.size = typeof f.data === 'string' ? new TextEncoder().encode(f.data).length : f.data.length; });
    const rd = readme(p, files, PL);
    files.unshift({ name: '00 README – kontrolinis sąrašas.md', data: rd, desc: 'README', size: rd.length });
    step(t('Glaudinama…'));
    const bytes = await zip(files);
    PZ.last = { files: zip.last, size: bytes.length, name: base + ' – statybos leidimo paketas.zip', annex: PL && PL.annex ? PL.annex.length : 0 };
    return { bytes, name: PZ.last.name };
  }
  async function exportZip(app) {
    try {
      app.toast(t('Ruošiamas statybos leidimo paketas (ZIP)…'));
      const r = await build(app, { onStep: (s) => app.toast(s) });
      const ok = await app.saveBlob(new Blob([r.bytes], { type: 'application/zip' }), r.name);
      app.toast(ok ? t('Statybos leidimo paketas (ZIP) paruoštas.') : t('Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.'));
    } catch (e) { console.error(e); app.toast(t('Paketo sukurti nepavyko.')); }
  }
  const PZ = (N.PermitZip = { zip, crc32, build, export: exportZip, readme, last: null });
})();

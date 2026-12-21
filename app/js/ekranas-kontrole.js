/* EKRANAS – Statybininko „Kontrolė“ (STATYB statyb-kontrole.js, 9 ratas) telefone statybvietoje (sritis EKRANAS – tik sąsaja).
   STATYB logikos ir HTML nekeičia: žymėjimas „atlikta“ ir pastabos – jų data-sx="qc" / "qcNote" (p.statyb.qc).
   Čia: 1) dideli mygtukai telefone (CSS: eilutė – kortelė, varnelė 30 px, pastaba 16 px šriftu, etapo antraštė ≥ 48 px);
        2) „Tik neatlikti“ – paslepia atliktus punktus (tik rodinys, sessionStorage);
        3) nuotraukos prie patikros punkto – TIK šiame įrenginyje: IndexedDB „nk-ekranas-qc“ (sumažinta iki 1600 px JPEG),
           niekur neįkeliamos, į projektą, PDF ir CSV nepatenka. Miniatiūra → peržiūra su „Ištrinti“.
   Perpiešus #dlgf (STATYB repaint) – eilutės papildomos iš naujo (MutationObserver).
   API: N.EkKontrole.add(pid, item, blob|file) → Promise<id>, list(pid) → Promise<[{ id, pid, item, ts, blob }]>, del(id), resize(file) → Promise<Blob>. */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const K = (N.EkKontrole = {});
  const DB = 'nk-ekranas-qc', ST = 'foto', MAX = 1600, ONLY = 'nk-ek-qc-only';
  const when = (ts) => new Date(ts).toLocaleString((document.documentElement.lang || 'lt').startsWith('en') ? 'en-GB' : 'lt-LT', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const pid = () => { const p = N.App && N.App.p; return p ? String(p.id || p.name || 'projektas') : null; };

  /* ---------- IndexedDB (tik šiame įrenginyje) ---------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB nepasiekiama'));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true }); s.createIndex('pid', 'pid'); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  const tx = (mode, fn) => db().then((d) => new Promise((res, rej) => { const x = d.transaction(ST, mode), s = x.objectStore(ST); let out; const q = fn(s); if (q) q.onsuccess = () => { out = q.result; }; x.oncomplete = () => res(out); x.onerror = () => rej(x.error); x.onabort = () => rej(x.error); }));
  K.list = (p) => tx('readonly', (s) => s.index('pid').getAll(p)).then((a) => (a || []).sort((x, y) => x.ts - y.ts));
  K.del = (id) => tx('readwrite', (s) => s.delete(id));
  K.add = (p, item, file) => K.resize(file).then((blob) => tx('readwrite', (s) => s.add({ pid: p, item, ts: Date.now(), blob })));
  /** Sumažina nuotrauką (ilgoji kraštinė ≤ 1600 px, JPEG 0,82). Jei nepavyksta – grąžina originalą. */
  K.resize = function (file) {
    if (!file || !/^image\//.test(file.type || '')) return Promise.resolve(file);
    const draw = (src, w, h) => { const k = Math.min(1, MAX / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82)); };
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).then((bm) => draw(bm, bm.width, bm.height).then((b) => { if (bm.close) bm.close(); return b; })).catch(() => file);
    return new Promise((res) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => draw(im, im.naturalWidth, im.naturalHeight).then((b) => { URL.revokeObjectURL(u); res(b); }); im.onerror = () => { URL.revokeObjectURL(u); res(file); }; im.src = u; });
  };

  /* ---------- miniatiūros ---------- */
  const urls = new Map(); // id → objectURL
  const urlOf = (f) => { if (!urls.has(f.id)) urls.set(f.id, URL.createObjectURL(f.blob)); return urls.get(f.id); };
  let cache = { pid: null, list: [] };
  function load() {
    const p = pid();
    if (!p) return Promise.resolve([]);
    return K.list(p).then((l) => { cache = { pid: p, list: l }; return l; }).catch(() => { cache = { pid: p, list: [] }; return []; });
  }
  function thumbs(tr) {
    const box = tr.querySelector('.ek-qft'); if (!box) return;
    const id = tr.dataset.qcI, l = cache.list.filter((f) => f.item === id), sig = l.map((f) => f.id).join(',');
    if (box.hasAttribute('data-sig') && box.dataset.sig === sig) return; // be pakeitimų – DOM neliečiamas (kitaip MutationObserver ciklas)
    box.dataset.sig = sig;
    box.innerHTML = l.map((f) => `<button type="button" class="ek-qth" data-qfv="${f.id}" aria-label="${esc(t('Nuotrauka {d}', { d: when(f.ts) }))}"><img src="${urlOf(f)}" alt=""></button>`).join('');
    box.hidden = !l.length;
    const b = tr.querySelector('.ek-qfb b'); if (b) b.textContent = l.length ? ' ' + l.length : '';
  }

  /* ---------- eilučių papildymas ---------- */
  function decorate() {
    const dlg = document.getElementById('dlg'), body = dlg && dlg.querySelector('.statyb .st-body');
    if (!body || !body.querySelector('table[data-qc-t]')) return;
    const act = body.querySelector('.st-act');
    if (act && !act.querySelector('.ek-qonly')) {
      const on = sessionStorage.getItem(ONLY) === '1';
      const l = document.createElement('label');
      l.className = 'chip ek-qonly' + (on ? ' on' : '');
      l.innerHTML = `<input type="checkbox"${on ? ' checked' : ''}> ${esc(t('Tik neatlikti'))}`;
      act.appendChild(l);
      body.classList.toggle('ek-qc-only', on);
      const n = document.createElement('p');
      n.className = 'mu ek-qnote';
      n.textContent = t('📷 Nuotraukos saugomos tik šiame įrenginyje – niekur neįkeliamos ir į PDF / CSV nepatenka.');
      act.after(n);
    }
    const lab = { 2: t('Kada'), 3: t('Kas tikrina'), 4: t('Išsaugoti') };
    body.querySelectorAll('tr[data-qc-i]').forEach((tr) => {
      if (!tr.querySelector('.ek-qf')) {
        const tds = tr.children;
        Object.keys(lab).forEach((i) => { if (tds[i - 1]) tds[i - 1].dataset.ekl = lab[i]; });
        const last = tds[tds.length - 1]; if (!last) return;
        const d = document.createElement('div');
        d.className = 'ek-qf';
        d.innerHTML = `<label class="btn ek-qfb"><input type="file" accept="image/*" multiple hidden data-qfi="1"><span aria-hidden="true">📷</span> ${esc(t('Nuotrauka'))}<b></b></label><div class="ek-qft" hidden></div>`;
        last.appendChild(d);
      }
      thumbs(tr);
    });
  }
  function refresh() {
    const p = pid();
    if (cache.pid !== p) { cache = { pid: p, list: [] }; load().then(decorate); }
    decorate();
  }

  /* ---------- peržiūra (dialogo viduje – #dlg yra viršutiniame sluoksnyje) ---------- */
  function view(id) {
    const f = cache.list.find((x) => x.id === id), dlg = document.getElementById('dlg');
    if (!f || !dlg) return;
    let v = dlg.querySelector('#ekQfView');
    if (!v) {
      v = document.createElement('div'); v.id = 'ekQfView'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
      dlg.appendChild(v);
      v.addEventListener('click', (e) => {
        if (e.target.closest('[data-qfx]') || e.target === v) { e.preventDefault(); v.hidden = true; return; }
        const del = e.target.closest('[data-qfd]');
        if (del) {
          e.preventDefault();
          if (!del.classList.contains('arm')) { del.classList.add('arm'); del.textContent = t('Tikrai ištrinti?'); return; }
          const k = +del.dataset.qfd;
          K.del(k).then(() => { const u = urls.get(k); if (u) { URL.revokeObjectURL(u); urls.delete(k); } return load(); }).then(() => { v.hidden = true; decorate(); });
        }
      });
    }
    const it = (N.Statyb && N.Statyb.qc && (() => { try { const Q = N.Statyb.qc(N.App.p); for (const s of Q.stages) for (const x of s.items) if (x.id === f.item) return x; } catch (e) {} return null; })()) || null;
    v.innerHTML = `<figure><img src="${urlOf(f)}" alt=""><figcaption><b>${esc(it ? N.Statyb.tr ? N.Statyb.tr(it.text) : it.text : f.item)}</b><span class="mu">${esc(when(f.ts))} · ${esc(t('tik šiame įrenginyje'))}</span></figcaption></figure>
      <div class="ek-qfa"><button type="button" class="btn ek-qfdel" data-qfd="${f.id}">${esc(t('Ištrinti'))}</button><button type="button" class="btn pri" data-qfx="1">${esc(t('Uždaryti'))}</button></div>`;
    v.hidden = false;
    const x = v.querySelector('[data-qfx]'); if (x) x.focus({ preventScroll: true });
  }

  function init() {
    const dlg = document.getElementById('dlg');
    if (!dlg) return;
    let q = false;
    new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; refresh(); }); }).observe(dlg, { childList: true, subtree: true });
    dlg.addEventListener('change', (e) => {
      const fi = e.target.closest('input[data-qfi]');
      if (fi) {
        e.stopPropagation();
        const tr = fi.closest('tr[data-qc-i]'), p = pid(), files = [...(fi.files || [])];
        if (!tr || !p || !files.length) return;
        const lb = fi.closest('.ek-qfb'); if (lb) lb.classList.add('busy');
        files.reduce((a, f) => a.then(() => K.add(p, tr.dataset.qcI, f)), Promise.resolve())
          .then(() => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return load(); })
          .then(() => { decorate(); if (N.App && N.App.toast) N.App.toast(t('Nuotrauka išsaugota šiame įrenginyje ({n}).', { n: files.length })); })
          .catch((er) => { if (N.App && N.App.toast) N.App.toast(t('Nuotraukos išsaugoti nepavyko.')); if (N.reportError) N.reportError('ekranas.qc.foto', er); })
          .then(() => { if (lb) lb.classList.remove('busy'); fi.value = ''; });
        return;
      }
      const only = e.target.closest('.ek-qonly input');
      if (only) {
        e.stopPropagation();
        sessionStorage.setItem(ONLY, only.checked ? '1' : '0');
        only.parentElement.classList.toggle('on', only.checked);
        const b = only.closest('.st-body'); if (b) b.classList.toggle('ek-qc-only', only.checked);
      }
    }, true);
    dlg.addEventListener('click', (e) => {
      const th = e.target.closest('[data-qfv]');
      if (th) { e.preventDefault(); view(+th.dataset.qfv); }
    });
    dlg.addEventListener('keydown', (e) => { const v = dlg.querySelector('#ekQfView'); if (e.key === 'Escape' && v && !v.hidden) { e.preventDefault(); e.stopPropagation(); v.hidden = true; } }, true);
    dlg.addEventListener('close', () => { const v = dlg.querySelector('#ekQfView'); if (v) v.hidden = true; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

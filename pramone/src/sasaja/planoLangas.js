// Plano langas: mastelis ir stūmimas (pelė, lietimas), pasirinkimas ir rankinis redagavimas.
import { h, IK, sk, pranesk } from './dom.js';
import { planas } from '../vaizdas/planas.js';
import { sukurkModeli, aukstoRaktas } from '../branduolys/modelis.js';
import * as R from '../branduolys/redagavimas.js';
import { RUSYS, paskirtiesPav } from './rusys.js';

const PASKIRTYS = ['biurai', 'poilsis', 'koridorius', 'vestibiulis', 'technine', 'sandelis', 'tualetas', 'virtuve', 'susirinkimu', 'persirengimo', 'gyvenamasis', 'miegamasis', 'prekyba', 'kavine'];
const kop = (o) => JSON.parse(JSON.stringify(o || {}));

export function planoLangas(kur, { gauk, rasyk, pasirinkta }) {
  let vb = null, u = 0.5, ank = '', red = false, pas = null, visi = true, seansas = null; const pirstai = new Map();
  const lap = h('div', { style: 'position:absolute;inset:0' }), kort = h('div', { class: 'zin krt', hidden: true }), juos = h('div', { class: 'plk vk', style: 'top:58px;justify-content:center' });
  kur.append(lap, juos, kort);
  const g = () => { const k = gauk(), f = aukstoRaktas(k.modelis, k.aukstas); return { ...k, f }; };
  const baze = (k) => { const r = JSON.stringify([k.pastatas.tipas, k.pastatas.param]); if (baze.r !== r) { baze.r = r; baze.m = sukurkModeli(k.pastatas.tipas, k.pastatas.param); } return baze.m; };
  const ekr = () => { const w = kur.clientWidth || 700, h = kur.clientHeight || 600, m = innerWidth <= 860; return [w - (m ? 8 : 28), h - (m ? 160 : 178)]; };
  const svg = () => lap.firstElementChild;

  function piesk(modelis) {
    const k = g(), m = modelis || k.modelis, r = `${k.pastatas.id}|${k.aukstas}|${red}`;
    lap.innerHTML = planas(m, k.aukstas, { ekranas: ekr(), mastelis: vb && r === ank ? piesk.v0[2] / vb[2] : 1, redaguoti: red, pazymeti: [...(k.pazymeti || []), ...(pas ? [pas.id] : [])] });
    piesk.k = vb && r === ank ? piesk.v0[2] / vb[2] : 1; const s = svg(); const v = s.getAttribute('viewBox').split(' ').map(Number); u = +s.dataset.u; if (r !== ank || !vb) { vb = null; ank = r; } else s.setAttribute('viewBox', vb.join(' ')); piesk.v0 = v;
    if (!modelis) { juosta(k); kortele(k); }
  }
  function juosta(k) {
    const y = R.yraPakeitimu(k.pastatas.vartotojo, k.f.id);
    juos.replaceChildren(h('button', { class: `mg${red ? ' pagr' : ''}`, 'aria-pressed': String(red), onclick: () => { red = !red; pas = null; const x = vb; piesk(); vb = x; if (vb) svg().setAttribute('viewBox', vb.join(' ')); ank = `${k.pastatas.id}|${k.aukstas}|${red}`; } }, red ? 'Baigti keitimą' : 'Keisti planą'),
      red && y ? h('button', { class: 'mg', onclick: () => { pas = null; rasyk((v) => R.atstatykAuksta(v, k.f.id)); } }, 'Atstatyti aukštą') : '', vb ? h('button', { class: 'mg', onclick: () => { vb = null; piesk(); } }, 'Visas planas') : '');
  }
  const rask = (k) => (pas?.rusis === 'zona' ? k.modelis.zonos.find((z) => z.id === pas.id) : pas?.rusis === 'el' ? k.modelis.elementai.find((e) => e.id === pas.id) : null);
  function kortele(k) {
    const x = rask(k); kort.hidden = !(red && (x || !pas)); if (kort.hidden) return;
    const mg = (t, fn) => h('button', { class: 'mg', onclick: fn }, t), eil = (...e) => h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px' }, e);
    if (!pas) {
      const n = R.vienodiAukstai(k.modelis, k.f).length, j = h('input', { type: 'checkbox', class: 'jg', id: 'visi-auk', checked: visi, onchange: () => (visi = j.checked) });
      kort.replaceChildren(h('small', {}, 'Tempkite kampus, sienas, kolonas ar baldus. Bakstelėkite patalpą, kad pakeistumėte jos paskirtį.'), n > 1 ? h('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:8px' }, j, h('label', { for: 'visi-auk' }, `Kontūrą keisti visuose ${n} vienoduose aukštuose`)) : ''); return;
    }
    if (pas.rusis === 'zona') {
      const n = h('input', { value: x.pav || '', 'aria-label': 'Patalpos pavadinimas', style: 'width:100%;border:1px solid var(--rib);border-radius:7px;padding:6px 8px', onchange: () => rasyk((v) => R.zonosDuomenys(v, baze(k), k.f, x, { pav: n.value.trim() })) });
      const pp = [...new Set([x.paskirtis, ...k.modelis.zonos.map((z) => z.paskirtis), ...PASKIRTYS])], s = h('select', { 'aria-label': 'Paskirtis', style: 'width:100%;margin-top:6px;border:1px solid var(--rib);border-radius:7px;padding:6px 8px;background:#fff', onchange: () => rasyk((v) => R.zonosDuomenys(v, baze(k), k.f, x, { paskirtis: s.value })) }, pp.map((p) => h('option', { value: p }, paskirtiesPav(p)))); s.value = x.paskirtis;
      kort.replaceChildren(n, s, eil(mg('Padalyti', () => { const b = Date.now().toString(36).slice(-4); let kl; rasyk((v) => { kl = R.padalyk(v, k.modelis, baze(k), k.f, x, b); }); if (kl) pranesk(kl); }), mg('Šalinti', () => { pas = null; rasyk((v) => R.salinkZona(v, baze(k), k.f, x)); }), mg('Gerai', () => { pas = null; piesk(); })));
    } else {
      const su = (fn) => rasyk((v) => { const e = R.atskirk(v, k.modelis, baze(k), k.f, pas.id, pas.k); if (e) { fn(e, v); pas = { rusis: 'el', id: e.id, k: 0 }; } });
      kort.replaceChildren(h('b', {}, RUSYS[x.rusis] || x.rusis), h('small', {}, [x.profilis, x.dydis && !x.profilis && `${x.dydis.map((q) => sk(q, 2)).join(' × ')} m`].filter(Boolean).join(' · ')), ['kolona', 'siena'].includes(x.rusis) && x.sluoksnis === 'konstrukcija' ? h('small', { style: 'display:block;color:var(--isp)' }, 'Laikanti dalis – pakeitimą turi patvirtinti konstruktorius.') : '',
        eil(x.kelias ? '' : mg('Pasukti 90°', () => su((e) => { e.kampas = ((e.kampas || 0) + 90) % 360; })), mg('Kopijuoti', () => su((e, v) => { const c = kop(e); c.id += `+${Date.now().toString(36).slice(-4)}`; R.pastumk(c, 1, 1); v.naujiElementai.push(c); })), mg('Šalinti', () => { const q = pas; pas = null; rasyk((v) => R.salinkElementa(v, k.modelis, baze(k), k.f, q.id, q.k)); }), mg('Gerai', () => { pas = null; piesk(); })));
    }
  }

  // ————— pelė ir lietimas —————
  const tsk = (e) => { const m = svg().getScreenCTM(); return m ? [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] : [0, 0]; };
  const dabVb = () => vb || (vb = svg().getAttribute('viewBox').split(' ').map(Number));
  function mastelis(kt, [x, y]) { const v = dabVb(), p = piesk.v0, w = Math.max(p[2] / 40, Math.min(p[2] * 1.6, v[2] / kt)), q = w / v[2]; vb = [x - (x - v[0]) * q, y - (y - v[1]) * q, w, v[3] * q]; svg().setAttribute('viewBox', vb.join(' ')); clearTimeout(ramus); ramus = setTimeout(uzrasai, 160); }
  // mastelį nustojus keisti užrašai perpiešiami įprasto dydžio
  let ramus = 0; const uzrasai = () => { if (!lap.isConnected || !vb) return; if (seansas) { ramus = setTimeout(uzrasai, 160); return; } if (Math.abs(Math.log((piesk.v0[2] / vb[2]) / (piesk.k || 1))) > 0.12) piesk(); };
  lap.addEventListener('wheel', (e) => { e.preventDefault(); mastelis(Math.exp(-e.deltaY * 0.0016), tsk(e)); juosta(g()); }, { passive: false });
  // artimiausias patalpos kraštas po žymekliu
  function krastas(k, p) { let g_ = null, m = u * 0.9; for (const z of k.modelis.zonos) if (aukstoRaktas(k.modelis, z.aukstas) === k.f) z.kontura.forEach((a, i) => { const d = R.atstumasIkiAtkarpos(p, a, z.kontura[(i + 1) % z.kontura.length]); if (d < m) { m = d; g_ = { id: z.id, i }; } }); return g_; }
  lap.addEventListener('pointerdown', (e) => {
    pirstai.set(e.pointerId, [e.clientX, e.clientY]); try { lap.setPointerCapture(e.pointerId); } catch { /* sintetinis įvykis */ }
    if (pirstai.size === 2) { const [a, b] = [...pirstai.values()]; seansas = { kas: 'du', d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; piesk(); return; }
    const k = g(), p = tsk(e), t = e.target.dataset || {}, el = e.target.closest('[data-el]')?.dataset, zona = t.zona, S = { p, x: e.clientX, y: e.clientY, juda: false, vb: dabVb().slice(), ct: svg().getScreenCTM().a };
    seansas = S; S.kas = 'stumti'; S.bakst = el ? { rusis: 'el', id: el.el, k: +el.k } : zona ? { rusis: 'zona', id: zona } : null;
    if (!red) return;
    if (t.taskas != null) Object.assign(S, { kas: 'taskas', i: +t.taskas }); else if (t.krastas != null) Object.assign(S, { kas: 'krastas', i: +t.krastas });
    else if (el && !['siena', 'pertvara', 'durys', 'langas'].includes(k.modelis.elementai.find((q) => q.id === el.el)?.rusis)) Object.assign(S, { kas: 'el', id: el.el, k: +el.k });
    else { const kr = krastas(k, p); if (kr) Object.assign(S, { kas: 'siena', ...kr }); else if (el) Object.assign(S, { kas: 'el', id: el.el, k: +el.k }); }
  });
  function pritaikyk(S, p, v, k) { // → ar pavyko; v – vartotojo įrašo kopija
    const dx = p[0] - S.p[0], dy = p[1] - S.p[1], K = k.f.kontura, auk = visi ? R.vienodiAukstai(k.modelis, k.f) : [k.f.id];
    if (S.kas === 'taskas') { const n = K.length, a = K[(S.i + n - 1) % n], b = K[(S.i + 1) % n], q = [R.apv(p[0]), R.apv(p[1])]; for (const j of [0, 1]) for (const w of [a, b]) if (Math.abs(q[j] - w[j]) < u * 0.6) q[j] = w[j]; return R.keiskKontura(v, baze(k), auk, K.map((w, i) => (i === S.i ? q : w))); }
    if (S.kas === 'krastas') { const a = K[S.i], b = K[(S.i + 1) % K.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return R.keiskKontura(v, baze(k), auk, R.stumkKrasta(K, S.i, R.apv((-dx * (b[1] - a[1]) + dy * (b[0] - a[0])) / L))); }
    if (S.kas === 'siena') { const z = k.modelis.zonos.find((q) => q.id === S.id), a = z.kontura[S.i], b = z.kontura[(S.i + 1) % z.kontura.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return R.stumkSiena(v, k.modelis, baze(k), k.f, S.id, S.i, R.apv((-dx * (b[1] - a[1]) + dy * (b[0] - a[0])) / L)); }
    if (S.kas === 'el') { const e = R.atskirk(v, k.modelis, baze(k), k.f, S.id, S.k); if (!e) return false; R.pastumk(e, R.apv(dx, 0.05), R.apv(dy, 0.05)); S.naujas = e.id; return true; }
    return false;
  }
  let kadras = 0;
  lap.addEventListener('pointermove', (e) => {
    if (pirstai.has(e.pointerId)) pirstai.set(e.pointerId, [e.clientX, e.clientY]); const S = seansas; if (!S) { if (red && e.pointerType === 'mouse') lap.style.cursor = e.target.dataset?.taskas != null || e.target.dataset?.krastas != null ? 'grab' : e.target.closest('[data-el]') ? 'move' : krastas(g(), tsk(e)) ? 'col-resize' : ''; return; }
    if (S.kas === 'du') { if (pirstai.size < 2) return; const [a, b] = [...pirstai.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); mastelis(d / S.d, tsk({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 })); S.d = d; return; }
    if (!S.juda && Math.hypot(e.clientX - S.x, e.clientY - S.y) < 5) return; S.juda = true;
    if (S.kas === 'stumti') { vb = [S.vb[0] - (e.clientX - S.x) / S.ct, S.vb[1] - (e.clientY - S.y) / S.ct, S.vb[2], S.vb[3]]; svg().setAttribute('viewBox', vb.join(' ')); return; }
    const p = tsk(e); cancelAnimationFrame(kadras); kadras = requestAnimationFrame(() => { if (seansas !== S) return; const k = g(), v = kop(k.pastatas.vartotojo); if (pritaikyk(S, p, v, k)) { S.galas = v; try { piesk(sukurkModeli(k.pastatas.tipas, k.pastatas.param, v)); } catch (er) { console.warn(er); } } });
  });
  function baik(e) {
    pirstai.delete(e.pointerId); const S = seansas; if (!S) return; if (S.kas === 'du') { if (!pirstai.size) { seansas = null; juosta(g()); } return; }
    if (e.type !== 'pointercancel' && S.juda && S.kas !== 'stumti') { const k = g(), v = kop(k.pastatas.vartotojo); if (pritaikyk(S, tsk(e), v, k)) S.galas = v; }
    seansas = null; cancelAnimationFrame(kadras);
    if (S.juda && S.galas && e.type !== 'pointercancel') { if (S.naujas) pas = { rusis: 'el', id: S.naujas, k: 0 }; rasyk((v) => { for (const q of Object.keys(v)) delete v[q]; Object.assign(v, S.galas); }); }
    else if (S.juda) piesk(); else { const b = S.bakst; if (red) { pas = b; piesk(); } else pasirinkta?.(b); }
  }
  lap.addEventListener('pointerup', baik); lap.addEventListener('pointercancel', baik);
  return { piesk: () => piesk(), get redaguoja() { return red; }, isvalyk() { pas = null; } };
}

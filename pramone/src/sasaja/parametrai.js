// Parametrų skydelis iš tipo aprašo. Elementai neperkuriami tempiant – tik atnaujinamos reikšmės.
import { h, sk } from './dom.js';
import { reiksme } from '../branduolys/modelis.js';

const skaitm = (z) => { const s = String(z ?? 1); return s.includes('.') ? s.split('.')[1].length : 0; };
const rodyk = (v, a, d) => (typeof v === 'number' ? sk(v, d) : a.pasirinkimai?.find((x) => reiksme(x) === v)?.pav ?? v);
export function parametruSkydelis(kur, { tipas, keisk }) {
  const atviri = parametruSkydelis.atviri ||= {};
  let laukai = [], grupes = [], raktas = '';
  const dabar = () => laukai.map((l) => l.a.id).join();
  function kurk(p, stat, pat) {
    const sar = tipas.parametrai.filter((a) => (stat || !a.statybininkui) && (!a.rodyti || saugiai(a, p)));
    const r = `${sar.map((a) => a.id + (a.pasirinkimai?.length || '')).join()}|${stat}`;
    if (r !== raktas) {
      raktas = r; laukai = []; grupes = []; const G = new Map();
      for (const a of sar) { const g = a.grupe || 'Bendra'; if (!G.has(g)) G.set(g, []); G.get(g).push(laukas(a)); }
      let i = 0; const el = [];
      for (const [g, l] of G) { const k = `${tipas.id}/${g}`, d = h('details', { class: 'gr' }, h('summary', {}, g), h('div', {}, l)); d.open = atviri[k] ?? i < 3; d.addEventListener('toggle', () => (atviri[k] = d.open)); el.push(d); i++; }
      const y = kur.scrollTop; kur.replaceChildren(...el); kur.scrollTop = y;
    }
    for (const l of laukai) l.rasyk(p[l.a.id], pat.filter((q) => q.param === l.a.id));
  }
  const saugiai = (a, p) => { try { return a.rodyti(p); } catch { return true; } };
  function laukas(a) {
    const id = `p-${a.id}`, past = h('small', { hidden: true }), d = skaitm(a.zingsnis);
    const pastaba = (q) => { past.hidden = !q.length; if (q.length) past.textContent = `${rodyk(q[0].buvo, a, d)} negalima, naudojama ${rodyk(q[0].tapo, a, d)}. ${q[0].kodel || ''}`; };
    if (a.rusis === 'jungiklis') {
      const j = h('input', { type: 'checkbox', class: 'jg', id, role: 'switch', onchange: () => keisk({ [a.id]: j.checked }) });
      laukai.push({ a, rasyk: (v, q) => { j.checked = !!v; pastaba(q); } });
      return h('div', { class: 'lk' }, h('div', { class: 'e' }, h('label', { for: id }, a.pav), j), past);
    }
    if (a.rusis === 'pasirinkimas') {
      const s = h('select', { id, onchange: () => keisk({ [a.id]: reiksme(a.pasirinkimai[s.selectedIndex]) }) }, a.pasirinkimai.map((q) => h('option', {}, q.pav ?? q.v ?? q)));
      laukai.push({ a, rasyk: (v, q) => { s.selectedIndex = Math.max(0, a.pasirinkimai.findIndex((x) => reiksme(x) === v)); pastaba(q); } });
      return h('div', { class: 'lk' }, h('div', { class: 'e' }, h('label', { for: id }, a.pav)), s, past);
    }
    let dabar = null, virs = null; // dabar – tikroji pastato reikšmė (pakeitimas gali nepavykti), virs – įvesta už ribų – paaiškinama prie laukelio
    const rib = (v) => Math.min(a.max ?? Infinity, Math.max(a.min ?? -Infinity, v)), ap = (v) => +(+v).toFixed(Math.max(d, 0));
    const n = h('input', { type: 'number', id, min: a.min, max: a.max, step: a.zingsnis || 1, inputmode: d ? 'decimal' : 'numeric', onchange: () => { const v = parseFloat(n.value); if (!Number.isFinite(v)) { n.value = n.defaultValue; return; } const t = rib(v); virs = t === v ? null : { buvo: v, tapo: t, kodel: `Leidžiama ${rodyk(a.min, a, d)}–${rodyk(a.max, a, d)}${a.vienetas ? ` ${a.vienetas}` : ''}.` }; dabar = t; keisk({ [a.id]: t }); if (dabar !== t) virs = null; n.value = ap(dabar); pastaba(virs ? [virs] : []); }, onkeydown: (e) => e.key === 'Enter' && n.blur() });
    const r = a.min != null && a.max != null ? h('input', { type: 'range', min: a.min, max: a.max, step: a.zingsnis || 1, 'aria-label': a.pav, oninput: () => { const v = ap(r.value); virs = null; n.value = v; p(v); keisk({ [a.id]: v }, { tempia: true }); }, onchange: () => keisk({ [a.id]: ap(r.value) }) }) : null;
    const p = (v) => r && r.style.setProperty('--p', `${((v - a.min) / (a.max - a.min || 1)) * 100}%`);
    laukai.push({ a, rasyk: (v, q) => { dabar = v; if (document.activeElement !== n) n.value = n.defaultValue = ap(v); if (r) { if (document.activeElement !== r || !q.length) r.value = v; p(v); } if (virs && virs.tapo !== v) virs = null; pastaba(q.length ? q : virs ? [virs] : []); } });
    return h('div', { class: 'lk' }, h('div', { class: 'e' }, h('label', { for: id }, a.pav), h('span', { class: 'sv' }, n, a.vienetas ? h('span', {}, a.vienetas) : null)), r, past);
  }
  return { atnaujink: (p, stat, pat = []) => kurk(p, stat, pat), dabar };
}

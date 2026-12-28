// Branduolio skydeliai: santrauka ir patikra. Visi skaičiai – tik iš D.
import { h, sk } from './dom.js';
import { paskirtiesPav } from './rusys.js';
import { apimtys, aukstuPav } from '../statybininkas/apimtys.js'; // aukštis ir tūris – tie patys kaip PDF
import { sukimas, sankirtosPlotas } from '../branduolys/geom.js';

export const isUtil = {
  stac: (d, b) => [[d.x0, d.y0], [d.x1, d.y0], [d.x1, d.y1], [d.x0, d.y1]].map((p) => { const q = sukimas(p, [0, 0], b.kampas || 0); return [q[0] + b.pos[0], q[1] + b.pos[1]]; }),
  kertasi: sankirtosPlotas,
};
const eil = (r) => h('table', { class: 'lent eil' }, h('tbody', {}, r.filter(Boolean).map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b)))));

export function santrauka(el, k) {
  const { D, modelis: m, formatas: F } = k, P = D.plotai, ap = apimtys(m), lyg = (q) => [...new Set(q.map((a) => a.nr))], virs = lyg(m.aukstai.filter((a) => a.nr >= 0 && !a.stogas)), po = lyg(m.aukstai.filter((a) => a.nr < 0)), H = Math.max(...m.aukstai.map((a) => a.z + a.h));
  const visi = k.visi || [];
  if (visi.length > 1) { const ks = visi.every((x) => x.D.kaina) ? visi.reduce((q, x) => q + Math.round(x.D.kaina.suma / 1000) * 1000, 0) : null; el.append(h('h3', {}, `Visas projektas (${visi.length} pastatai)`), eil([...visi.map((x) => [x.pav, x.D.kaina ? F.eurT(x.D.kaina.suma) : F.m2(x.D.plotai.bendras)]), ['Bendras plotas', F.m2(visi.reduce((q, x) => q + x.D.plotai.bendras, 0))], ks != null && ['Iš viso su PVM', F.eurT(ks)]]), h('h3', {}, `Pasirinktas: ${k.pastatas.pav}`)); }
  if (D.kaina) el.append(h('h3', {}, 'Statybos kaina su PVM'), h('div', { class: 'did' }, F.eurT(D.kaina.suma)), h('div', { style: 'color:var(--tek2)' }, [D.kaina.uzM2 && `${F.eur(D.kaina.uzM2)}/m² su PVM`, D.trukme?.men && `statyba apie ${sk(D.trukme.men)} mėn.`].filter(Boolean).join(' · ')));
  el.append(h('h3', {}, 'Pastatas'), eil([['Bendras plotas', F.m2(P.bendras)], P.naudingas > 0 && ['Patalpų plotas', F.m2(P.naudingas)], ['Užstatymas', F.m2(ap.nVirs ? Math.max(P.uzstatymas, ap.uzstatymas) : P.uzstatymas)], ['Tūris', F.m3(ap.turis)], H > 0 ? ['Aukštis', F.m(ap.virsus)] : ['Gylis', F.m(-Math.min(...m.aukstai.map((q) => q.z)))], [aukstuPav(m), po.length ? `${virs.length} + ${po.length} po žeme` : virs.length]]));
  const yra = new Set([...el.lastChild.querySelectorAll('td:first-child')].map((q) => q.textContent)); // to paties rodiklio du kartus nerodome
  for (const [pav, x] of m.rodikliai || []) if (x != null && !yra.has(pav)) el.lastChild.tBodies[0].append(h('tr', {}, h('td', {}, pav), h('td', {}, x)));
  const pp = Object.entries(P.pagalPaskirti).sort((a, b) => b[1] - a[1]).slice(0, 10); if (pp.length > 1) el.append(h('h3', {}, 'Plotai pagal paskirtį'), eil(pp.map(([a, b]) => [paskirtiesPav(a), F.m2(b)])));
  el.append(h('p', { class: 'past' }, 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė.'));
}
export function patikra(el, k) {
  const r = k.D.radiniai; if (!r.length) { el.append(h('p', {}, 'Klaidų ir įspėjimų nerasta.')); }
  const kl = r.filter((x) => x.lygis === 'klaida').length, isp = r.filter((x) => x.lygis === 'ispejimas').length; if (r.length) el.append(h('h3', {}, `${kl} klaid., ${isp} įspėj., ${r.length - kl - isp} pastab.`));
  el.append(h('ul', { class: 'rad' }, r.slice(0, 80).map((x) => { const e = x.vieta && k.modelis.elementai.some((q) => q.id === x.vieta); return h('li', { class: x.lygis }, h('span', { class: 't' }), h('div', {}, x.tekstas, h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, x.taisyti?.param ? h('button', { class: 'mg', onclick: () => k.keisk(x.taisyti.param) }, 'Pataisyti') : null, e ? h('button', { class: 'mg', onclick: () => k.rodyk({ vaizdas: 'konstrukcija', elementai: [x.vieta] }) }, 'Rodyti') : null))); })));
  if (r.length > 80) el.append(h('p', {}, `Ir dar ${r.length - 80}.`)); el.append(h('p', { class: 'past' }, 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė.'));
}

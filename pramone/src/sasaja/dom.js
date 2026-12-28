// Mažas DOM pagalbininkas ir lietuviški formatai
export function h(z, a, ...v) {
  const e = document.createElement(z);
  for (const [k, x] of Object.entries(a || {})) {
    if (x == null || x === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), x);
    else if (k === 'html') e.innerHTML = x; else if (k === 'value') e.value = x; else if (k === 'checked') e.checked = !!x;
    else e.setAttribute(k, x === true ? '' : x);
  }
  for (const x of v.flat(9)) if (x != null && x !== false) e.append(x.nodeType ? x : String(x));
  return e;
}
const nf = {};
export const sk = (v, d = 0) => (v == null || !Number.isFinite(v) ? '–' : (nf[d] ||= new Intl.NumberFormat('lt-LT', { minimumFractionDigits: d, maximumFractionDigits: d })).format(v));
export const formatas = { sk, eur: (v) => `${sk(v)} €`, eurT: (v) => (v == null ? '–' : `${sk(Math.round(v / 1000) * 1000)} €`), m2: (v) => `${sk(v, Math.abs(v) < 100 ? 1 : 0)} m²`, m3: (v) => `${sk(v)} m³`, m: (v) => `${sk(v, 2)} m` };
const I = (d) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IK = {
  atgal: I('<path d="M12 4l-6 6 6 6"/>'), atsaukti: I('<path d="M7 4L3 8l4 4"/><path d="M3 8h9a4.5 4.5 0 010 9H8"/>'), grazinti: I('<path d="M13 4l4 4-4 4"/><path d="M17 8H8a4.5 4.5 0 000 9h4"/>'),
  saule: I('<circle cx="10" cy="10" r="3.4"/><path d="M10 2v1.8M10 16.200v1.8M2 10h1.800M16.200 10H18M4.300 4.300l1.300 1.300M14.400 14.400l1.300 1.300M15.700 4.300l-1.300 1.300M5.600 14.400l-1.300 1.300"/>'), menulis: I('<path d="M16.500 12A7 7 0 018 3.500a7 7 0 108.500 8.500z"/>'),
  meniu: I('<path d="M3 5.500h14M3 10h14M3 14.500h14"/>'), x: I('<path d="M5 5l10 10M15 5L5 15"/>'), plius: I('<path d="M10 4v12M4 10h12"/>'), minus: I('<path d="M4 10h12"/>'), taikinys: I('<circle cx="10" cy="10" r="5.2"/><circle cx="10" cy="10" r="1" fill="currentColor"/><path d="M10 1.800v3M10 15.200v3M1.800 10h3M15.200 10h3"/>'),
};
export function pranesk(t, ms = 4200) { document.querySelector('.pran')?.remove(); const e = h('div', { class: 'pran', role: 'status' }, t); document.body.append(e); setTimeout(() => e.remove(), ms); }
// claude.ai puslapyje naršyklės atsisiuntimai blokuojami – ten failą išsaugo puslapio „downloads“ galimybė; kitur – įprastas <a download>. Grąžina, ar failas atiduotas.
export async function atsisiusk(pav, turinys, rusis = 'application/json') {
  const data = turinys instanceof Blob ? turinys : new Blob([turinys], { type: rusis });
  if (window.claude?.use) {
    const d = await window.claude.use('downloads').catch(() => null);
    if (!d) { pranesk('Šiame lange failų išsaugoti neleidžiama.', 6000); return false; }
    try { await d.save({ filename: pav, data }); } catch (e) { console.warn(e); pranesk('Failas neišsaugotas.'); return false; } return true;
  }
  const a = h('a', { href: URL.createObjectURL(data), download: pav }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
export const failoVardas = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'projektas';

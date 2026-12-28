// Lapo rėmas, užrašo lentelė, matmenys, ašys, lentelės. Piešia į bet kurį taikinį su kelias/apskritimas/tekstas/iskirpk (PDF arba SVG).
import { tekstoPlotis } from './pdf.js';
export const ZYMA = 'Neperžiūrėta specialisto – tik pagalbinė priemonė';
export const FORMATAI = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] }; export const MASTELIAI = [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 1000, 2000];
export const JUODA = '#1d2226', PILKA = '#5f6a71', SVIESI = '#a9b2b7', ASIS = '#a25a2a';
export const sk = (x, d = 2) => (Number.isFinite(x) ? x.toLocaleString('lt-LT', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'), mm = (x) => String(Math.round(x * 1000));
export const alt = (z) => (Math.abs(z) < 0.0005 ? '±0,000' : (z > 0 ? '+' : '−') + sk(Math.abs(z), 3));
const E = (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c], esc = (t) => String(t).replace(/[&<>"]/g, E), f = (x) => +x.toFixed(3);
/** SVG taikinys su ta pačia sąsaja kaip pdf.js Lapas. */
let kirpNr = 0; // kirpimo id unikalūs visame puslapyje, kad keli lapai šalia nesikirstų
export class SvgLapas {
  constructor(w, h) { this.w = w; this.h = h; this.o = []; this.nr = 0; }
  _s(o) { return `fill="${o.pild || 'none'}"${o.storis > 0 ? ` stroke="${o.spalva || '#000'}" stroke-width="${f(o.storis)}"${o.bruksnys ? ` stroke-dasharray="${o.bruksnys}"` : ''}` : ''}`; }
  kelias(t, o = {}) { if (!(o.storis > 0) && !o.pild) return; const s = (q, u) => 'M' + q.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + (u ? 'Z' : ''); this.o.push(`<path d="${s(t, o.uzdara || o.pild)}${(o.skyles || []).map((q) => s(q, true)).join('')}" ${this._s(o)}${o.skyles?.length ? ' fill-rule="evenodd"' : ''}/>`); }
  apskritimas(x, y, r, o = {}) { this.o.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${this._s(o)}/>`); }
  tekstas(x, y, t, o = {}) { if (t == null || t === '') return; this.o.push(`<text x="${f(x)}" y="${f(y)}" font-size="${f(o.dydis || 3)}"${o.storas ? ' font-weight="700"' : ''}${o.lygis === 'c' ? ' text-anchor="middle"' : o.lygis === 'd' ? ' text-anchor="end"' : ''} fill="${o.spalva || JUODA}"${o.kampas ? ` transform="rotate(${-o.kampas} ${f(x)} ${f(y)})"` : ''}>${esc(t)}</text>`); }
  paveikslas(x, y, w, h, p) { this.o.push(`<image x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="xMidYMid slice" href="${p.url}"/>`); }
  nuoroda() {} // peržiūroje lapai renkami iš sąrašo
  iskirpk(x, y, w, h, fn) { const id = 'k' + ++kirpNr; this.o.push(`<clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/></clipPath><g clip-path="url(#${id})">`); fn(); this.o.push('</g>'); }
  svg(o = {}) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}"${o.mm ? ` width="${this.w}mm" height="${this.h}mm"` : ''} font-family="Helvetica,Arial,'Liberation Sans',sans-serif" role="img" aria-label="${esc(o.pav || '')}"><rect width="${this.w}" height="${this.h}" fill="#fff"/>${this.o.join('')}</svg>`; }
}
export function lauzk(t, plotis, dydis, storas) { const out = []; for (const eil of String(t ?? '').split('\n')) { let c = ''; for (const z of eil.split(' ')) { const n = c ? c + ' ' + z : z; if (tekstoPlotis(n, dydis, storas) <= plotis || !c) c = n; else { out.push(c); c = z; } } while (tekstoPlotis(c, dydis, storas) > plotis && c.length > 3) { let i = c.length; while (i > 2 && tekstoPlotis(c.slice(0, i), dydis, storas) > plotis) i--; out.push(c.slice(0, i)); c = c.slice(i); } out.push(c); } return out; }
export function trumpink(t, plotis, dydis, storas) { t = String(t ?? ''); if (tekstoPlotis(t, dydis, storas) <= plotis) return t; while (t.length > 1 && tekstoPlotis(t + '…', dydis, storas) > plotis) t = t.slice(0, -1); return t.trimEnd() + '…'; }
/** Rėmas ir užrašo juosta. Grąžina laisvą plotą. */
export const JUOSTA = 14;
export const laukas = (w, h) => ({ x: 20, y: 5, w: w - 25, h: h - 10 - JUOSTA });
export function remas(L, i) {
  const { w, h } = L; L.kelias([[20, 5], [w - 5, 5], [w - 5, h - 5], [20, h - 5]], { uzdara: true, spalva: JUODA, storis: 0.5 }); const y = h - 5 - JUOSTA, W = w - 25; L.kelias([[20, y], [w - 5, y]], { spalva: JUODA, storis: 0.5 });
  const st = [0.27, 0.35, 0.12, 0.13, 0.13], xs = [20]; for (const s of st) xs.push(xs[xs.length - 1] + s * W); for (const x of xs.slice(1, -1)) L.kelias([[x, y], [x, h - 5]], { spalva: JUODA, storis: 0.25 });
  const T = (k, a, b, stor) => { const pl = xs[k + 1] - xs[k] - 4; L.tekstas(xs[k] + 2, y + 4, a, { dydis: 2, spalva: PILKA }); const e = lauzk(b, pl, stor ? 3.2 : 2.7, stor); L.tekstas(xs[k] + 2, y + 8.4, trumpink(e[0], pl, stor ? 3.2 : 2.7, stor), { dydis: stor ? 3.2 : 2.7, storas: stor }); if (e[1]) L.tekstas(xs[k] + 2, y + 12, trumpink(e.slice(1).join(' '), pl, 2.6, stor), { dydis: 2.6, storas: stor }); };
  T(0, 'Projektas', i.projektas || 'Projektas', true); T(1, 'Brėžinys', i.pav, true); T(2, 'Mastelis, formatas', i.mastelis ? `1:${i.mastelis}` : '–'); L.tekstas(xs[2] + 2, y + 12, i.formatas || '', { dydis: 2.6 }); T(3, 'Data', i.data || ''); T(4, 'Lapas', `${i.nr || 1} / ${i.is || 1}`);
  L.tekstas(17, h - 6, ZYMA, { dydis: 2.6, spalva: '#9a3b2a', kampas: 90 });
}
export function mastelis(plotM, aukM, w, h, nuo = 10) { for (const s of MASTELIAI) if (s >= nuo && plotM * 1000 / s <= w && aukM * 1000 / s <= h) return s; return MASTELIAI[MASTELIAI.length - 1]; }
const RAIDES = 'ABCDEFGHJKLMNPRSTUVZ'; export const asiesRaide = (i) => (i >= RAIDES.length ? RAIDES[Math.floor(i / RAIDES.length) - 1] : '') + RAIDES[i % RAIDES.length];
/** Matmenų grandinė. t – vietos brėžinio mm, v – tikros reikšmės m. */
export function grandine(L, t, v, kur, vert) { const S = { spalva: PILKA, storis: 0.13 }, P = (a, b) => (vert ? [b, a] : [a, b]); if (t.length < 2) return; L.kelias([P(t[0] - 1.5, kur), P(t[t.length - 1] + 1.5, kur)], S);
  t.forEach((x, i) => { L.kelias([P(x - 0.9, kur + (vert ? -0.9 : 0.9)), P(x + 0.9, kur + (vert ? 0.9 : -0.9))], { spalva: JUODA, storis: 0.3 }); if (i) { const tx = mm(Math.abs(v[i] - v[i - 1])), d = Math.abs(x - t[i - 1]), pl = tekstoPlotis(tx, 2.2); if (d >= pl + 0.6) { const c = (x + t[i - 1]) / 2; if (vert) L.tekstas(kur - 0.9, c, tx, { dydis: 2.2, lygis: 'c', kampas: 90 }); else L.tekstas(c, kur - 0.9, tx, { dydis: 2.2, lygis: 'c' }); } } }); }
export function asis(L, x, y, zyme) { L.apskritimas(x, y, 3.4, { pild: '#ffffff', spalva: ASIS, storis: 0.25 }); L.tekstas(x, y + 1.1, zyme, { dydis: 3, lygis: 'c', spalva: '#7d421c' }); }
/** Aukščio ženklas: rodyklė ir altitudė. */
export function aukscioZyme(L, x, y, z, kaire) { const s = kaire ? -1 : 1; L.kelias([[x, y], [x - 1.3, y - 2], [x + 1.3, y - 2]], { uzdara: true, spalva: JUODA, storis: 0.18 }); L.kelias([[x - 4 * s, y], [x + 14 * s, y]], { spalva: JUODA, storis: 0.13 }); L.tekstas(x + 14 * s, y - 0.8, alt(z), { dydis: 2.3, lygis: kaire ? 'k' : 'd' }); }

// ---------- Lentelės ----------
/** stulp: [{pav, w (dalis), lygis:'k'|'d'|'c', gauk:(e)=>tekstas}], eil: objektai; {grupe} eilutė – antraštė, {viso} – pastorinta. Grąžina lapus. */
export function lentelesLapai({ id, grupe, pav, stulp, eil, formatas = 'A4', dydis = 2.45, izanga = [], pabaiga = [] }) {
  const [W, H] = FORMATAI[formatas], F = laukas(W, H), sum = stulp.reduce((s, c) => s + c.w, 0), P = stulp.map((c) => (c.w / sum) * (F.w - 6)), eh = dydis * 1.32, pad = 1.05, lapai = []; let y = 0, cur = null; const x0 = F.x + 3, max = F.y + F.h - 3;
  const galva = stulp.map((c, i) => lauzk(c.pav, P[i] - 2, dydis * 0.96, true)), gh = Math.max(...galva.map((g) => g.length)) * eh + 2 * pad;
  const naujas = () => { cur = { k: [] }; lapai.push(cur); y = F.y + 4; cur.k.push((L) => L.tekstas(x0, F.y + 8, pav, { dydis: 4.6, storas: true })); y = F.y + 12; if (lapai.length === 1) for (const t of izanga) for (const e of lauzk(t, F.w - 6, dydis)) { const yy = y + dydis; cur.k.push((L) => L.tekstas(x0, yy, e, { dydis, spalva: PILKA })); y += eh; } y += 1.5;
    if (!stulp.length) return; const yy = y; cur.k.push((L) => { L.kelias([[x0, yy], [x0 + F.w - 6, yy], [x0 + F.w - 6, yy + gh], [x0, yy + gh]], { pild: '#e8ecee' }); let x = x0; stulp.forEach((c, i) => { galva[i].forEach((t, j) => L.tekstas(c.lygis === 'd' ? x + P[i] - 1 : x + 1, yy + pad + dydis + j * eh - 0.2, t, { dydis: dydis * 0.96, storas: true, lygis: c.lygis === 'd' ? 'd' : 'k' })); x += P[i]; }); L.kelias([[x0, yy + gh], [x0 + F.w - 6, yy + gh]], { spalva: JUODA, storis: 0.3 }); }); y += gh; };
  naujas();
  const eilute = (e) => { if (e.grupe) { const lin = [lauzk(e.grupe, F.w - 8, dydis * 1.05, true)]; return { lin, h: lin[0].length * eh + 2 * pad + 0.8 }; } const lin = stulp.map((c, i) => lauzk(c.gauk(e) ?? '', P[i] - 2, dydis, !!e.viso)); return { lin, h: Math.max(...lin.map((l) => l.length)) * eh + 2 * pad }; };
  for (const [i_, e] of eil.entries()) { const st = !!(e.viso || e.grupe), { lin, h } = eilute(e); if (y + h + (e.grupe && eil[i_ + 1] ? eilute(eil[i_ + 1]).h : 0) > max) naujas(); /* antraštė lieka kartu su pirma savo eilute */ const yy = y;
    cur.k.push((L) => { if (e.grupe) { L.kelias([[x0, yy], [x0 + F.w - 6, yy], [x0 + F.w - 6, yy + h], [x0, yy + h]], { pild: '#f4f1ea' }); lin[0].forEach((t, j) => L.tekstas(x0 + 1, yy + pad + dydis + j * eh + 0.3, t, { dydis: dydis * 1.05, storas: true })); } else { let x = x0; stulp.forEach((c, i) => { lin[i].forEach((t, j) => L.tekstas(c.lygis === 'd' ? x + P[i] - 1 : x + 1, yy + pad + dydis + j * eh - 0.2, t, { dydis, storas: st, lygis: c.lygis === 'd' ? 'd' : 'k', spalva: c.spalva?.(e) })); x += P[i]; }); } L.kelias([[x0, yy + h], [x0 + F.w - 6, yy + h]], { spalva: SVIESI, storis: 0.1 }); }); y += h; }
  y += 3; for (const t of pabaiga) for (const e of lauzk(t, F.w - 6, dydis)) { if (y + eh > max) naujas(); const yy = y + dydis; cur.k.push((L) => L.tekstas(x0, yy, e, { dydis, spalva: PILKA })); y += eh; }
  return lapai.map((l, i) => ({ id: lapai.length > 1 ? `${id}-${i + 1}` : id, grupe, pav: lapai.length > 1 ? `${pav} (${i + 1} iš ${lapai.length})` : pav, w: W, h: H, formatas, piesk: (L) => l.k.forEach((fn) => fn(L)) }));
}

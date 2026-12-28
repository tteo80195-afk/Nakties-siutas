// Žmonių keliai plane: `m.keliai` [{ id, pav, zona, aukstas, taskai }] ir `m.stoteles` [{ nr, pav, aukstas, pos }] → SVG sluoksnis virš baldų.
const SP = { sausa: '#c8701f', slapia: '#1f6fb2' }, f = (v) => Math.round(v * 100) / 100, e = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const spalva = (z) => SP[z] || '#0f6b5c';

// Stotelių paaiškinimas laužomas į eilutes, kad raidės liktų įprasto dydžio ir siauram pastatui
function legenda(S, plotis, u) {
  const V = [...new Map(S.map((s) => [s.nr, s.pav])).entries()].sort((a, b) => a[0] - b[0]), E = [[]]; let n = 0;
  for (const v of V) { const l = (String(v[1]).length + 5) * 0.55 * u * 0.95; if (n && n + l > plotis) { E.push([]); n = 0; } E.at(-1).push(v); n += l; } return V.length ? E : [];
}
export const legendosEil = (m, aukstas, plotis, u) => ((m.keliai || []).some((k) => k.aukstas === aukstas) ? legenda((m.stoteles || []).filter((s) => s.aukstas === aukstas), plotis, u).length : 0);

/** u – plano teksto vienetas metrais, aukstas – aukšto id, d – aukšto kontūro ribos { x0, y1 } legendai */
export function keliuSvg(m, aukstas, u, d, { plotis = Infinity, u: uL } = {}) {
  const K = (m.keliai || []).filter((k) => k.aukstas === aukstas && k.taskai.length > 1), S = (m.stoteles || []).filter((s) => s.aukstas === aukstas); if (!K.length) return '';
  // Įėjimo stotelė yra lauke, kur eina matmenų eilutė: žymeklis (ir linijos pradžia) lieka virš jos
  const b = uL || u, riba = d ? d.y1 + b * 1.25 - u * 0.8 : Infinity, T = (p) => [p[0], Math.min(p[1], riba)];
  const o = ['<g pointer-events="none" data-keliai="1">'], kel = (k) => `M${k.taskai.map(T).map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}`, br = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  for (const k of K) o.push(`<path d="${kel(k)}" ${br} stroke="#fff" stroke-opacity=".85" stroke-width="${f(u * 0.5)}"/>`);
  for (const k of K) o.push(`<path d="${kel(k)}" ${br} stroke="${spalva(k.zona)}" stroke-width="${f(u * 0.24)}"><title>${e(k.pav)}</title></path>`);
  // kryptis – trikampis ilgiausios atkarpos viduryje
  for (const k of K) { let g = 0, gi = 1; for (let i = 1; i < k.taskai.length; i++) { const L = Math.hypot(k.taskai[i][0] - k.taskai[i - 1][0], k.taskai[i][1] - k.taskai[i - 1][1]); if (L > g) { g = L; gi = i; } } if (g < u * 2.2) continue; const [p, q] = [k.taskai[gi - 1], k.taskai[gi]], a = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, r = u * 0.55; o.push(`<path transform="translate(${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}) rotate(${f(a)})" d="M${f(-r * 0.8)} ${f(-r)}L${f(r)} 0L${f(-r * 0.8)} ${f(r)}z" fill="${spalva(k.zona)}" stroke="#fff" stroke-width="${f(u * 0.1)}"/>`); }
  for (const s of S) o.push(`<g transform="translate(${T(s.pos).map(f).join(' ')})"><circle r="${f(u * 0.72)}" fill="#23282c" stroke="#fff" stroke-width="${f(u * 0.14)}"/><text font-size="${f(u * 0.95)}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-weight="600">${e(s.nr)}</text></g>`);
  if (d) legenda(S, plotis, uL || u).forEach((E, i) => o.push(`<text class="lk-kelias" x="${f((d.x0 + d.x1) / 2)}" y="${f(d.y1 + (uL || u) * (4.3 + i * 1.25))}" text-anchor="middle" font-size="${f((uL || u) * 0.95)}" fill="#23282c">${E.map(([n, p]) => `<tspan font-weight="600">${e(n)}</tspan> ${e(p)}`).join(' → ')}</text>`));
  o.push('</g>'); return o.join('');
}

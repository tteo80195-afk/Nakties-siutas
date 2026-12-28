// 2D aukšto planas – gryna funkcija modelis → SVG tekstas (tinka ir ekranui, ir dokumentams, ir Node testams).
import { dezute, plotas, centras, sukimas, krastai, viduje, sankirtosPlotas } from '../branduolys/geom.js';
import { profilis } from '../branduolys/profiliai.js';
import { keliuSvg, legendosEil } from '../vidus/keliai.js';
import { aukstoRaktas, kopijosAukste } from '../branduolys/modelis.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// taško atstumas iki kontūro krašto
const atst = (p, k) => Math.min(...k.map((A, i) => { const B = k[(i + 1) % k.length], w = B[0] - A[0], h = B[1] - A[1], t = Math.max(0, Math.min(1, ((p[0] - A[0]) * w + (p[1] - A[1]) * h) / (w * w + h * h || 1))); return Math.hypot(p[0] - A[0] - t * w, p[1] - A[1] - t * h); }));
const dezuteC = (k) => { const q = dezute(k); return [q.cx, q.cy]; };
const f2 = (v) => +v.toFixed(3), sk = (v, d = 1) => v.toFixed(d).replace('.', ',');
const SP = [[/vestib|holas|atrium|registrat/, '#f3ecdc'], [/korid|pravaz|eism/, '#f1f1ee'], [/laiptin|lift|sacht|šacht/, '#e3e7ea'], [/wc|tualet|san|dus|vonia|persireng/, '#e2eff3'], [/basein|spa|hamam|garin/, '#cfe8ee'], [/saun|pirt/, '#f0dfc6'], [/poils|terasa|balkon|lodz/, '#e9f0de'], [/biur|konfer|susirink/, '#e9f0f5'], [/miegam|gyven|svet|butas|virtuv/, '#f7efde'], [/techn|serv|elektr/, '#ebe7df']];
export const zonosSpalva = (p) => SP.find(([r]) => r.test(String(p || '').toLowerCase()))?.[1] || '#f4f3ef';

// Taškas gilumoje – etiketei netaisyklingoje patalpoje
function etiketesVieta(k) {
  const c = centras(k); if (viduje(c, k)) return c;
  const d = dezute(k); let g = c, b = -1;
  for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) {
    const p = [d.x0 + (d.w * i) / 8, d.y0 + (d.h * j) / 8]; if (!viduje(p, k)) continue;
    const m = Math.min(...k.map((a, q) => { const e = k[(q + 1) % k.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; return Math.abs((e[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (e[1] - a[1])) / L; }));
    if (m > b) { b = m; g = p; }
  }
  return g;
}

export function planas(m, aukstas, { matmenys = true, asys = true, etiketes = true, baldai = true, pazymeti = [], plocioPx = 0, ekranas = null, redaguoti = false, mastelis = 1 } = {}) { // mastelis – kiek planas priartintas: užrašai lieka to paties dydžio, atsiranda smulkesnių patalpų vardai
  const a = aukstoRaktas(m, aukstas) || m.aukstai[0], d = dezute(a.kontura), zz = m.zonos.filter((z) => aukstoRaktas(m, z.aukstas) === a), pz = new Set(pazymeti);
  const lauke = zz.filter((z) => z.lauke).map((z) => dezute(z.kontura));
  // sraigtinė rampa šalia pastato – irgi plano dalis: kitaip ji nukertama, o ašys ir matmenys gula ant jos
  const ramp = m.elementai.filter((e) => e.rusis === 'rampa' && e.kelias && !e.kartoti && aukstoRaktas(m, e.aukstas) === a).map((e) => { const q = dezute(e.kelias), r = (e.dydis?.[0] || 3) / 2; return { x0: q.x0 - r, y0: q.y0 - r, x1: q.x1 + r, y1: q.y1 + r, kieme: e.sluoksnis === 'aplinka' }; }).filter((q) => q.x1 - q.x0 < d.w * 1.2 && q.y1 - q.y0 < d.h * 1.2 && (q.x0 < d.x0 - 2 || q.x1 > d.x1 + 2 || q.y0 < d.y0 - 2 || q.y1 > d.y1 + 2)); lauke.push(...ramp);
  // pusaukščiai: gretimo lygio (kita vieta, tarpinis aukštis) daiktai šiame plane nerodomi
  const gret = m.aukstai.filter((b) => b !== a && b.z > a.z - 0.4 && b.z < a.z + a.h - 0.4 && !viduje(dezuteC(b.kontura), a.kontura)).map((b) => b.kontura);
  const savas = (e, [, [kx = 0, ky = 0]]) => { if (!gret.length || (e.rusis === 'rampa' && e.aukstas != null)) return true; const b = e.kelias ? e.kelias[0] : e.kontura ? dezuteC(e.kontura) : e.pos, p = [b[0] + kx, b[1] + ky]; return viduje(p, a.kontura) || atst(p, a.kontura) <= Math.min(...gret.map((k) => (viduje(p, k) ? 0 : atst(p, k)))); };
  // kita pastato pusė pusaukščiu aukščiau ar žemiau – rodomas jos kontūras, kad būtų aišku, jog čia tik pusė pastato
  const pus = m.aukstai.filter((b) => b !== a && !b.stogas && !a.stogas && Math.abs(b.z - a.z) > 0.3 && Math.abs(b.z - a.z) < a.h - 0.4 && !viduje(dezuteC(b.kontura), a.kontura) && Math.min(...b.kontura.map((p) => atst(p, a.kontura))) < 3 && sankirtosPlotas(a.kontura, b.kontura) < 1 /* rūsys po kiemu ar pastatu – ne kita pusė */).sort((p, q) => Math.abs(p.z - a.z) - Math.abs(q.z - a.z) || q.z - p.z)[0], salia = [...ramp, ...(pus ? [dezute(pus.kontura)] : [])]; if (pus) lauke.push(dezute(pus.kontura));
  const remas = (l) => ({ x0: Math.min(d.x0, ...l.map((q) => q.x0)), y0: Math.min(d.y0, ...l.map((q) => q.y0)), x1: Math.max(d.x1, ...l.map((q) => q.x1)), y1: Math.max(d.y1, ...l.map((q) => q.y1)) });
  const vis = remas(salia), visas = remas(salia.filter((q) => !q.kieme)), dvi = [visas.x1 - visas.x0 > d.w + 0.5, visas.y1 - visas.y0 > d.h + 0.5]; // „iš viso“ – su pastato rampa ar kita puse, bet be kiemo rampų prie vartų (jos tik nustumia matmenį)
  const dx0 = Math.min(d.x0, ...lauke.map((q) => q.x0)), dy0 = Math.min(d.y0, ...lauke.map((q) => q.y0)), dx1 = Math.max(d.x1, ...lauke.map((q) => q.x1)), dy1 = Math.max(d.y1, ...lauke.map((q) => q.y1));
  const dyd = Math.max(dx1 - dx0, dy1 - dy0), u = ekranas ? Math.max(0.12, (11.6 * (dx1 - dx0)) / Math.max(80, ekranas[0] - 121), (11.6 * (dy1 - dy0)) / Math.max(80, ekranas[1] - 121)) : Math.max(0.16, dyd / 62), pk = (matmenys || asys ? 5.2 : 1) * u; // u – teksto vienetas metrais
  const vb = [dx0 - pk, dy0 - pk, dx1 - dx0 + 2 * pk, dy1 - dy0 + 2 * pk]; if (matmenys && dvi[0]) vb[3] += u * 2; if (matmenys && dvi[1]) vb[2] += u * 2; const kelE = etiketes && matmenys ? legendosEil(m, a.id, dx1 - dx0 + 2 * pk, u) : 0; if (kelE > 1) vb[3] += (kelE - 1) * u * 1.25;
  const o = [], pts = (k) => k.map((p) => `${f2(p[0])},${f2(p[1])}`).join(' '), kelias = (k) => `M${k.map((p) => `${f2(p[0])} ${f2(p[1])}`).join('L')}Z`;
  o.push(`<path d="${kelias(a.kontura)}${(a.skyles || []).map(kelias).join('')}" fill="#fff" fill-rule="evenodd" stroke="#23282c" stroke-width="${f2(u * 0.22)}" stroke-linejoin="round" data-aukstas="${esc(a.id)}"/>`);
  for (const h of a.skyles || []) { const q = dezute(h); o.push(`<path d="${kelias(h)}" fill="none" stroke="#8b949a" stroke-width="${f2(u * 0.08)}"/><path d="M${f2(q.x0)} ${f2(q.y0)}L${f2(q.x1)} ${f2(q.y1)}M${f2(q.x1)} ${f2(q.y0)}L${f2(q.x0)} ${f2(q.y1)}" stroke="#c3c9cd" stroke-width="${f2(u * 0.05)}"/>`); }
  for (const z of zz) o.push(`<polygon points="${pts(z.kontura)}" fill="${zonosSpalva(z.paskirtis)}" stroke="${pz.has(z.id) ? '#0f6b5c' : '#b4babd'}" stroke-width="${f2(u * (pz.has(z.id) ? 0.2 : 0.06))}" data-zona="${esc(z.id)}"/>`);

  if (pus) { const q = dezute(pus.kontura), e = Math.min(u * 1.15, q.w / 24), dz = pus.z - a.z; o.push(`<path d="${kelias(pus.kontura)}" fill="#fafaf8" stroke="#8b949a" stroke-width="${f2(u * 0.1)}" stroke-dasharray="${f2(u * 0.5)} ${f2(u * 0.35)}" data-puse="${esc(pus.id)}"/>${etiketes ? `<text x="${f2(q.cx)}" y="${f2(q.cy)}" text-anchor="middle" font-size="${f2(e)}" fill="#59636a">${esc(pus.pav || 'Kita pusė')} – ${sk(Math.abs(dz), 2)} m ${dz > 0 ? 'aukščiau' : 'žemiau'}</text>` : ''}`); }
  // elementai: baldai, laiptai, tada sienos, durys, kolonos
  const lygis = { zenklas: 0, vieta: 0, baseinas: 0, rampa: 1, laiptai: 1, liftas: 1, iranga: 2, suolas: 2, krosnis: 2, baldas: 2, automobilis: 2, pertvara: 3, siena: 3, durys: 4, vartai: 4, langas: 4, kolona: 5 };
  const aPl = plotas(a.kontura), kop = new Map(), el = m.elementai.filter((e) => { if (!(e.rusis in lygis) || e.meta?.virsuje || (!baldai && lygis[e.rusis] === 2)) return false;
    if (e.dydis && !e.kelias && ((e.rusis === 'langas' && Math.min(e.dydis[0], e.dydis[1]) > 0.9) || (lygis[e.rusis] === 2 && e.dydis[0] * e.dydis[1] > 0.25 * aPl))) return false; // stoglangiai ir visą pastatą gaubiantys modeliai plano neuždengia
    const k = kopijosAukste(m, e, a).filter((q) => savas(e, q)); if (k.length) kop.set(e, k); return k.length > 0; }).sort((p, q) => lygis[p.rusis] - lygis[q.rusis]);
  const plona = f2(Math.max(0.02, u * 0.05));
  let n = 0;
  for (const e of el) {
    const kart = kop.get(e), ryski = pz.has(e.id);
    for (let q = 0; q < kart.length && n < 6000; q++, n++) {
      const [nr, [kx = 0, ky = 0, , kk = 0]] = kart[q], id = `data-el="${esc(e.id)}" data-k="${nr}"`;
      if (e.kelias) {
        if (e.rusis === 'kolona') {
          const p = profilis(e.profilis) || { h: 0.3, b: 0.3 }, [x, y] = [e.kelias[0][0] + kx, e.kelias[0][1] + ky], t = `transform="translate(${f2(x)} ${f2(y)}) rotate(${e.kampas || 0})"`, h = Math.max(p.h, u * 0.16), b = Math.max(p.b, u * 0.16);
          o.push(p.forma === 'apvalus' || p.forma === 'vamzdis' ? `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(h / 2)}" fill="${ryski ? '#0f6b5c' : '#23282c'}" stroke="transparent" stroke-width="${f2(u)}" pointer-events="all" ${id}/>` : `<rect x="${f2(-h / 2)}" y="${f2(-b / 2)}" width="${f2(h)}" height="${f2(b)}" fill="${ryski ? '#0f6b5c' : '#23282c'}" stroke="transparent" stroke-width="${f2(u)}" pointer-events="all" ${t} ${id}/>`);
        } else if (e.rusis === 'rampa') {
          const L = e.kelias.map((p) => [p[0] + kx, p[1] + ky]); const g = e.kelias[0][2] <= e.kelias[e.kelias.length - 1][2] ? L : L.slice().reverse();
          o.push(`<polyline points="${pts(L)}" fill="none" stroke="#dfe2e4" stroke-width="${f2(e.dydis?.[0] || 3)}" ${id}/><polyline points="${pts(g)}" fill="none" stroke="#6b757b" stroke-width="${f2(u * 0.09)}" marker-end="url(#rod)"/>`);
        } else o.push(`<polyline points="${pts(e.kelias.map((p) => [p[0] + kx, p[1] + ky]))}" fill="none" stroke="#7a848a" stroke-width="${plona}" ${id}/>`);
        continue;
      }
      if (e.kontura) { const k = e.kontura.map((p) => { const r = kk || e.kampas ? sukimas(p, e.pos, (e.kampas || 0) + kk) : p; return [r[0] + kx, r[1] + ky]; }); o.push(`<polygon points="${pts(k)}" fill="${e.rusis === 'baseinas' ? '#a9d8e4' : e.rusis === 'siena' ? '#3a4146' : '#eceeef'}" stroke="#7a848a" stroke-width="${plona}" ${id}/>`); continue; }
      if (!e.pos || !e.dydis) continue;
      const [w, h] = e.dydis, t = `transform="translate(${f2(e.pos[0] + kx)} ${f2(e.pos[1] + ky)}) rotate(${f2((e.kampas || 0) + kk)})"`, st = (fl, s, sw = plona) => `<rect x="${f2(-w / 2)}" y="${f2(-h / 2)}" width="${f2(w)}" height="${f2(h)}" fill="${fl}" stroke="${ryski ? '#0f6b5c' : s}" stroke-width="${ryski ? f2(u * 0.18) : sw}"/>`;
      let v;
      switch (e.rusis) {
        case 'siena': v = st('#3a4146', '#3a4146'); break;
        case 'pertvara': v = st('#6d767c', '#6d767c'); break;
        case 'kolona': v = st('#23282c', '#23282c'); break;
        case 'durys': case 'vartai': { const il = Math.max(w, h), gul = w >= h, s = Math.min(il, 1.4); v = `${st('#fff', '#fff', f2(plona * 2))}<path d="${gul ? `M${f2(-il / 2)} 0L${f2(-il / 2)} ${f2(-s)}A${f2(s)} ${f2(s)} 0 0 1 ${f2(-il / 2 + s)} 0` : `M0 ${f2(-il / 2)}L${f2(s)} ${f2(-il / 2)}A${f2(s)} ${f2(s)} 0 0 1 0 ${f2(-il / 2 + s)}`}" fill="none" stroke="#7b5a32" stroke-width="${plona}"/>`; break; }
        case 'langas': v = st('#bfe0ec', '#4b88a0'); break;
        case 'laiptai': { const gul = w >= h, nn = Math.max(3, Math.min(30, Math.round((gul ? w : h) / 0.28))), l = []; for (let i = 1; i < nn; i++) { const c = -((gul ? w : h) / 2) + ((gul ? w : h) * i) / nn; l.push(gul ? `M${f2(c)} ${f2(-h / 2)}V${f2(h / 2)}` : `M${f2(-w / 2)} ${f2(c)}H${f2(w / 2)}`); } v = `${st('#fff', '#5b656b')}<path d="${l.join('')}" stroke="#9aa3a8" stroke-width="${plona}"/>`; break; }
        case 'liftas': v = `${st('#fff', '#3a4146')}<path d="M${f2(-w / 2)} ${f2(-h / 2)}L${f2(w / 2)} ${f2(h / 2)}M${f2(w / 2)} ${f2(-h / 2)}L${f2(-w / 2)} ${f2(h / 2)}" stroke="#7a848a" stroke-width="${plona}"/>`; break;
        case 'vieta': v = `${st(e.meta?.tipas === 'neigaliuju' ? '#d7e6f5' : e.meta?.tipas === 'ev' ? '#dff0dc' : '#fff', '#8b949a')}${e.meta?.nr != null && !e.kartoti ? `<text font-size="${f2(Math.min(w, h) * 0.34)}" text-anchor="middle" dominant-baseline="central" fill="#6b757b">${esc(e.meta.nr)}</text>` : ''}`; break;
        case 'baseinas': v = st('#a9d8e4', '#4b88a0'); break;
        case 'zenklas': v = st('#e8eaeb', '#c9ced1'); break;
        default: v = st('#fff', '#8b949a');
      }
      o.push(`<g ${t} ${id}>${v}</g>`);
    }
  }
  if (etiketes && matmenys) o.push(keliuSvg(m, a.id, u / Math.max(1, mastelis), d, { plotis: dx1 - dx0 + 2 * pk, u }));
  if (etiketes) {
    const u0 = u; { const u = u0 / Math.max(1, mastelis);
    const taskai = el.filter((e) => e.rusis === 'kolona').flatMap((e) => kop.get(e).map(([, q]) => { const b = e.kelias ? e.kelias[0] : e.pos; return [b[0] + (q[0] || 0), b[1] + (q[1] || 0)]; }));
    const rS = u * 0.8, stot = matmenys ? (m.stoteles || []).filter((q) => q.aukstas === a.id).map((q) => q.pos) : [];
    const zymos = (m.butai || []).filter((b) => b.vieta && b.numeris && aukstoRaktas(m, b.aukstas) === a); // buto numeris ir plotas – matomi bet kuriame mastelyje
    const vardai = []; // siaurose lenktose patalpose vardai susikirstų – lieka didesnės patalpos vardas, kitas atsiranda priartinus
    for (const z of zz) { // netelpančio pavadinimo nerašom: patalpų sąrašas yra šone, o priartinus planą vietos atsiranda
      const q = dezute(z.kontura), p = plotas(z.kontura), vardas = String(z.pav || z.paskirtis || ''), n = Math.max(3, vardas.length * 0.56), st = q.h > q.w * 1.5 && n * u > q.w * 0.9, w = st ? q.h : q.w, hh = st ? q.w : q.h, e = Math.min(u * 1.15, (w * 0.92) / n, hh * 0.36);
      if (e < u * 0.62 || zymos.some((b) => viduje(b.vieta, z.kontura))) continue;
      const c = etiketesVieta(z.kontura); if (!st) for (const t of taskai) if (Math.abs(t[0] - c[0]) < n * e * 0.5 && t[1] > c[1] - e && t[1] < c[1] + e * 1.4) { const y = t[1] - e * 2; if (viduje([c[0], y - e * 0.6], z.kontura)) c[1] = y; break; }
      if (!st) for (const t of stot) if (Math.abs(t[0] - c[0]) < n * e * 0.5 + rS && t[1] > c[1] - e - rS && t[1] < c[1] + e * 1.3 + rS) { // vardas – virš stotelės skritulio arba po juo
        const y = [t[1] - rS - e * 1.4, t[1] + rS + e * 1.05].filter((v) => viduje([c[0], v - e * 0.7], z.kontura) && viduje([c[0], v + e * 1.1], z.kontura)).sort((p, q) => Math.abs(p - c[1]) - Math.abs(q - c[1]))[0]; if (y != null) c[1] = y; break; }
      const pw = Math.max(vardas.length * 0.52, 4) * e * 0.5, ph = e * 1.1, cy = c[1] + e * 0.2; vardai.push({ p, x: st ? c[0] + e * 0.2 : c[0], y: st ? c[1] : cy, w: st ? ph : pw, h: st ? pw : ph, t: `<g class="pt" text-anchor="middle" pointer-events="none" transform="translate(${f2(c[0])} ${f2(c[1])})${st ? ' rotate(-90)' : ''}"><text font-size="${f2(e)}" fill="#23282c" paint-order="stroke" stroke="#fff" stroke-opacity=".75" stroke-width="${f2(e * 0.22)}">${esc(vardas)}</text><text y="${f2(e * 1.15)}" font-size="${f2(e * 0.88)}" fill="#59636a" paint-order="stroke" stroke="#fff" stroke-opacity=".75" stroke-width="${f2(e * 0.2)}">${sk(p)} m²</text></g>` });
    }
    const deti = []; for (const q of vardai.sort((a, b) => b.p - a.p)) if (!deti.some((k) => Math.abs(k.x - q.x) < k.w + q.w && Math.abs(k.y - q.y) < k.h + q.h)) { deti.push(q); o.push(q.t); }
    // ankštai (telefone) – tik numeris; jei ir jis liestų kitą žymą, praleidžiamas, kol planas nepriartintas
    const zym = (pilna) => zymos.map((b) => { const e = u * (pilna ? 0.95 : 0.85), t1 = String(b.numeris), t2 = pilna ? `${sk(b.plotas, 1)} m²` : ''; return { b, e, t1, t2, w: Math.max(t1.length * 0.62, t2.length * 0.46) * e + e * 0.7, h: e * (pilna ? 2.3 : 1.35) }; });
    const liecia = (p, q) => Math.abs(p.b.vieta[0] - q.b.vieta[0]) < (p.w + q.w) / 2 && Math.abs(p.b.vieta[1] - q.b.vieta[1]) < (p.h + q.h) / 2;
    let Z = zym(true); if (Z.some((p, i) => Z.slice(i + 1).some((q) => liecia(p, q)))) { Z = []; for (const q of zym(false)) if (!Z.some((p) => liecia(p, q))) Z.push(q); }
    for (const { b, e, t1, t2, w, h } of Z) o.push(`<g class="bt" text-anchor="middle" pointer-events="none" transform="translate(${f2(b.vieta[0])} ${f2(b.vieta[1])})"><rect x="${f2(-w / 2)}" y="${f2(-h / 2)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(e * 0.35)}" fill="#fff" stroke="#0f6b5c" stroke-width="${f2(u * 0.07)}"/><text y="${f2(t2 ? -e * 0.12 : e * 0.35)}" font-size="${f2(e)}" font-weight="600" fill="#0f6b5c">${esc(t1)}</text>${t2 ? `<text y="${f2(e * 0.82)}" font-size="${f2(e * 0.76)}" fill="#23282c">${esc(t2)}</text>` : ''}</g>`);
    }
  }
  o.push('<g pointer-events="none">');
  const uL = u / Math.max(1, mastelis);
  if (asys && m.asys) {
    const r = u * 0.85, ret = (v) => { const s = []; let pr = -Infinity; for (const [i, x] of v.entries()) if (x - pr >= r * 2.1) { s.push([i, x]); pr = x; } return s; };
    const raide = (i) => (i >= 24 ? 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(i / 24) - 1] : '') + 'ABCDEFGHJKLMNPQRSTUVWXYZ'[i % 24];
    for (const [i, x] of ret(m.asys.x || []).filter(([, x]) => !gret.length || (x > d.x0 - 1 && x < d.x1 + 1))) o.push(`<path d="M${f2(x)} ${f2(dy0 - u * 2.6)}V${f2(d.y1 + u * 0.8)}" stroke="#b06a3b" stroke-opacity=".5" stroke-width="${f2(uL * 0.05)}" stroke-dasharray="${f2(uL)} ${f2(uL * 0.3)} ${f2(uL * 0.2)} ${f2(uL * 0.3)}"/><circle cx="${f2(x)}" cy="${f2(dy0 - u * 3.5)}" r="${f2(r)}" fill="#fff" stroke="#b06a3b" stroke-width="${f2(u * 0.07)}"/><text x="${f2(x)}" y="${f2(dy0 - u * 3.5)}" font-size="${f2(u * 0.9)}" text-anchor="middle" dominant-baseline="central" fill="#8a4d24">${i + 1}</text>`);
    for (const [i, y] of ret(m.asys.y || []).filter(([, y]) => !gret.length || (y > d.y0 - 1 && y < d.y1 + 1))) o.push(`<path d="M${f2(dx0 - u * 2.6)} ${f2(y)}H${f2(d.x1 + u * 0.8)}" stroke="#b06a3b" stroke-opacity=".5" stroke-width="${f2(uL * 0.05)}" stroke-dasharray="${f2(uL)} ${f2(uL * 0.3)} ${f2(uL * 0.2)} ${f2(uL * 0.3)}"/><circle cx="${f2(dx0 - u * 3.5)}" cy="${f2(y)}" r="${f2(r)}" fill="#fff" stroke="#b06a3b" stroke-width="${f2(u * 0.07)}"/><text x="${f2(dx0 - u * 3.5)}" y="${f2(y)}" font-size="${f2(u * 0.9)}" text-anchor="middle" dominant-baseline="central" fill="#8a4d24">${raide(i)}</text>`);
  }
  if (matmenys) {
    const y = Math.max(vis.y1, dy1) + u * 2.6, x = Math.max(vis.x1, dx1) + u * 2.6, /* už terasų ir balkonų, kad neuždengtų jų vardų */ s = `stroke="#59636a" stroke-width="${f2(u * 0.07)}"`, t = u * 0.35;
    o.push(`<path data-matmuo="plotis" d="M${f2(d.x0)} ${f2(y)}H${f2(d.x1)}M${f2(d.x0 - t)} ${f2(y + t)}L${f2(d.x0 + t)} ${f2(y - t)}M${f2(d.x1 - t)} ${f2(y + t)}L${f2(d.x1 + t)} ${f2(y - t)}M${f2(d.x0)} ${f2(d.y1 + u * 0.6)}V${f2(y + t)}M${f2(d.x1)} ${f2(d.y1 + u * 0.6)}V${f2(y + t)}" ${s}/><text x="${f2(d.cx)}" y="${f2(y - u * 0.4)}" text-anchor="middle" font-size="${f2(u * 1.1)}" fill="#23282c">${sk(d.w, 2)} m</text>`);
    o.push(`<path d="M${f2(x)} ${f2(d.y0)}V${f2(d.y1)}M${f2(x - t)} ${f2(d.y0 + t)}L${f2(x + t)} ${f2(d.y0 - t)}M${f2(x - t)} ${f2(d.y1 + t)}L${f2(x + t)} ${f2(d.y1 - t)}M${f2(d.x1 + u * 0.6)} ${f2(d.y0)}H${f2(x + t)}M${f2(d.x1 + u * 0.6)} ${f2(d.y1)}H${f2(x + t)}" ${s}/><text transform="translate(${f2(x - u * 0.4)} ${f2(d.cy)}) rotate(-90)" text-anchor="middle" font-size="${f2(u * 1.1)}" fill="#23282c">${sk(d.h, 2)} m</text>`);
    const yy = y + u * 2, xx = x + u * 2; // visas pastatas – išorinė matmenų eilė
    if (dvi[0]) o.push(`<path d="M${f2(visas.x0)} ${f2(yy)}H${f2(visas.x1)}M${f2(visas.x0 - t)} ${f2(yy + t)}L${f2(visas.x0 + t)} ${f2(yy - t)}M${f2(visas.x1 - t)} ${f2(yy + t)}L${f2(visas.x1 + t)} ${f2(yy - t)}" ${s}/><text x="${f2((visas.x0 + visas.x1) / 2)}" y="${f2(yy - u * 0.4)}" text-anchor="middle" font-size="${f2(u * 1.1)}" fill="#23282c">iš viso ${sk(visas.x1 - visas.x0, 2)} m</text>`);
    if (dvi[1]) o.push(`<path d="M${f2(xx)} ${f2(visas.y0)}V${f2(visas.y1)}M${f2(xx - t)} ${f2(visas.y0 + t)}L${f2(xx + t)} ${f2(visas.y0 - t)}M${f2(xx - t)} ${f2(visas.y1 + t)}L${f2(xx + t)} ${f2(visas.y1 - t)}" ${s}/><text transform="translate(${f2(xx - u * 0.4)} ${f2((visas.y0 + visas.y1) / 2)}) rotate(-90)" text-anchor="middle" font-size="${f2(u * 1.1)}" fill="#23282c">iš viso ${sk(visas.y1 - visas.y0, 2)} m</text>`);
  }
  o.push('</g>');
  if (redaguoti) for (const [i, p] of a.kontura.entries()) {
    const q = a.kontura[(i + 1) % a.kontura.length];
    o.push(`<circle cx="${f2((p[0] + q[0]) / 2)}" cy="${f2((p[1] + q[1]) / 2)}" r="${f2(u * 0.55)}" fill="#fff" stroke="#0f6b5c" stroke-width="${f2(u * 0.12)}" data-krastas="${i}"/><circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${f2(u * 0.75)}" fill="#0f6b5c" stroke="#fff" stroke-width="${f2(u * 0.12)}" data-taskas="${i}"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(f2).join(' ')}"${plocioPx ? ` width="${plocioPx}"` : ''} data-u="${f2(u)}" role="img" aria-label="Planas: ${esc(aukstoPav(a))}" font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif"><defs><marker id="rod" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="${6}" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L6 3L0 6z" fill="#6b757b"/></marker></defs>${o.join('')}</svg>`;
}
export const aukstoPav = (a) => (a.pav ? a.pav : a.nr < 0 ? `Požeminis ${-a.nr}` : `${a.nr} aukštas`);
export { krastai };

// Mažas PDF rašytuvas: vektorinė grafika ir tekstas milimetrais, lapas – tikslaus dydžio. Išorinių bibliotekų ir įterptų šriftų nėra.
// Helvetica standartinėje koduotėje neturi ą č ę ė į ų ū: raidė rašoma pagrindiniu ženklu, diakritikas piešiamas vektoriumi, o ToUnicode grąžina tikrą raidę
// (tekstą galima kopijuoti ir ieškoti). Matematiniai ženklai – Symbol šriftas.
import { HV, HB } from './plociai.js';
import { jpegBaitai } from './nuotrauka.js';
const MM = 72 / 25.4, n2 = (x) => { const v = Math.round(x * 1000) / 1000; return Object.is(v, -0) ? '0' : String(v); };
const LT = 'ąčęėįųūĄČĘĖĮŲŪ', PAG = 'aceeiuuACEEIUU'; // diakritikai: o – nosinė, v – varnelė, d – taškas, m – brūkšnys
const ZYM = { ą: 'o', č: 'v', ę: 'o', ė: 'd', į: 'o', ų: 'o', ū: 'm', Ą: 'o', Č: 'v', Ę: 'o', Ė: 'd', Į: 'o', Ų: 'o', Ū: 'm' };
const WA = { '€': 128, '‚': 130, '„': 132, '…': 133, '‰': 137, 'Š': 138, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153, 'š': 154, 'ž': 158, '−': 150, '\u00a0': 32, '\u202f': 32, '\u2009': 32, '⁄': 47, '″': 34, '′': 39 };
// [Symbol kodas, plotis, Unicode]
const SY = { '≤': [163, 549], '≥': [179, 549], '√': [214, 549], '≈': [187, 549], '≠': [185, 549], '∞': [165, 713], '→': [174, 987], '←': [172, 987], '↑': [173, 603], '↓': [175, 603], '⌈': [233, 384], '⌉': [249, 384], '⌊': [235, 384], '⌋': [251, 384], '∑': [83, 592], 'Σ': [83, 592], 'Δ': [68, 612], '∆': [68, 612], 'Φ': [70, 763], 'Ψ': [89, 795], 'Ω': [87, 768], 'α': [97, 631], 'β': [98, 549], 'γ': [103, 411], 'δ': [100, 494], 'ε': [101, 439], 'η': [104, 603], 'θ': [113, 521], 'λ': [108, 549], 'μ': [109, 576], 'ν': [110, 521], 'π': [112, 549], 'ρ': [114, 549], 'σ': [115, 603], 'τ': [116, 439], 'φ': [106, 603], 'χ': [99, 549], 'ψ': [121, 686], 'ω': [119, 686], '∅': [198, 823], '∈': [206, 713] };
const VIRS = { '⁰': '0', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '–', '⁺': '+' }, APAC = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', 'ₘ': 'm', 'ₓ': 'x', 'ₐ': 'a' };
/** Ženklas → { f: 0 Helvetica | 1 Symbol, k: kodas, w, d: diakritikas, s: mastelis, dy } */
const kes = new Map();
export function zenklas(c, st) {
  const kk = c + (st ? 1 : 0); let r = kes.get(kk); if (r) return r; if (c === '\u0304') { r = { f: 0, k: 45, w: 0, tuscias: true }; kes.set(kk, r); return r; } const W = st ? HB : HV, w = (k) => W[k - 32] || 556; const i = LT.indexOf(c);
  if (i >= 0) r = { f: 0, k: i + 1, w: w(PAG.charCodeAt(i)), d: ZYM[c] };
  else if (WA[c]) r = { f: 0, k: WA[c], w: w(WA[c]) };
  else if (SY[c]) r = { f: 1, k: SY[c][0], w: SY[c][1] };
  else if (VIRS[c] || APAC[c]) { const q = VIRS[c] || APAC[c], z = zenklas(q, st); r = { ...z, w: z.w * 0.62, s: 0.62, dy: VIRS[c] ? 0.34 : -0.12 }; }
  else { const u = c.codePointAt(0); r = u >= 32 && u < 256 && !(u > 126 && u < 160) ? { f: 0, k: u, w: w(u) } : { f: 0, k: 63, w: w(63), nera: true }; }
  kes.set(kk, r); return r;
}
/** Teksto plotis milimetrais, kai dydis – milimetrais. */
export const tekstoPlotis = (t, dydis, st = false) => { let s = 0; for (const c of String(t)) s += zenklas(c, st).w; return (s * dydis) / 1000; };
export const nezinomi = (t) => [...String(t)].filter((c) => c !== '?' && zenklas(c).nera);

const spalva = (s) => { const v = s.replace('#', ''), a = v.length === 3 ? [...v].map((x) => x + x) : v.match(/../g); return a.slice(0, 3).map((x) => n2(parseInt(x, 16) / 255)).join(' '); };
/** Diakritikas glifo koordinatėmis (1 = em), dešinioji raidės dalis; grąžina PDF komandas. */
function diakritikas(z, c, x, s, st) {
  const did = c === c.toUpperCase(), w = z.w / 1000, cx = x + (w / 2) * s, v = did ? 0.718 : 0.523, l = (st ? 0.1 : 0.072) * s, L = [], M = (a, b) => L.push(`${n2(a)} ${n2(b)} m`), K = (a, b) => L.push(`${n2(a)} ${n2(b)} l`), C = (...q) => L.push(`${q.map(n2).join(' ')} c`);
  if (z.d === 'v') { const y = (v + 0.075) * s, a = 0.125 * s; M(cx - a, y + 0.125 * s); K(cx, y); K(cx + a, y + 0.125 * s); return `${n2(l)} w 0 J 0 j ${L.join(' ')} S`; }
  if (z.d === 'm') { const y = (v + 0.125) * s, a = 0.15 * s; M(cx - a, y); K(cx + a, y); return `${n2(l)} w 0 J ${L.join(' ')} S`; }
  if (z.d === 'd') { const r = (st ? 0.068 : 0.056) * s, y = (v + 0.13) * s; return `${n2(cx - r)} ${n2(y - r)} ${n2(2 * r)} ${n2(2 * r)} re f`; }
  const px = x + ({ a: 0.47, e: 0.4, i: 0.13, u: 0.45, A: 0.6, E: 0.55, I: 0.16, U: 0.42 }[PAG[LT.indexOf(c)]] || w * 0.8) * (st ? 1.04 : 1) * s;
  M(px, 0.02 * s); C(px - 0.09 * s, -0.06 * s, px - 0.1 * s, -0.19 * s, px + 0.055 * s, -0.17 * s); return `${n2(l * 0.95)} w 1 J ${L.join(' ')} S 0 J`;
}

export class Pdf {
  constructor({ pav = '', tema = '' } = {}) { this.lapai = []; this.info = { pav, tema }; }
  lapas(plotis, aukstis) { const l = new Lapas(plotis, aukstis); this.lapai.push(l); return l; }
  async baitai({ glaudinti = true } = {}) {
    const enc = new TextEncoder(), dal = [], ofs = [0]; let ilg = 0; const dek = (x) => { const b = typeof x === 'string' ? Uint8Array.from(x, (c) => c.charCodeAt(0) & 255) : x; dal.push(b); ilg += b.length; };
    const u16 = (t) => 'FEFF' + [...String(t)].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('').toUpperCase(), obj = [], naujas = (t) => { obj.push(t); return obj.length; };
    const kat = naujas(null), psl = naujas(null), dif = `/Differences [1 ${[...PAG].map((c) => '/' + c).join(' ')}]`;
    const uni = (eil) => { const t = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /LT def /CMapType 2 def 1 begincodespacerange <00> <FF> endcodespacerange ${Math.ceil(eil.length / 100) ? '' : ''}`; let r = t; for (let i = 0; i < eil.length; i += 90) { const d = eil.slice(i, i + 90); r += `${d.length} beginbfchar ${d.map(([k, u]) => `<${k.toString(16).padStart(2, '0')}> <${u.toString(16).padStart(4, '0')}>`).join(' ')} endbfchar `; } return r + 'endcmap CMapName currentdict /CMap defineresource pop end end'; };
    const wa = []; for (let i = 0; i < 14; i++) wa.push([i + 1, LT.charCodeAt(i)]); const atv = Object.entries(WA).filter(([c, k]) => k > 127 && c !== '−'); for (let k = 32; k < 256; k++) { const r = atv.find((q) => q[1] === k); if (r) wa.push([k, r[0].charCodeAt(0)]); else if (k < 127 || k >= 160) wa.push([k, k]); }
    const sriftas = (v, W) => { const tu = naujas({ s: uni(wa) }), PL = [...PAG].map((c) => W[c.charCodeAt(0) - 32]), pl = [...PL, ...Array(17).fill(0), ...W]; return naujas(`<< /Type /Font /Subtype /Type1 /BaseFont /${v} /FirstChar 1 /LastChar 255 /Widths [${pl.join(' ')}] /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding ${dif} >> /ToUnicode ${tu} 0 R >>`); };
    const f1 = sriftas('Helvetica', HV), f2 = sriftas('Helvetica-Bold', HB), su = naujas({ s: uni([...new Map(Object.entries(SY).map(([c, q]) => [q[0], c.charCodeAt(0)]))]) }), f3 = naujas(`<< /Type /Font /Subtype /Type1 /BaseFont /Symbol /ToUnicode ${su} 0 R >>`);
    const pav_ = new Map(), xobj = (l) => { if (!l.pavx?.length) return ''; return ` /XObject << ${l.pavx.map((p, i) => { if (!pav_.has(p.url)) pav_.set(p.url, naujas({ b: jpegBaitai(p.url), d: `/Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode` })); return `/Im${i + 1} ${pav_.get(p.url)} 0 R`; }).join(' ')} >>`; };
    const lapN = []; for (const l of this.lapai) { const s = naujas({ s: l.srautas() }), x = xobj(l); lapN.push(naujas(`<< /Type /Page /Parent ${psl} 0 R /MediaBox [0 0 ${n2(l.w * MM)} ${n2(l.h * MM)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >>${x} >> /Contents ${s} 0 R >>`)); }
    // turinio nuorodos į lapus
    this.lapai.forEach((l, i) => { const N = (l.nuorodos || []).filter((q) => lapN[q.i]); if (N.length) obj[lapN[i] - 1] = obj[lapN[i] - 1].replace(/ >>$/, ` /Annots [${N.map((q) => `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${n2(q.x * MM)} ${n2((l.h - q.y - q.h) * MM)} ${n2((q.x + q.w) * MM)} ${n2((l.h - q.y) * MM)}] /Dest [${lapN[q.i]} 0 R /Fit] >>`).join(' ')}] >>`); });
    let zym = null; if (this.lapai.length > 1) { const sak = naujas(null), el = this.lapai.map((l) => naujas(l)); el.forEach((k, i) => { obj[k - 1] = `<< /Title <${u16(this.lapai[i].pav || `Lapas ${i + 1}`)}> /Parent ${sak} 0 R ${i ? `/Prev ${el[i - 1]} 0 R` : ''} ${i + 1 < el.length ? `/Next ${el[i + 1]} 0 R` : ''} /Dest [${lapN[i]} 0 R /Fit] >>`; }); obj[sak - 1] = `<< /Type /Outlines /First ${el[0]} 0 R /Last ${el[el.length - 1]} 0 R /Count ${el.length} >>`; zym = sak; }
    obj[psl - 1] = `<< /Type /Pages /Count ${lapN.length} /Kids [${lapN.map((x) => x + ' 0 R').join(' ')}] >>`; obj[kat - 1] = `<< /Type /Catalog /Pages ${psl} 0 R /Lang (lt-LT) /ViewerPreferences << /PrintScaling /None /DisplayDocTitle true >>${zym ? ` /Outlines ${zym} 0 R` : ''} >>`;
    const inf = naujas(`<< /Title <${u16(this.info.pav)}> /Subject <${u16(this.info.tema)}> /Producer <${u16('Pramoninių pastatų konfigūratorius')}> >>`);
    dek('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    for (let i = 0; i < obj.length; i++) { ofs.push(ilg); dek(`${i + 1} 0 obj\n`); const o = obj[i]; if (o?.b) { dek(`<< ${o.d} /Length ${o.b.length} >>\nstream\n`); dek(o.b); dek('\nendstream'); } else if (o && typeof o === 'object') { let b = enc.encode(o.s), fl = ''; if (glaudinti && typeof CompressionStream !== 'undefined') { b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); fl = ' /Filter /FlateDecode'; } dek(`<< /Length ${b.length}${fl} >>\nstream\n`); dek(b); dek('\nendstream'); } else dek(o); dek('\nendobj\n'); }
    const xr = ilg; dek(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${ofs.slice(1).map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root ${kat} 0 R /Info ${inf} 0 R >>\nstartxref\n${xr}\n%%EOF\n`);
    const out = new Uint8Array(ilg); let p = 0; for (const b of dal) { out.set(b, p); p += b.length; } return out;
  }
}

/** Lapas milimetrais, (0,0) – viršutinis kairysis kampas, y žemyn. Tos pačios komandos braižomos ir į SVG (brezinys.js). */
export class Lapas {
  constructor(w, h) { this.w = w; this.h = h; this.k = [`${n2(MM)} 0 0 ${n2(-MM)} 0 ${n2(h * MM)} cm 1 J 1 j`]; this.b = {}; }
  _b(sp, st, br) { let r = ''; if (sp && this.b.f !== sp) { this.b.f = sp; r += spalva(sp) + ' rg '; } if (st && this.b.s !== st[0]) { this.b.s = st[0]; r += spalva(st[0]) + ' RG '; } if (st && this.b.w !== st[1]) { this.b.w = st[1]; r += n2(st[1]) + ' w '; } const d = st ? br || '' : null; if (d !== null && (this.b.d || '') !== d) { this.b.d = d; r += d ? `[${d}] 0 d ` : '[] 0 d '; } return r; }
  /** taskai [[x,y]…]; o: { uzdara, pild, spalva, storis, bruksnys:'2 1', skyles } */
  kelias(t, o = {}) {
    const st = o.storis > 0 ? [o.spalva || '#000000', o.storis] : null; if (!st && !o.pild) return; const seg = (q, u) => q.map((p, i) => `${n2(p[0])} ${n2(p[1])} ${i ? 'l' : 'm'}`).join(' ') + (u ? ' h' : '');
    this.k.push(`${this._b(o.pild, st, o.bruksnys)}${seg(t, o.uzdara || o.pild)}${(o.skyles || []).map((q) => ' ' + seg(q, true)).join('')} ${o.pild && st ? 'B*' : o.pild ? 'f*' : 'S'}`);
  }
  apskritimas(x, y, r, o = {}) { const st = o.storis > 0 ? [o.spalva || '#000000', o.storis] : null, c = r * 0.5523; this.k.push(`${this._b(o.pild, st, o.bruksnys)}${n2(x + r)} ${n2(y)} m ${[[x + r, y + c, x + c, y + r, x, y + r], [x - c, y + r, x - r, y + c, x - r, y], [x - r, y - c, x - c, y - r, x, y - r], [x + c, y - r, x + r, y - c, x + r, y]].map((q) => q.map(n2).join(' ') + ' c').join(' ')} h ${o.pild && st ? 'B' : o.pild ? 'f' : 'S'}`); }
  /** o: { dydis mm, storas, lygis:'k'|'c'|'d', kampas (laipsniais, + prieš laikrodį), spalva } */
  tekstas(x, y, t, o = {}) {
    t = String(t ?? ''); if (!t) return; const s = o.dydis || 3, st = !!o.storas, pl = tekstoPlotis(t, s, st), x0 = o.lygis === 'c' ? -pl / 2 : o.lygis === 'd' ? -pl : 0, a = ((o.kampas || 0) * Math.PI) / 180, c = Math.cos(a), si = Math.sin(a), sp = spalva(o.spalva || '#1d2226');
    const d = [`q ${n2(c)} ${n2(-si)} ${n2(-si)} ${n2(-c)} ${n2(x)} ${n2(y)} cm ${sp} rg ${sp} RG [] 0 d`]; let cur = null, h = '', cx = x0, px = x0; const mk = [], isl = () => { if (h) d.push(`BT /F${cur.f ? 3 : st ? 2 : 1} ${n2(s * (cur.s || 1))} Tf ${n2(px)} ${n2((cur.dy || 0) * s)} Td <${h}> Tj ET`); h = ''; };
    for (const ch of t) { const z = zenklas(ch, st); if (z.tuscias) continue; if (!cur || cur.f !== z.f || (cur.s || 1) !== (z.s || 1) || (cur.dy || 0) !== (z.dy || 0)) { isl(); cur = z; px = cx; } h += z.k.toString(16).padStart(2, '0'); if (z.d) mk.push(diakritikas(z, ch, cx, s, st)); cx += (z.w * s) / 1000; }
    isl(); d.push(...mk, 'Q'); this.k.push(d.join(' '));
  }
  iskirpk(x, y, w, h, fn) { this.k.push(`q ${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re W n`); const b = this.b; this.b = {}; fn(); this.k.push('Q'); this.b = b; this.b = {}; }
  /** p – { url: JPEG data URL, w, h taškais } */
  paveikslas(x, y, w, h, p) { (this.pavx ||= []).push(p); this.k.push(`q ${n2(w)} 0 0 ${n2(-h)} ${n2(x)} ${n2(y + h)} cm /Im${this.pavx.length} Do Q`); }
  /** Nuoroda į lapą nr. i (nuo 0) */
  nuoroda(x, y, w, h, i) { (this.nuorodos ||= []).push({ x, y, w, h, i }); }
  srautas() { return this.k.join('\n'); }
}

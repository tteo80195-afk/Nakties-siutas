// Bendri modelio matmenys: aukštai, plotai, fasadai, stogas, zonos pagal kategorijas. Vienas skaičiavimas – naudoja visi kiti moduliai.
import { atviriKiemai } from './kiemai.js';
import { laikantis } from './vaidmuo.js'; import { plotas, perimetras, plotasSuSkylem, ribos, viduje, centras } from './geom.js';
import { kategorija, KATEGORIJOS } from './paskirtys.js';
import { raktas } from './matas.js'; import { langaiKraste } from './fasadas.js';

export const FASADU_TIPAI = [
  // [atpažinimas, kodas, pavadinimas, stiklo dalis, U W/(m²K) aklinos dalies, U stiklo]
  [/lamel|zaliuz|tinkl|azur|perfor|atvir|strypel/, 'FAS-LAM', 'Lamelių / tinklo fasadas (atviras)', 0, null, null],
  [/turekl|parapet/, 'FAS-TUR', 'Parapetas / turėklai', 0, null, null],
  [/daugiasluoks|sumust|sandwich|pir\b|plokstes-plien|plienin/, 'FAS-DAU', 'Daugiasluoksnės (sumuštinio) plokštės', 0, 0.17, 1],
  [/dvigub/, 'FAS-DVI', 'Dvigubo stiklo fasadas', 0.75, 0.12, 0.8],
  [/stikl|vitrin|strukturin|glass|unitiz|elementin/, 'FAS-STI', 'Stiklo ir aliuminio fasado sistema', 0.7, 0.12, 0.9],
  [/tink|etics/, 'FAS-TIN', 'Tinkuojamas šiltinimas (ETICS)', 0.25, 0.12, 0.9],
  [/medi|termo/, 'FAS-MED', 'Vėdinamas fasadas, medis', 0.25, 0.12, 0.9],
  [/klink|plyt|mur/, 'FAS-KLI', 'Klinkerio / plytų apdaila', 0.25, 0.12, 0.9],
  [/beton|gfrc|stiklo.?pluos/, 'FAS-BET', 'Fasadinės betono plokštės', 0.3, 0.12, 0.9],
  [/kompoz|alium|ventil|vedin|keram|akmen|fibro|skard|balta|panel/, 'FAS-VED', 'Vėdinamas fasadas, kompozito ar keramikos plokštės', 0.35, 0.12, 0.9],
];
// Tikslūs sistemų id iš src/fasadai/sistemos.js
const SIST = { 'stiklo-siena': 'FAS-STI', 'vientisas-stiklas': 'FAS-STI', 'dviguba-oda': 'FAS-DVI', 'sviesos-linijos': 'FAS-STI', vitrina: 'FAS-STI', 'lenkta-oda': 'FAS-STI', 'juostiniai-langai': 'FAS-VED', 'betono-plokstes': 'FAS-BET', 'keramikos-plokstes': 'FAS-VED', plytos: 'FAS-KLI', tinkas: 'FAS-TIN', akmuo: 'FAS-VED', 'kompozito-kasetes': 'FAS-VED', 'daugiasluoksnes-plokstes': 'FAS-DAU', medis: 'FAS-MED', 'zalia-siena': 'FAS-VED', lameles: 'FAS-LAM', 'metalo-tinklas': 'FAS-LAM', turekla: 'FAS-TUR', aklina: 'FAS-VED' };
const SIST_STIKLAS = { 'juostiniai-langai': 0.5, 'vientisas-stiklas': 0.85, vitrina: 0.85, aklina: 0, 'zalia-siena': 0 };
export function fasadoTipas(f) {
  const zin = SIST[raktas(f.sistema)];
  const s = raktas(f.sistema) + ' ' + raktas(f.kaina || ''); let t = (zin && FASADU_TIPAI.find((x) => x[1] === zin)) || FASADU_TIPAI.find((x) => x[0].test(s)) || FASADU_TIPAI.find((x) => x[0].test(raktas(f.medz)));
  const zinomas = !!t; t = t || FASADU_TIPAI[9];
  const p = f.param || {}, st = [p.langai, p.stiklas, p.stikloDalis, p.stiklinimas, p.dalis].find((v) => typeof v === 'number');
  return { kodas: t[1], pav: t[2], stiklas: st == null ? SIST_STIKLAS[raktas(f.sistema)] ?? t[3] : Math.min(1, st > 1 ? st / 100 : st), prielaidaStiklui: st == null, U: t[4], Ug: t[5], zinomas };
}

/** „Aukštai“ ar „Pusaukščiai“: antžeminiai lygiai greta vienas kito, pakilę per pusę aukšto. */
export const aukstuPav = (m) => { const Z = m.aukstai.filter((a) => a.nr >= 0 && !a.stogas), pus = Z.filter((a) => Z.some((b) => b !== a && Math.abs(b.z - a.z) > 0.3 && Math.abs(b.z - a.z) < a.h * 0.7)); return Z.length > 2 && pus.length === Z.length ? 'Pusaukščiai' : 'Aukštai'; };
export function apimtys(m) {
  const auk = (m.aukstai || []).filter((a) => !a.stogas).sort((a, b) => a.nr - b.nr || a.z - b.z), pagalId = new Map();
  let bendras = 0, pozeminis = 0, turis = 0, virsZemes = 0, H = 0, sienosPozem = 0;
  const A = auk.map((a) => {
    const S = plotasSuSkylem(a.kontura || [], a.skyles), P = perimetras(a.kontura || []), o = { a, id: a.id, nr: a.nr, z: a.z, h: a.h, S, Sb: plotas(a.kontura || []), P, zonos: [], pozeminis: a.nr < 0 };
    bendras += S; turis += o.Sb * a.h; if (a.nr < 0) { pozeminis += S; sienosPozem += P * a.h; } else virsZemes += S; H = Math.max(H, a.z + a.h);
    pagalId.set(a.id, o); if (!pagalId.has(a.nr)) pagalId.set(a.nr, o); return o;
  });
  // Salė ir žemesnis priestatas viename aukšte: virš priestato patalpų jau kitas aukštas, todėl jų aukštis – iki jo, ne iki salės stogo
  const kitiVirs = (o) => A.filter((c) => c !== o && c.z > o.z + 1.8 && c.z < o.z + o.h - 0.5), dengia = (c, p) => viduje(p, c.a.kontura || []) && !(c.a.skyles || []).some((s) => viduje(p, s));
  const stogai = (m.elementai || []).filter((e) => e.kontura?.length > 2 && e.meta?.stogas === true).map((e) => ({ z: e.pos?.[2] || 0, a: { kontura: e.kontura, skyles: e.skyles } }));
  const zonosH = (o, kont) => { let h = o.h; const v = [...kitiVirs(o), ...stogai.filter((s) => s.z > o.z + 1.8 && s.z < o.z + o.h - 0.5)]; if (!v.length || !kont?.length) return h; const c = centras(kont), t = [c, ...kont.map((p) => [p[0] + (c[0] - p[0]) * 0.1, p[1] + (c[1] - p[1]) * 0.1])]; for (const q of v) if (t.every((p) => dengia(q, p))) h = Math.min(h, q.z - o.z); return h; };
  for (const o of A) { const jau = []; for (const c of kitiVirs(o).sort((p, q) => p.z - q.z)) { const p = centras(c.a.kontura); if (!viduje(p, o.a.kontura || []) || jau.some((j) => viduje(p, j.a.kontura))) continue; jau.push(c); turis -= c.Sb * (o.z + o.h - c.z); } }
  const zKat = {}; let zonuPlotas = 0;
  const zonos = (m.zonos || []).map((z) => {
    if (z.lauke && kategorija(z.paskirtis) !== 'parkingas') z = { ...z, paskirtis: 'balkonas' };
    const k = kategorija(z.paskirtis, z.slapia, z.lauke ? null : z.pav), S = plotasSuSkylem(z.kontura || [], z.skyles), au = pagalId.get(z.aukstas), P = perimetras(z.kontura || []);
    const r = { z, id: z.id, pav: z.pav || KATEGORIJOS[k].pav, k, S, P, h: au ? zonosH(au, z.kontura) : 3, au }; if (au) au.zonos.push(r);
    if (k !== 'tuscia') { const q = zKat[k] || (zKat[k] = { S: 0, P: 0, n: 0, sienos: 0, is: [] }); q.S += S; q.P += P; q.n++; q.sienos += P * Math.max(0, r.h - 0.4); q.is.push(z.id); if (!KATEGORIJOS[k].laukas) zonuPlotas += S; }
    return r;
  });
  // Plotas, kurio zonos neaprašo, priskiriamas aukšto paskirčiai – kad kiekiai nedingtų, o prielaida būtų matoma
  let nepriskirta = 0;
  for (const o of A) { const s = o.zonos.reduce((x, z) => x + (KATEGORIJOS[z.k].laukas ? 0 : z.S), 0), liko = o.S - s; if (liko > Math.max(1, o.S * 0.12) ) { const k = o.zonos.length ? 'koridorius' : kategorija(o.a.paskirtis); const S = o.zonos.length ? liko * 0.9 : liko; const q = zKat[k] || (zKat[k] = { S: 0, P: 0, n: 0, sienos: 0, is: [] }); q.S += S; q.P += o.zonos.length ? 0 : o.P; q.prielaida = true; nepriskirta += S; } }
  // Fasadai: kraštų ilgiai × aukštis; vienam kraštui skaičiuojamas paskutinis jį aprašantis fasadas
  const fas = []; const priskirta = new Map();
  for (const f of m.fasadai || []) for (const o of A) {
    if (o.nr < (f.nuo ?? 0) || o.nr > (f.iki ?? 1e9)) continue; const k = o.a.kontura || [];
    for (let i = 0; i < k.length; i++) if (f.krastas == null || f.krastas === 'visi' || (Array.isArray(f.krastas) && f.krastas.includes(i))) priskirta.set(o.id + '|' + i, [f, o, i]);
  }
  const fMap = new Map();
  for (const [f, o, i] of priskirta.values()) { const k = o.a.kontura, a = k[i], b = k[(i + 1) % k.length], s = Math.hypot(b[0] - a[0], b[1] - a[1]) * o.h; const q = fMap.get(f) || { f, ...fasadoTipas(f), S: 0, langai: 0, auk: new Set() }; q.S += s; q.ilgis = (q.ilgis || 0) + s / o.h; q.auk.add(o.a); const g = ['FAS-LAM', 'FAS-TUR'].includes(q.kodas) || !(s > 0.05) ? 0 : langaiKraste(f, { ilgis: s / o.h, h: o.h, i }); if (g == null) q.langai = null; else if (q.langai != null) q.langai += g; fMap.set(f, q); }
  for (const q of fMap.values()) if (q.langai != null && q.S > 0 && !['FAS-LAM', 'FAS-TUR'].includes(q.kodas)) { q.stiklas = Math.min(1, q.langai / q.S); q.prielaidaStiklui = false; q.isGeometrijos = true; }
  fas.push(...fMap.values());
  // Lenktą odą ar kupolą tipas pateikia vienu elementu su tikru plotu: jis tikslesnis už aukštų kraštus (vidinis kiemas, kupolas virš terasų)
  const odos = (m.elementai || []).filter((e) => e.rusis === 'iranga' && e.meta?.sistema && e.meta.plotas > 0), odaS = odos.reduce((s, e) => s + e.meta.plotas * (e.kartoti?.length || 1), 0), podKupolu = odos.some((e) => /kupolas/.test(e.modelis || ''));
  const odosF = fas.filter((q) => odos.some((e) => e.meta.sistema === q.f.sistema)), odosFS = odosF.reduce((s, q) => s + q.S, 0);
  if (odaS && odosFS) for (const q of odosF) { const d = odaS / odosFS; q.S *= d; if (q.langai != null) q.langai *= d; q.oda = odos.map((e) => e.id); }
  const visasFas = A.filter((o) => o.nr >= 0).reduce((s, o) => s + o.P * o.h, 0) + (odosFS ? odaS - odosFS : 0), aprasytas = fas.reduce((s, f) => s + f.S, 0);
  // Stogas: viršutinio aukšto kontūras ir pakopos (kiek aukštas išsikiša iš po viršutinio) + nuolydis
  let stogas = 0, eksploatuojamas = 0; const virs = A.filter((o) => o.nr >= 0);
  // lauko zona ant viršutinės plokštės (terasa, stogo parkingas) lieka stogu; atimamas tik kiemas iki žemės
  const atv = atviriKiemai(m, { stiklas: false }); for (const [i, o] of virs.entries()) { o.kiemai = atv(o).filter((k) => !i || (o.a.skyles || []).includes(k)); o.St = Math.max(0, o.Sb - o.kiemai.reduce((q, k) => q + Math.abs(plotas(k)), 0)); }
  virs.forEach((o, i) => { const v = virs[i + 1]; const s = v ? Math.max(0, o.St - v.St) : o.St; if (v) eksploatuojamas += s; stogas += s; });
  if (m.stogas?.param?.plotas > 0) { stogas = m.stogas.param.plotas; eksploatuojamas = 0; }
  if (podKupolu) { stogas = 0; eksploatuojamas = 0; }
  const nuol = m.stogas?.param?.plotas > 0 ? 0 : Math.min(60, Math.abs(m.stogas?.nuolydis || 0)), stogoPlotas = stogas / Math.cos(nuol * Math.PI / 180);
  const zem = virs.length ? virs : A, z0 = Math.min(...zem.map((o) => o.z)), pirmas = zem[0], uzstatymas = zem.filter((o) => o.z - z0 < 2 /* ir pusaukštis greta */).reduce((q, o) => q + (o.St ?? o.Sb), 0); /* be atvirų kiemų, visi greta stovintys korpusai */ for (const o of virs) turis -= Math.max(0, o.Sb - o.St) * o.h;
  // laikančių konstrukcijų viršus: aukštesnė salė, karūna ar stogo šlaitas virš paskutinio aukšto
  let virsus = H; for (const e of m.elementai || []) { if (e?.sluoksnis === 'aplinka' || !(laikantis(e) || e.meta?.stogas || e.rusis === 'stogas')) continue; const kd = Math.max(0, ...(e.kartoti || []).map((q) => q[2] || 0)), t = (e.pos?.[2] || 0) + kd, z = e.kelias?.length ? Math.max(...e.kelias.map((p) => p[2] || 0)) + kd : e.plokstuma?.length ? Math.max(...e.plokstuma.map((p) => p[2] || 0)) + kd : t + (e.storis ?? e.dydis?.[2] ?? 0); if (z > virsus) virsus = z; }
  if (!(m.elementai || []).some((e) => ['kolona', 'siena', 'sija'].includes(e.rusis))) for (const e of m.elementai || []) if (/stogin/.test(e.modelis || '') && e.pos && e.dydis) virsus = Math.max(virsus, e.pos[2] + e.dydis[2]); // atvira aikštelė su stoginėmis
  const aikstele = A.length === 1 && (m.elementai || []).length > 0 && !!zKat.parkingas && !(m.fasadai || []).length && !(m.elementai || []).some((e) => ['kolona', 'siena', 'sija', 'santvara', 'stogas'].includes(e.rusis)); // atvira aikštelė: nei fasadų, nei stogo, nei pastato pamatų
  return { tipas: m.tipas || '', aikstele, aukstai: A, pagalId, zonos, zKat, zonuPlotas, nepriskirta, bendras, pozeminis, virsZemes, turis, H, virsus, uzstatymas, fas, visasFas, neaprasytasFas: Math.max(0, visasFas - aprasytas), stogas: stogoPlotas, podKupolu, lietui: podKupolu ? uzstatymas : stogoPlotas, stogoPakopos: eksploatuojamas, sienosPozem, nVirs: lygiu(virs), nPoz: lygiu(A.filter((o) => o.nr < 0)), plokVirs: virs.length, /* aukštų skaičius – pagal lygius: keli bokštai greta nesumuojami */ sklypas: plotas(m.sklypas?.kontura || []), ribos: ribos(A.flatMap((o) => o.a.kontura || [])), gylis: Math.max(0, -Math.min(0, ...A.map((o) => o.z))), viduje, centras };
}
const lygiu = (S) => { let n = 0, z = -Infinity; for (const o of [...S].sort((a, b) => a.z - b.z)) if (o.z - z > 0.3) { n++; z = o.z; } return n; };

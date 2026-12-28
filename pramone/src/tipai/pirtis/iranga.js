// Pirties patalpų įranga: suolai, krosnys, dušai, baseinai, gultai. Pirtims – sava vietinė sistema: durys ties y=0, x – palei durų sieną.
import { apv, itrauk, plotas, ribos, telpa, viduje } from '../../vidus/geom.js';
import { Deliotojas, grupuok } from '../../vidus/deliotojas.js';
import { irenk, kiekis, STILIAI } from '../../vidus/irenk.js';
import { N } from './normos.js';
import { dusuSk, wcSk } from './planas.js';

// Rėmelis pirties patalpai: didžiausias stačiakampis su durimis ties y=0
export function remelis(z, tp = 0.12) {
  const e = tp / 2 + 0.04, d = z.durys[0].pos;
  if (z.apvalus) {                                                   // žiedo dalis: vidus – link centro
    const { c, Rh, zd, f, pus } = z.apvalus, ap = Rh, w = 2 * ap * Math.tan(Math.min(pus, 1)) - 2 * e - 0.1, dd = Math.min(zd * 1 - 2 * e, Math.sqrt(Math.max(1, ((Rh + zd) * 0.991) ** 2 - (w / 2) ** 2)) - Rh - 2 * e);
    const v = [Math.cos(f), Math.sin(f)], u = [v[1], -v[0]], o = [c[0] + v[0] * (Rh + e) - (u[0] * w) / 2, c[1] + v[1] * (Rh + e) - (u[1] * w) / 2];
    return kadras(o, u, v, w, dd, d);
  }
  const r = ribos(z.kontura), s = [[Math.abs(d[1] - r.y0), [r.x0, r.y0], [1, 0], r.w, r.d], [Math.abs(d[0] - r.x1), [r.x1, r.y0], [0, 1], r.d, r.w], [Math.abs(d[1] - r.y1), [r.x1, r.y1], [-1, 0], r.w, r.d], [Math.abs(d[0] - r.x0), [r.x0, r.y1], [0, -1], r.d, r.w]].sort((a, b) => a[0] - b[0])[0];
  const u = s[2], v = [-u[1], u[0]]; return kadras([s[1][0] + (u[0] + v[0]) * e, s[1][1] + (u[1] + v[1]) * e], u, v, s[3] - 2 * e, s[4] - 2 * e, d);
}
function kadras(o, u, v, w, d, durys) {
  const k = (Math.atan2(u[1], u[0]) * 180) / Math.PI, dx = (durys[0] - o[0]) * u[0] + (durys[1] - o[1]) * u[1];
  return { w, d, k, dx, tsk: (x, y) => [o[0] + u[0] * x + v[0] * y, o[1] + u[1] * x + v[1] * y] };
}
// Dalis pagal vietinį stačiakampį x0,y0,plotis,gylis. pk – daikto priekio kryptis (0 – link +y; suolams prie galinės sienos 180)
const dalis = (F, l, z, modelis, medz, x0, y0, w, d, h, kt = {}) => {
  const c = F.tsk(x0 + w / 2, y0 + d / 2), pk = kt.pk || 0, sk = Math.abs(pk % 180) === 90;
  l.push({ rusis: kt.rusis || 'suolas', modelis, medz, w: sk ? d : w, d: sk ? w : d, h, x: c[0], y: c[1], z: z + (kt.z || 0), k: F.k + pk, meta: kt.meta, sluoksnis: 'iranga' });
};
const MED = { drebule: 'p-drebule', termo: 'p-termo', kedras: 'p-kedras' };

/* suolai palei galinę sieną ir (jei telpa) palei šoną: pakopos [{h, d}] nuo sienos į vidų */
function suolai(F, l, z, medz, pak, { sonas, sienos = 'p-suolas', nuoSono = 0 } = {}) {
  let y = F.d, ilgis = 0; const gyl = pak.reduce((s, p) => s + p.d, 0);
  for (const p of pak) { dalis(F, l, z, sienos, medz, 0, y - p.d, F.w, p.d, p.h, { pk: 180, meta: { vaizdui: { atlosas: p === pak[0] } } }); ilgis += F.w; y -= p.d; }
  if (sonas !== undefined && F.d - gyl - nuoSono > 0.9) { let x = sonas ? F.w : 0; for (const p of pak) { const L = F.d - gyl - nuoSono; dalis(F, l, z, sienos, medz, sonas ? x - p.d : x, nuoSono, p.d, L, p.h, { pk: sonas ? 90 : -90, meta: { vaizdui: { atlosas: p === pak[0] } } }); ilgis += L; x += sonas ? -p.d : p.d; } }
  return ilgis;
}
const PIRTIES = {
  sauna(F, l, z, S) {
    const kub = F.w * F.d * 2.4, kW = Math.ceil(kub * N('krosniesGalia') + 2), g = Math.min(1.1, 0.42 + Math.cbrt(kW) * 0.14), kair = F.dx > F.w / 2, tr = F.d > 3.7 && F.w > 3;
    const pak = tr ? [{ h: 1.35, d: 0.6 }, { h: 0.9, d: 0.6 }, { h: 0.45, d: 0.4 }] : F.d > 2.2 ? [{ h: 0.9, d: 0.6 }, { h: 0.45, d: 0.4 }] : [{ h: 0.45, d: 0.55 }];
    const gl = pak.reduce((s, p) => s + p.d, 0), platu = F.w > gl + g + 1.3, telpa1 = platu || F.w > gl + 0.95;
    const L = suolai(F, l, z, MED[S.suolai] || 'p-drebule', pak, { sonas: telpa1 ? (kair ? 1 : 0) : undefined, nuoSono: platu ? 1.35 : Math.max(1.35, g + 1.1) });
    dalis(F, l, z, 'p-krosnis', 'v-antracitas', kair ? 0.12 : F.w - g - 0.12, 0.12, g, g, 0.95, { rusis: 'krosnis', meta: { kW, akmenys: Math.round(kW * 6), vaizdui: { tipas: 'elektrine' } } });
    if (F.d - gl > g + 0.52) dalis(F, l, z, 'p-kibiras', MED.termo, kair ? 0.1 : F.w - 0.4, g + 0.2, 0.3, 0.3, 0.32, { rusis: 'iranga' });
    return { vietos: Math.floor(L / N('suoloVieta')), kW, suoloIlgis: apv(L, 1) };
  },
  garine(F, l, z) {
    const s = 0.5, L = [F.w]; dalis(F, l, z, 'p-suolas-plytele', 'p-garines-mozaika', 0, F.d - s, F.w, s, 0.45, { pk: 180 });
    for (const q of [0, 1]) { const nuo = 1.15; if (F.w > 2.3 && F.d - s - nuo > 0.6 && !(F.w < 3 && q === (F.dx > F.w / 2 ? 1 : 0))) { L.push(F.d - s - nuo); dalis(F, l, z, 'p-suolas-plytele', 'p-garines-mozaika', q ? F.w - s : 0, nuo, s, F.d - s - nuo, 0.45, { pk: q ? 90 : -90 }); } }
    const kair = F.dx > F.w / 2; dalis(F, l, z, 'p-garo-kolona', 'p-garines-mozaika', kair ? 0.1 : F.w - 0.45, 0.1, 0.35, 0.35, 1.1, { rusis: 'krosnis', meta: { kW: Math.ceil(F.w * F.d * 2.3 * 0.7) } });
    const I = L.reduce((a, b) => a + b, 0); return { vietos: Math.floor(I / N('suoloVieta')), kW: Math.ceil(F.w * F.d * 2.3 * 0.7), suoloIlgis: apv(I, 1) };
  },
  rusiska(F, l, z, S) {
    const g = Math.min(1.5, F.w * 0.42, F.d * 0.38), kair = F.dx > F.w / 2, pak = F.d > 3.1 ? [{ h: 1.15, d: 1.0 }, { h: 0.55, d: 0.5 }] : [{ h: 0.95, d: 0.8 }, { h: 0.5, d: 0.35 }], gl = pak[0].d + pak[1].d; let L = suolai(F, l, z, MED[S.suolai] || 'p-drebule', pak);
    const sn = F.d - gl - Math.max(1.3, g + 0.5); if (sn > 1 && F.w > 2.1) { dalis(F, l, z, 'p-suolas', MED[S.suolai] || 'p-drebule', kair ? 0 : F.w - 0.5, F.d - gl - sn, 0.5, sn, 0.45, { pk: kair ? -90 : 90 }); L += sn; }
    dalis(F, l, z, 'p-krosnis-murine', 'p-plyta', kair ? 0.02 : F.w - g - 0.02, 0.02, g, g, 2.1, { rusis: 'krosnis', meta: { kW: Math.ceil(F.w * F.d * 2.4 * 0.9), akmenys: Math.round(g * g * 260), vaizdui: { tipas: 'murine' } } });
    if (F.d - gl > g + 0.4) dalis(F, l, z, 'p-kibiras', MED.termo, kair ? 0.05 : F.w - 0.35, g + 0.08, 0.3, 0.3, 0.32, { rusis: 'iranga' }); if (F.w > 3.4) dalis(F, l, z, 'p-vantos', MED.termo, kair ? g + 0.1 : F.w - g - 0.7, 0, 0.6, 0.06, 0.6, { rusis: 'iranga', z: 1.3 });
    return { vietos: Math.floor(L / 2 / 0.9) + 1, kW: Math.ceil(F.w * F.d * 2.4 * 0.9), suoloIlgis: apv(L, 1) };
  },
  hamamas(F, l, z) {
    const g = Math.min(3.2, Math.min(F.w, F.d - 0.5) - 2.1), s = 0.45; dalis(F, l, z, 'p-suolas-plytele', 'p-hamamo-marmuras', 0, F.d - s, F.w, s, 0.45, { pk: 180 });
    if (g > 0.9) dalis(F, l, z, 'p-gobektasi', 'p-hamamo-marmuras', (F.w - g) / 2, 1.15 + (F.d - 1.15 - s - g) / 2, g, g, 0.45, { rusis: 'suolas' });
    let k = 0; for (const q of [0, 1]) for (let y = 1.6; y < F.d - s - 0.5; y += 1.5) { dalis(F, l, z, 'p-kurna', 'p-hamamo-marmuras', q ? F.w - 0.45 - (F.w > 3 ? 0.05 : 0) : F.w > 3 ? 0.05 : 0, y - 0.25, 0.45, 0.5, 0.75, { rusis: 'iranga', pk: q ? 90 : -90 }); if (F.w > 3 && y + 0.62 <= F.d - s) dalis(F, l, z, 'p-arka', 'p-hamamo-marmuras', q ? F.w - 0.05 : 0, y - 0.62, 0.05, 1.24, 2.6, { rusis: 'iranga', pk: q ? 90 : -90 }); k++; }
    return { vietos: Math.floor(F.w / N('suoloVieta')) + (g > 0.9 ? Math.floor((g * 3.1) / 0.75) : 0), kurnos: k, kW: Math.ceil(F.w * F.d * 0.4), suoloIlgis: apv(F.w, 1) };
  },
  infra(F, l, z, S) {
    const n = Math.max(1, Math.floor(F.w / 0.7)); dalis(F, l, z, 'p-suolas', MED[S.suolai] || 'p-kedras', 0, F.d - 0.6, F.w, 0.5, 0.45, { pk: 180 });
    for (let i = 0; i < n; i++) dalis(F, l, z, 'p-infra-skydas', 'p-infra', (F.w * (i + 0.5)) / n - 0.2, F.d - 0.07, 0.4, 0.06, 1.3, { rusis: 'krosnis', pk: 180, z: 0.5, meta: { kW: 0.5 } });
    const sn = F.d - 0.7 - 1.1, m = F.w > 1.55 && sn > 0.7 ? Math.floor(sn / 0.7) : 0, desn = F.dx < F.w / 2, il = m * 0.7;   // gilioje kabinoje – ir palei šoną toliau nuo durų
    if (m) { dalis(F, l, z, 'p-suolas', MED[S.suolai] || 'p-kedras', desn ? F.w - 0.5 : 0, F.d - 0.7 - il, 0.5, il, 0.45, { pk: desn ? 90 : -90 }); for (let i = 0; i < m; i++) dalis(F, l, z, 'p-infra-skydas', 'p-infra', desn ? F.w - 0.07 : 0.01, F.d - 0.7 - il + 0.7 * i + 0.15, 0.06, 0.4, 1.3, { rusis: 'krosnis', pk: desn ? 90 : -90, z: 0.5, meta: { kW: 0.5 } }); }
    return { vietos: n + m, kW: (n + m) * 0.5, suoloIlgis: apv(F.w + il, 1) };
  },
};

// Įrengia visas zonas. z – zona su durys, mikro; bas – baseinai; grąžina elementus, zonai prideda `iranga` duomenis
export function irenkPirti(zonos, bas, p, pr, kol = []) {
  const el = [], zst = p.stilius || 'sviesus', gr = Object.fromEntries(pr.grupes.map((g) => [g[0], g[2]]));
  for (const z0 of zonos) {
    const z = z0.vidus ? { ...z0, kontura: z0.vidus } : z0;
    const kl = bas.filter((b) => b.r === z.id).map((b) => ({ x: b.x, y: b.y, w: b.w + 0.5, d: b.d + 0.5, k: 0 })).concat(kol.filter((c) => (z.nr0 < 0 || c.aukstai.includes(z.nr0)) && viduje([c.x, c.y], itrauk(z.kontura, -0.15))).map((c) => ({ x: c.x, y: c.y, w: 0.34, d: 0.24, k: c.k }))), par = { z: z.z, durys: z.durys, kliutys: kl };
    const g = z.id.split('-')[1], ded = (e) => { el.push(...e); return e; };
    if (PIRTIES[z.paskirtis] && !z.durys.length) continue;   // be durų – klaidą parodys tikrink()
    if (PIRTIES[z.paskirtis]) { const F = remelis(z, z0.vidus ? -0.06 : 0.12), l = []; z0.iranga = z.iranga = PIRTIES[z.paskirtis](F, l, z.z, p); ded(grupuok(l, z)); continue; }
    if (z.id.startsWith('dus-')) {
      const L = new Deliotojas(z, { durys: z.durys, z: z.z, takas: 0.8 }), prs = zonos.find((q) => q.id === `pers-${g}`), reik = Math.max(dusuSk(gr[g]), prs ? Math.ceil(Math.round(plotas(prs.kontura) / 1.6) / 5) : 0);   // dušų užtenka ir persirengimo kambario plotui (1,6 m² vietai – prielaida)
      let v = 0;
      const D = { w: 0.95, d: 0.95, h: 2.15, priekis: 0.75, rusis: 'iranga', modelis: 'v-dusas', medz: 'v-stiklas' };
      v += L.prieSienos({ ...D, w: 1.5, d: 1.3, modelis: 'v-dusas-zn', priekis: 0.8 }, { n: reik > 3 || g === 's' ? 1 : 0 });
      v += L.prieSienos(D, { n: reik - v, tarpas: 0, krastai: 'ilgiausi' }); if (v < reik) v += L.prieSienos({ ...D, w: 0.9, d: 0.9, priekis: 0.7 }, { n: reik - v, tarpas: 0 });
      L.prieSienos({ w: 0.9, d: 0.2, h: 0.35, priekis: 0.5, rusis: 'iranga', modelis: 'p-kabliukai', medz: 'v-metalas', z: 0 }, { n: 1 }); ded(L.elementai()); z0.iranga = z.iranga = { dusai: v, reikia: reik }; continue;
    }
    if (z.id.startsWith('wcs-')) { const e = ded(irenk(z, zst, { ...par, rusis: 'wc', vnt: wcSk(gr[g]), zn: false, pisuarai: 0, takas: 0.7 })); z0.iranga = z.iranga = { wc: kiekis(e, 'v-wc-kabina') + kiekis(e, 'v-wc'), reikia: wcSk(gr[g]) }; continue; }
    if (z.id.startsWith('pers-')) { const e = ded(irenk(z, zst, { ...par, rusis: 'persirengimo', vnt: Math.ceil(gr[g] * 1.1) })); z0.iranga = z.iranga = { spinteles: kiekis(e, 'v-spintele') * 2, reikia: gr[g] }; continue; }
    if (z.id === 'wczn') { const e = ded(irenk(z, zst, { ...par, rusis: 'wc-zn', takas: 0.9 })); z0.iranga = z.iranga = { wcZn: kiekis(e, 'v-wc-zn') }; continue; }
    if (z.paskirtis === 'sale') {
      const L = new Deliotojas(z, { durys: z.durys, kliutys: kl, z: z.z, takas: 1.2 }), r = ribos(z.kontura);
      if (p.plaukimo !== 'nera') L.prieSienos({ w: 0.8, d: 0.9, h: 2.1, priekis: 0.5, rusis: 'iranga', modelis: 'p-gelbetojas', medz: 'v-balta' }, { n: 1, nuo: 'centras' });
      if (p.saltas) L.prieSienos({ w: 0.9, d: 0.8, h: 2.3, priekis: 0.6, rusis: 'iranga', modelis: 'p-kibiro-dusas', medz: 'p-termo' }, { n: 1 });
      L.prieSienos({ w: 0.6, d: 0.6, h: 1.0, priekis: 0.6, rusis: 'iranga', modelis: 'p-ledo-fontanas', medz: 'p-akmuo' }, { n: pr.pirtys.length > 2 ? 1 : 0 });
      const v = L.prieSienos({ w: 0.72, d: 2.0, h: 0.95, priekis: 0.5, modelis: 'v-gultas', medz: STILIAI[zst].medis }, { n: Math.min(40, Math.max(Math.ceil(p.lankytojai * 0.12) + 1, Math.floor((r.w * r.d) / 16))), tarpas: 0.4, krastai: 'ilgiausi' });
      L.kampuose({ w: 0.58, d: 0.58, h: 1.8, priekis: 0, modelis: 'v-augalas', medz: 'v-augalas' }, r.w * r.d > 120 ? 3 : 1); ded(L.elementai()); z0.iranga = z.iranga = { gultai: v }; continue;
    }
    if (z.paskirtis === 'terasa') {
      const L = new Deliotojas(z, { durys: z.durys.length ? z.durys : [{ pos: z.kontura[0], plotis: 1 }], kliutys: kl, z: z.z, takas: 1 }); z0.iranga = z.iranga = {};
      if (z.id === 'terasa' && p.kubilai) z.iranga.kubilai = L.salos({ w: 2.2, d: 2.2, h: 1.05, priekis: 0, rusis: 'baseinas', modelis: 'p-kubilas', medz: 'p-termo' }, { n: p.kubilai, zx: 1.2, zy: 1.2, krastas: 0.9 }) || L.prieSienos({ w: 2.2, d: 2.2, h: 1.05, priekis: 0.8, rusis: 'baseinas', modelis: 'p-kubilas', medz: 'p-termo' }, { n: p.kubilai, krastai: 'ilgiausi', tarpas: 0.8 });
      if (z.id === 'terasa' && p.kubilai) for (let i = z.iranga.kubilai; i < p.kubilai; i++) z.iranga.kubilai += L.prieSienos({ w: 2.2, d: 2.2, h: 1.05, priekis: 0.7, rusis: 'baseinas', modelis: 'p-kubilas', medz: 'p-termo' }, { n: 1, krastai: 'ilgiausi' });
      if (z.id !== 'takas') { z.iranga.gultai = L.prieSienos({ w: 0.72, d: 2, h: 0.95, priekis: 0.6, modelis: 'v-gultas', medz: STILIAI[zst].medis }, { n: Math.min(24, 2 + Math.ceil(p.lankytojai * 0.08)), tarpas: 0.6, krastai: 'ilgiausi' }); L.kampuose({ w: 0.58, d: 0.58, h: 1.8, priekis: 0, modelis: 'v-augalas', medz: 'v-augalas' }, 4); }
      ded(L.elementai()); continue;
    }
    if (z.paskirtis === 'laiptine') continue;
    if (z.paskirtis === 'galerija' || z.paskirtis === 'koridorius') { if (z.id === 'galerija') { const L = new Deliotojas(z, { durys: z.durys, z: z.z, takas: 1.4 }); L.prieSienos({ w: 1.2, d: 0.35, h: 0.45, priekis: 0.4, modelis: 'p-kojuvoneles', medz: 'p-mozaika', rusis: 'iranga' }, { n: 2, tarpas: 0.2, vienoje: true }); ded(L.elementai()); } continue; }
    const rus = { biuras: 'biuras', kavine: 'valgykla' }[z.paskirtis] || z.paskirtis;
    const e = ded(irenk(z, zst, { ...par, rusis: rus, ...(z.paskirtis === 'technine' ? { filtrai: Math.max(1, Math.ceil(pr.turis / 55)), siurbliai: Math.max(2, Math.ceil(pr.turis / 40)) } : {}) }));
    if (z.paskirtis === 'poilsis') z0.iranga = z.iranga = { gultai: kiekis(e, 'v-gultas') }; if (z.paskirtis === 'wc') z0.iranga = z.iranga = { wc: kiekis(e, 'v-wc-kabina') + kiekis(e, 'v-wc') };
    if (z.paskirtis === 'baras' || z.paskirtis === 'kavine') z0.iranga = z.iranga = { vietos: kiekis(e, 'v-kede') + kiekis(e, 'v-barokede') };
  }
  return el;
}
export { telpa };

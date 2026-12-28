// Plieno ir betono profilių matmenys (m). HEA/HEB/IPE – EN 10365 serijų lentelės (h, b, tw, tf, mm).
const HEA = { 100: [96, 100, 5, 8], 120: [114, 120, 5, 8], 140: [133, 140, 5.5, 8.5], 160: [152, 160, 6, 9], 180: [171, 180, 6, 9.5], 200: [190, 200, 6.5, 10], 220: [210, 220, 7, 11], 240: [230, 240, 7.5, 12], 260: [250, 260, 7.5, 12.5], 280: [270, 280, 8, 13], 300: [290, 300, 8.5, 14], 320: [310, 300, 9, 15.5], 340: [330, 300, 9.5, 16.5], 360: [350, 300, 10, 17.5], 400: [390, 300, 11, 19], 450: [440, 300, 11.5, 21], 500: [490, 300, 12, 23], 550: [540, 300, 12.5, 24], 600: [590, 300, 13, 25], 650: [640, 300, 13.5, 26], 700: [690, 300, 14.5, 27], 800: [790, 300, 15, 28], 900: [890, 300, 16, 30], 1000: [990, 300, 16.5, 31] };
const HEB = { 100: [100, 100, 6, 10], 120: [120, 120, 6.5, 11], 140: [140, 140, 7, 12], 160: [160, 160, 8, 13], 180: [180, 180, 8.5, 14], 200: [200, 200, 9, 15], 220: [220, 220, 9.5, 16], 240: [240, 240, 10, 17], 260: [260, 260, 10, 17.5], 280: [280, 280, 10.5, 18], 300: [300, 300, 11, 19], 320: [320, 300, 11.5, 20.5], 340: [340, 300, 12, 21.5], 360: [360, 300, 12.5, 22.5], 400: [400, 300, 13.5, 24], 450: [450, 300, 14, 26], 500: [500, 300, 14.5, 28], 550: [550, 300, 15, 29], 600: [600, 300, 15.5, 30], 650: [650, 300, 16, 31], 700: [700, 300, 17, 32], 800: [800, 300, 17.5, 33], 900: [900, 300, 18.5, 35], 1000: [1000, 300, 19, 36] };
const IPE = { 80: [80, 46, 3.8, 5.2], 100: [100, 55, 4.1, 5.7], 120: [120, 64, 4.4, 6.3], 140: [140, 73, 4.7, 6.9], 160: [160, 82, 5, 7.4], 180: [180, 91, 5.3, 8], 200: [200, 100, 5.6, 8.5], 220: [220, 110, 5.9, 9.2], 240: [240, 120, 6.2, 9.8], 270: [270, 135, 6.6, 10.2], 300: [300, 150, 7.1, 10.7], 330: [330, 160, 7.5, 11.5], 360: [360, 170, 8, 12.7], 400: [400, 180, 8.6, 13.5], 450: [450, 190, 9.4, 14.6], 500: [500, 200, 10.2, 16], 550: [550, 210, 11.1, 17.2], 600: [600, 220, 12, 19] };
const atm = new Map();

// → { forma:'I'|'dezute'|'vamzdis'|'staciakampis'|'apvalus'|'U'|'L', h, b, tw, tf, plotas } metrais; nežinomam – null
export function profilis(pav) {
  if (!pav) return null;
  if (atm.has(pav)) return atm.get(pav);
  const r = skaityk(String(pav).trim());
  atm.set(pav, r);
  return r;
}
function skaityk(s) {
  const mm = 0.001;
  let m = /^(HEA|HEB|HEM|IPE)\s*(\d+)/i.exec(s);
  if (m) {
    const t = { HEA, HEB, HEM: HEB, IPE }[m[1].toUpperCase()], nr = +m[2];
    let e = t[nr];
    if (!e) { const k = Object.keys(t).map(Number).reduce((a, b) => (Math.abs(b - nr) < Math.abs(a - nr) ? b : a)); e = t[k].map((v, i) => (i === 0 ? (v * nr) / k : v)); }
    const [h, b, tw, tf] = e.map((v) => v * mm);
    return { forma: 'I', h, b, tw, tf, plotas: 2 * b * tf + (h - 2 * tf) * tw };
  }
  m = /^(UPE|UPN|U|C)\s*(\d+)/i.exec(s);
  if (m) { const h = +m[2] * mm, b = h * 0.4, tw = 0.007, tf = 0.011; return { forma: 'U', h, b, tw, tf, plotas: 2 * b * tf + (h - 2 * tf) * tw }; }
  m = /^(SHS|RHS)\s*(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?(?:x(\d+(?:\.\d+)?))?$/i.exec(s);
  if (m) {
    const a = +m[2]; let b, t;
    if (m[4]) { b = +m[3]; t = +m[4]; } else if (m[1].toUpperCase() === 'SHS') { b = a; t = +(m[3] || a / 20); } else { b = +(m[3] || a); t = a / 25; }
    const h = a * mm, w = b * mm, tt = Math.min(t * mm, h / 2, w / 2);
    return { forma: 'dezute', h, b: w, tw: tt, tf: tt, plotas: h * w - (h - 2 * tt) * (w - 2 * tt) };
  }
  m = /^CHS\s*(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/i.exec(s);
  if (m) { const d = +m[1] * mm, t = Math.min(+(m[2] || 8) * mm, d / 2); return { forma: 'vamzdis', h: d, b: d, tw: t, tf: t, plotas: (Math.PI / 4) * (d * d - (d - 2 * t) ** 2) }; }
  m = /^(?:D|Ø|R)\s*(\d+(?:\.\d+)?)$/i.exec(s);
  if (m) { const d = +m[1] * mm; return { forma: 'apvalus', h: d, b: d, tw: d, tf: d, plotas: (Math.PI / 4) * d * d }; }
  m = /^L\s*(\d+)(?:x(\d+))?(?:x(\d+))?/i.exec(s);
  if (m) { const h = +m[1] * mm, b = (m[3] ? +m[2] : +m[1]) * mm, t = +(m[3] || m[2] || 10) * mm; return { forma: 'L', h, b, tw: t, tf: t, plotas: (h + b - t) * t }; }
  m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i.exec(s);
  if (m) { const b = +m[1] * mm, h = +m[2] * mm; return { forma: 'staciakampis', h, b, tw: b, tf: h, plotas: b * h }; }
  return null;
}

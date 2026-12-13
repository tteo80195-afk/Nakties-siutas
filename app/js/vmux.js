/* Vaizdo konteineriai video apžiūrai: WebM (Matroska, VP9/VP8) ir MP4 (ISO BMFF, H.264).
   Įėjimas – WebCodecs EncodedVideoChunk duomenys: [{ts (ms), key, d: Uint8Array}].
   N.WebM.build(frames, {w, h, fps, codecId: 'V_VP9'|'V_VP8', durMs}) → Blob
   N.MP4.build(frames, {w, h, fps, avcC: Uint8Array (decoderConfig.description)}) → Blob
   MP4 rašomas „faststart“ būdu (moov prieš mdat), todėl pradeda groti dar nesiuntus viso failo. */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const cat = (arrs) => {
    let n = 0;
    for (const a of arrs) n += a.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const a of arrs) { o.set(a, k); k += a.length; }
    return o;
  };
  const str = (s) => new TextEncoder().encode(s);

  /* ---------- WebM ---------- */
  const idB = (id) => { const b = []; while (id > 0) { b.unshift(id & 255); id = Math.floor(id / 256); } return new Uint8Array(b); };
  const vint = (n) => {
    let L = 1;
    while (L < 8 && n >= 2 ** (7 * L) - 1) L++;
    const b = new Uint8Array(L);
    let v = n;
    for (let i = L - 1; i >= 0; i--) { b[i] = v % 256; v = Math.floor(v / 256); }
    b[0] |= 1 << (8 - L);
    return b;
  };
  const uint = (n, fixed) => {
    const b = [];
    let v = Math.round(n);
    do { b.unshift(v % 256); v = Math.floor(v / 256); } while (v > 0);
    while (fixed && b.length < fixed) b.unshift(0);
    return new Uint8Array(b);
  };
  const f64 = (x) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, x); return b; };
  const el = (id, body) => { const d = Array.isArray(body) ? cat(body) : body; return cat([idB(id), vint(d.length), d]); };

  function webm(frames, o) {
    const ebml = el(0x1a45dfa3, [el(0x4286, uint(1)), el(0x42f7, uint(1)), el(0x42f2, uint(4)), el(0x42f3, uint(8)), el(0x4282, str('webm')), el(0x4287, uint(4)), el(0x4285, uint(2))]);
    const info = el(0x1549a966, [el(0x2ad7b1, uint(1e6)), el(0x4d80, str('Namo konfiguratorius')), el(0x5741, str('Namo konfiguratorius')), el(0x4489, f64(o.durMs))]);
    const tracks = el(0x1654ae6b, el(0xae, [el(0xd7, uint(1)), el(0x73c5, uint(1)), el(0x9c, uint(0)), el(0x83, uint(1)), el(0x86, str(o.codecId)),
      el(0x23e383, uint(Math.round(1e9 / o.fps))), el(0xe0, [el(0xb0, uint(o.w)), el(0xba, uint(o.h))])]));
    const groups = [];
    for (const f of frames) {
      if (!groups.length || f.key || f.ts - groups[groups.length - 1].ts > 30000) groups.push({ ts: f.ts, fr: [] });
      groups[groups.length - 1].fr.push(f);
    }
    const clusters = groups.map((g) => el(0x1f43b675, [el(0xe7, uint(g.ts)), ...g.fr.map((f) => {
      const rel = Math.round(f.ts - g.ts);
      const h = new Uint8Array(4);
      h[0] = 0x81; h[1] = (rel >> 8) & 255; h[2] = rel & 255; h[3] = f.key ? 0x80 : 0;
      return el(0xa3, cat([h, f.d]));
    })]));
    // Cues su fiksuoto ilgio pozicijomis, dedami prieš klasterius
    const cuesFor = (pos) => el(0x1c53bb6b, groups.map((g, i) => el(0xbb, [el(0xb3, uint(g.ts, 4)), el(0xb7, [el(0xf7, uint(1)), el(0xf1, uint(pos[i], 8))])])));
    const head = info.length + tracks.length;
    const cuesLen = cuesFor(groups.map(() => 0)).length;
    const pos = [];
    let at = head + cuesLen;
    for (const c of clusters) { pos.push(at); at += c.length; }
    const cues = cuesFor(pos);
    const segLen = head + cues.length + clusters.reduce((s, c) => s + c.length, 0);
    return new Blob([ebml, cat([idB(0x18538067), vint(segLen)]), info, tracks, cues, ...clusters], { type: 'video/webm' });
  }
  N.WebM = { build: webm };

  /* ---------- MP4 ---------- */
  const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n >>> 0); return b; };
  const u16 = (n) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n & 0xffff); return b; };
  const zeros = (n) => new Uint8Array(n);
  const box = (type, ...parts) => { const body = cat(parts.flat()); return cat([u32(8 + body.length), str(type), body]); };
  const full = (type, ver, flags, ...parts) => box(type, new Uint8Array([ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]), ...parts);
  const MATRIX = cat([u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000)]);

  function mp4(frames, o) {
    if (!o.avcC || !o.avcC.length) throw new Error('avcC');
    const TS = 90000, delta = Math.round(TS / o.fps), n = frames.length;
    const durTS = n * delta, durMs = Math.round((n * 1000) / o.fps);
    const sizes = frames.map((f) => f.d.length);
    const keys = [];
    frames.forEach((f, i) => { if (f.key) keys.push(i + 1); });
    const ftyp = box('ftyp', str('isom'), u32(0x200), str('isom'), str('iso2'), str('avc1'), str('mp41'));
    const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(o.w), u16(o.h), u32(0x00480000), u32(0x00480000), zeros(4), u16(1),
      cat([new Uint8Array([20]), str('Namo konfiguratorius'), zeros(11)]), u16(0x0018), u16(0xffff), box('avcC', o.avcC));
    const stblFor = (mdatOff) => box('stbl',
      full('stsd', 0, 0, u32(1), avc1),
      full('stts', 0, 0, u32(1), u32(n), u32(delta)),
      keys.length && keys.length < n ? full('stss', 0, 0, u32(keys.length), keys.map(u32)) : new Uint8Array(0),
      full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
      full('stsz', 0, 0, u32(0), u32(n), sizes.map(u32)),
      full('stco', 0, 0, u32(1), u32(mdatOff)));
    const moovFor = (mdatOff) => box('moov',
      full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durMs), u32(0x00010000), u16(0x0100), zeros(10), MATRIX, zeros(24), u32(2)),
      box('trak',
        full('tkhd', 0, 3, u32(0), u32(0), u32(1), zeros(4), u32(durMs), zeros(8), u16(0), u16(0), u16(0), zeros(2), MATRIX, u32(o.w * 65536), u32(o.h * 65536)),
        box('mdia',
          full('mdhd', 0, 0, u32(0), u32(0), u32(TS), u32(durTS), u16(0x55c4), u16(0)),
          full('hdlr', 0, 0, u32(0), str('vide'), zeros(12), str('VideoHandler'), zeros(1)),
          box('minf',
            full('vmhd', 0, 1, zeros(8)),
            box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
            stblFor(mdatOff)))));
    const moovLen = moovFor(0).length;
    const dataLen = sizes.reduce((a, b) => a + b, 0);
    const big = 8 + dataLen > 0xffffffff;
    const mdatHead = big ? cat([u32(1), str('mdat'), u32(Math.floor((16 + dataLen) / 2 ** 32)), u32((16 + dataLen) >>> 0)]) : cat([u32(8 + dataLen), str('mdat')]);
    const off = ftyp.length + moovLen + mdatHead.length;
    return new Blob([ftyp, moovFor(off), mdatHead, ...frames.map((f) => f.d)], { type: 'video/mp4' });
  }
  N.MP4 = { build: mp4 };
})();

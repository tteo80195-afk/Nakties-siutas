/* Vaizdo konteineriai video apžiūrai: WebM (Matroska, VP9/VP8) ir MP4 (ISO BMFF, H.264).
   Įėjimas – WebCodecs EncodedVideoChunk duomenys: [{ts (ms), key, d: Uint8Array}].
   N.WebM.build(frames, {w, h, fps, codecId: 'V_VP9'|'V_VP8', durMs}) → Blob
   N.MP4.build(frames, {w, h, fps, avcC: Uint8Array (decoderConfig.description)}) → Blob
   Neprivalomas garsas: o.audio = {kind: 'opus'|'aac', sr, ch, preskip, desc (OpusHead arba AudioSpecificConfig), durMs,
   frames: [{ts (ms), dur (mėginiais), d}]} – WebM tik Opus, MP4 Opus (dOps) arba AAC (esds).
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
    const A = o.audio && o.audio.frames && o.audio.frames.length ? o.audio : null;
    const durMs = Math.max(o.durMs || 0, A ? A.durMs || 0 : 0);
    const ebml = el(0x1a45dfa3, [el(0x4286, uint(1)), el(0x42f7, uint(1)), el(0x42f2, uint(4)), el(0x42f3, uint(8)), el(0x4282, str('webm')), el(0x4287, uint(4)), el(0x4285, uint(2))]);
    const info = el(0x1549a966, [el(0x2ad7b1, uint(1e6)), el(0x4d80, str('Namo konfiguratorius')), el(0x5741, str('Namo konfiguratorius')), el(0x4489, f64(durMs))]);
    const vTrack = el(0xae, [el(0xd7, uint(1)), el(0x73c5, uint(1)), el(0x9c, uint(0)), el(0x83, uint(1)), el(0x86, str(o.codecId)),
      el(0x23e383, uint(Math.round(1e9 / o.fps))), el(0xe0, [el(0xb0, uint(o.w)), el(0xba, uint(o.h))])]);
    // garsas: Opus (CodecPrivate = OpusHead, CodecDelay = pre-skip, SeekPreRoll 80 ms)
    const aTrack = A ? el(0xae, [el(0xd7, uint(2)), el(0x73c5, uint(2)), el(0x9c, uint(0)), el(0x83, uint(2)), el(0x86, str('A_OPUS')), el(0x63a2, A.desc),
      el(0x56aa, uint(Math.round(((A.preskip || 0) / 48000) * 1e9))), el(0x56bb, uint(80e6)), el(0xe1, [el(0xb5, f64(A.sr)), el(0x9f, uint(A.ch))])]) : new Uint8Array(0);
    const tracks = el(0x1654ae6b, [vTrack, aTrack]);
    const ev = frames.map((f) => ({ ts: f.ts, key: f.key, d: f.d, tr: 1 }));
    if (A) for (const f of A.frames) ev.push({ ts: f.ts, key: true, d: f.d, tr: 2 });
    ev.sort((a, b) => a.ts - b.ts || a.tr - b.tr);
    const groups = [];
    for (const f of ev) {
      const last = groups[groups.length - 1];
      if (!last || (f.tr === 1 && f.key) || f.ts - last.ts > 30000) groups.push({ ts: Math.round(f.ts), cue: f.tr === 1 && f.key, fr: [] });
      groups[groups.length - 1].fr.push(f);
    }
    const clusters = groups.map((g) => el(0x1f43b675, [el(0xe7, uint(g.ts)), ...g.fr.map((f) => {
      const rel = Math.max(0, Math.round(f.ts - g.ts));
      const h = new Uint8Array(4);
      h[0] = 0x80 | f.tr; h[1] = (rel >> 8) & 255; h[2] = rel & 255; h[3] = f.key ? 0x80 : 0;
      return el(0xa3, cat([h, f.d]));
    })]));
    // Cues su fiksuoto ilgio pozicijomis (tik vaizdo raktiniai kadrai), dedami prieš klasterius
    const cueIdx = groups.map((g, i) => (g.cue ? i : -1)).filter((i) => i >= 0);
    const cuesFor = (pos) => el(0x1c53bb6b, cueIdx.map((i) => el(0xbb, [el(0xb3, uint(groups[i].ts, 4)), el(0xb7, [el(0xf7, uint(1)), el(0xf1, uint(pos[i], 8))])])));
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

  const s16 = (n) => u16(n < 0 ? 0x10000 + n : n);
  // MPEG-4 deskriptorius (ilgis 4 baitais, kaip rašo dauguma rašytuvų)
  const desc = (tag, ...parts) => { const b = cat(parts.flat()); const L = b.length; return cat([new Uint8Array([tag, 0x80 | ((L >> 21) & 127), 0x80 | ((L >> 14) & 127), 0x80 | ((L >> 7) & 127), L & 127]), b]); };
  const sttsRuns = (durs) => { const r = []; for (const d of durs) { const l = r[r.length - 1]; if (l && l[1] === d) l[0]++; else r.push([1, d]); } return r; };

  function trak(t, mdatOff) {
    const n = t.sizes.length;
    const runs = sttsRuns(t.durs);
    const durTS = t.durs.reduce((a, b) => a + b, 0);
    const stbl = box('stbl',
      full('stsd', 0, 0, u32(1), t.entry),
      full('stts', 0, 0, u32(runs.length), runs.map(([c, d]) => cat([u32(c), u32(d)]))),
      t.keys && t.keys.length && t.keys.length < n ? full('stss', 0, 0, u32(t.keys.length), t.keys.map(u32)) : new Uint8Array(0),
      full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
      full('stsz', 0, 0, u32(0), u32(n), t.sizes.map(u32)),
      full('stco', 0, 0, u32(1), u32(mdatOff)));
    const vid = t.type === 'vide';
    return box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(t.id), zeros(4), u32(t.durMs), zeros(8), u16(0), u16(vid ? 0 : 1), u16(vid ? 0 : 0x0100), zeros(2), MATRIX, u32((t.w || 0) * 65536), u32((t.h || 0) * 65536)),
      box('mdia',
        full('mdhd', 0, 0, u32(0), u32(0), u32(t.ts), u32(durTS), u16(0x55c4), u16(0)),
        full('hdlr', 0, 0, u32(0), str(t.type), zeros(12), str(vid ? 'VideoHandler' : 'SoundHandler'), zeros(1)),
        box('minf',
          vid ? full('vmhd', 0, 1, zeros(8)) : full('smhd', 0, 0, u16(0), u16(0)),
          box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          stbl)));
  }

  function mp4(frames, o) {
    if (!o.avcC || !o.avcC.length) throw new Error('avcC');
    const TS = 90000, delta = Math.round(TS / o.fps), n = frames.length;
    const keys = [];
    frames.forEach((f, i) => { if (f.key) keys.push(i + 1); });
    const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(o.w), u16(o.h), u32(0x00480000), u32(0x00480000), zeros(4), u16(1),
      cat([new Uint8Array([20]), str('Namo konfiguratorius'), zeros(11)]), u16(0x0018), u16(0xffff), box('avcC', o.avcC));
    const tv = { id: 1, type: 'vide', ts: TS, w: o.w, h: o.h, entry: avc1, sizes: frames.map((f) => f.d.length), durs: frames.map(() => delta), keys, durMs: Math.round((n * 1000) / o.fps), data: frames.map((f) => f.d) };
    const tr = [tv];
    const A = o.audio && o.audio.frames && o.audio.frames.length ? o.audio : null;
    let brands = [str('isom'), str('iso2'), str('avc1'), str('mp41')];
    if (A) {
      const sr = A.sr, ch = A.ch;
      let child;
      if (A.kind === 'aac') {
        const asc = A.desc && A.desc.length ? A.desc : new Uint8Array([0x11, 0x90]);
        const avg = Math.round(A.frames.reduce((s, f) => s + f.d.length, 0) * 8 / Math.max(0.001, A.durMs / 1000));
        child = full('esds', 0, 0, desc(3, u16(2), new Uint8Array([0]),
          desc(4, new Uint8Array([0x40, 0x15, 0, 0x18, 0]), u32(Math.max(avg, 1) * 2), u32(avg), desc(5, asc)),
          desc(6, new Uint8Array([2]))));
      } else {
        // dOps (ISO/IEC 14496-12 Opus): skaičiai big-endian
        child = box('dOps', new Uint8Array([0, ch]), u16(A.preskip || 312), u32(sr), s16(0), new Uint8Array([0]));
        brands.push(str('Opus'));
      }
      const entry = box(A.kind === 'aac' ? 'mp4a' : 'Opus', zeros(6), u16(1), zeros(8), u16(ch), u16(16), u16(0), u16(0), u32(sr * 65536), child);
      const durs = A.frames.map((f) => f.dur);
      tr.push({ id: 2, type: 'soun', ts: sr, entry, sizes: A.frames.map((f) => f.d.length), durs, durMs: Math.round((durs.reduce((a, b) => a + b, 0) * 1000) / sr), data: A.frames.map((f) => f.d) });
    }
    const ftyp = box('ftyp', str('isom'), u32(0x200), ...brands);
    const durMs = Math.max(...tr.map((t) => t.durMs));
    const moovFor = (offs) => box('moov',
      full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durMs), u32(0x00010000), u16(0x0100), zeros(10), MATRIX, zeros(24), u32(tr.length + 1)),
      ...tr.map((t, i) => trak(t, offs[i])));
    const moovLen = moovFor(tr.map(() => 0)).length;
    const lens = tr.map((t) => t.sizes.reduce((a, b) => a + b, 0));
    const dataLen = lens.reduce((a, b) => a + b, 0);
    const big = 8 + dataLen > 0xffffffff;
    const mdatHead = big ? cat([u32(1), str('mdat'), u32(Math.floor((16 + dataLen) / 2 ** 32)), u32((16 + dataLen) >>> 0)]) : cat([u32(8 + dataLen), str('mdat')]);
    const offs = [];
    let at = ftyp.length + moovLen + mdatHead.length;
    for (const L of lens) { offs.push(at); at += L; }
    return new Blob([ftyp, moovFor(offs), mdatHead, ...tr.flatMap((t) => t.data)], { type: 'video/mp4' });
  }
  N.MP4 = { build: mp4 };
})();

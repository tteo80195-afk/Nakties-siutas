// MP4 rašytuvo (app/js/vmux.js) patikra be naršyklės: ffmpeg/libx264 H.264 srautas (Annex B) → AVCC + avcC → N.MP4.build → ffprobe.
// Naudojimas: node tests/mp4-mux.js in.h264 out.mp4 [fps] [garsas.aac (ADTS) | garsas.ogg (Opus)]
const fs = require('fs');
global.window = {}; global.Blob = require('buffer').Blob; global.TextEncoder = require('util').TextEncoder;
require('../app/js/vmux.js');
const N = window.N;
const [inF, outF, fpsA, audF] = process.argv.slice(2);
const fps = +(fpsA || 30);
const b = fs.readFileSync(inF);
// NAL vienetai
const nals = [];
let i = 0, start = -1;
while (i < b.length - 3) {
  const sc3 = b[i] === 0 && b[i + 1] === 0 && b[i + 2] === 1, sc4 = b[i] === 0 && b[i + 1] === 0 && b[i + 2] === 0 && b[i + 3] === 1;
  if (sc3 || sc4) { if (start >= 0) nals.push(b.subarray(start, i)); i += sc4 ? 4 : 3; start = i; } else i++;
}
if (start >= 0) nals.push(b.subarray(start));
let sps = null, pps = null;
const aus = [];
let cur = null;
for (const n of nals) {
  const t = n[0] & 31;
  if (t === 9) { cur = { nal: [], key: false }; aus.push(cur); continue; }
  if (t === 7) { sps = sps || n; continue; }
  if (t === 8) { pps = pps || n; continue; }
  if (t === 6) continue; // SEI
  if (!cur) { cur = { nal: [], key: false }; aus.push(cur); }
  if (t === 5) cur.key = true;
  cur.nal.push(n);
}
const avcC = Buffer.concat([Buffer.from([1, sps[1], sps[2], sps[3], 0xff, 0xe1, sps.length >> 8, sps.length & 255]), sps, Buffer.from([1, pps.length >> 8, pps.length & 255]), pps]);
const frames = aus.filter((a) => a.nal.length).map((a, k) => ({
  ts: (k * 1000) / fps, key: a.key,
  d: new Uint8Array(Buffer.concat(a.nal.flatMap((n) => [Buffer.from([n.length >>> 24, (n.length >> 16) & 255, (n.length >> 8) & 255, n.length & 255]), n]))),
}));
const sp = sps; const w = 1920, h = 1080; // testui – žinomas dydis
// garsas: ADTS AAC → neapdoroti kadrai + AudioSpecificConfig; Ogg Opus → paketai + OpusHead
function readAudio(f) {
  const a = fs.readFileSync(f);
  const out = { frames: [] };
  if (/\.aac$/.test(f)) {
    let k = 0;
    while (k + 7 < a.length && a[k] === 0xff && (a[k + 1] & 0xf0) === 0xf0) {
      const prot = !(a[k + 1] & 1), prof = (a[k + 2] >> 6) + 1, sfi = (a[k + 2] >> 2) & 15, ch = ((a[k + 2] & 1) << 2) | (a[k + 3] >> 6);
      const len = ((a[k + 3] & 3) << 11) | (a[k + 4] << 3) | (a[k + 5] >> 5);
      const hl = prot ? 9 : 7;
      if (!out.desc) { out.kind = 'aac'; out.sr = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000][sfi]; out.ch = ch; out.desc = new Uint8Array([(prof << 3) | (sfi >> 1), ((sfi & 1) << 7) | (ch << 3)]); }
      out.frames.push({ ts: 0, dur: 1024, d: new Uint8Array(a.subarray(k + hl, k + len)) });
      k += len;
    }
  } else {
    const pk = [];
    let k = 0, curP = [];
    while (k + 27 <= a.length && a.toString('latin1', k, k + 4) === 'OggS') {
      const ns = a[k + 26], segs = a.subarray(k + 27, k + 27 + ns);
      let off = k + 27 + ns;
      for (const L of segs) { curP.push(a.subarray(off, off + L)); off += L; if (L < 255) { pk.push(Buffer.concat(curP)); curP = []; } }
      k = off;
    }
    out.kind = 'opus'; out.desc = new Uint8Array(pk[0]); out.ch = pk[0][9]; out.preskip = pk[0].readUInt16LE(10); out.sr = 48000;
    const fms = (toc) => { const c = toc >> 3; return c < 12 ? [10, 20, 40, 60][c % 4] : c < 16 ? [10, 20][c % 2] : [2.5, 5, 10, 20][c % 4]; };
    for (const p of pk.slice(2)) { const c = p[0] & 3, n = c === 0 ? 1 : c < 3 ? 2 : p[1] & 63; out.frames.push({ ts: 0, dur: Math.round(fms(p[0]) * n * 48), d: new Uint8Array(p) }); }
  }
  let t = 0;
  for (const fr of out.frames) { fr.ts = (t * 1000) / out.sr; t += fr.dur; }
  out.durMs = (t * 1000) / out.sr;
  return out;
}
(async () => {
  const audio = audF ? readAudio(audF) : null;
  const blob = N.MP4.build(frames, { w, h, fps, avcC: new Uint8Array(avcC), audio });
  fs.writeFileSync(outF, Buffer.from(await blob.arrayBuffer()));
  console.log(JSON.stringify({ frames: frames.length, keys: frames.filter((f) => f.key).length, bytes: blob.size, audio: audio ? { kind: audio.kind, frames: audio.frames.length, sr: audio.sr, ch: audio.ch, ms: Math.round(audio.durMs) } : null }));
})();

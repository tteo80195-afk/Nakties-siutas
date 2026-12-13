// MP4 rašytuvo (app/js/vmux.js) patikra be naršyklės: ffmpeg/libx264 H.264 srautas (Annex B) → AVCC + avcC → N.MP4.build → ffprobe.
// Naudojimas: node tests/mp4-mux.js in.h264 out.mp4 [fps]
const fs = require('fs');
global.window = {}; global.Blob = require('buffer').Blob; global.TextEncoder = require('util').TextEncoder;
require('../app/js/vmux.js');
const N = window.N;
const [inF, outF, fpsA] = process.argv.slice(2);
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
(async () => {
  const blob = N.MP4.build(frames, { w, h, fps, avcC: new Uint8Array(avcC) });
  fs.writeFileSync(outF, Buffer.from(await blob.arrayBuffer()));
  console.log(JSON.stringify({ frames: frames.length, keys: frames.filter((f) => f.key).length, bytes: blob.size }));
})();

const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = '/home/user/namas/app';
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message + '\n' + e.stack));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(3000);
  const OUT = process.env.OUT || '.';
  const CASES = (process.env.CASES || 'tour:1280x720:30:0,orbit:3840x2160:30:5,sun:1920x1080:60:6,keys:1280x720:30:0,rt:1280x720:30:6').split(',');
  const res = [];
  for (const c of CASES) {
    const [kind, q, fps, sec] = c.split(':');
    const [w, h] = q.split('x').map(Number);
    const r = await pg.evaluate(async ({ kind, w, h, fps, sec, tpl, MUSIC, FMT, QUALITY }) => {
      if (!N.App.p || N.App.p._tplTest !== tpl) { N.App.newFromTemplate(tpl); N.App.p._tplTest = tpl; await new Promise((r) => setTimeout(r, 2500)); }
      const v = N.App.v3;
      if (kind === 'keys') {
        // 4 kadrai: iš lauko, prie durų, viduje
        v.mode = 'orbit'; v.orbit.theta = 0.3; v._applyOrbit(); const k1 = v.captureKey();
        v.orbit.theta = 1.4; v.orbit.radius *= 0.7; v._applyOrbit(); const k2 = v.captureKey();
        v.orbit.theta = 2.6; v.orbit.phi = 0.8; v._applyOrbit(); const k3 = v.captureKey();
        v.orbit.theta = 3.4; v.orbit.radius *= 0.6; v._applyOrbit(); const k4 = v.captureKey();
        N.App.p.camKeys = [k1, k2, k3, k4];
      }
      const t0 = performance.now();
      let prog = 0;
      const blob = await v.recordVideo({ kind: kind === 'rt' ? 'orbit' : kind, w, h, fps: +fps, seconds: +sec || undefined, realtime: kind === 'rt', music: MUSIC, format: FMT, quality: QUALITY, onProgress: (f) => { prog = f; } });
      const ms = performance.now() - t0;
      const u8 = new Uint8Array(await blob.arrayBuffer());
      let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
      return { ms, prog, b64: btoa(s), stats: kind === 'rt' ? null : v.lastVideoStats && Object.assign({}, v.lastVideoStats), type: blob.type };
    }, { kind, w, h, fps, sec, tpl: process.env.TPL || 'vila-220', MUSIC: process.env.MUSIC || 'none', FMT: process.env.FMT || 'mp4', QUALITY: process.env.QUALITY || 'high' });
    const f = `${OUT}/video-${kind}-${q}-${fps}${process.env.MUSIC && process.env.MUSIC !== 'none' ? '-' + process.env.MUSIC : ''}${process.env.QUALITY ? '-' + process.env.QUALITY : ''}.${r.type === 'video/mp4' ? 'mp4' : 'webm'}`;
    fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
    res.push({ kind, q, fps, ms: Math.round(r.ms), prog: r.prog, file: f, stats: r.stats && { frames: r.stats.frames, seconds: +r.stats.seconds.toFixed(2), codec: r.stats.codec, bytes: r.stats.bytes, shots: r.stats.shots, audio: r.stats.audio, samples: r.stats.samples } });
    console.log(JSON.stringify(res[res.length - 1]));
  }
  console.log('ERR', errs.filter((e) => !/GPU stall|WebGL|swiftshader|Automatic fallback/i.test(e)).join('\n') || '-');
  await b.close(); srv.close();
})();

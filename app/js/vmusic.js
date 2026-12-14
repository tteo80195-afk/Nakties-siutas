/* Foninė muzika video apžiūrai – sugeneruojama naršyklėje (OfflineAudioContext), be failų ir licencijų.
   N.VideoMusic.render(seconds, {mood: 'calm'|'bright', sampleRate}) → Promise<AudioBuffer>
   N.VideoMusic.encode(buffer, {want: 'mp4'|'webm'}) → Promise<{kind, sr, ch, preskip, desc, durMs, frames}> | null
   Muzika baigiasi kartu su vaizdu: įėjimas 1,5 s, išėjimas paskutines 3 s, paskutinis akordas skamba iki galo. */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // akordai: [bosas, [pagalvės natos]] – MIDI numeriai
  const MOODS = {
    calm: {
      bpm: 72, arp: 2, // aštuntinės
      prog: [
        [50, [57, 61, 64, 66]], // Dmaj9
        [47, [57, 62, 66, 59]], // Bm7
        [43, [59, 62, 66, 69]], // Gmaj7
        [45, [57, 62, 64, 61]], // A6sus
      ],
      pad: 0.016, cutoff: 1100, bell: 0.05, bass: 0.085, wet: 0.38,
    },
    bright: {
      bpm: 96, arp: 4, // šešioliktinės
      prog: [
        [48, [55, 60, 64, 67]], // C
        [43, [55, 59, 62, 67]], // G
        [45, [57, 60, 64, 69]], // Am
        [41, [57, 60, 65, 69]], // F
      ],
      pad: 0.013, cutoff: 1600, bell: 0.04, bass: 0.09, wet: 0.3,
    },
  };

  function impulse(ctx, sec) {
    const n = Math.round(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = rnd() * Math.pow(1 - i / n, 2.6);
    }
    return b;
  }

  async function render(seconds, o = {}) {
    const sr = o.sampleRate || 48000;
    const M = MOODS[o.mood] || MOODS.calm;
    const total = Math.max(1, seconds);
    const ctx = new OfflineAudioContext(2, Math.ceil(total * sr), sr);
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, 0);
    master.gain.linearRampToValueAtTime(1, Math.min(1.5, total * 0.2));
    const fadeAt = Math.max(total * 0.5, total - 3);
    master.gain.setValueAtTime(1, fadeAt);
    master.gain.linearRampToValueAtTime(0.0001, total);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.3;
    master.connect(comp).connect(ctx.destination);
    const dry = ctx.createGain(); dry.gain.value = 1 - M.wet * 0.5; dry.connect(master);
    const rev = ctx.createConvolver(); rev.buffer = impulse(ctx, 2.8);
    const wet = ctx.createGain(); wet.gain.value = M.wet; rev.connect(wet).connect(master);
    const bus = ctx.createGain(); bus.connect(dry); bus.connect(rev);
    // aido linija varpeliams
    const dl = ctx.createDelay(2); dl.delayTime.value = (60 / M.bpm) * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const dlo = ctx.createGain(); dlo.gain.value = 0.35;
    dl.connect(fb).connect(dl); dl.connect(dlo).connect(bus);

    const beat = 60 / M.bpm, bar = beat * 4;
    const bars = Math.ceil(total / bar);
    for (let b = 0; b < bars; b++) {
      const t0 = b * bar;
      const last = b === bars - 1;
      const [root, notes] = last ? M.prog[0] : M.prog[b % M.prog.length];
      const t1 = last ? total + 0.1 : t0 + bar;
      // pagalvė: du šiek tiek išderinti pjūklai per žemų dažnių filtrą
      for (const m of notes) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(M.pad, t0 + Math.min(1.0, bar * 0.3));
        g.gain.setValueAtTime(M.pad, t1 - 0.05);
        g.gain.linearRampToValueAtTime(0.0001, t1 + 1.2);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = M.cutoff; lp.Q.value = 0.4;
        lp.connect(g).connect(bus);
        for (const det of [-7, 7]) {
          const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = hz(m); os.detune.value = det;
          os.connect(lp); os.start(t0); os.stop(t1 + 1.3);
        }
      }
      // bosas
      { const g = ctx.createGain(); const os = ctx.createOscillator(); os.type = 'triangle'; os.frequency.value = hz(root);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(M.bass, t0 + 0.04);
        g.gain.exponentialRampToValueAtTime(M.bass * 0.45, t1); g.gain.linearRampToValueAtTime(0.0001, t1 + 0.4);
        os.connect(lp).connect(g).connect(bus); os.start(t0); os.stop(t1 + 0.5); }
      // varpeliai: arpedžas per akordo natas oktava aukščiau (nuo antro takto, ne paskutiniame)
      if (b >= 1 && !last) {
        const steps = 4 * M.arp, st = beat / M.arp;
        const seq = [...notes].sort((a, c) => a - c).map((m) => m + 12);
        const pat = b % 2 ? [0, 2, 1, 3, 2, 1, 3, 0] : [0, 1, 2, 3, 2, 3, 1, 2];
        for (let k = 0; k < steps; k++) {
          const t = t0 + k * st;
          if (t > fadeAt + 1) break;
          if (M.arp === 4 && k % 4 === 3) continue; // kvėpavimas
          const m = seq[pat[k % pat.length] % seq.length];
          const acc = k % M.arp === 0 ? 1 : 0.7;
          for (const [mul, gg, dec] of [[1, 1, 1.4], [2, 0.25, 0.5], [3, 0.08, 0.3]]) {
            const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = hz(m) * mul;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(M.bell * gg * acc, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
            os.connect(g); g.connect(bus); g.connect(dl);
            os.start(t); os.stop(t + dec + 0.05);
          }
        }
      }
    }
    const buf = await ctx.startRendering();
    // normalizavimas iki -2 dBFS smailės
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
    if (peak > 1e-4) { const k = 0.79 / peak; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } }
    return buf;
  }

  /** Užkoduoja garsą: AAC MP4 faile, kai naršyklė moka (Chrome Windows/macOS, Safari), kitaip Opus. */
  async function encode(buf, o = {}) {
    if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
    const sr = buf.sampleRate, ch = buf.numberOfChannels;
    const tries = [];
    if (o.want === 'mp4') tries.push({ kind: 'aac', cfg: { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, bitrate: 160000 } });
    tries.push({ kind: 'opus', cfg: { codec: 'opus', sampleRate: sr, numberOfChannels: ch, bitrate: 128000 } });
    let pick = null;
    for (const t of tries) { try { const s = await AudioEncoder.isConfigSupported(t.cfg); if (s && s.supported) { pick = t; break; } } catch (e) { /* kodeko konfigūracija nepalaikoma – bandoma kita */ } }
    if (!pick) return null;
    const frames = [];
    let desc = null, err = null;
    const enc = new AudioEncoder({
      output: (c, meta) => {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !desc) { const ds = meta.decoderConfig.description; desc = new Uint8Array(ds.buffer ? ds.buffer.slice(ds.byteOffset || 0, (ds.byteOffset || 0) + ds.byteLength) : ds); }
        const d = new Uint8Array(c.byteLength); c.copyTo(d);
        const dur = pick.kind === 'aac' ? 1024 : Math.round(((c.duration || 20000) * sr) / 1e6);
        frames.push({ ts: c.timestamp / 1000, dur, d });
      },
      error: (e) => { err = e; },
    });
    enc.configure(pick.cfg);
    const step = sr; // 1 s gabalais
    for (let s = 0; s < buf.length; s += step) {
      const n = Math.min(step, buf.length - s);
      const data = new Float32Array(n * ch);
      for (let c = 0; c < ch; c++) data.set(buf.getChannelData(c).subarray(s, s + n), c * n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round((s * 1e6) / sr), data });
      enc.encode(ad); ad.close();
    }
    await enc.flush();
    enc.close();
    if (err) throw err;
    let preskip = 0;
    if (pick.kind === 'opus') {
      if (!desc || desc.length < 19) { // OpusHead pagal RFC 7845
        desc = new Uint8Array(19); desc.set(new TextEncoder().encode('OpusHead')); desc[8] = 1; desc[9] = ch;
        const dv = new DataView(desc.buffer); dv.setUint16(10, 312, true); dv.setUint32(12, sr, true);
      }
      preskip = new DataView(desc.buffer, desc.byteOffset).getUint16(10, true);
    }
    const durMs = (frames.reduce((s, f) => s + f.dur, 0) * 1000) / sr;
    return { kind: pick.kind, sr, ch, preskip, desc, durMs, frames };
  }

  N.VideoMusic = { render, encode, moods: Object.keys(MOODS) };
})();


/* ================= ĖJIMAS 33: valdymas – eisenos greičiai, apsisukimas vietoje, žaidimų pultelis =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype. e-view.js _walkStep kviečia du kabliukus:
 *  - this._walkIn(dt, f, s) → [f, s]: pultelio kairė lazdelė (analoginė kryptis ir stiprumas), apsisukimas vietoje
 *    (trečiu asmeniu stovint ir norint eiti > 100° nuo kūno krypties – pirma pasisukama ≤ 0,3 s, tik tada einama);
 *  - this._walkGait(run, L) → { v, a }: greitis (cm/s) ir pagreitis (cm/s²) pagal eiseną; w.dec – stabdymas paleidus.
 * Eisenos (cm/s): lėtas ėjimas 75, ėjimas 150, risnojimas 260, bėgimas 420. Įsibėgėjama ir sustojama per ~0,22–0,26 s.
 * Klaviatūra: WASD (P), Shift – bėgimas, dukart W (laikant) – risnojimas, C – lėto ėjimo jungiklis, Ctrl (paspausti ir atleisti) –
 * sėlinimas (70 cm/s, kūnas žiūri kameros kryptimi – žingsniai į šoną ir atbulomis), M – garsas.
 * Pultelis (Gamepad API, standartinis išdėstymas): kairė lazdelė – eiti (mažai – lėtai, vidutiniškai – ėjimas, iki galo –
 * risnojimas), dešinė lazdelė – dairytis, A / L3 / RT – bėgti, X / Y – durys (kaip E), B – lėto ėjimo jungiklis.
 * N.Ejimas – bendra vieta (greičiai, eisenos pavadinimas pagal greitį), naudoja e4-ejimas-figura.js ir testai. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});

  /** Eisenos: greitis v (cm/s), įsibėgėjimo laikas ta (s) iki to greičio iš vietos. */
  const GAIT = { sneak: { v: 70, ta: 0.25 }, slow: { v: 75, ta: 0.2 }, walk: { v: 150, ta: 0.22 }, jog: { v: 260, ta: 0.24 }, run: { v: 420, ta: 0.26 } };
  E.GAIT = GAIT;
  E.STOP_T = 0.22; // sustojimo trukmė (s) iš bet kokio greičio
  /** Eisenos pavadinimas pagal greitį (cm/s) – figūros animacijai ir testams. */
  E.gaitOf = function (spd) { return spd < 110 ? 'slow' : spd < 205 ? 'walk' : spd < 335 ? 'jog' : 'run'; };
  E.NAMES = { sneak: 'Sėlinimas', idle: 'Stovi', slow: 'Lėtas ėjimas', walk: 'Ėjimas', jog: 'Risnojimas', run: 'Bėgimas', turn: 'Apsisukimas', start: 'Pradeda eiti', stop: 'Sustoja', stairsUp: 'Lipa aukštyn', stairsDown: 'Lipa žemyn' };

  const DZ = 0.18; // lazdelės negyvoji zona
  const HELD = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'];
  const adiff = (a, b) => { let d = a - b; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
  const _out = [0, 0];
  const _gt = { v: 150, a: 680, g: 'walk' };

  /** Pultelio būsena (pirmas prijungtas). Testams – N.Ejimas.padMock = { axes: [...], buttons: [bool...] }. */
  function readPad() {
    if (E.padMock) return E.padMock;
    if (!navigator.getGamepads) return null;
    let list;
    try { list = navigator.getGamepads(); } catch (e) { return null; }
    if (!list) return null;
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      if (g && g.connected !== false && g.axes && g.axes.length >= 2) return { axes: g.axes, buttons: Array.from(g.buttons || [], (b) => (typeof b === 'object' ? b.pressed || b.value > 0.5 : !!b)) };
    }
    return null;
  }
  const dz = (x, y) => { const m = Math.hypot(x, y); if (m < DZ) return [0, 0, 0]; const k = Math.min(1, (m - DZ) / (1 - DZ)) / m; return [x * k, y * k, Math.min(1, (m - DZ) / (1 - DZ))]; };

  P._ejInit = function () {
    if (this._ej) return this._ej;
    const ej = (this._ej = { slow: false, jog: false, wT: 0, pad: null, padRun: false, padMag: 0, padBtn: [], pivot: false, h: null });
    ej.h = {
      kd: (e) => {
        if (this.mode !== 'walk') return;
        const tg = e.target && e.target.tagName;
        if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
        // Ctrl paspaudus ir atleidus (be kito klavišo) – sėlinimas įj. / išj. (Ctrl nelaikomas: Ctrl+W uždarytų naršyklės kortelę)
        if (e.code === 'ControlLeft' || e.code === 'ControlRight') { if (!e.repeat) ej.ctrlT = performance.now(); }
        else ej.ctrlT = 0;
        if (e.code === 'KeyW' && !e.repeat) { const now = performance.now(); if (now - ej.wT < 320) ej.jog = true; ej.wT = now; }
        else if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey) { ej.slow = !ej.slow; ej.jog = false; }
        else if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && N.EjimasGarsai) N.EjimasGarsai.toggle();
        if (N.EjimasGarsai) N.EjimasGarsai.wake();
      },
      ku: (e) => {
        if (e.code === 'KeyW') ej.jog = false;
        if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && ej.ctrlT && performance.now() - ej.ctrlT < 450 && this.mode === 'walk') { ej.sneak = !ej.sneak; ej.slow = false; ej.jog = false; }
        if (e.code === 'ControlLeft' || e.code === 'ControlRight') ej.ctrlT = 0;
      },
    };
    window.addEventListener('keydown', ej.h.kd);
    window.addEventListener('keyup', ej.h.ku);
    return ej;
  };

  /** Kabliukas iš _walkStep: grąžina [f, s] (kryptis kameros atžvilgiu; ilgis ≤ ~1,4). */
  P._walkIn = function (dt, f, s) {
    const ej = this._ejInit(), w = this.walk;
    // --- pultelis ---
    const pad = readPad();
    ej.padMag = 0; ej.padRun = false;
    if (pad) {
      const ax = pad.axes, bt = pad.buttons;
      const l = dz(ax[0] || 0, ax[1] || 0), r = dz(ax[2] || 0, ax[3] || 0);
      if (l[2] > 0 && !(f || s)) { f = -l[1]; s = l[0]; ej.padMag = l[2]; }
      if (r[2] > 0) {
        w.yaw += r[0] * 2.6 * dt;
        w.pitch = N.clamp((w.pitch || 0) - r[1] * 1.8 * dt, -1.2, 1.2);
        w.lookT = performance.now(); w.turn = null; this.dirty = true;
      }
      ej.padRun = !!(bt[0] || bt[10] || bt[7]);
      const pr = ej.padBtn;
      const edge = (i) => bt[i] && !pr[i];
      if ((edge(2) || edge(3)) && this.doorToggle) this.doorToggle();
      if (edge(1)) { ej.slow = !ej.slow; ej.jog = false; }
      ej.padBtn = bt.slice();
      if (l[2] > 0 || r[2] > 0) { ej.padT = performance.now(); if (N.EjimasGarsai) N.EjimasGarsai.wake(); }
    }
    // --- sėdint / atsirėmus (e4-ejimas-saveikos.js): nejudama, judėjimo klavišas – atsistoti ---
    if (this._ejActIn) { const r = this._ejActIn(dt, f, s); if (r) { ej.pivot = false; return r; } }
    // --- apsisukimas vietoje (trečiu asmeniu, stovint) ---
    ej.pivot = false;
    // trumpas paspaudimas (klavišas jau atleistas, U6) – be apsisukimo, iškart žingsnis
    const held = ej.padMag > 0 || HELD.some((k) => w.keys.has(k));
    if ((f || s) && held && !ej.sneak && this.camType === 'third' && (w.spd || 0) < 30) {
      const fx = Math.cos(w.yaw), fy = Math.sin(w.yaw);
      const want = Math.atan2(fy * f + fx * s, fx * f - fy * s);
      const body = w.body != null ? w.body : w.yaw, da = adiff(want, body);
      if (Math.abs(da) > 1.75 || (ej.pivotOn && Math.abs(da) > 0.45)) {
        ej.pivotOn = true; ej.pivot = true;
        const st = Math.sign(da) * Math.min(Math.abs(da), 11 * dt); // ~180° per 0,29 s (su žingsneliais, e4-ejimas-figura.js)
        w.body = body + st;
        _out[0] = 0; _out[1] = 0;
        return _out;
      }
    }
    ej.pivotOn = false;
    _out[0] = f; _out[1] = s;
    return _out;
  };

  /** Kabliukas iš _walkStep: { v, a } pagal eiseną; w.dec – stabdymas (sustojama per E.STOP_T). */
  P._walkGait = function (run, L) {
    const ej = this._ejInit(), w = this.walk;
    let g;
    if (run || ej.padRun) { g = 'run'; ej.sneak = false; }
    else if (ej.padMag > 0) g = ej.padMag < 0.45 ? 'slow' : ej.padMag < 0.88 ? (ej.slow ? 'slow' : 'walk') : ej.slow ? 'walk' : 'jog';
    else g = ej.sneak ? 'sneak' : ej.slow ? 'slow' : ej.jog ? 'jog' : 'walk';
    const G = GAIT[g];
    _gt.g = g; _gt.v = G.v; _gt.a = G.v / G.ta;
    w.dec = Math.max(300, Math.max(G.v, Math.hypot(w.vx || 0, w.vy || 0)) / E.STOP_T);
    w.gait = g;
    w.inN = (w.inN || 0) + 1; // įvesties skaitiklis (figūros būsenai: ar šiame žingsnyje buvo noras eiti)
    return _gt;
  };

  // prijungus pultelį – trumpa užuomina (N.App.toast, jei yra)
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('gamepadconnected', () => {
      try { if (N.App && N.App.toast) N.App.toast(N.LANG === 'en' ? 'Gamepad connected: left stick – walk, right stick – look, A – run, X – doors, B – slow.' : 'Pultelis prijungtas: kairė lazdelė – eiti, dešinė – dairytis, A – bėgti, X – durys, B – lėtai.'); } catch (e) { /* be užuominos */ }
    });
  }

  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () {
    if (this._ej && this._ej.h) { window.removeEventListener('keydown', this._ej.h.kd); window.removeEventListener('keyup', this._ej.h.ku); }
    return _dispose.apply(this, arguments);
  };
})();

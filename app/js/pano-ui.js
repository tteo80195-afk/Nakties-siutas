/* Namo konfigūratorius — 360° panoramos ir virtuali ekskursija (3D įrankių juosta „360°“).
   Panoramas kuria N.View3D.renderPano360 / renderTour (parts3d/d3-pano.js). Čia – dialogas, peržiūra su durų rodyklėmis
   ir mažuoju planu bei eksportas į vieną HTML failą (panoramos viduje kaip JPG base64), kuris atsidaro be interneto. */
(function () {
  const N = window.N;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const IC360 = '<svg class="ic" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="9" ry="4"/><path d="M12 3a9 9 0 019 9M12 21a9 9 0 01-9-9"/><path d="M17.5 7.5L21 8l-.5-3.5"/></svg>';

  /* ================= Peržiūra (savarankiška: ta pati funkcija įrašoma į eksportuojamą HTML) ================= */
  function panoViewer(root, tour, opts) {
    'use strict';
    opts = opts || {};
    var doc = root.ownerDocument, win = doc.defaultView;
    var CSS = '.pv{position:relative;width:100%;height:100%;overflow:hidden;background:#111;color:#fff;font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}' +
      '.pv *{box-sizing:border-box}.pv-c{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.pv-c.drag{cursor:grabbing}' +
      '.pv-img{position:absolute;inset:0;overflow:auto}.pv-img img{height:100%;display:block}' +
      '.pv-fade{position:absolute;inset:0;background:#0b0c0e;opacity:0;pointer-events:none}' +
      '.pv-hs{position:absolute;inset:0;pointer-events:none;overflow:hidden}' +
      '.pv-h{position:absolute;left:0;top:0;transform:translate(-50%,-50%);pointer-events:auto;border:0;background:rgba(255,255,255,.93);color:#16181c;border-radius:999px;padding:5px 12px 5px 5px;display:flex;gap:7px;align-items:center;font:600 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer;white-space:nowrap}' +
      '.pv-h i{width:24px;height:24px;border-radius:50%;background:#e8590c;color:#fff;display:grid;place-items:center;font-style:normal;font-size:14px}.pv-h:hover{background:#fff}.pv-h:focus-visible{outline:3px solid #e8590c}' +
      '.pv-top{position:absolute;left:12px;top:12px;right:12px;display:flex;gap:8px;align-items:flex-start;pointer-events:none}' +
      '.pv-tt{background:rgba(17,19,23,.74);padding:8px 12px;border-radius:10px;max-width:60%}.pv-tt b{display:block;font-size:15px}.pv-tt span{font-size:12px;opacity:.82}' +
      '.pv-btns{margin-left:auto;display:flex;gap:6px;pointer-events:auto;flex-wrap:wrap;justify-content:flex-end}' +
      '.pv button.pv-b{border:0;border-radius:9px;background:rgba(17,19,23,.74);color:#fff;padding:9px 12px;font:600 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer}.pv button.pv-b:hover{background:rgba(17,19,23,.9)}.pv button.pv-b.acc{background:#e8590c}' +
      '.pv-map{position:absolute;left:12px;bottom:12px;background:rgba(17,19,23,.74);border-radius:10px;padding:8px;display:grid;gap:6px}' +
      '.pv-lv{display:flex;gap:4px}.pv-lv button{flex:1;border:0;border-radius:7px;padding:5px 6px;background:rgba(255,255,255,.12);color:#fff;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer}.pv-lv button.on{background:#e8590c}' +
      '.pv-svg{display:block;width:210px;height:160px}.pv-r{fill:rgba(255,255,255,.06);stroke:rgba(255,255,255,.5);stroke-width:1.2;vector-effect:non-scaling-stroke}.pv-r.t{fill:rgba(255,255,255,.15);cursor:pointer}.pv-r.t:hover{fill:rgba(255,255,255,.26)}.pv-r.on{fill:rgba(232,89,12,.38)}' +
      '.pv-dot{fill:#fff;cursor:pointer}.pv-me{fill:#e8590c;stroke:#fff;stroke-width:1.5;vector-effect:non-scaling-stroke}.pv-cone{fill:rgba(232,89,12,.45)}' +
      '.pv-rooms{position:absolute;right:12px;bottom:12px;display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:calc(100% - 260px)}' +
      '.pv-rb{border:0;border-radius:999px;padding:7px 12px;background:rgba(17,19,23,.74);color:#fff;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer}.pv-rb.on{background:#e8590c}' +
      '.pv-zoom{position:absolute;right:12px;top:50%;transform:translateY(-50%);display:grid;gap:6px}.pv-zoom button{width:36px;height:36px;border:0;border-radius:9px;background:rgba(17,19,23,.74);color:#fff;font:700 18px/1 system-ui,sans-serif;cursor:pointer}' +
      '.pv-help{position:absolute;left:50%;bottom:70px;transform:translateX(-50%);background:rgba(17,19,23,.74);padding:8px 14px;border-radius:999px;font-size:12.5px;pointer-events:none;transition:opacity .6s;white-space:nowrap}' +
      '.pv-msg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(17,19,23,.8);padding:10px 16px;border-radius:10px}' +
      '@media (max-width:640px){.pv-svg{width:150px;height:115px}.pv-rooms{left:12px;right:12px;bottom:auto;top:84px;max-width:none;justify-content:flex-start}.pv-help{display:none}.pv-tt{max-width:none}}';
    if (!doc.getElementById('pv-css')) { var st = doc.createElement('style'); st.id = 'pv-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var panos = tour.panos.filter(function (x) { return x.src; });
    var byId = {};
    panos.forEach(function (x) { byId[x.id] = x; });
    var multiLv = tour.plan.length > 1;
    root.classList.add('pv');
    root.innerHTML = '<canvas class="pv-c" aria-label="360° panorama: tempkite, kad apsidairytumėte"></canvas><div class="pv-fade"></div><div class="pv-hs"></div>' +
      '<div class="pv-top"><div class="pv-tt"><b class="pv-t"></b><span class="pv-s"></span></div><div class="pv-btns"></div></div>' +
      '<div class="pv-zoom"><button type="button" data-z="-1" title="Priartinti" aria-label="Priartinti">+</button><button type="button" data-z="1" title="Nutolinti" aria-label="Nutolinti">−</button></div>' +
      '<div class="pv-map">' + (multiLv ? '<div class="pv-lv"></div>' : '') + '<svg class="pv-svg" aria-label="Planas"></svg></div>' +
      '<div class="pv-rooms"></div><div class="pv-help">Tempkite – apsidairykite · ratukas – priartinti · spauskite rodyklę – eiti į kitą kambarį</div>';
    var cv = root.querySelector('.pv-c'), fade = root.querySelector('.pv-fade'), hsEl = root.querySelector('.pv-hs');
    var svg = root.querySelector('.pv-svg'), help = root.querySelector('.pv-help');
    var S = { cur: null, yaw: 0, pitch: 0, fov: 75, busy: false, lv: null };
    var gl = null, prog = null, tex = null, U = {}, imgCache = {}, raf = 0;
    try { gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }) || cv.getContext('experimental-webgl'); } catch (er) { gl = null; }
    var maxTex = 4096;
    if (gl) {
      var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
      var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
        'uniform sampler2D t;uniform vec2 res;uniform float yaw;uniform float pitch;uniform float tf;' +
        'void main(){vec2 q=(gl_FragCoord.xy/res)*2.0-1.0;q.x*=res.x/res.y;vec3 d=normalize(vec3(q.x*tf,q.y*tf,-1.0));' +
        'float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);' +
        'float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);' +
        'float lon=atan(d.x,-d.z);float lat=asin(clamp(d.y,-1.0,1.0));' +
        'gl_FragColor=texture2D(t,vec2(lon/6.2831853+0.5,0.5-lat/3.14159265));}';
      var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) gl = null;
    }
    if (gl) {
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['res', 'yaw', 'pitch', 'tf', 't'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
      maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      tex = gl.createTexture();
    } else {
      cv.style.display = 'none';
      var fb = doc.createElement('div'); fb.className = 'pv-img'; fb.innerHTML = '<img alt="Panorama">';
      root.insertBefore(fb, cv);
      var m = doc.createElement('div'); m.className = 'pv-msg'; m.textContent = 'Ši naršyklė nepalaiko 3D peržiūros – rodoma plokščia panorama.';
      root.appendChild(m);
      setTimeout(function () { m.remove(); }, 4000);
    }
    var TAU = Math.PI * 2;
    var hotLon = function (pn, h) { return Math.atan2(h.x - pn.x, -(h.y - pn.y)); };
    var hotLat = function (pn, h) { return Math.atan2((h.z || 100) - (pn.eye || 160), Math.hypot(h.x - pn.x, h.y - pn.y)); };
    var lvName = function (li) { var l = tour.plan.filter(function (x) { return x.idx === li; })[0]; return l ? l.name : ''; };
    function loadImg(pn) {
      if (imgCache[pn.id]) return imgCache[pn.id];
      imgCache[pn.id] = new Promise(function (res, rej) {
        var im = new Image();
        im.onload = function () {
          // per didelė vaizdo plokštei – sumažiname (2:1, 2 laipsniai)
          if (im.width > maxTex) {
            var c = doc.createElement('canvas'); c.width = maxTex; c.height = maxTex / 2;
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            res(c);
          } else res(im);
        };
        im.onerror = function () { rej(new Error('img')); };
        im.src = pn.src;
      });
      return imgCache[pn.id];
    }
    function upload(img) {
      if (!gl) { root.querySelector('.pv-img img').src = img.src || img.toDataURL('image/jpeg'); return; }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      var pot = function (v) { return (v & (v - 1)) === 0; };
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot(img.width) && pot(img.height) ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    function size() {
      var dpr = Math.min(2, win.devicePixelRatio || 1);
      var w = Math.max(1, Math.round(root.clientWidth * dpr)), h = Math.max(1, Math.round(root.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }
    function tf() { return Math.tan((S.fov * Math.PI) / 360); }
    function draw() {
      raf = 0;
      if (!S.cur) return;
      size();
      if (gl) {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(U.res, cv.width, cv.height);
        gl.uniform1f(U.yaw, S.yaw); gl.uniform1f(U.pitch, S.pitch); gl.uniform1f(U.tf, tf());
        gl.uniform1i(U.t, 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      placeHot();
      drawMap();
    }
    function redraw() { if (!raf) raf = win.requestAnimationFrame(draw); }
    /** Krypties (lon, lat) taškas ekrane arba null, jei už nugaros. */
    function toScreen(lon, lat) {
      var x = Math.sin(lon) * Math.cos(lat), y = Math.sin(lat), z = -Math.cos(lon) * Math.cos(lat);
      var cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      var cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      var y2 = y * cp + z1 * sp, z2 = -y * sp + z1 * cp;
      if (z2 > -0.05) return null;
      var W = root.clientWidth, H = root.clientHeight, t = tf(), asp = W / H;
      return { x: (x1 / -z2 / (t * asp) * 0.5 + 0.5) * W, y: (0.5 - (y2 / -z2 / t) * 0.5) * H };
    }
    function placeHot() {
      var pn = byId[S.cur];
      var els = hsEl.children;
      for (var i = 0; i < els.length; i++) {
        var h = pn.hot[+els[i].dataset.i];
        var s = toScreen(hotLon(pn, h), hotLat(pn, h));
        var W = root.clientWidth, H = root.clientHeight;
        if (!s || s.x < -60 || s.x > W + 60 || s.y < -30 || s.y > H + 30) { els[i].style.display = 'none'; continue; }
        els[i].style.display = '';
        els[i].style.transform = 'translate(' + Math.round(s.x) + 'px,' + Math.round(s.y) + 'px) translate(-50%,-50%)';
      }
    }
    function buildHot() {
      var pn = byId[S.cur];
      hsEl.innerHTML = pn.hot.map(function (h, i) {
        var to = byId[h.to];
        return to ? '<button type="button" class="pv-h" data-i="' + i + '" data-to="' + e(h.to) + '" title="Eiti: ' + e(to.name) + '"><i>➜</i>' + e(to.name) + '</button>' : '';
      }).join('');
    }
    function planBox(L) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      L.rooms.forEach(function (r) { r.pts.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); });
      return { x0: x0, y0: y0, x1: x1, y1: y1 };
    }
    var mapLv = null;
    function drawMap() {
      var pn = byId[S.cur];
      var li = S.lv != null ? S.lv : pn.level;
      var L = tour.plan.filter(function (x) { return x.idx === li; })[0];
      if (!L) return;
      var b = planBox(L), m = 60, w = b.x1 - b.x0 + 2 * m, h = b.y1 - b.y0 + 2 * m;
      if (mapLv !== li + ':' + S.cur) {
        mapLv = li + ':' + S.cur;
        svg.setAttribute('viewBox', (b.x0 - m) + ' ' + (b.y0 - m) + ' ' + w + ' ' + h);
        var s = '';
        L.rooms.forEach(function (r) {
          var t = byId[r.id];
          s += '<polygon class="pv-r' + (t ? ' t' : '') + (r.id === S.cur ? ' on' : '') + '"' + (t ? ' data-go="' + e(r.id) + '"' : '') + ' points="' + r.pts.map(function (q) { return q.join(','); }).join(' ') + '"><title>' + e(r.name) + '</title></polygon>';
        });
        panos.forEach(function (x) { if (x.level === li && x.id !== S.cur) s += '<circle class="pv-dot" data-go="' + e(x.id) + '" cx="' + x.x + '" cy="' + x.y + '" r="' + Math.max(w, h) * 0.018 + '"><title>' + e(x.name) + '</title></circle>'; });
        s += '<g class="pv-mew"></g>';
        svg.innerHTML = s;
        if (multiLv) root.querySelectorAll('.pv-lv button').forEach(function (bt) { bt.classList.toggle('on', +bt.dataset.lv === li); });
      }
      var g = svg.querySelector('.pv-mew');
      if (pn.level !== li) { g.innerHTML = ''; return; }
      var R = Math.max(w, h) * 0.16, half = Math.atan(tf() * (root.clientWidth / Math.max(1, root.clientHeight)));
      var pt = function (a) { return (pn.x + Math.sin(a) * R) + ',' + (pn.y - Math.cos(a) * R); };
      g.innerHTML = '<path class="pv-cone" d="M' + pn.x + ',' + pn.y + ' L' + pt(S.yaw - half) + ' A' + R + ',' + R + ' 0 0 1 ' + pt(S.yaw + half) + ' Z"/><circle class="pv-me" cx="' + pn.x + '" cy="' + pn.y + '" r="' + Math.max(w, h) * 0.024 + '"/>';
    }
    function rooms() {
      root.querySelector('.pv-rooms').innerHTML = panos.length > 1 ? panos.map(function (x) {
        return '<button type="button" class="pv-rb' + (x.id === S.cur ? ' on' : '') + '" data-go="' + e(x.id) + '">' + e(x.name) + (multiLv ? ' · ' + e(lvName(x.level).replace(/ aukštas$/, ' a.')) : '') + '</button>';
      }).join('') : '';
    }
    function show(id) {
      var pn = byId[id];
      S.cur = id; S.lv = pn.level;
      root.dataset.cur = id;
      root.querySelector('.pv-t').textContent = pn.name;
      root.querySelector('.pv-s').textContent = (tour.title || '') + (multiLv ? ' · ' + lvName(pn.level) : '');
      buildHot(); rooms();
      mapLv = null;
      redraw();
      // kaimyninės panoramos įkeliamos iš anksto
      pn.hot.forEach(function (h) { if (byId[h.to]) loadImg(byId[h.to]).catch(function () { /* išankstinis gretimos panoramos įkėlimas neprivalomas */ }); });
    }
    function anim(ms, step) {
      return new Promise(function (res) {
        var t0 = win.performance.now();
        var f = function (now) { var t = Math.min(1, (now - t0) / ms); step(t * t * (3 - 2 * t)); redraw(); if (t < 1) win.requestAnimationFrame(f); else res(); };
        win.requestAnimationFrame(f);
      });
    }
    function go(id, hot) {
      if (S.busy || !byId[id]) return Promise.resolve(false);
      if (id === S.cur) return Promise.resolve(true);
      S.busy = true;
      var from = byId[S.cur], to = byId[id];
      var y0 = S.yaw, f0 = S.fov, p0 = S.pitch;
      var yT = hot ? hotLon(from, hot) : y0;
      while (yT - y0 > Math.PI) yT -= TAU;
      while (yT - y0 < -Math.PI) yT += TAU;
      var imgP = loadImg(to);
      return anim(hot ? 420 : 200, function (t) { S.yaw = y0 + (yT - y0) * t; S.pitch = p0 * (1 - t); if (hot) S.fov = f0 * (1 - 0.35 * t); fade.style.opacity = String(t); })
        .then(function () { return imgP; })
        .then(function (img) {
          upload(img);
          // atvykus – žiūrime ėjimo kryptimi (nuo durų į kambarį)
          var a = hot && Math.hypot(to.x - hot.x, to.y - hot.y) > 40 ? Math.atan2(to.x - hot.x, -(to.y - hot.y)) : to.look || 0;
          S.yaw = a; S.pitch = 0; S.fov = f0;
          show(id);
          return anim(320, function (t) { fade.style.opacity = String(1 - t); });
        })
        .then(function () { S.busy = false; if (opts.onChange) opts.onChange(id); return true; }, function () { S.busy = false; fade.style.opacity = '0'; return false; });
    }
    // valdymas
    var ptrs = {}, last = null, pinch = null, moved = 0;
    function hideHelp() { if (help) { help.style.opacity = '0'; setTimeout(function () { if (help) help.remove(); help = null; }, 700); } }
    cv.addEventListener('pointerdown', function (ev) {
      cv.setPointerCapture(ev.pointerId);
      ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      cv.classList.add('drag');
      moved = 0;
      var ids = Object.keys(ptrs);
      if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), f: S.fov }; }
    });
    cv.addEventListener('pointermove', function (ev) {
      var q = ptrs[ev.pointerId];
      if (!q) return;
      var dx = ev.clientX - q.x, dy = ev.clientY - q.y;
      q.x = ev.clientX; q.y = ev.clientY;
      var ids = Object.keys(ptrs);
      if (ids.length >= 2 && pinch) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        S.fov = Math.max(30, Math.min(100, pinch.f * pinch.d / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))));
      } else {
        var k = (2 * Math.atan(tf())) / Math.max(1, root.clientHeight);
        S.yaw -= dx * k; S.pitch = Math.max(-1.45, Math.min(1.45, S.pitch + dy * k));
      }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) hideHelp();
      redraw();
    });
    var up = function (ev) { delete ptrs[ev.pointerId]; if (Object.keys(ptrs).length < 2) pinch = null; if (!Object.keys(ptrs).length) cv.classList.remove('drag'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (ev) { ev.preventDefault(); S.fov = Math.max(30, Math.min(100, S.fov * Math.exp(ev.deltaY * 0.0012))); hideHelp(); redraw(); }, { passive: false });
    var onKey = function (ev) {
      if (!root.isConnected || (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))) return;
      var st = 0.08;
      if (ev.key === 'ArrowLeft') S.yaw -= st; else if (ev.key === 'ArrowRight') S.yaw += st;
      else if (ev.key === 'ArrowUp') S.pitch = Math.min(1.45, S.pitch + st); else if (ev.key === 'ArrowDown') S.pitch = Math.max(-1.45, S.pitch - st);
      else if (ev.key === '+' || ev.key === '=') S.fov = Math.max(30, S.fov / 1.12); else if (ev.key === '-') S.fov = Math.min(100, S.fov * 1.12);
      else return;
      ev.preventDefault(); redraw();
    };
    win.addEventListener('keydown', onKey);
    var onResize = function () { redraw(); };
    win.addEventListener('resize', onResize);
    var ro = win.ResizeObserver ? new win.ResizeObserver(onResize) : null;
    if (ro) ro.observe(root);
    root.addEventListener('click', function (ev) {
      var hb = ev.target.closest('.pv-h');
      if (hb) { var pn = byId[S.cur]; go(hb.dataset.to, pn.hot[+hb.dataset.i]); return; }
      var gb = ev.target.closest('[data-go]');
      if (gb) { go(gb.getAttribute('data-go')); return; }
      var zb = ev.target.closest('[data-z]');
      if (zb) { S.fov = Math.max(30, Math.min(100, S.fov * (+zb.dataset.z > 0 ? 1.15 : 1 / 1.15))); redraw(); return; }
      var lb = ev.target.closest('[data-lv]');
      if (lb) { var li = +lb.dataset.lv; var first = panos.filter(function (x) { return x.level === li; })[0]; if (first) go(first.id); return; }
    });
    if (multiLv) root.querySelector('.pv-lv').innerHTML = tour.plan.map(function (L) { return '<button type="button" data-lv="' + L.idx + '">' + e(L.name) + '</button>'; }).join('');
    var btns = root.querySelector('.pv-btns');
    (opts.buttons || []).forEach(function (b) {
      var el = doc.createElement('button'); el.type = 'button'; el.className = 'pv-b' + (b.acc ? ' acc' : ''); el.textContent = b.label;
      if (b.id) el.dataset.k = b.id;
      el.onclick = function () { b.onClick(api, el); };
      btns.appendChild(el);
    });
    if (opts.fullscreen && root.requestFullscreen) {
      var fs = doc.createElement('button'); fs.type = 'button'; fs.className = 'pv-b'; fs.textContent = 'Visas ekranas';
      fs.onclick = function () { if (doc.fullscreenElement) doc.exitFullscreen(); else root.requestFullscreen().catch(function () { /* naršyklė neleido viso ekrano – lieka įprastas langas */ }); };
      btns.appendChild(fs);
    }
    var api = {
      go: go,
      cur: function () { return S.cur; },
      state: function () { return { cur: S.cur, yaw: S.yaw, pitch: S.pitch, fov: S.fov, busy: S.busy, webgl: !!gl }; },
      view: function (o) { if (o.yaw != null) S.yaw = o.yaw; if (o.pitch != null) S.pitch = o.pitch; if (o.fov != null) S.fov = o.fov; redraw(); },
      hotspotScreen: function () { return [].map.call(hsEl.children, function (el) { var r = el.getBoundingClientRect(); return { to: el.dataset.to, x: r.left + r.width / 2, y: r.top + r.height / 2, visible: el.style.display !== 'none' }; }); },
      destroy: function () { win.removeEventListener('keydown', onKey); win.removeEventListener('resize', onResize); if (ro) ro.disconnect(); if (raf) win.cancelAnimationFrame(raf); root.innerHTML = ''; },
    };
    root.pv = api;
    var start = byId[opts.start] || panos[0];
    if (start) {
      S.yaw = start.look || 0;
      loadImg(start).then(function (img) { upload(img); show(start.id); if (opts.onReady) opts.onReady(api); });
    }
    return api;
  }

  /* ================= Eksportas į vieną HTML failą ================= */
  async function shrinkPano(pn, max) {
    if (!pn.w || pn.w <= max) return pn.src;
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = pn.src; });
    const c = document.createElement('canvas');
    c.width = max; c.height = max / 2;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const P = N.Pano;
    const old = P.readGPano(P.b64ToU8(pn.src)).gpano || {};
    const u8 = P.addXmp(P.b64ToU8(c.toDataURL('image/jpeg', 0.88)), P.gpanoXmp(c.width, c.height, { heading: +old.PoseHeadingDegrees || 0, initHeading: +old.InitialViewHeadingDegrees || 0 }));
    return 'data:image/jpeg;base64,' + P.u8ToB64(u8);
  }
  async function exportHtml(tour, o = {}) {
    const max = o.max || 4096;
    const t = { title: tour.title, north: tour.north, plan: tour.plan, panos: [] };
    for (const pn of tour.panos) {
      if (!pn.src) continue;
      t.panos.push({ id: pn.id, name: pn.name, level: pn.level, x: pn.x, y: pn.y, eye: pn.eye, look: pn.look, hot: pn.hot, src: await shrinkPano(pn, max) });
    }
    const json = JSON.stringify(t).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const title = 'Virtuali ekskursija – ' + (tour.title || 'namas');
    return '<!DOCTYPE html>\n<html lang="lt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<title>' + esc(title) + '</title><style>html,body{margin:0;height:100%;background:#111}#pv{position:fixed;inset:0}</style></head><body><div id="pv"></div>\n' +
      '<script>var TOUR=' + json + ';</script>\n<script>' + panoViewer.toString() + '\npanoViewer(document.getElementById("pv"),TOUR,{fullscreen:true});</script>\n</body></html>\n';
  }

  /* ================= Programos sąsaja ================= */
  const CSS = `
  .pano-ov{position:fixed;inset:0;z-index:60;background:#111}
  dialog .pano-opt{display:grid;gap:6px;margin:4px 0 10px}
  dialog .pano-opt label{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border:1px solid var(--line);border-radius:10px;cursor:pointer}
  dialog .pano-opt label:has(input:checked){border-color:var(--blue);background:color-mix(in srgb,var(--blue) 8%,transparent)}
  dialog .pano-opt small{display:block;color:var(--mut);font-size:12px}
  `;
  const UI = (N.PanoUI = {
    panoViewer, exportHtml,
    init() {
      const app = N.App;
      if (!app || !app.v3 || !N.View3D || !N.View3D.prototype.renderPano360) return;
      const st = document.createElement('style');
      st.textContent = CSS;
      document.head.appendChild(st);
      const bar = $('#v3 .v3bar'), fit = $('#v3fit');
      if (!bar) return;
      const b = (this.btn = document.createElement('button'));
      b.id = 'v3pano'; b.className = 'vb ico'; b.title = '360° panorama ir virtuali ekskursija'; b.setAttribute('aria-label', b.title);
      b.innerHTML = IC360;
      bar.insertBefore(b, fit);
      b.onclick = () => this.dialog();
    },
    v3() { return N.App && N.App.v3; },
    rooms() { const p = N.App.p; return p ? p.rooms.filter(N.Pano.isMain) : []; },
    roomName(r) { return r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa'; },
    dialog() {
      const app = N.App, v = this.v3(), p = app.p;
      if (!v || !p) return;
      if (v._busy) return app.toast('Palaukite – 3D vaizdas dar užimtas.');
      const rooms = this.rooms();
      if (!rooms.length) return app.toast('Panoramai reikia bent vieno kambario (ne mažesnio kaip 3 m²).');
      const walking = v.mode === 'walk';
      const G = N.G;
      const here = walking ? p.rooms.find((r) => r.level === v.walk.level && !N.isOutdoor(r) && r.pts.length >= 3 && G.inPoly([v.walk.x, v.walk.y], r.pts)) : null;
      const gi = v.canPathTrace && v.canPathTrace();
      if (gi) N.View3D.loadPathTracer().catch(() => { /* išankstinis įkėlimas; klaida bus pranešta, kai fotorealistinio režimo prireiks */ });
      const maxW = v.panoMaxWidth();
      const multi = p.levels.length > 1;
      const last = this.last && this.last.pid === p.id && this.last.rev === p._rev ? this.last : null;
      const opt = (r) => `<option value="${esc(r.id)}"${here && here.id === r.id ? ' selected' : ''}>${esc(this.roomName(r))}${multi ? ' – ' + esc(N.levelName(r.level)) : ''}</option>`;
      app.dialog(`<h2>360° panorama</h2>
        <p class="mu">Panorama kuriama iš 1,6 m aukščio – tarsi stovėtumėte kambaryje. Ją galima apžiūrėti čia, įkelti į Facebook ar Google Photos, atidaryti VR akiniais.</p>
        <div class="pano-opt">
          <label><input type="radio" name="pk" value="tour" checked><span><b>Virtuali ekskursija</b><small>Panorama kiekvienam pagrindiniam kambariui (${rooms.length}), pereinama spaudžiant ant durų. Galima atsisiųsti vienu HTML failu – atsidaro bet kurioje naršyklėje be interneto.</small></span></label>
          <label><input type="radio" name="pk" value="one"><span><b>Viena panorama</b><small>${walking && here ? 'Iš vietos, kurioje stovite, arba pasirinkto kambario.' : 'Pasirinkto kambario laisviausioje vietoje.'}</small></span></label>
        </div>
        <label class="f" id="pano-room-f">Kambarys<select id="pano-room">${walking && here ? '<option value="@here" selected>Kur stoviu dabar</option>' : ''}${rooms.map(opt).join('')}</select></label>
        <label class="f">Kokybė<select id="pano-q"><option value="fast" selected>Greitas – švelnūs šešėliai</option>${gi ? '<option value="pt">Kokybiškas – tikras šviesos atspindėjimas (kelios minutės kambariui)</option>' : ''}</select></label>
        <label class="f">Dydis<select id="pano-w"><option value="4096" selected>4096×2048 (rekomenduojama)</option>${maxW >= 8192 ? '<option value="8192">8192×4096 – didžiausia raiška</option>' : ''}${maxW < 4096 ? '<option value="2048" selected>2048×1024</option>' : ''}</select></label>
        <label class="f">Apšvietimas<select id="pano-pre"><option value="">Kaip dabar</option>${Object.entries(N.PHOTO_PRESETS).map(([k, x]) => `<option value="${k}">${esc(x.name)}</option>`).join('')}</select></label>
        <div class="row"><button class="btn acc" value="go">Kurti</button>${last ? '<button class="btn" value="last">Atidaryti paskutinę</button>' : ''}<button class="btn" value="no">Atšaukti</button></div>`, (val, f) => {
        if (val === 'last' && last) return this.open(last.tour);
        if (val !== 'go') return;
        const kind = f.querySelector('input[name=pk]:checked').value;
        const o = { quality: f.querySelector('#pano-q').value, w: +f.querySelector('#pano-w').value, preset: f.querySelector('#pano-pre').value || null };
        if (kind === 'tour') this.runTour(o);
        else this.runOne(o, f.querySelector('#pano-room').value);
      });
      const f = $('#dlgf');
      const sync = () => { f.querySelector('#pano-room-f').hidden = f.querySelector('input[name=pk]:checked').value !== 'one'; };
      f.querySelectorAll('input[name=pk]').forEach((r) => (r.onchange = sync));
      sync();
    },
    progress(title) {
      if (N.Photo && N.Photo.progress) return N.Photo.progress(title, 'Ruošiama scena', true);
      const ac = new AbortController();
      return { signal: ac.signal, stopSignal: null, set() {}, close() {} };
    },
    async runTour(o) {
      const app = N.App, v = this.v3();
      const pr = this.progress('Kuriama virtuali ekskursija…');
      let tour;
      try {
        await sleep(30);
        tour = await v.renderTour(Object.assign({}, o, { signal: pr.signal, stopSignal: pr.stopSignal, maxSeconds: 180, onProgress: (f, txt) => pr.set(f, txt) }));
      } catch (e) {
        pr.close();
        if (e && e.message === 'abort') return app.toast('Ekskursijos kūrimas atšauktas.');
        if (o.quality === 'pt') { app.toast('Kokybiškas režimas šiame kompiuteryje per lėtas – ekskursija kuriama greitu režimu.'); return this.runTour(Object.assign({}, o, { quality: 'fast' })); }
        console.error(e);
        return app.toast('Ekskursijos sukurti nepavyko: per mažai vaizdo plokštės atminties. Pabandykite mažesnį dydį.');
      }
      pr.close();
      this.last = { pid: app.p.id, rev: app.p._rev, tour };
      this.open(tour);
    },
    async runOne(o, roomId) {
      const app = N.App, v = this.v3(), p = app.p;
      const plan = N.Pano.tourPlan(p);
      let pn;
      if (roomId === '@here') {
        const w = v.walk;
        const r = p.rooms.find((x) => x.level === w.level && N.G.inPoly([w.x, w.y], x.pts));
        pn = { id: (r && r.id) || 'here', name: r ? this.roomName(r) : 'Panorama', level: w.level, x: Math.round(w.x), y: Math.round(w.y), eye: 160, look: Math.atan2(Math.cos(w.yaw), -Math.sin(w.yaw)), hot: [] };
      } else {
        pn = Object.assign({}, plan.panos.find((x) => x.id === roomId), { hot: [] });
      }
      if (!pn || pn.x == null) return;
      const pr = this.progress('Kuriama 360° panorama…');
      try {
        await sleep(30);
        const res = await v.renderPano360(Object.assign({}, o, { x: pn.x, y: pn.y, level: pn.level, eye: pn.eye, look: pn.look, signal: pr.signal, stopSignal: pr.stopSignal, maxSeconds: 180, onProgress: (f, txt) => pr.set(f, txt) }));
        Object.assign(pn, { src: res.url, w: res.w, h: res.h, ms: Math.round(res.ms), bytes: res.bytes.length });
      } catch (e) {
        pr.close();
        if (e && e.message === 'abort') return app.toast('Panoramos kūrimas atšauktas.');
        if (o.quality === 'pt') { app.toast('Kokybiškas režimas šiame kompiuteryje per lėtas – panorama kuriama greitu režimu.'); return this.runOne(Object.assign({}, o, { quality: 'fast' }), roomId); }
        console.error(e);
        return app.toast('Panoramos sukurti nepavyko: per mažai vaizdo plokštės atminties. Pabandykite mažesnį dydį.');
      }
      pr.close();
      const tour = { title: plan.title, north: plan.north, plan: plan.plan, panos: [pn] };
      this.last = { pid: p.id, rev: p._rev, tour };
      this.open(tour);
    },
    open(tour) {
      this.close();
      const ov = (this.ov = document.createElement('div'));
      ov.className = 'pano-ov';
      ov.innerHTML = '<div class="pano-v" style="position:absolute;inset:0"></div>';
      document.body.appendChild(ov);
      const fb = N.Photo && N.Photo.fileBase ? N.Photo.fileBase() : 'namas';
      const save = async (name, u8, mime) => {
        if (N.Photo && N.Photo.save) return N.Photo.save(name, u8, mime);
        return N.App.saveBlob(new Blob([u8], { type: mime }), name);
      };
      const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kambarys';
      this.viewer = panoViewer(ov.firstChild, tour, {
        buttons: [
          { id: 'jpg', label: 'Atsisiųsti JPG (360°)', onClick: async (api) => {
            const pn = tour.panos.find((x) => x.id === api.cur());
            const ok = await save(fb + '-360-' + slug(pn.name) + '.jpg', N.Pano.b64ToU8(pn.src), 'image/jpeg');
            N.App.toast(ok ? 'Panorama atsisiųsta.' : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
          } },
          { id: 'html', label: 'Atsisiųsti ekskursiją (HTML)', acc: true, onClick: async (api, el) => {
            el.disabled = true; el.textContent = 'Ruošiama…';
            try {
              const html = await exportHtml(tour);
              const u8 = new TextEncoder().encode(html);
              const ok = await save(fb + '-ekskursija.html', u8, 'text/html');
              N.App.toast(ok ? `Ekskursija išsaugota (${(u8.length / 1048576).toFixed(1)} MB) – siųskite failą šeimai, jis atsidaro be interneto.` : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
            } catch (e) { console.error(e); N.App.toast('Ekskursijos išsaugoti nepavyko.'); }
            el.disabled = false; el.textContent = 'Atsisiųsti ekskursiją (HTML)';
          } },
          { id: 'x', label: 'Uždaryti', onClick: () => this.close() },
        ],
      });
      this._esc = (e) => { if (e.key === 'Escape') this.close(); };
      window.addEventListener('keydown', this._esc);
    },
    close() {
      if (this.viewer) { this.viewer.destroy(); this.viewer = null; }
      if (this.ov) { this.ov.remove(); this.ov = null; }
      if (this._esc) { window.removeEventListener('keydown', this._esc); this._esc = null; }
    },
  });

  window.addEventListener('nk-v3', () => { try { UI.init(); } catch (e) { console.error('Panoramos UI', e); } }, { once: true }); // app.js initView3D
})();

/* The bridge: the homepage hero animation.
   Each page of the website is a panel of the bridge deck. Pick 1, 5 or 10 pages and the span rebuilds to that
   length; the warm lights are customers crossing from Google, Facebook and ChatGPT to the business.
   Plain canvas, no libraries. Stops when off screen or paused; draws one still frame for reduced motion. */
(function () {
  var box = document.querySelector('[data-bridge]');
  if (!box) return;
  var cv = box.querySelector('canvas'), g = cv.getContext('2d');
  if (!g) return;
  var radios = [].slice.call(box.querySelectorAll('input[name=span]'));
  var pauseBtn = box.querySelector('.bridge-pause');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var LAMP = '#FFC977', ICE = '#EEF2F7', STEEL = '#9FB2CE';
  var KINDS = {
    1: ['one'], 5: ['Home', 'Services', 'About', 'Reviews', 'Contact'],
    10: ['Home', 'Services', 'Service 1', 'Service 2', 'Service 3', 'Areas', 'Gallery', 'Reviews', 'About', 'Contact']
  };
  var W = 0, H = 0, dpr = 1, S = null, n = 1, items = [], morph = null, geo = null;
  var lights = [], glow = 0, built = 0, running = false, paused = false, visible = true, last = 0, clock = 0, nextLight = 0, src = 0, touched = false;

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* --- Measurements --- */
  function measure() {
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var small = W < 760, edge = clamp(W * 0.05, 20, 72) + Math.max(0, (W - 1464) / 2);
    S = { small: small, edge: edge, deck: H - (small ? 46 : 52), shopW: small ? 46 : 92, tower: small ? 15 : 32 };
    S.side = edge + (small ? 66 : clamp(W * 0.125, 130, 178));
    S.shopX = W - edge - S.shopW;
  }
  // Where everything sits for a site of k pages
  function plan(k) {
    var avail = W - 2 * S.side - 2 * S.tower, step, w, h;
    if (k === 1) { w = Math.min(avail * 0.74, 270); step = w * 1.12; h = w * 0.6; }
    else { step = Math.min(avail / k, k === 5 ? 132 : 104); w = step * (S.small ? 0.86 : 0.88); h = Math.min(w * 1.28, H * 0.36); if (S.small && k === 10) h = w * 2; }
    var span = step * k + step * 0.12, cx = W / 2, x0 = cx - step * k / 2;
    var top = S.deck - h - 5, low = top - (S.small ? 13 : 20), peak = Math.max(S.small ? 22 : 30, low - clamp(span * 0.16, S.small ? 42 : 62, S.small ? 64 : 104));
    var tiles = [];
    for (var i = 0; i < k; i++) tiles.push({ x: x0 + step * i + (step - w) / 2, y: top, w: w, h: h, kind: KINDS[k][i] });
    return { l: cx - span / 2 - S.tower / 2, r: cx + span / 2 + S.tower / 2, low: low, peak: peak, tiles: tiles };
  }
  function lerpRect(a, b, t) { return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) }; }

  // One page splits into five, five into ten, and back again
  function go(k, instant) {
    var to = plan(k), from = geo, old = items.filter(function (it) { return it.to; }).map(function (it) { return { r: it.now, kind: it.kind }; });
    n = k;
    if (instant || !from || !old.length) {
      geo = to; morph = null;
      items = to.tiles.map(function (t) { return { now: t, to: t, a: 1, kind: t.kind }; });
      return;
    }
    var grow = to.tiles.length >= old.length, list = [];
    if (grow) to.tiles.forEach(function (t, i) {
      var p = Math.min(old.length - 1, Math.floor(i * old.length / to.tiles.length)), sibs = to.tiles.filter(function (_, j) { return Math.floor(j * old.length / to.tiles.length) === p; }).length;
      var first = Math.ceil(p * to.tiles.length / old.length), pr = old[p].r, sw = pr.w / sibs;
      var start = { x: pr.x + sw * (i - first), y: pr.y, w: sw, h: pr.h };
      list.push({ from: start, now: start, to: t, a: 1, kind: t.kind });
    });
    else {
      old.forEach(function (o, i) {
        var t = to.tiles[Math.floor(i * to.tiles.length / old.length)], share = old.length / to.tiles.length, sw = t.w / share;
        list.push({ from: o.r, now: o.r, to: null, end: { x: t.x + sw * (i % share), y: t.y, w: sw, h: t.h }, a: 1, fade: -1, kind: o.kind });
      });
      to.tiles.forEach(function (t) { list.push({ from: t, now: t, to: t, a: 0, fade: 1, kind: t.kind }); });
    }
    items = list;
    morph = { t: 0, from: { l: from.l, r: from.r, low: from.low, peak: from.peak }, to: to };
  }
  function stepMorph(dt) {
    if (!morph) return;
    morph.t = Math.min(1, morph.t + dt / 1.1);
    var e = ease(morph.t), a = morph.from, b = morph.to;
    geo = { l: mix(a.l, b.l, e), r: mix(a.r, b.r, e), low: mix(a.low, b.low, e), peak: mix(a.peak, b.peak, e), tiles: b.tiles };
    items.forEach(function (it) {
      it.now = lerpRect(it.from, it.to || it.end, e);
      if (it.fade === 1) it.a = clamp((morph.t - 0.72) / 0.28, 0, 1);
      if (it.fade === -1) it.a = 1 - clamp((morph.t - 0.72) / 0.28, 0, 1);
    });
    if (morph.t >= 1) { items = items.filter(function (it) { return it.to; }); items.forEach(function (it) { it.now = it.to; it.a = 1; }); morph = null; }
  }

  /* --- Customers --- */
  function sources() {
    var names = S.small ? ['Google', 'Maps', 'Facebook', 'ChatGPT'] : ['Google Search', 'Google Maps', 'Facebook', 'ChatGPT'];
    var gap = S.small ? 21 : 32, top = S.deck - (S.small ? 104 : 158);
    return names.map(function (t, i) { return { t: t, x: S.edge, y: top + gap * i }; });
  }
  function ramp() { return S.edge + (S.small ? 58 : 172); } // where the approach roads join the deck
  function at(L) { // position of one light
    var s = L.s, a = ramp();
    if (L.u < 1) {
      var u = L.u, x0 = s.x + s.w + 8, y0 = s.y - 4, c = mix(x0, a, 0.7);
      var v = 1 - u;
      return { x: v * v * v * x0 + 3 * v * v * u * c + 3 * v * u * u * mix(x0, a, 0.3) + u * u * u * a, y: v * v * v * y0 + 3 * v * v * u * y0 + 3 * v * u * u * S.deck + u * u * u * S.deck };
    }
    return { x: a + L.d, y: S.deck };
  }
  function stepLights(dt) {
    var end = S.shopX + S.shopW * 0.3, sp = S.small ? 82 : 215;
    if (built >= 1 && clock > nextLight) {
      var list = sources(); list.forEach(function (s) { s.w = widthOf(s.t); });
      lights.push({ s: list[[0, 2, 1, 3, 0, 1, 2, 3][src++ % 8]], u: 0, d: 0, k: 0.88 + (src * 37 % 25) / 100 });
      nextLight = clock + (S.small ? 1.25 : 1.05);
    }
    lights = lights.filter(function (L) {
      if (L.u < 1) L.u = Math.min(1, L.u + dt / 0.9); else L.d += sp * L.k * dt;
      if (ramp() + L.d >= end) { glow = 1; return false; }
      return true;
    });
    glow = Math.max(0, glow - dt * 0.9);
  }

  /* --- Drawing --- */
  function font(px, wt) { return (wt || 560) + ' ' + px + 'px Archivo, system-ui, sans-serif'; }
  function widthOf(t) { g.font = font(S.small ? 11 : 14.5); return g.measureText(t).width; }
  function line(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  var CITY_L = [[0, 22, 40], [24, 16, 62], [42, 26, 48], [70, 14, 88], [86, 24, 58], [112, 18, 74], [132, 30, 36], [164, 16, 52], [182, 26, 30], [210, 34, 20]];
  function city() {
    var k = S.small ? 0.42 : 1.15;
    [0, 1].forEach(function (flip) {
      CITY_L.forEach(function (b, i) {
        var w = b[1] * k, h = b[2] * k * (flip ? 0.72 : 1), x = b[0] * k + (S.small ? 0 : Math.max(0, S.edge - 90)); if (flip) x = W - x - w;
        rect(x, S.deck - h, w, h, 'rgba(12,28,60,.92)');
        for (var y = S.deck - h + 6; y < S.deck - 8; y += 8) for (var q = 0; q < 2; q++) if ((i * 7 + Math.round(y) * 3 + q * 5) % 11 < 3) rect(x + w * (0.25 + q * 0.38), y, 2, 3, 'rgba(255,201,119,.28)');
      });
    });
  }
  function cableY(x) {
    var c = (geo.l + geo.r) / 2, half = (geo.r - geo.l) / 2, u = (x - c) / half;
    return geo.low + (geo.peak - geo.low) * u * u;
  }
  function sideLen() { return Math.min(geo.l - (S.small ? 2 : S.edge * 0.4), (geo.r - geo.l) * 0.6 + 60); }
  function tower(x) {
    var w = S.tower, top = geo.peak, d = S.deck, k = w / 32;
    g.fillStyle = '#B98A5E'; g.fillRect(x - w / 2, top + 6 * k, w, d - top + 20 - 6 * k);
    g.fillStyle = 'rgba(8,18,38,.28)'; g.fillRect(x + w * 0.18, top + 6 * k, w * 0.32, d - top + 20 - 6 * k);
    rect(x - w * 0.62, top + 2 * k, w * 1.24, 6 * k, '#D9AC7C');
    [-0.42, 0.42].forEach(function (o) { rect(x + o * w - 4 * k, top - 9 * k, 8 * k, 12 * k, '#D9AC7C'); g.fillStyle = '#7FA7C9'; g.beginPath(); g.moveTo(x + o * w - 5 * k, top - 9 * k); g.lineTo(x + o * w, top - 21 * k); g.lineTo(x + o * w + 5 * k, top - 9 * k); g.fill(); });
    // arch
    var aw = w * 0.23, ay = top + (d - top) * 0.3;
    g.fillStyle = '#132A55'; g.beginPath(); g.moveTo(x - aw, d - 2); g.lineTo(x - aw, ay + 10 * k); g.quadraticCurveTo(x - aw, ay, x, ay - 9 * k); g.quadraticCurveTo(x + aw, ay, x + aw, ay + 10 * k); g.lineTo(x + aw, d - 2); g.fill();
  }
  function page(it, heat) {
    var r = it.now, x = r.x, y = r.y, w = r.w, h = r.h, k = it.kind, a = it.a;
    if (w < 3) return;
    g.save(); g.globalAlpha = a;
    rect(x, y, w, h, ICE);
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    var N = '#102040', B = '#2E6BDB', L = '#B4C0D2', m = w * 0.09, bar = Math.max(3, h * 0.075);
    rect(x, y, w, bar, N);
    function ln(px, py, pw, c, t) { rect(x + px * w, y + py * h, pw * w, t || Math.max(1.5, h * 0.022), c || L); }
    if (k === 'one') {
      ln(0.06, 0.18, 0.36, N, h * 0.07); ln(0.06, 0.29, 0.28, N, h * 0.07); ln(0.06, 0.41, 0.34); ln(0.06, 0.46, 0.3);
      ln(0.06, 0.54, 0.17, B, h * 0.09);
      rect(x + w * 0.52, y + h * 0.16, w * 0.42, h * 0.47, '#A9C4EE'); g.fillStyle = '#6E97D6'; g.beginPath(); g.moveTo(x + w * 0.52, y + h * 0.63); g.lineTo(x + w * 0.68, y + h * 0.36); g.lineTo(x + w * 0.79, y + h * 0.52); g.lineTo(x + w * 0.85, y + h * 0.44); g.lineTo(x + w * 0.94, y + h * 0.63); g.fill();
      [0.06, 0.37, 0.68].forEach(function (q) { rect(x + q * w, y + h * 0.71, w * 0.05, w * 0.05, B); ln(q + 0.07, 0.72, 0.17, N); ln(q + 0.07, 0.78, 0.19); });
      ln(0.06, 0.9, 0.88, N, h * 0.05);
    } else if (k === 'Home') {
      rect(x, y + bar, w, h * 0.42, '#A9C4EE'); ln(0.1, 0.18, 0.62, N, h * 0.05); ln(0.1, 0.26, 0.45, N, h * 0.05); ln(0.1, 0.36, 0.34, B, h * 0.07);
      [0.1, 0.4, 0.7].forEach(function (q) { rect(x + q * w, y + h * 0.58, w * 0.2, h * 0.14, '#D3DCE9'); ln(q, 0.77, 0.2); ln(q, 0.82, 0.14); });
    } else if (k === 'Contact') {
      ln(0.1, 0.16, 0.5, N, h * 0.05); g.strokeStyle = L; g.lineWidth = 1;
      [0.28, 0.43].forEach(function (q) { g.strokeRect(x + m, y + q * h, w - 2 * m, h * 0.1); }); g.strokeRect(x + m, y + h * 0.58, w - 2 * m, h * 0.17); ln(0.1, 0.81, 0.45, B, h * 0.09);
    } else if (k === 'Reviews') {
      ln(0.1, 0.16, 0.5, N, h * 0.05);
      [0.3, 0.52, 0.74].forEach(function (q) { for (var i = 0; i < 5; i++) rect(x + w * (0.1 + i * 0.1), y + q * h, w * 0.065, w * 0.065, '#E5A23C'); ln(0.1, q + 0.08, 0.78); ln(0.1, q + 0.125, 0.55); });
    } else if (k === 'Gallery') {
      ln(0.1, 0.16, 0.5, N, h * 0.05);
      for (var i = 0; i < 6; i++) rect(x + w * (0.1 + (i % 2) * 0.42), y + h * (0.27 + Math.floor(i / 2) * 0.22), w * 0.38, h * 0.18, ['#A9C4EE', '#D3DCE9', '#C9B79C', '#A9C4EE', '#D3DCE9', '#8FB0E3'][i]);
    } else if (k === 'About') {
      g.fillStyle = '#A9C4EE'; g.beginPath(); g.arc(x + w / 2, y + h * 0.3, w * 0.2, 0, 7); g.fill(); ln(0.25, 0.53, 0.5, N, h * 0.045);
      [0.64, 0.7, 0.76, 0.82].forEach(function (q, i) { ln(0.1, q, i === 3 ? 0.5 : 0.8); });
    } else if (k === 'Areas') {
      rect(x, y + bar, w, h * 0.55, '#D3DCE9'); g.strokeStyle = '#8FB0E3'; g.lineWidth = Math.max(2, w * 0.07); g.beginPath(); g.moveTo(x, y + h * 0.42); g.quadraticCurveTo(x + w * 0.5, y + h * 0.14, x + w, y + h * 0.5); g.stroke();
      g.fillStyle = B; g.beginPath(); g.arc(x + w * 0.45, y + h * 0.42, w * 0.07, 0, 7); g.fill(); ln(0.1, 0.72, 0.6, N, h * 0.045); ln(0.1, 0.81, 0.8); ln(0.1, 0.87, 0.6);
    } else {
      ln(0.1, 0.16, 0.55, N, h * 0.05); rect(x + m, y + h * 0.27, w - 2 * m, h * 0.24, k === 'Services' ? '#D3DCE9' : '#A9C4EE');
      [0.59, 0.69, 0.79].forEach(function (q) { rect(x + m, y + q * h, w * 0.06, w * 0.06, B); ln(0.22, q + 0.005, 0.6); });
    }
    if (heat > 0) { g.globalAlpha = a * heat * 0.34; rect(x, y, w, h, LAMP); }
    g.restore();
    if (heat > 0) { g.globalAlpha = a * heat; g.strokeStyle = LAMP; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.globalAlpha = 1; }
  }
  function shop() {
    var w = S.shopW, x = S.shopX, h = w * 0.72, y = S.deck - h, lit = 0.62 + glow * 0.38;
    if (glow > 0) { var rg = g.createRadialGradient(x + w / 2, y + h * 0.6, 0, x + w / 2, y + h * 0.6, w * 1.3); rg.addColorStop(0, 'rgba(255,201,119,' + 0.35 * glow + ')'); rg.addColorStop(1, 'rgba(255,201,119,0)'); g.fillStyle = rg; g.fillRect(x - w, y - w, w * 3, S.deck - y + w); }
    rect(x, y, w, h, '#23427A'); rect(x, y, w, h * 0.12, '#305594');
    g.fillStyle = 'rgba(255,201,119,' + lit + ')'; g.fillRect(x + w * 0.4, y + h * 0.5, w * 0.5, h * 0.32); g.fillRect(x + w * 0.1, y + h * 0.5, w * 0.2, h * 0.5);
    for (var i = 0; i < 8; i++) rect(x - w * 0.04 + i * w * 0.135, y + h * 0.26, w * 0.136, h * 0.17, i % 2 ? '#6FA8FF' : ICE);
    g.font = font(S.small ? 11 : 14.5); g.fillStyle = ICE; g.textAlign = 'right';
    if (S.small) { g.fillText('Your', x + w, y - 21); g.fillText('business', x + w, y - 8); } else g.fillText('Your business', x + w, y - 13);
    g.textAlign = 'left';
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var d = S.deck, i;
    city();
    // banks and river
    var water = g.createLinearGradient(0, d, 0, H); water.addColorStop(0, 'rgba(27,63,119,.55)'); water.addColorStop(1, 'rgba(8,18,38,0)');
    g.fillStyle = water; g.fillRect(0, d + 14, W, H - d);
    // side and main cables, drawn on from the left while building
    var reach = W * ease(clamp(built / 0.6, 0, 1)), sl = sideLen(), sr = Math.min(W - geo.r - (S.small ? 2 : S.edge * 0.4), sl);
    g.save(); g.beginPath(); g.rect(0, 0, reach, H); g.clip();
    var step = S.small ? 11 : 22, x;
    g.strokeStyle = 'rgba(159,178,206,.55)'; g.lineWidth = 1;
    for (x = geo.l + step; x < geo.r - 2; x += step) {
      var foot = d; for (i = 0; i < items.length; i++) if (x >= items[i].now.x && x <= items[i].now.x + items[i].now.w) { foot = items[i].now.y; break; }
      line(x, cableY(x), x, foot);
    }
    function sideY(u) { return mix(geo.peak, d, 1 - Math.pow(1 - u, 1.7)); }
    [[geo.l, -1, sl], [geo.r, 1, sr]].forEach(function (q) { for (var s = step; s < q[2]; s += step) line(q[0] + q[1] * s, sideY(s / q[2]), q[0] + q[1] * s, d); });
    g.strokeStyle = STEEL; g.lineWidth = S.small ? 1.6 : 2.6; g.beginPath();
    for (i = 0; i <= 24; i++) { x = geo.l - sl + sl * i / 24; g.lineTo(x, sideY(1 - i / 24)); }
    for (i = 1; i <= 48; i++) { x = mix(geo.l, geo.r, i / 48); g.lineTo(x, cableY(x)); }
    for (i = 1; i <= 24; i++) g.lineTo(geo.r + sr * i / 24, sideY(i / 24));
    g.stroke();
    g.fillStyle = 'rgba(255,214,150,.95)'; // the string of bulbs on the cable
    for (x = geo.l + step * 2; x < geo.r - 4; x += step * 2) { g.beginPath(); g.arc(x, cableY(x), S.small ? 1.2 : 2, 0, 7); g.fill(); }
    // deck
    rect(0, d, W, S.small ? 4 : 6, '#3E5F93'); rect(0, d + (S.small ? 4 : 6), W, S.small ? 3 : 5, '#1B3560');
    tower(geo.l); tower(geo.r);
    g.restore();
    // pages lower into place
    var pos = lights.map(at), drop = clamp((built - 0.55) / 0.45, 0, 1);
    if (drop > 0) {
      g.save(); if (drop < 1) { g.globalAlpha = drop; g.translate(0, -(1 - ease(drop)) * 46); }
      items.forEach(function (it) {
        var c = it.now.x + it.now.w / 2, heat = 0;
        pos.forEach(function (p, q) { if (lights[q].u >= 1) heat = Math.max(heat, 1 - Math.abs(p.x - c) / (it.now.w * 0.55)); });
        page(it, clamp(heat, 0, 1));
      });
      g.restore();
      if (!morph && built >= 1) {
        g.textAlign = 'center'; g.fillStyle = STEEL;
        if (n === 1) { g.font = font(S.small ? 11 : 14); g.fillText('Everything on one page', W / 2, d + (S.small ? 23 : 30)); }
        else if (!(S.small && n === 10)) { g.font = font(S.small ? (W < 380 ? 8.5 : 9.5) : 13); items.forEach(function (it) { g.fillText(it.kind, it.now.x + it.now.w / 2, d + (S.small ? 22 : 30)); }); }
        else { g.font = font(11); g.fillText('A page for every service and area', W / 2, d + 23); }
        g.textAlign = 'left';
      }
    }
    // where customers come from
    var a = ramp();
    sources().forEach(function (s) {
      s.w = widthOf(s.t); var x0 = s.x + s.w + 8, y0 = s.y - 4, c = mix(x0, a, 0.7);
      g.strokeStyle = 'rgba(255,201,119,.32)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(c, y0, mix(x0, a, 0.3), d, a, d); g.stroke();
      g.save(); g.shadowColor = '#0A1734'; g.shadowBlur = 7; g.fillStyle = ICE; g.fillText(s.t, s.x, s.y); g.fillText(s.t, s.x, s.y); g.restore();
    });
    shop();
    pos.forEach(function (p, q) {
      var R = S.small ? 7 : 13;
      if (lights[q].u >= 1) { var tail = S.small ? 26 : 64, lg = g.createLinearGradient(p.x - tail, 0, p.x, 0); lg.addColorStop(0, 'rgba(255,201,119,0)'); lg.addColorStop(1, 'rgba(255,201,119,.9)'); g.fillStyle = lg; g.fillRect(Math.max(a, p.x - tail), d - 1, Math.min(tail, p.x - a), S.small ? 3 : 4); }
      var h = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); h.addColorStop(0, 'rgba(255,226,175,.95)'); h.addColorStop(0.3, 'rgba(255,201,119,.6)'); h.addColorStop(1, 'rgba(255,201,119,0)');
      g.fillStyle = h; g.fillRect(p.x - R, p.y - R, 2 * R, 2 * R);
      g.fillStyle = '#FFF3DC'; g.beginPath(); g.arc(p.x, p.y, S.small ? 1.8 : 3, 0, 7); g.fill();
    });
  }

  /* --- Loop --- */
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock += dt;
    if (built < 1) built = Math.min(1, built + dt / 1.7);
    // Opening move, once: the one-page bridge grows into the five-page one
    if (!touched && n === 1 && clock > 3.1) { touched = true; check(5); go(5); }
    stepMorph(dt); stepLights(dt); draw();
    requestAnimationFrame(frame);
  }
  function check(k) { radios.forEach(function (r) { r.checked = +r.value === k; }); box.setAttribute('data-span', k); }
  function sync() {
    var want = visible && !paused && !calm.matches && !document.hidden;
    if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!want) running = false;
  }
  function still() { // one finished frame, lights parked on the deck
    built = 1; var list = sources(); list.forEach(function (s) { s.w = widthOf(s.t); });
    lights = [0.12, 0.34, 0.55, 0.8].map(function (f, i) { return { s: list[i], u: 1, d: (S.shopX - ramp()) * f, k: 1 }; });
    glow = 0.6; draw();
  }
  radios.forEach(function (r) {
    r.addEventListener('change', function () {
      touched = true; var k = +r.value; box.setAttribute('data-span', k);
      if (running) { built = Math.max(built, 1); go(k); }
      else { go(k, true); if (calm.matches) still(); else { built = 1; draw(); } }
    });
  });
  pauseBtn.addEventListener('click', function () {
    paused = !paused; pauseBtn.setAttribute('aria-pressed', paused); pauseBtn.querySelector('span').textContent = paused ? 'Play animation' : 'Pause animation'; sync();
  });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }, { threshold: 0.05 }).observe(cv);
  var lastW = 0;
  function resize() {
    if (Math.abs(cv.clientWidth - lastW) < 1 && lastW) return; // ignore mobile address-bar changes
    lastW = cv.clientWidth; measure(); lights = []; go(n, true);
    if (calm.matches) still(); else draw();
  }
  function start() {
    box.classList.add('ready');
    if (calm.matches) { n = 5; check(5); pauseBtn.hidden = true; } else check(1);
    lastW = 0; resize(); sync();
  }
  window.addEventListener('resize', resize);
  if (calm.addEventListener) calm.addEventListener('change', function () { pauseBtn.hidden = calm.matches; sync(); if (calm.matches) still(); });
  start();
  if (document.fonts && document.fonts.load) document.fonts.load('560 14px Archivo').then(function () { if (!running) draw(); });
})();

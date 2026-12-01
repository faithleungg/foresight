/* Brain light v2: the round particles around the brain float gently.
   The photo is drawn into a canvas; isolated round particles (sitting on the dark background, not on the brain's texture)
   are lifted out, the spot is filled with the background, and each particle is redrawn every frame on a slow drift.
   The hero's CSS filter (invert + grey + depth) still applies, since it now styles the canvas. */
(function () {
  var img = document.querySelector('.hero--brain .hero-img');
  if (!img) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start() {
    var W = img.naturalWidth, H = img.naturalHeight;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    cv.className = img.className; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', img.alt);
    var cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0);
    var id = cx.getImageData(0, 0, W, H), d = id.data, N = W * H, L = new Float32Array(N);
    for (var i = 0; i < N; i++) L[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];

    // connected bright blobs
    var T = 60, seen = new Uint8Array(N), parts = [];
    for (i = 0; i < N; i++) {
      if (seen[i] || L[i] < T) continue;
      var st = [i]; seen[i] = 1; var n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0, sx = 0, sy = 0;
      while (st.length) {
        var j = st.pop(), px = j % W, py = (j / W) | 0; n++; sx += px; sy += py;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        if (px > 0 && !seen[j - 1] && L[j - 1] >= T) { seen[j - 1] = 1; st.push(j - 1); }
        if (px < W - 1 && !seen[j + 1] && L[j + 1] >= T) { seen[j + 1] = 1; st.push(j + 1); }
        if (py > 0 && !seen[j - W] && L[j - W] >= T) { seen[j - W] = 1; st.push(j - W); }
        if (py < H - 1 && !seen[j + W] && L[j + W] >= T) { seen[j + W] = 1; st.push(j + W); }
      }
      var bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (bw < 5 || bw > 40 || Math.abs(bw - bh) > 2 || n / (bw * bh) < .6) continue;
      var c = { x: sx / n, y: sy / n, r: Math.max(bw, bh) / 2 };
      // isolated: a ring around it must be dark and quiet (no brain texture underneath)
      var R = c.r * 2.2 + 3, sum = 0, mx = 0, k = 0, cr = 0, cg = 0, cb = 0;
      for (var a = 0; a < 48; a++) {
        var qx = Math.round(c.x + Math.cos(a / 48 * 6.283) * R), qy = Math.round(c.y + Math.sin(a / 48 * 6.283) * R);
        if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
        var q = qy * W + qx; sum += L[q]; if (L[q] > mx) mx = L[q]; k++; cr += d[q * 4]; cg += d[q * 4 + 1]; cb += d[q * 4 + 2];
      }
      if (!k || sum / k > 34 || mx > 70) continue;
      // background colour: sampled further out, darker quarter, so the particle's own glow doesn't tint the fill
      var R2 = R * 1.6, smp = [];
      for (a = 0; a < 64; a++) {
        qx = Math.round(c.x + Math.cos(a / 64 * 6.283) * R2); qy = Math.round(c.y + Math.sin(a / 64 * 6.283) * R2);
        if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
        q = qy * W + qx; smp.push([L[q], d[q * 4], d[q * 4 + 1], d[q * 4 + 2]]);
      }
      smp.sort(function (u, v) { return u[0] - v[0]; });
      var lo = smp.slice(0, Math.max(1, smp.length >> 2)), br = 0, bgg = 0, bb = 0;
      lo.forEach(function (u) { br += u[1]; bgg += u[2]; bb += u[3]; });
      c.bg = [br / lo.length, bgg / lo.length, bb / lo.length]; c.R = R; parts.push(c);
    }

    // lift each particle out as an additive sprite (patch minus its background), then fill its spot with that background
    parts.forEach(function (p) {
      var s = Math.ceil(p.R) * 2 + 2, ox = Math.round(p.x) - s / 2, oy = Math.round(p.y) - s / 2;
      var sp = document.createElement('canvas'); sp.width = sp.height = s;
      var sc = sp.getContext('2d'), out = sc.createImageData(s, s), o = out.data;
      for (var yy = 0; yy < s; yy++) for (var xx = 0; xx < s; xx++) {
        var gx = ox + xx, gy = oy + yy; if (gx < 0 || gy < 0 || gx >= W || gy >= H) continue;
        var dd = Math.hypot(gx - p.x, gy - p.y), f = dd < p.R - 2 ? 1 : dd > p.R ? 0 : (p.R - dd) / 2;
        var g = (gy * W + gx) * 4, t = (yy * s + xx) * 4;
        o[t] = Math.max(0, d[g] - p.bg[0]) * f; o[t + 1] = Math.max(0, d[g + 1] - p.bg[1]) * f; o[t + 2] = Math.max(0, d[g + 2] - p.bg[2]) * f; o[t + 3] = 255;
      }
      sc.putImageData(out, 0, 0);
      p.sp = sp; p.ox = ox; p.oy = oy;
      // drift: bigger particles move a little more (they read as closer)
      p.A = 2 + Math.min(10, p.r * .9); p.w1 = .25 + Math.random() * .35; p.w2 = .2 + Math.random() * .3;
      p.f1 = Math.random() * 6.283; p.f2 = Math.random() * 6.283;
    });
    var base = document.createElement('canvas'); base.width = W; base.height = H;
    var bx = base.getContext('2d'); bx.drawImage(img, 0, 0);
    parts.forEach(function (p) {
      var g = bx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.R * 1.2);
      var col = 'rgb(' + p.bg.map(Math.round).join(',') + ')';
      g.addColorStop(0, col); g.addColorStop(.7, col); g.addColorStop(1, 'rgba(' + p.bg.map(Math.round).join(',') + ',0)');
      bx.fillStyle = g; bx.beginPath(); bx.arc(p.x, p.y, p.R * 1.2, 0, 6.283); bx.fill();
    });

    function draw(t) {
      cx.globalCompositeOperation = 'source-over'; cx.drawImage(base, 0, 0);
      cx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        cx.drawImage(p.sp, p.ox + Math.sin(t * p.w1 + p.f1) * p.A * .2, p.oy + Math.sin(t * p.w2 + p.f2) * p.A * 1.6);   // mostly up and down (Agentation note)
      }
    }
    img.parentNode.insertBefore(cv, img); img.style.display = 'none';
    cv.dataset.particles = parts.length;
    if (reduce) { draw(0); return; }
    var on = true, t0 = performance.now();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on) requestAnimationFrame(loop); }).observe(cv);
    function loop(now) { if (!on) return; draw((now - t0) / 1000); requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
  }
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start);
})();

/* Horizon hero: a globe turned on its side, its pole (the node) facing the middle of the screen, with meridians running
   to it (a single model every institution's knowledge flows into). Points climb each meridian to the node.
   Interactive like Horizon v2 (Agentation note): hovering a line, or either half of the limb, shows a pulsing mint dot and
   that line's source label, which follows the cursor; clicking adds a teal point that climbs at the same pace as the others;
   the node square gives a small bounce whenever a point arrives. Pauses off-screen; still for reduced motion. */
(function () {
  var cv = document.querySelector('.hero-horizon');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GROUND = '#fff';
  var S = { W: 0, H: 0, parts: [], vis: [], hover: null, bounce: -1e9, la: [], lp: [] };
  var N = 9, HIT = 16, BOUNCE = 420;
  // one source per meridian, then the limb's two halves (top, bottom on screen)
  var LABELS = ['Imaging', 'Pathology reports', 'Genomics', 'Lab results', 'Clinical notes', 'Vitals', 'ECGs', 'Medications', 'Procedures']; // v2's set on the nine meridians; the limb halves stay unlabelled (Agentation note)
  function cap(t) { return t.toUpperCase().replace('ECGS', 'ECGs'); } // caps, but ECGs keeps its lower-case plural
  var FONT = '500 11px "Geist Mono", ui-monospace, Menlo, monospace';
  // the paths, by how far each is squeezed from the limb circle: nine meridians, then the limb halves (f = -1, 1)
  var F = [];
  for (var k = 0; k < N; k++) F.push((k - (N - 1) / 2) / 5);
  F.push(-1, 1);

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  (function init() {
    var r = rng(7);
    for (var k = 0; k < N; k++) for (var j = 0; j < 3; j++) S.parts.push({ k: k, off: r(), sp: .6 + r() * .5 });
  })();

  // geometry lives in a rotated frame (W and H swapped) so the dome is drawn upright and turned 90 degrees on screen;
  // a rounder dome, like a real globe: the sphere's radius is 60% of the hero height; the meridians are the limb circle
  // squeezed sideways (by 0.8, 0.6, 0.4, 0.2, 0), so they share its roundness and can never cross it
  // on phones (900px and narrower) the dome stands upright instead, at 0 degrees, its tip just under the title block
  // (Agentation note); the virtual frame is then the screen itself
  function geom() {
    var W = S.up ? S.W : S.H, H = S.up ? S.H : S.W;
    S.vw = W; S.vh = H;
    S.ax = W / 2;
    if (S.up) { S.ay = S.ny; S.R = Math.max(W * .75, H - S.ay); }   // wide enough that the rim runs off the bottom edge
    else { S.ay = S.nx || H * .55; S.R = W * .6; }
    S.cy = S.ay + S.R;
    S.thMax = Math.acos(Math.max(-1, Math.min(1, (S.cy - H) / S.R))); // where the limb leaves the right edge of the screen
  }
  function mp(f, th) { return [S.ax + f * S.R * Math.sin(th), S.cy - S.R * Math.cos(th)]; }   // virtual frame
  function toScreen(v) { return S.up ? v : [v[1], S.H - v[0]]; }
  function toVirtual(x, y) { return S.up ? [x, y] : [S.H - y, x]; }
  function nearest(x, y) {
    var v = toVirtual(x, y), best = null, bd = HIT * HIT;
    for (var k = 0; k < F.length; k++) for (var s = 2; s <= 120; s++) {
      var u = s / 120, p = mp(F[k], u * S.thMax), d = (p[0] - v[0]) * (p[0] - v[0]) + (p[1] - v[1]) * (p[1] - v[1]);
      if (d < bd) { bd = d; best = { k: k, u: u }; }
    }
    return best;
  }

  function frame(t) {
    var c = ctx, W = S.vw, H = S.vh;
    if (!W || !H) return;
    c.fillStyle = GROUND; c.fillRect(0, 0, S.W, S.H);
    c.save(); if (!S.up) { c.translate(0, S.H); c.rotate(-Math.PI / 2); }
    var ax = S.ax, ay = S.ay, R = S.R, cy = S.cy, thMax = S.thMax;
    c.save(); c.strokeStyle = '#000'; c.lineWidth = 1; // dome rim solid black for contrast (Agentation note)
    c.beginPath(); c.arc(ax, cy, R, Math.PI, Math.PI * 2); c.stroke(); c.restore();
    for (var k = 0; k < N; k++) {
      var lg = c.createLinearGradient(0, ay, 0, H);
      lg.addColorStop(0, '#000'); lg.addColorStop(1, 'rgba(0,0,0,.2)'); // dome lines black, fading less (Agentation note)
      c.strokeStyle = lg; c.lineWidth = 1;
      c.beginPath();
      for (var sI = 0; sI <= 64; sI++) { var pp = mp(F[k], thMax * sI / 64); if (sI) c.lineTo(pp[0], pp[1]); else c.moveTo(pp[0], pp[1]); }
      c.stroke();
    }
    // where a click would drop the point: the hint's pulsing mint dot
    if (S.hover) {
      var h = mp(F[S.hover.k], S.hover.u * thMax), hp = (t % 2000) / 2000, he = 1 - (1 - hp) * (1 - hp);
      // hover dot: white fill, ink stroke, no halo (Agentation note)
      c.beginPath(); c.arc(h[0], h[1], 3.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke();
    }
    // ambient points, always climbing; one reaching the node bounces the square (unless a bounce is already running)
    for (var n = 0; n < S.parts.length; n++) {
      var p = S.parts[n], u = 1 - ((t / 10000 * p.sp + p.off) % 1), a = 1 - u, xy = mp(F[p.k], u * thMax);
      if (p.pu !== undefined && u > p.pu + .5 && t - S.bounce >= BOUNCE) S.bounce = t;
      p.pu = u;
      c.fillStyle = 'rgba(0,0,0,' + ((.45 + .55 * a) * Math.min(1, u * 8)) + ')';
      c.beginPath(); c.arc(xy[0], xy[1], 1.6, 0, 7); c.fill();
    }
    // points the visitor added: white with an ink stroke, a touch larger, climbing at the same pace as the ambient ones
    for (var m = S.vis.length - 1; m >= 0; m--) {
      var q = S.vis[m], vu = q.u0 - (t - q.t0) / 10000 * q.sp;
      if (vu <= 0) { S.vis.splice(m, 1); if (t - S.bounce >= BOUNCE) S.bounce = t; continue; }
      var vxy = mp(F[q.k], vu * thMax);
      // visitor points as in Horizon v2 and v6: white fill with a thin ink stroke, radius 3 (Agentation note)
      c.beginPath(); c.arc(vxy[0], vxy[1], 3, 0, 7);
      c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke();
    }
    // the node square: a small bounce, about 15% larger and back over 420ms
    var bp = (t - S.bounce) / BOUNCE, sq = 9 * (bp >= 0 && bp < 1 ? 1 + .15 * Math.sin(Math.PI * bp) : 1);
    c.fillStyle = '#000'; c.beginPath(); // node square with rounded corners, radius 28% of its side (Agentation note)
    if (c.roundRect) c.roundRect(ax - sq / 2, ay - sq / 2, sq, sq, sq * .28); else c.rect(ax - sq / 2, ay - sq / 2, sq, sq);
    c.fill();
    c.restore();
    // the hovered line's label, upright on screen, beside the cursor's point and following it; fades in and out
    c.font = FONT; c.textBaseline = 'middle'; c.textAlign = 'center';
    for (var L = 0; L < F.length; L++) {
      var on = S.hover && S.hover.k === L, tgt = on ? 1 : 0;
      S.la[L] = reduce ? tgt : (S.la[L] || 0) + (tgt - (S.la[L] || 0)) * .18;
      if (S.la[L] < .01 || !LABELS[L]) continue;
      var txt = '[ ' + cap(LABELS[L]) + ' ]', tw = c.measureText(txt).width;
      if (on) {
        var sp2 = toScreen(mp(F[L], S.hover.u * thMax)), cx = sp2[0] + 16 + 6 + tw / 2;
        if (cx + tw / 2 + 12 > S.W) cx = sp2[0] - 16 - 6 - tw / 2;   // flip to the left near the right edge
        var prev = S.lp[L];
        S.lp[L] = (!prev || reduce || S.la[L] < .2) ? [cx, sp2[1]] : [prev[0] + (cx - prev[0]) * .35, prev[1] + (sp2[1] - prev[1]) * .35];
      }
      var lp = S.lp[L]; if (!lp) continue;
      c.globalAlpha = S.la[L];
      c.fillStyle = '#fff'; c.fillRect(lp[0] - tw / 2 - 6, lp[1] - 9, tw + 12, 18);
      c.fillStyle = '#000'; c.fillText(txt, lp[0], lp[1]);
      c.globalAlpha = 1;
    }
  }

  var start = null, visible = true, now = 0;
  function size() {
    var d = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    S.W = w; S.H = h;
    // the dome's tip sits one third of the width in from the right edge (Agentation note); on phones it keeps the
    // earlier rule: 80px right of the title block, between 30% and 55% of the width
    var tg = cv.parentNode.querySelector('.hero-tagline');
    S.up = w <= 900;
    var cb = cv.getBoundingClientRect();
    S.ny = tg ? tg.getBoundingClientRect().bottom - cb.top + 48 : h * .55;   // phones: 48px under the title block
    S.nx = w > 900 ? w * 2 / 3 : (tg ? Math.max(w * .3, Math.min(w * .55, tg.getBoundingClientRect().right - cv.getBoundingClientRect().left + 80)) : 0);
    geom();
    frame(reduce ? 4200 : now);
  }
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv); else window.addEventListener('resize', size);
  size();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);

  function local(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  cv.addEventListener('pointermove', function (e) {
    var m = local(e); S.hover = nearest(m[0], m[1]);
    cv.style.cursor = S.hover ? 'pointer' : '';
    if (reduce) frame(4200);
  });
  cv.addEventListener('pointerleave', function () { S.hover = null; cv.style.cursor = ''; if (reduce) frame(4200); });
  cv.addEventListener('click', function (e) {
    var m = local(e), hit = nearest(m[0], m[1]);
    if (!hit || reduce) return;
    S.vis.push({ k: hit.k, u0: hit.u, t0: now, sp: .6 + Math.random() * .5 });
  });

  if (reduce) return;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  function loop(ts) { if (start === null) start = ts; now = ts - start; if (visible) frame(now); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();

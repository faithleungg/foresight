/* Horizon v5 hero: as v4 (points already climb every meridian; a click on a line adds one more), and each meridian is
   labelled with a source of medical knowledge, so a point reads as a finding from that source. When a visitor's point
   reaches the node, the node square gives one small bounce (v6: no ripple, no "+1" note).
   The limb takes points too. Hovering a line shows where the point will start. Pauses off-screen; still for reduced motion. */
(function () {
  var cv = document.querySelector('.hero-horizon');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GROUND = '#fff';
  var S = { W: 0, H: 0, cur: [], ax: 0, ay: 0, parts: [], ambient: [], rings: [], notes: [], hover: null, used: false };
  // the ambient points: three per meridian, looping from the bottom edge to the node (same seed as the original)
  (function () { var s = 7; function r() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    for (var k = 0; k < 9; k++) for (var j = 0; j < 3; j++) S.ambient.push({ k: k, off: r(), sp: .6 + r() * .5 }); })();
  var LABELS = ['Radiology', 'Pathology', 'Neurology', 'Lab results', 'Clinical notes', 'Vitals', 'Medications', 'Cardiology', 'Procedures'];
  var FONT = '500 10px "Geist Mono", ui-monospace, Menlo, monospace'; // line labels 10px (Agentation note)
  var N = 9, HIT = 16; // px hit radius

  function geom() {
    // node raised from 30% to 22% of the hero height (Agentation note); the hint follows in styles.css
    var W = S.W, H = S.H, ax = W / 2, ay = H * .22, spread = Math.min(W, H * 1.8) * .13, cur = [];
    for (var k = 0; k < N; k++) {
      // cubic: leaves the node shallow and bends down to land upright, echoing the limb's curve on every line (Agentation note)
      var i = k - (N - 1) / 2, dx = i * spread * (1 + Math.abs(i) * .04), ex = ax + dx, ey = H * 1.05, h = ey - ay;
      // every line is the same curve stretched sideways (x ∝ dx at every height), so they stay evenly spaced and never
      // cross; that shared curve leaves the node a little flatter than before for a touch more curve at the top (Agentation note)
      cur.push([ex, ey, ax + dx * .7, ay + h * .09, ex, ay + h * .5, i]);
    }
    // the limb's two halves are paths too, node out to each screen edge, so points can be sent along the edge (Agentation note)
    var R = Math.max(W, H) * 1.15, A = Math.asin(Math.min(.999, (W / 2 + 24) / R));
    cur.push({ limb: -1, R: R, A: A }, { limb: 1, R: R, A: A });
    S.ax = ax; S.ay = ay; S.cur = cur;
  }
  function pt(q, u) { // u = 0 at the node, 1 at the bottom end (or the screen edge, on the limb)
    if (q.limb) { var th = u * q.A; return [S.ax + q.limb * q.R * Math.sin(th), S.ay + q.R * (1 - Math.cos(th))]; }
    var a = 1 - u, b0 = a * a * a, b1 = 3 * a * a * u, b2 = 3 * a * u * u, b3 = u * u * u;
    return [b0 * S.ax + b1 * q[2] + b2 * q[4] + b3 * q[0], b0 * S.ay + b1 * q[3] + b2 * q[5] + b3 * q[1]];
  }
  function uAtY(q, y) {
    var lo = 0, hi = 1;
    for (var i = 0; i < 24; i++) { var m = (lo + hi) / 2; if (pt(q, m)[1] < y) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function nearest(x, y) {
    var best = null, bd = HIT * HIT;
    for (var k = 0; k < S.cur.length; k++) for (var s = 2; s <= 120; s++) {
      var u = s / 120, p = pt(S.cur[k], u), d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
      // no hover dot or label inside the title block (24px margin): a line's interaction ends where it meets the title (Agentation note)
      var tb = S.tb; if (tb && p[0] > tb[0] - 24 && p[0] < tb[1] + 24 && p[1] > tb[2] - 24 && p[1] < tb[3] + 24) continue;
      if (d < bd) { bd = d; best = { k: k, u: u }; }
    }
    return best;
  }

  function frame(t) {
    var c = ctx, W = S.W, H = S.H;
    if (!W || !H) return;
    c.fillStyle = GROUND; c.fillRect(0, 0, W, H);
    var ax = S.ax, ay = S.ay, R = Math.max(W, H) * 1.15, cy = ay + R;
    // limb drawn like the meridians: 0.8px at their 60% ink, no glow (Agentation note)
    c.save(); c.strokeStyle = 'rgba(25,26,23,.6)'; c.lineWidth = .8;
    c.beginPath(); c.arc(ax, cy, R, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.restore();
    // meridians; no hover stroke state, only the ring below marks the target (Agentation note)
    for (var k = 0; k < N; k++) {
      var q = S.cur[k];
      var lg = c.createLinearGradient(0, ay, 0, q[1]);
      lg.addColorStop(0, 'rgba(25,26,23,.6)'); lg.addColorStop(1, 'rgba(25,26,23,0)');
      c.strokeStyle = lg; c.lineWidth = q[6] === 0 ? 1 : .8;
      c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo(q[2], q[3], q[4], q[5], q[0], q[1]); c.stroke();
    }
    // the lines fade out over the title block: a white wash that builds from 140px above the eyebrow to 92% at its top
    // and holds to the bottom, laid over the lines only (points, hover dot and labels draw on top) (Agentation note)
    // the wash only covers the title block's width (fading out 120px past each side), so the outer lines stay clear (Agentation note)
    if (S.wash) c.drawImage(S.wash, 0, 0, W, H);
    // where a click would drop the point
    if (S.hover) {
      var h = pt(S.cur[S.hover.k], S.hover.u);
      // same pulsing mint dot as the hint: 7px dot, halo easing out to 9px over 2s (Agentation note)
      var hp = (t % 2000) / 2000, he = 1 - (1 - hp) * (1 - hp);
      // hover dot: white fill, ink stroke, no halo (Agentation note)
      c.beginPath(); c.arc(h[0], h[1], 3.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#191a17'; c.lineWidth = 1; c.stroke();
    }
    // ambient points, always climbing
    for (var m = 0; m < S.ambient.length; m++) {
      var am = S.ambient[m], au = 1 - ((t / 10000 * am.sp + am.off) % 1), axy = pt(S.cur[am.k], au);
      if (am.pu !== undefined && au > am.pu + .5 && !S.rings.length) S.rings.push(t); // an ambient arrival bounces the square too (Agentation note)
      am.pu = au;
      c.fillStyle = 'rgba(25,26,23,' + ((.15 + .7 * (1 - au)) * Math.min(1, au * 8)) + ')';
      c.beginPath(); c.arc(axy[0], axy[1], 1.6, 0, 7); c.fill();
    }
    // points the visitor added, climbing to the node alongside them
    for (var n = S.parts.length - 1; n >= 0; n--) {
      var p = S.parts[n], u = p.u0 - (t - p.t0) / 10000 * p.sp; // same climb rate as the ambient points (Agentation note)
      if (u <= 0) { S.parts.splice(n, 1); S.rings.push(t); continue; }
      var xy = pt(S.cur[p.k], u), a = 1 - u;
      // visitor points exactly as in Horizon v2: white fill with a thin ink stroke, radius 3 (Agentation note)
      c.beginPath(); c.arc(xy[0], xy[1], 3, 0, 7);
      c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = 'rgba(25,26,23,' + (.6 + .4 * a) + ')'; c.lineWidth = 1; c.stroke();
    }
    // no ripple and no "+1" note: when a point arrives the node square gives one small bounce, about 15% larger
    // and back over 420ms (Agentation notes: made subtler)
    if (S.rings.length > 1) S.rings.splice(0, S.rings.length - 1);
    var bp = S.rings.length ? (t - S.rings[0]) / 420 : -1;
    if (bp >= 1) { S.rings.length = 0; bp = -1; }
    var sq = 9 * (bp >= 0 ? 1 + .15 * Math.sin(Math.PI * bp) : 1);
    c.fillStyle = '#191a17'; c.beginPath(); // node square with rounded corners, radius 28% of its side (Agentation note)
    if (c.roundRect) c.roundRect(ax - sq / 2, ay - sq / 2, sq, sq, sq * .28); else c.rect(ax - sq / 2, ay - sq / 2, sq, sq);
    c.fill();
    c.font = FONT; c.textBaseline = 'middle'; c.textAlign = 'left';
    // Horizon v7 (as v6, no click hint above the node): the hovered line's label rides beside the cursor's point on the line and follows it as it moves,
    // set 16px to the outer side of the line (right for the centre line) so it never covers the hover dot; it fades in
    // and out, and a fading label stays where it was last shown (Agentation note)
    S.la = S.la || []; S.lp = S.lp || [];
    for (var L = 0; L < N; L++) {
      var on = S.hover && S.hover.k === L, tgt = on ? 1 : 0;
      S.la[L] = reduce ? tgt : (S.la[L] || 0) + (tgt - (S.la[L] || 0)) * .18;
      if (S.la[L] < .01) continue;
      var txt = '[ ' + LABELS[L].toUpperCase() + ' ]', tw = c.measureText(txt).width, side = S.cur[L][6] < 0 ? -1 : 1;
      if (on) {
        var hp2 = pt(S.cur[L], S.hover.u), cx = hp2[0] + side * (16 + 6 + tw / 2);
        cx = Math.max(tw / 2 + 12, Math.min(W - tw / 2 - 12, cx));
        var prev = S.lp[L];
        S.lp[L] = (!prev || reduce || S.la[L] < .2) ? [cx, hp2[1]] : [prev[0] + (cx - prev[0]) * .35, prev[1] + (hp2[1] - prev[1]) * .35];
      }
      var lp = S.lp[L]; if (!lp) continue;
      c.globalAlpha = S.la[L]; c.textAlign = 'center';
      c.fillStyle = '#fff'; c.fillRect(lp[0] - tw / 2 - 6, lp[1] - 8, tw + 12, 16);
      c.fillStyle = 'rgba(25,26,23,.8)'; c.fillText(txt, lp[0], lp[1]); // label text at 80% for a quieter label (Agentation note)
      c.globalAlpha = 1;
    }
  }

  var start = null, visible = true, now = 0;
  function size() {
    var d = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    S.W = w; S.H = h; geom();
    var tg = cv.parentNode.querySelector('.hero-tagline');
    S.tt = tg ? tg.getBoundingClientRect().top - cv.getBoundingClientRect().top : 0;
    // pre-render the title wash: vertical fade-in above the title, cut to the title block's width with soft sides
    var cb = cv.getBoundingClientRect(), tb = tg ? tg.getBoundingClientRect() : null, tt = S.tt || h * .7;
    var wl = tb ? tb.left - cb.left : 0, wr = tb ? tb.right - cb.left : w, F = 120;
    S.tb = tb ? [wl, wr, tb.top - cb.top, tb.bottom - cb.top] : null;
    var ws = S.wash || (S.wash = document.createElement('canvas')); ws.width = w; ws.height = h;
    var wc = ws.getContext('2d'), v = wc.createLinearGradient(0, tt - 140, 0, tt);
    v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,.92)');
    wc.fillStyle = v; wc.fillRect(0, tt - 140, w, h - tt + 140);
    var hz = wc.createLinearGradient(wl - F, 0, wr + F, 0), e = F / Math.max(1, wr - wl + 2 * F);
    hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(e, '#000'); hz.addColorStop(1 - e, '#000'); hz.addColorStop(1, 'rgba(0,0,0,0)');
    wc.globalCompositeOperation = 'destination-in'; wc.fillStyle = hz; wc.fillRect(0, 0, w, h); wc.globalCompositeOperation = 'source-over';
    // publish the dome circle so the glyph field can stop above it (Agentation note)
    var R = Math.max(w, h) * 1.15, hs = cv.parentNode.style;
    hs.setProperty('--dome-r', R + 'px'); hs.setProperty('--dome-cx', S.ax + 'px'); hs.setProperty('--dome-cy', (S.ay + R) + 'px');
    frame(now);
  }
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv); else window.addEventListener('resize', size);
  size();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);

  function local(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  cv.addEventListener('pointermove', function (e) {
    var m = local(e); S.hover = nearest(m[0], m[1]);
    cv.style.cursor = S.hover ? 'pointer' : '';
    if (reduce) frame(now);
  });
  cv.addEventListener('pointerleave', function () { S.hover = null; cv.style.cursor = ''; if (reduce) frame(now); });
  cv.addEventListener('click', function (e) {
    var m = local(e), hit = nearest(m[0], m[1]);
    if (!hit) return;
    if (!S.used) { S.used = true; var hint = document.querySelector('.horizon-hint'); if (hint) hint.classList.add('is-done'); }
    if (reduce) { frame(now); return; }
    S.parts.push({ k: hit.k, u0: hit.u, t0: now, sp: .6 + Math.random() * .5 });
  });

  if (reduce) return;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  function loop(ts) { if (start === null) start = ts; now = ts - start; if (visible) frame(now); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();

/* EMR view 2 hero illustration, drawn in code.
   Dashed inputs on the left converge into one small node; solid lines fan out to the right and fade into the edge.
   Pulses travel out along the right-hand lines: a short bead that fades at both ends (same look as the
   before/during/after line), no glow, steady pace. */
(function () {
  var svg = document.getElementById('emr-hero-art');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg', W = 2000, H = 1411, CX = 1000, CY = 705, N = 14, NODE = 17;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e); return e;
  }
  /* edge fade: lines on both sides (and the pulses on them) dissolve into the screen edges (Agentation note) */
  var defs = el('defs', {});
  var grad = el('linearGradient', { id: 'eha-fade-g', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 }, defs);
  [[0, 0], [550 / W, 1], [1450 / W, 1], [1, 0]].forEach(function (st) { el('stop', { offset: st[0], 'stop-color': '#fff', 'stop-opacity': st[1] }, grad); });
  var mask = el('mask', { id: 'eha-fade', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, defs);
  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#eha-fade-g)' }, mask);

  var right = el('g', { mask: 'url(#eha-fade)' });
  var gIn = el('g', { 'class': 'eha-in' }, right);
  var gOut = el('g', { 'class': 'eha-out' }, right), gFx = el('g', { 'class': 'eha-fx' }, right);

  for (var i = 0; i < N; i++) {
    var y = 500 + i * (409 / (N - 1));
    el('path', { d: 'M0 ' + y + 'H620C800 ' + y + ' 860 ' + CY + ' ' + (CX - NODE / 2 - 4) + ' ' + CY }, gIn);
  }
  var outs = [];
  for (var j = 0; j < N; j++) {
    var yo = 195 + j * (1020 / (N - 1));
    var p = el('path', { d: 'M' + (CX + NODE / 2) + ' ' + CY + 'C1300 ' + CY + ' 1350 ' + yo + ' 1650 ' + yo + 'H' + W }, gOut);
    outs.push({ p: p, len: p.getTotalLength(), d: p.getAttribute('d') });
  }
  el('rect', { 'class': 'eha-node', x: CX - NODE / 2, y: CY - NODE / 2, width: NODE, height: NODE, rx: 3 });

  /* a pulse = three stacked dash segments (long/faint → short/solid), which reads as a bead fading at both ends */
  var BEAD = 72, LAYERS = [[1, .35], [.6, .65], [.3, 1]];
  function pulse(k) {
    var o = outs[k];
    var segs = LAYERS.map(function (L) { return { f: L[0], el: el('path', { 'class': 'eha-pulse', d: o.d, 'stroke-opacity': L[1] }, gFx) }; });
    return { o: o, segs: segs };
  }
  function put(b, s) {                       /* s: centre of the bead, as distance along the line */
    b.segs.forEach(function (sg) {
      var l = BEAD * sg.f;
      sg.el.setAttribute('stroke-dasharray', l + ' ' + (b.o.len + BEAD * 2));
      sg.el.setAttribute('stroke-dashoffset', -(s - l / 2));
    });
  }
  function fade(b, a) { b.segs.forEach(function (sg) { sg.el.style.opacity = a; }); }
  if (still) { [[4, .4], [9, .55]].forEach(function (a) { put(pulse(a[0]), a[1] * outs[a[0]].len); }); return; }

  /* Pulses go out in waves: usually one at a time, sometimes two leave the node together (about 1 wave in 3).
     The next wave starts once the current one has cleared, after a short random pause (Agentation note) */
  var SPEED = .32, PAIR = .33, beads = [], wait = 400, last = -1;   /* SPEED: viewBox units per ms, steady */
  function pick() { var k; do { k = Math.floor(Math.random() * N); } while (k === last || beads.some(function (b) { return b.k === k; })); last = k; return k; }
  var on = false, prev = null;
  function frame(now) {
    if (!on) { prev = null; return; }
    var dt = prev === null ? 0 : Math.min(64, now - prev); prev = now;
    if (!beads.length) {
      if (wait > 0) wait -= dt;
      if (wait <= 0) {
        var n = Math.random() < PAIR ? 2 : 1;
        for (var c = 0; c < n; c++) { var k = pick(), b = pulse(k); b.k = k; b.s = 0; beads.push(b); }
      }
    }
    var had = beads.length;
    beads = beads.filter(function (b) {
      b.s += dt * SPEED;
      if (b.s >= b.o.len) { b.segs.forEach(function (sg) { sg.el.remove(); }); return false; }
      put(b, b.s);
      fade(b, Math.min(1, b.s / 60));           /* eases out of the node; the edge mask handles the far end */
      return true;
    });
    if (had && !beads.length) wait = 300 + Math.random() * 900;   /* wave just cleared: pause before the next */
    requestAnimationFrame(frame);
  }
  function go(v) { if (v && !on) { on = true; requestAnimationFrame(frame); } else if (!v) on = false; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { go(es[0].isIntersecting); }).observe(svg);
  else go(true);
})();

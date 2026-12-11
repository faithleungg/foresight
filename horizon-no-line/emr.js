/* EMR page diagrams.
   View 1 (#emr-flow): brackets join Before → During → After; teal dots travel each bracket in turn, with a pause between.
   View 2 (#emr-stack): one line joins the teal dots beside the cards; a thicker (no glow) pulse runs down it, top to bottom. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function rel(el, host) {
    var a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
    return { l: a.left - b.left, t: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top, w: a.width, h: a.height };
  }
  function visible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }).observe(el);
  }

  /* ---------- stat: count up to its figure when it comes into view, both views (Agentation note) ---------- */
  var stat = document.querySelector('.emr-stat-n');
  if (stat && !still) {
    var m = stat.textContent.match(/^(\D*)(\d+)(.*)$/);
    if (m) {
      var to = +m[2], done = false;
      stat.setAttribute('aria-label', m[0]);
      stat.textContent = m[1] + '0' + m[3];
      visible(stat, function (v) {
        if (!v || done) return; done = true;
        var c0 = null;
        (function count(now) {
          if (c0 === null) c0 = now;
          var k = Math.min(1, (now - c0) / 2000); // longer, softer ease-out so it settles into the figure instead of landing on it (Agentation note)
          stat.textContent = m[1] + Math.round(to * (1 - Math.pow(1 - k, 5))) + m[3];
          if (k < 1) requestAnimationFrame(count);
        })(performance.now());
      });
    }
  }

  /* ---------- view 1 ---------- */
  var flow = document.getElementById('emr-flow');
  if (flow) {
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'emr-wires'); svg.setAttribute('aria-hidden', 'true');
    flow.appendChild(svg);
    var gaps = [];
    /* Bracket arm: out, 12px corner, down/up, 12px corner, across into the next card.
       The vertical sits at the middle of the gap, so the line out of one card and into the next are equal (Agentation note). */
    function arm(x0, y0, x1, y1) {
      var xv = x0 + (x1 - x0) / 2, r = Math.min(12, Math.abs(y1 - y0) / 2), s = y1 > y0 ? 1 : -1;
      return 'M' + x0 + ' ' + y0 + 'H' + (xv - r) + 'Q' + xv + ' ' + y0 + ' ' + xv + ' ' + (y0 + s * r) +
             'V' + (y1 - s * r) + 'Q' + xv + ' ' + y1 + ' ' + (xv + r) + ' ' + y1 + 'H' + x1;
    }
    function build() {
      svg.innerHTML = ''; gaps = [];
      if (getComputedStyle(svg).display === 'none') return;
      var cards = flow.querySelectorAll('.emr-card');
      for (var i = 0; i < cards.length - 1; i++) {
        var a = rel(cards[i], flow), b = rel(cards[i + 1], flow), yc = b.t + b.h / 2, arms = [];
        [a.t + a.h * .15, a.t + a.h * .85].forEach(function (y0) {
          var p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'emr-wire'); p.setAttribute('d', arm(a.r, y0, b.l, yc));
          svg.appendChild(p);
          var c = document.createElementNS(NS, 'circle'); c.setAttribute('class', 'emr-bead'); c.setAttribute('r', '2.6'); c.style.opacity = 0;
          svg.appendChild(c);
          arms.push({ p: p, c: c, len: p.getTotalLength() });
        });
        gaps.push(arms);
      }
    }
    /* Timeline: Before → During, pause, During → After, longer pause, repeat. */
    var TRAVEL = 1600, PAUSE = 900, REST = 1500, CYCLE = TRAVEL * 2 + PAUSE + REST, t0 = null, on = false;
    function frame(now) {
      if (!on) return;
      if (t0 === null) t0 = now;
      var t = (now - t0) % CYCLE;
      gaps.forEach(function (arms, gi) {
        var start = gi * (TRAVEL + PAUSE), k = (t - start) / TRAVEL;
        arms.forEach(function (a) {
          if (k < 0 || k > 1) { a.c.style.opacity = 0; return; }
          var pt = a.p.getPointAtLength(ease(k) * a.len);
          a.c.setAttribute('cx', pt.x); a.c.setAttribute('cy', pt.y);
          a.c.style.opacity = Math.min(1, k * 8, (1 - k) * 8);
        });
      });
      requestAnimationFrame(frame);
    }
    build();
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    if (!still) visible(flow, function (v) { if (v && !on) { on = true; t0 = null; requestAnimationFrame(frame); } else if (!v) on = false; });
  }

  /* ---------- view 2 ---------- */
  var stack = document.getElementById('emr-stack');
  if (stack) {
    var line = stack.querySelector('.emr-line'), pulse = stack.querySelector('.emr-pulse');
    var dots = Array.prototype.slice.call(stack.querySelectorAll('.emr-dot')), ys = [], H = 0;
    function place() {
      ys = dots.map(function (d) { var r = rel(d, stack); return r.t + r.h / 2; });
      /* the line runs from the first dot down to the bottom of the last card (Agentation note) */
      var cards = stack.querySelectorAll('.emr-card'), end = rel(cards[cards.length - 1], stack).b;
      line.style.top = ys[0] + 'px'; H = end - ys[0]; line.style.height = H + 'px';
    }
    /* the pulse pauses briefly at each dot before moving on (Agentation note) */
    var MOVE = 4200, HOLD = 600, GAP = 1000, FADE = 200,
        s0 = null, on2 = false, PH = 28;
    function plan() {                                   /* [{y0, y1, t0, t1}] holds and moves, in order */
      var stops = ys.map(function (y) { return y - ys[0]; }).concat([H]), segs = [], t = 0;
      for (var i = 0; i < stops.length - 1; i++) {
        segs.push({ y0: stops[i], y1: stops[i], t0: t, t1: t += HOLD });
        segs.push({ y0: stops[i], y1: stops[i + 1], t0: t, t1: t += MOVE * (stops[i + 1] - stops[i]) / (H || 1) });
      }
      return segs;
    }
    function tick(now) {
      if (!on2) return;
      if (s0 === null) s0 = now;
      var segs = plan(), RUN = segs[segs.length - 1].t1, t = (now - s0) % (RUN + GAP);
      if (t > RUN) { pulse.style.opacity = 0; dots.forEach(function (d) { d.classList.remove('is-hit'); }); requestAnimationFrame(tick); return; }
      var g = segs[0];
      for (var j = 0; j < segs.length; j++) if (t <= segs[j].t1) { g = segs[j]; break; }
      var y = g.y0 + (g.y1 - g.y0) * ease((t - g.t0) / (g.t1 - g.t0 || 1));   /* eases into and out of each dot */
      pulse.style.transform = 'translateY(' + (y - PH * .62) + 'px)';   /* brightest point sits at y */
      pulse.style.opacity = Math.max(0, Math.min(1, t / FADE, (RUN - t) / FADE, (H - y) / 48));   /* fades with the line's tail */
      dots.forEach(function (d, i) { d.classList.toggle('is-hit', Math.abs(ys[i] - ys[0] - y) < 6); });
      requestAnimationFrame(tick);
    }
    place();
    var rt2; addEventListener('resize', function () { clearTimeout(rt2); rt2 = setTimeout(place, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    if (!still) visible(stack, function (v) { if (v && !on2) { on2 = true; s0 = null; requestAnimationFrame(tick); } else if (!v) on2 = false; });
  }
})();

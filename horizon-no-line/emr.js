/* EMR page diagram (#emr-flow): brackets join Before → During → After; teal dots travel each bracket in turn, with a pause between. */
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
})();

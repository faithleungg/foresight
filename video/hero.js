/* Home hero: coded storyboard (ported from the designer's standalone hero, "Storyboard A").
   Four lines frame a pair of clips, close to the middle and cross to swap in a second pair, zoom, fade to one clip
   and open it full bleed, while three claims fade in underneath. Everything is driven by one clock (seconds);
   positions are fractions of the hero box. The left line rests on the rail's divider.
   Reduced motion: shows the last frame (the final clip full bleed), paused. */
(function () {
  var hero = document.getElementById('top');
  var stage = document.getElementById('hero-stage');
  if (!hero || !stage) return;

  // ---------- easing ----------
  function bezier(x1, y1, x2, y2) {
    function A(a, b) { return 1 - 3 * b + 3 * a; }
    function B(a, b) { return 3 * b - 6 * a; }
    function C(a) { return 3 * a; }
    function calc(t, a, b) { return ((A(a, b) * t + B(a, b)) * t + C(a)) * t; }
    function slope(t, a, b) { return 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a); }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) { var s = slope(t, x1, x2); if (s === 0) break; t -= (calc(t, x1, x2) - x) / s; }
      return calc(t, y1, y2);
    };
  }
  var ENTER = bezier(.23, 1, .32, 1);
  var MOVE = bezier(.77, 0, .175, 1);
  function LIN(x) { return Math.min(1, Math.max(0, x)); }
  function seg(t, a, b, e) { return (e || MOVE)(LIN((t - a) / (b - a))); }
  function mix(a, b, k) { return a + (b - a) * k; }
  // ease-out-back: overshoots a touch then settles, for the claims' quick "UI bounce" entrance (Agentation note)
  function BACK(x) { var c1 = 1.70158, c3 = c1 + 1; x = LIN(x); return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  // claims hang by the middle of their FIRST line (line-height 1.4 → .7em), so every claim keeps the same gap under the
  // frame whether it runs to one line or two; the entrance is mostly a fade with a very small (3px) settle (Agentation notes)
  function enter(el, k) { el.style.transform = 'translateY(calc(-0.7em + ' + ((1 - BACK(k)) * 3).toFixed(2) + 'px))'; }
  function mixL(A, B, k) { return { top: mix(A.top, B.top, k), bot: mix(A.bot, B.bot, k), left: mix(A.left, B.left, k), right: mix(A.right, B.right, k) }; }

  // ---------- layouts (fractions of the hero box) ----------
  var L0, L1, L2, L3 = { top: -.12, bot: 1.12, left: -.08, right: 1.08 };
  function layouts() {
    var rail = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rail')) || 0;
    if (rail > 0 && W > 0) {
      var COL = rail / W;                                         // left line = the rail's divider
      L0 = { top: .165, bot: .835, left: COL - .015, right: .902 }; // before the scale-in
      L1 = { top: .281, bot: .719, left: COL, right: .853 };        // resting frame
      var ZW = .962 - COL;                                          // zoomed frame: same width as before, now centred on the page
      L2 = { top: .150, bot: .740, left: (1 - ZW) / 2, right: (1 + ZW) / 2 }; // only the opening frames line up with the rail divider (Agentation note)
    } else {                                                        // phone: no side rail, so the frame centres
      L0 = { top: .165, bot: .835, left: .025, right: .975 };
      L1 = { top: .281, bot: .719, left: .06, right: .94 };
      L2 = { top: .140, bot: .700, left: .03, right: .97 };
    }
  }

  // ---------- timeline (seconds) ----------
  var T = {
    scaleIn: [0.2, 1.6], vidIn: [1.1, 2.4], type1: [2.4, 3.4], text1Out: [6.0, 6.5],
    flip: [6.6, 8.8], type2: [9.2, 10.2], solo: [15.3, 16.5], zoom: [15.7, 17.5],   /* paradigm frame held ~2s longer than the original (Agentation notes) */
    text2Out: [17.7, 18.2], type3: [18.4, 19.4], full: [22.4, 24.0], end: 26.7   /* last (EMR) claim held 1s less (Agentation note) */   // claims fade in (no typing), each held to be read (Agentation note)
  };
  var TEXT = [
    'Physical impact is limited by human capacity.',
    'We are building a new paradigm where intelligence delivers care at scale.',
    'We train models with leading institutions to find patients who would otherwise be missed and learn from physician decisions to reason and act within the EMR.'
  ];

  function q(sel) { return stage.querySelector(sel); }
  var lt = q('[data-line="top"]'), lb = q('[data-line="bot"]'), ll = q('[data-line="left"]'), lr = q('[data-line="right"]');
  var lines = [lt, lb, ll, lr];
  var flip = q('.hs-flip'), solo = q('.hs-solo');
  var front = q('[data-face="front"]'), back = q('[data-face="back"]');
  var panels = Array.prototype.slice.call(stage.querySelectorAll('.hs-panel:not(.hs-panel--wide)'));   // half-width panels (the second frame is one wide clip)
  var vids = Array.prototype.slice.call(stage.querySelectorAll('video'));
  var pairVids = Array.prototype.slice.call(stage.querySelectorAll('.hs-flip video')), soloVid = stage.querySelector('.hs-solo video');
  // per-clip playback speed (data-rate), e.g. the cell clip at half speed so it doesn't feel flashy (Agentation note)
  vids.forEach(function (v) {
    var r = parseFloat(v.getAttribute('data-rate'));
    if (!r) return;
    function set() { v.defaultPlaybackRate = r; v.playbackRate = r; }
    set(); v.addEventListener('loadedmetadata', set); v.addEventListener('play', set);
  });
  var claims = Array.prototype.slice.call(stage.querySelectorAll('.hs-claim'));
  var shown = ['', '', ''];

  var W = 0, H = 0;
  function measure() { W = hero.clientWidth; H = hero.clientHeight; layouts(); }

  // claims fade in whole (the typewriter effect was dropped; Agentation note): k is the fade-in progress
  function typed(i, k) {
    var s = k > 0 ? TEXT[i] : '';
    if (s !== shown[i]) { claims[i].textContent = s; shown[i] = s; }
  }
  function px(v) { return v + 'px'; }
  function box(el, x, y, w, h) { el.style.left = px(x * W); el.style.top = px(y * H); el.style.width = px(w * W); el.style.height = px(h * H); }
  function claimAt(el, y, L) { el.style.top = px(y * H); el.style.left = px(L.left * W); el.style.right = px((1 - L.right) * W); }

  var active = false; // the clock is running and the hero is on screen
  function play(v) { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
  function pause(v) { if (!v.paused) v.pause(); }

  function render(t) {
    // ---- line geometry ----
    var L;
    if (t < T.flip[0]) L = mixL(L0, L1, seg(t, T.scaleIn[0], T.scaleIn[1], ENTER));
    else if (t < T.zoom[0]) L = L1;
    else if (t < T.full[0]) L = mixL(L1, L2, seg(t, T.zoom[0], T.zoom[1]));
    else L = mixL(L2, L3, seg(t, T.full[0], T.full[1]));

    var fx = L.left, fw = L.right - L.left, fy = L.top, fh = L.bot - L.top;

    // ---- flip: the side lines close to the middle, cross, and open on the second pair ----
    var fk = seg(t, T.flip[0], T.flip[1]);
    var lineL = mix(L.left, L.right, fk), lineR = mix(L.right, L.left, fk);
    var innerL = Math.min(lineL, lineR), innerW = Math.abs(lineR - lineL);
    var lineOp = t < T.scaleIn[0] ? 0 : t < T.full[1] ? 1 - seg(t, T.full[0], T.full[1], LIN) : 0;

    lt.style.transform = 'translateY(' + L.top * H + 'px)';
    lb.style.transform = 'translateY(' + L.bot * H + 'px)';
    ll.style.transform = 'translateX(' + lineL * W + 'px)';
    lr.style.transform = 'translateX(' + lineR * W + 'px)';
    lines.forEach(function (e) { e.style.opacity = lineOp; });

    box(flip, innerL, fy, innerW, fh);
    var pw = px(Math.max(0, (innerW * W - 1) / 2));
    panels.forEach(function (p) { p.style.width = pw; });
    front.style.opacity = fk < .5 ? 1 : 0;
    back.style.opacity = fk < .5 ? 0 : 1;

    // ---- clip opacities; only the visible clips play ----
    var vin = seg(t, T.vidIn[0], T.vidIn[1], LIN);
    var soloIn = seg(t, T.solo[0], T.solo[1], LIN);
    flip.style.opacity = vin * (1 - soloIn);
    flip.style.visibility = soloIn >= 1 ? 'hidden' : 'visible';
    solo.style.opacity = soloIn;
    solo.style.visibility = soloIn > 0 ? 'visible' : 'hidden';
    var pairOn = soloIn < 1, soloOn = soloIn > 0;
    pairVids.forEach(function (v) { if (pairOn && active) play(v); else pause(v); });
    if (soloOn && (active || (t >= T.end && !reduce && onScreen))) play(soloVid); else pause(soloVid);

    if (t >= T.full[0]) {
      var k = seg(t, T.full[0], T.full[1]);
      box(solo, mix(fx, 0, k), mix(fy, 0, k), mix(fw, 1, k), mix(fh, 1, k));
    } else {
      box(solo, fx, fy, fw, fh);
    }
    hero.classList.toggle('is-full', t >= T.full[0]);

    // ---- claims ----
    var k1 = seg(t, T.type1[0], T.type1[1], LIN);
    typed(0, k1);
    claimAt(claims[0], L.bot + .07, L);
    claims[0].style.opacity = ENTER(k1) * (1 - seg(t, T.text1Out[0], T.text1Out[1], LIN)); enter(claims[0], k1);

    var k2 = seg(t, T.type2[0], T.type2[1], LIN);
    typed(1, k2);
    claimAt(claims[1], L.bot + .07, L);                           // rides with the frame's bottom edge as it expands (Agentation note)
    claims[1].style.opacity = ENTER(k2) * (1 - seg(t, T.text2Out[0], T.text2Out[1], LIN)); enter(claims[1], k2);

    var k3 = seg(t, T.type3[0], T.type3[1], LIN);
    typed(2, k3);
    claimAt(claims[2], L2.bot + .07, L);                          // same gap under the expanded frame as the other claims (Agentation note)
    claims[2].style.opacity = ENTER(k3) * (1 - seg(t, T.full[0], T.full[0] + .6, LIN)); enter(claims[2], k3);
  }

  // ---------- clock: runs only while the hero is on screen and the tab is visible ----------
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = reduce ? T.end : 0, last = 0, raf = 0, onScreen = true;

  function tick(ts) {
    now += Math.min(.1, (ts - last) / 1000); // cap the step so a stalled frame doesn't skip a beat
    last = ts;
    if (now >= T.end) { now = T.end; active = false; render(now); raf = 0; return; }
    render(now);
    raf = requestAnimationFrame(tick);
  }
  function update() {
    var run = onScreen && !document.hidden && !reduce && now < T.end;
    if (run && !raf) {
      active = true;
      raf = requestAnimationFrame(function (ts) { last = ts; raf = requestAnimationFrame(tick); });
    } else if (!run && raf) {
      cancelAnimationFrame(raf); raf = 0; active = false;
    }
    if (!run) render(now); // pause or resume the clips that belong to the current frame
  }

  measure();
  render(now);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; update(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', update);
  if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); render(now); }).observe(hero);
  else window.addEventListener('resize', function () { measure(); render(now); });
  // if a browser blocked muted autoplay, start the clips on the first interaction
  window.addEventListener('pointerdown', function () { if (raf || (now >= T.end && !reduce)) render(now); }, { once: true });
  update();
})();

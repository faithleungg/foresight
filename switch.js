/* Preview switch (not part of the site): floating Horizon / Horizon, no title line toggle.
   Each version lives in its own folder; this jumps to the same page and scroll position in another version. */
(function () {
  var VERSIONS = ['horizon', 'horizon-no-line'];
  var LABELS = { 'horizon': 'Horizon', 'horizon-no-line': 'Horizon, no title line' };
  var m = location.pathname.match(/^(.*\/)(horizon|horizon-no-line)\/(.*)$/);
  if (!m) return;
  var base = m[1], cur = m[2], rest = m[3];

  try {
    var y = sessionStorage.getItem('mode-switch-y');
    if (y !== null) { sessionStorage.removeItem('mode-switch-y'); addEventListener('load', function () { scrollTo(0, +y); }); }
  } catch (e) {}

  var css = document.createElement('style');
  css.textContent =
    '#mode-switch{position:fixed;z-index:2147483000;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:2px;padding:3px;' +
    'border-radius:999px;background:rgba(20,20,20,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);' +
    'box-shadow:0 4px 18px rgba(0,0,0,.25),inset 0 0 0 1px rgba(255,255,255,.12);font:500 12px/1 -apple-system,BlinkMacSystemFont,Inter,sans-serif;letter-spacing:.01em}' +
    '#mode-switch button{all:unset;cursor:pointer;padding:8px 14px;border-radius:999px;color:rgba(255,255,255,.7);white-space:nowrap;transition:background .15s,color .15s}' +
    '#mode-switch button:hover{color:#fff;background:rgba(255,255,255,.08)}' +
    '#mode-switch button[aria-pressed="true"]{color:#111;background:#fff}' +
    '#mode-switch button:focus-visible{outline:2px solid #96dddc;outline-offset:1px}' +
    '@media (max-width:480px){#mode-switch button{padding:8px 10px}}';
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.id = 'mode-switch';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Preview version (not part of the site)');
  /* EMR page: switch between its two views (it only exists in the no-title-line folder) */
  var EMR_VIEWS = [['emr', 'View 1 \u00b7 Row'], ['emr-v2', 'View 2 \u00b7 Stack']];
  var em = /^(emr(?:-v2)?)(?:\.html)?$/.exec(rest);
  if (em) {
    EMR_VIEWS.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = e[1];
      if (e[0] === em[1]) b.setAttribute('aria-pressed', 'true');
      b.addEventListener('click', function () { if (e[0] !== em[1]) location.href = base + cur + '/' + e[0] + location.search; });
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    return;
  }
  VERSIONS.forEach(function (v) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = LABELS[v];
    if (v === cur) b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', function () {
      if (v === cur) return;
      try { sessionStorage.setItem('mode-switch-y', String(scrollY)); } catch (e) {}
      location.href = base + v + '/' + rest + location.search + location.hash;
    });
    bar.appendChild(b);
  });
  document.body.appendChild(bar);
})();

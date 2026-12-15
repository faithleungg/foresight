/* Preview switch (not part of the site). Pages with alternate views (home, EMR) get a toggle between them. */
(function () {
  /* page groups with alternate views: [file name (no .html), link, label] */
  var GROUPS = [
    [['index', '', 'Current'], ['index-v1', 'index-v1', 'View 1 \u00b7 Half height'], ['index-v2', 'index-v2', 'View 2 \u00b7 Cards']],
    [['emr', 'emr', 'View 1 \u00b7 Lines'], ['emr-v2', 'emr-v2', 'View 2 \u00b7 Photo']]
  ];
  var m = location.pathname.match(/^(.*\/)([^\/]*?)(?:\.html)?$/);
  if (!m) return;
  var base = m[1], cur = m[2] || 'index', VIEWS = null;
  GROUPS.forEach(function (g) { g.forEach(function (v) { if (v[0] === cur) VIEWS = g; }); });
  if (!VIEWS) return;
  var css = document.createElement('style');
  css.textContent =
    '#mode-switch{position:fixed;z-index:2147483000;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:2px;padding:3px;' +
    'border-radius:999px;background:rgba(20,20,20,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);' +
    'box-shadow:0 4px 18px rgba(0,0,0,.25),inset 0 0 0 1px rgba(255,255,255,.12);font:500 12px/1 -apple-system,BlinkMacSystemFont,Inter,sans-serif;letter-spacing:.01em}' +
    '#mode-switch a{all:unset;cursor:pointer;padding:8px 14px;border-radius:999px;color:rgba(255,255,255,.7);white-space:nowrap;transition:background .15s,color .15s}' +
    '#mode-switch a:hover{color:#fff;background:rgba(255,255,255,.08)}' +
    '#mode-switch a[aria-current]{color:#111;background:#fff}' +
    '#mode-switch a:focus-visible{outline:2px solid #96dddc;outline-offset:1px}';
  document.head.appendChild(css);
  var bar = document.createElement('div');
  bar.id = 'mode-switch';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Page view (preview only, not part of the site)');
  VIEWS.forEach(function (v) {
    var a = document.createElement('a');
    a.href = base + v[1]; a.textContent = v[2];
    if (v[0] === cur) a.setAttribute('aria-current', 'page');
    bar.appendChild(a);
  });
  document.body.appendChild(bar);
})();

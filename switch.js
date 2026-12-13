/* Preview switch (not part of the site). Only the EMR page has one: it flips between the page's two views. */
(function () {
  var m = location.pathname.match(/^(.*\/)(emr(?:-v2)?)(?:\.html)?$/);
  if (!m) return;
  var base = m[1], cur = m[2];
  var VIEWS = [['emr', 'View 1 \u00b7 Lines'], ['emr-v2', 'View 2 \u00b7 Photo']];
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
  bar.setAttribute('aria-label', 'EMR view (preview only, not part of the site)');
  VIEWS.forEach(function (v) {
    var a = document.createElement('a');
    a.href = base + v[0]; a.textContent = v[1];
    if (v[0] === cur) a.setAttribute('aria-current', 'page');
    bar.appendChild(a);
  });
  document.body.appendChild(bar);
})();

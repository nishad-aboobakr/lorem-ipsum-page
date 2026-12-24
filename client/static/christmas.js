// Christmas look for copycat.video: light snowfall, a candy-stripe line under the top edge and a Santa cap on the home heading.
// Shows only from Dec 24 to Dec 25, 2026 (India time) and switches itself off on Dec 26.
// It never takes clicks (pointer-events: none) and skips the admin pages.
(function () {
  var start = Date.parse('2026-12-24T00:00:00+05:30');
  var end = Date.parse('2026-12-26T00:00:00+05:30');
  var now = Date.now();
  if (now < start || now >= end) return;

  function isAdmin() { return location.pathname.indexOf('/admin') === 0; }

  function boot() {
    var strip = document.createElement('div');
    strip.setAttribute('aria-hidden', 'true');
    strip.style.cssText =
      'position:fixed;top:0;left:0;right:0;height:4px;z-index:2147483000;pointer-events:none;' +
      'background:repeating-linear-gradient(135deg,#e11d2e 0 12px,#ffffff 12px 24px,#16a34a 24px 36px,#ffffff 36px 48px)';
    document.body.appendChild(strip);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canvas = null, ctx = null, flakes = [], w = 0, h = 0, dpr = 1, last = 0;

    if (!reduce) {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147482999;pointer-events:none';
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
    }

    function size() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(70, Math.max(25, w / 22)));
      while (flakes.length < count) flakes.push(make(true));
      flakes.length = count;
    }

    function make(anywhere) {
      var red = Math.random() < 0.12;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: 1.2 + Math.random() * 2.6,
        vy: 18 + Math.random() * 32,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.4 + Math.random() * 0.8,
        color: red ? 'rgba(225,29,46,0.35)' : 'rgba(148,163,184,' + (0.35 + Math.random() * 0.3).toFixed(2) + ')'
      };
    }

    function frame(t) {
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;
      var hide = isAdmin() || Date.now() >= end;
      strip.style.display = hide ? 'none' : '';
      if (Date.now() >= end) { strip.remove(); if (canvas) canvas.remove(); return; }
      if (canvas) {
        canvas.style.display = hide ? 'none' : '';
        ctx.clearRect(0, 0, w, h);
        if (!hide) {
          for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.vy * dt;
            f.sway += f.swaySpeed * dt;
            var x = f.x + Math.sin(f.sway) * 12;
            if (f.y - f.r > h) { flakes[i] = make(false); continue; }
            ctx.beginPath();
            ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = f.color;
            ctx.fill();
          }
        }
      }
      if (canvas) requestAnimationFrame(frame);
      else setTimeout(function () { frame(0); }, 60000);
    }

    // Santa cap on the first letter of the home page heading. Angular draws the heading after load
    // and again after navigation, so this checks twice a second and adds the cap when it is missing.
    var capSvg =
      '<svg viewBox="0 0 100 80" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M12 60 C18 32 40 10 70 10 C84 10 92 20 90 32 C78 26 66 32 70 60 Z" fill="#e11d2e"/>' +
      '<path d="M70 60 C66 32 78 26 90 32 C88 24 82 20 76 20 C70 28 66 42 66 60 Z" fill="#b9111f"/>' +
      '<rect x="4" y="54" width="76" height="18" rx="9" fill="#fff" stroke="#e5e7eb" stroke-width="2"/>' +
      '<circle cx="90" cy="33" r="9" fill="#fff" stroke="#e5e7eb" stroke-width="2"/>' +
      '</svg>';
    function cap() {
      var off = Date.now() >= end;
      var h1 = location.pathname === '/' ? document.querySelector('main h1') : null;
      var old = document.querySelector('.cc-xmas-cap');
      if (off || !h1) { if (old && (off || !h1)) old.remove(); return !off; }
      if (old && old.parentNode === h1) return true;
      if (old) old.remove();
      if (getComputedStyle(h1).position === 'static') h1.style.position = 'relative';
      var el = document.createElement('span');
      el.className = 'cc-xmas-cap';
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText =
        'position:absolute;left:-0.3em;top:-0.5em;width:0.85em;height:0.68em;pointer-events:none;' +
        'transform:rotate(-16deg);transform-origin:50% 100%;line-height:0';
      el.innerHTML = capSvg;
      h1.appendChild(el);
      return true;
    }
    if (cap()) { var capTimer = setInterval(function () { if (!cap()) clearInterval(capTimer); }, 500); }

    size();
    window.addEventListener('resize', size);
    if (canvas) requestAnimationFrame(frame); else frame(0);
  }

  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();

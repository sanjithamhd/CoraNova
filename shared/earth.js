/* CoraNova: illustrative globe with a satellite over the Arabian Gulf.
   Original code, no libraries. An illustration of the idea, not live satellite tracking.
   Starts only near the viewport, pauses when hidden, draws one still frame for reduced motion. */
(function () {
  'use strict';
  var box = document.getElementById('earth');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return;
  box.classList.add('earth-live');

  var D = Math.PI / 180;
  var TARGET = [53.3, 24.2];                       // Mirfa–Marawah coast
  // Simplified coastlines [lon, lat]: Arabia joined to Asia, and north-east Africa
  var ASIA = [[34.9,29.5],[35.6,27.6],[36.6,25.8],[37.6,24.1],[38.9,22.3],[39.2,21.2],[40.2,19.6],[41.3,17.9],[42.4,16.2],[42.8,14.8],[43.3,12.7],[44.6,12.7],[45.6,13.3],[47.5,13.9],[49.1,14.5],[50.4,15.1],[52.2,15.7],[52.6,16.6],[54.1,17],[55.3,17.7],[56.4,17.9],[57.7,18.9],[57.8,19.9],[58.6,20.4],[59.4,21.4],[59.8,22.5],[59,23],[58.6,23.6],[57.8,23.8],[56.9,24.4],[56.4,24.9],[56.3,25.7],[56.4,26.2],[56.1,26.3],[55.9,25.6],[55.5,25.4],[55.1,25.1],[54.7,24.8],[54.4,24.5],[53.9,24.2],[53.4,24.1],[52.7,24.2],[52,23.95],[51.6,24.2],[51.6,24.6],[51.4,24.6],[51.3,25],[51.6,25.3],[51.6,25.8],[51.3,26.1],[51,26],[50.8,25.5],[50.8,24.8],[50.5,25.1],[50.2,25.7],[50.1,26.2],[49.6,26.9],[49.3,27.5],[48.6,28],[48.4,28.6],[47.8,29.4],[48,29.9],[48.6,30],[49.2,30.2],[50.1,30.1],[50.6,29.4],[51,28.6],[51.5,27.9],[52.6,27.4],[53.7,26.7],[54.6,26.5],[55.6,26.9],[56.3,27.2],[56.9,26.8],[57.3,25.9],[58,25.6],[59.5,25.4],[61.6,25.2],[63.5,25.3],[66.6,25.4],[67.4,24],[68.6,23.3],[69.8,22.5],[70.8,20.8],[72.8,20.4],[72.9,18.9],[73.4,16.3],[74.4,14],[74.9,12.6],[75.9,11.2],[76.5,9],[77.5,8.1],[78.2,8.9],[79.3,10.3],[79.9,11.5],[80.3,13.5],[80.2,15.9],[81.7,16.4],[83,17.7],[85,19.5],[87,21.4],[88.7,22],[90.5,22.2],[92,21.3],[95,20],[100,80],[20,80],[30,42],[26.5,40],[26.3,38.5],[27.2,37],[30,36.2],[32.5,36.1],[34.6,36.8],[36,36.5],[35.9,35],[35.5,33.9],[35,32.8],[34.5,31.6],[34.2,31.3]];
  var AFRICA = [[34.2,31.3],[32.3,31.3],[30,31.4],[25,31.6],[20,32],[10,33],[5,10],[10,0],[40,-2],[42,-0.5],[45,2],[48,5],[49.8,8],[51,10.4],[51.2,11.8],[49.5,11.3],[47.4,11.1],[45,10.5],[43.4,11.4],[43.1,12.6],[42.4,13],[41.2,14.5],[40.1,15.6],[39.3,15.9],[38.6,17.5],[37.4,18.8],[37.2,20],[36.9,22],[35.7,23.9],[34.7,25.5],[33.9,26.7],[32.7,28.8],[32.5,29.9],[32.9,29.2],[33.6,28],[34.3,27.9],[34.5,28.6],[34.9,29.5]];
  var DHAFRA = [[51.6,24.25],[52,23.95],[52.7,24.2],[53.4,24.1],[53.9,24.2],[54.2,23.6],[55.1,22.7],[52.6,22.9],[51.6,23.6]];

  var prefReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reduce = prefReduce || document.documentElement.classList.contains('a11y-motion');
  var W, H, R, cx, cy, lon0 = TARGET[0], lat0 = -28, raf = 0, running = false, start = 0;

  function size() {
    var r = box.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // A low, oblique view from orbit: the horizon near the top, the Gulf in the middle
    R = Math.max(H * 1.85, W * 1.25); cx = W / 2; cy = H * 0.2 + R;
  }
  // Orthographic projection: [x, y, z]; z < 0 is the far side
  function proj(lon, lat) {
    var l = (lon - lon0) * D, p = lat * D, p0 = lat0 * D, cp = Math.cos(p);
    return [cx + R * cp * Math.sin(l), cy - R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * cp * Math.cos(l)),
      Math.sin(p0) * Math.sin(p) + Math.cos(p0) * cp * Math.cos(l)];
  }
  function shape(pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var q = proj(pts[i][0], pts[i][1]);
      if (q[2] < 0) { var dx = q[0] - cx, dy = q[1] - cy, k = R / (Math.sqrt(dx * dx + dy * dy) || 1); q[0] = cx + dx * k; q[1] = cy + dy * k; }
      if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
    }
    ctx.closePath();
  }
  function graticule() {
    ctx.strokeStyle = 'rgba(155,199,232,.16)'; ctx.lineWidth = 1;
    var lat, lon, q, on;
    for (lat = -60; lat <= 75; lat += 15) {
      ctx.beginPath(); on = false;
      for (lon = lon0 - 95; lon <= lon0 + 95; lon += 3) { q = proj(lon, lat); if (q[2] > 0) { if (on) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); on = true; } else on = false; }
      ctx.stroke();
    }
    for (lon = Math.ceil((lon0 - 90) / 15) * 15; lon <= lon0 + 90; lon += 15) {
      ctx.beginPath(); on = false;
      for (lat = -85; lat <= 85; lat += 3) { q = proj(lon, lat); if (q[2] > 0) { if (on) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); on = true; } else on = false; }
      ctx.stroke();
    }
  }
  function satellite(x, y, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = '#F6F1E7';
    ctx.fillRect(-5, -5, 10, 10); ctx.fillRect(-21, -3.5, 13, 7); ctx.fillRect(8, -3.5, 13, 7);
    ctx.fillRect(-8, -1, 3, 2); ctx.fillRect(5, -1, 3, 2);
    ctx.fillStyle = '#E2A33B'; ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, 7); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    var t = (now - start) / 1000;
    lon0 = TARGET[0] + 2.5 * Math.sin(t * 0.06);         // slow, gentle turn of the globe
    ctx.clearRect(0, 0, W, H);

    // atmosphere glow and the sea
    var g = ctx.createRadialGradient(cx, cy, R * 0.985, cx, cy, R + H * 0.18);
    g.addColorStop(0, 'rgba(155,199,232,.35)'); g.addColorStop(1, 'rgba(155,199,232,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R + H * 0.18, 0, 7); ctx.fill();
    g = ctx.createLinearGradient(0, cy - R, 0, H);
    g.addColorStop(0, '#5C9FCC'); g.addColorStop(0.12, '#2F7DB0'); g.addColorStop(1, '#0A4A75');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();

    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    graticule();
    ctx.fillStyle = '#E2CFA4'; ctx.strokeStyle = 'rgba(246,241,231,.9)'; ctx.lineWidth = 1.1;
    shape(AFRICA); ctx.fill(); ctx.stroke();
    shape(ASIA); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(226,163,59,.55)'; shape(DHAFRA); ctx.fill();   // Al Dhafra region
    // light from the upper left, shade to the lower right
    g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(8,30,48,.35)'); g.addColorStop(0.45, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(8,30,48,.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // orbit: a dashed arc just above the horizon; the satellite crosses it every 16 s
    var T = proj(TARGET[0], TARGET[1]), OR = R + H * 0.12, span = Math.asin(Math.min(1, (W * 0.62) / OR));
    ctx.save(); ctx.setLineDash([3, 7]); ctx.strokeStyle = 'rgba(246,241,231,.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, OR, -Math.PI / 2 - span, -Math.PI / 2 + span); ctx.stroke(); ctx.restore();
    var ph = reduce ? 0.5 : ((t / 16) % 1), a = -Math.PI / 2 - span + 2 * span * ph;
    var sx = cx + OR * Math.cos(a), sy = cy + OR * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a);

    // beam and the scanned footprint over the Gulf (strongest when overhead)
    var near = Math.max(0, 1 - Math.abs(ph - 0.5) * 2.6), fx = T[0] + (ph - 0.5) * W * 0.12, fr = Math.max(26, W * 0.05);
    if (near > 0.02) {
      ctx.save(); ctx.globalAlpha = near;
      g = ctx.createLinearGradient(sx, sy, fx, T[1]);
      g.addColorStop(0, 'rgba(246,241,231,.55)'); g.addColorStop(1, 'rgba(246,241,231,.08)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(fx - fr, T[1] + 2); ctx.lineTo(fx + fr, T[1] + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(246,241,231,.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(fx, T[1] + 2, fr, fr * 0.36, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
    // the Mirfa–Marawah coast: bloom-coloured mark in the logo's gold ring
    var pulse = reduce ? 0.5 : (t * 0.6) % 1;
    ctx.strokeStyle = 'rgba(226,163,59,' + (1 - pulse).toFixed(2) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(T[0], T[1], 8 + pulse * 22, (8 + pulse * 22) * 0.45, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#E2A33B'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(T[0], T[1], 11, 5, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#D9622B'; ctx.beginPath(); ctx.arc(T[0], T[1], 4, 0, 7); ctx.fill();
    ctx.font = '600 13px "IBM Plex Sans", "IBM Plex Sans Arabic", Arial, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; if ('direction' in ctx) ctx.direction = 'ltr';
    var label = document.documentElement.lang === 'ar' ? 'ساحل المرفأ ومروح' : 'Mirfa–Marawah coast', lw = ctx.measureText(label).width + 20, lx = T[0] + 14, ly = T[1] + 30;
    ctx.fillStyle = 'rgba(16,34,46,.78)'; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(lx, ly - 12, lw, 24, 12); else ctx.rect(lx, ly - 12, lw, 24);
    ctx.fill(); ctx.fillStyle = '#F6F1E7'; ctx.fillText(label, lx + 10, ly);

    satellite(sx, sy, Math.atan2(ty, tx));
    if (running) raf = requestAnimationFrame(frame);
  }

  function play() { if (running || reduce) return; running = true; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function still() { frame(start + 8000); }

  size(); start = performance.now();
  still();
  var visible = false;
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    visible = en[0].isIntersecting;
    if (visible && !document.hidden) play(); else stop();
  }, { rootMargin: '120px 0px' }) : null;
  if (io) io.observe(box); else play();
  function onVis() { if (document.hidden) stop(); else if (visible) play(); }
  function onResize() { size(); if (!running) still(); }
  document.addEventListener('visibilitychange', onVis);
  // Accessibility panel (stop motion) and language switch (label) redraw the globe
  document.addEventListener('coranova:a11y', function () {
    reduce = prefReduce || document.documentElement.classList.contains('a11y-motion');
    if (reduce) { stop(); still(); } else if (visible && !document.hidden) play();
  });
  document.addEventListener('coranova:lang', function () { if (!running) still(); });
  var ro = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(box); else window.addEventListener('resize', onResize);
  window.addEventListener('pagehide', function () {
    stop(); if (io) io.disconnect(); if (ro) ro.disconnect(); else window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
  });
})();

// 旅人（ミチ）など、動く人の絵。藍の半纏、黒いおかっぱ、長い赤い襟巻き
(function (root) {
  'use strict';
  var K = root.K, A = K.actor = {};
  var INK = '#1f2340', SKIN = '#f7dcc0', SKIN2 = '#e2ae8d', COAT = '#31508f', COAT2 = '#20366b', COAT3 = '#6f8fc6', PANTS = '#4a4457', BOOT = '#6b4434', HAIR = '#2a2031', HAIR2 = '#574560', RED = '#d8402c', RED2 = '#a3241b', RED3 = '#f2745a', CHEEK = 'rgba(232,110,90,0.42)';

  // 襟巻き（ひも）。点の列を物理で動かす
  A.Scarf = function (n, len) { this.n = n || 9; this.len = len || 6.2; this.p = null; };
  A.Scarf.prototype.step = function (x, y, dt, vx, wind) {
    var i, n = this.n, p; if (!this.p || Math.abs(this.p[0].x - x) > 120 || Math.abs(this.p[0].y - y) > 160) { this.p = []; for (i = 0; i < n; i++) this.p.push({ x: x - i * this.len, y: y + i * 1.5, ox: x - i * this.len, oy: y + i * 1.5 }); }
    p = this.p; dt = Math.min(dt, 1 / 30); var sub = 2, h = dt / sub, s; this.t = (this.t || 0) + dt;
    for (s = 0; s < sub; s++) {
      for (i = 1; i < n; i++) {
        var q = p[i], f = i / n, wx = -(vx * 1.25 + 70) * (0.8 + 0.3 * f) + wind, wy = Math.sin(this.t * 6.2 - i * 0.95) * (150 + Math.abs(vx) * 1.1) * f;
        var ax = wx * 3.0, ay = 300 + wy * 3.6, nx = q.x + (q.x - q.ox) * 0.93 + ax * h * h, ny = q.y + (q.y - q.oy) * 0.93 + ay * h * h; q.ox = q.x; q.oy = q.y; q.x = nx; q.y = ny;
      }
      p[0].x = x; p[0].y = y;
      for (var k = 0; k < 4; k++) for (i = 1; i < n; i++) { var a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, df = (L - this.len) / L; if (i === 1) { b.x -= dx * df; b.y -= dy * df; } else { a.x += dx * df * 0.5; a.y += dy * df * 0.5; b.x -= dx * df * 0.5; b.y -= dy * df * 0.5; } p[0].x = x; p[0].y = y; }
    }
  };
  // 画面が流れるぶんを足す
  A.Scarf.prototype.shift = function (dx) { if (this.p) this.p.forEach(function (q) { q.x += dx; q.ox += dx; }); };
  A.Scarf.prototype.draw = function (ctx, w, col) {
    var p = this.p; if (!p) return; var up = [], dn = [], i, n = p.length; w = w || 7;
    for (i = 0; i < n; i++) { var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ww = w * (0.55 + 0.45 * Math.min(1, i / 3)) * (0.86 + 0.14 * Math.sin(i * 1.7)) * 0.5; up.push([p[i].x - dy / L * ww, p[i].y + dx / L * ww]); dn.push([p[i].x + dy / L * ww, p[i].y - dx / L * ww]); }
    function path(u, d) { ctx.beginPath(); ctx.moveTo(u[0][0], u[0][1]); for (i = 1; i < n; i++) { var m = [(u[i - 1][0] + u[i][0]) / 2, (u[i - 1][1] + u[i][1]) / 2]; ctx.quadraticCurveTo(u[i - 1][0], u[i - 1][1], m[0], m[1]); } ctx.lineTo(u[n - 1][0], u[n - 1][1]); ctx.lineTo(d[n - 1][0], d[n - 1][1]); for (i = n - 2; i >= 0; i--) ctx.lineTo(d[i][0], d[i][1]); ctx.closePath(); }
    ctx.save(); ctx.lineJoin = 'round'; path(up, dn); ctx.fillStyle = col || RED; ctx.fill(); ctx.strokeStyle = RED2; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.beginPath(); for (i = 0; i < n; i++) { var mx = p[i].x * 0.4 + dn[i][0] * 0.6, my = p[i].y * 0.4 + dn[i][1] * 0.6; if (i) ctx.lineTo(mx, my); else ctx.moveTo(mx, my); } ctx.strokeStyle = RED3; ctx.globalAlpha = 0.6; ctx.lineWidth = w * 0.2; ctx.stroke(); ctx.globalAlpha = 1;
    // 房
    var e = p[n - 1], f = p[n - 2], ex = e.x - f.x, ey = e.y - f.y, el = Math.hypot(ex, ey) || 1; ctx.strokeStyle = RED2; ctx.lineWidth = 1.2; for (i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(e.x - ey / el * i * w * 0.3, e.y + ex / el * i * w * 0.3); ctx.lineTo(e.x + ex / el * 4.5 - ey / el * i * w * 0.42, e.y + ey / el * 4.5 + ex / el * i * w * 0.42); ctx.stroke(); }
    ctx.restore();
  };

  function poly(ctx, p) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); }
  function limb(ctx, pts, w0, w1, fill, line) { var a = pts[0], b = pts[1], c = pts[2] || pts[1]; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = line || INK; ctx.lineWidth = w0 + 1.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke(); ctx.strokeStyle = fill; ctx.lineWidth = w0; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke(); }

  // 夜ごとの身なり（頭の座標で描く。R は頭の半径）
  function gearHead(c, g, R, t, run, look) {
    c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 1.4;
    if (g === 'feather') { c.fillStyle = '#7a3b52'; c.beginPath(); c.moveTo(-R - 2, -4.5); c.quadraticCurveTo(-R - 3, -R - 6, 1, -R - 5.5); c.quadraticCurveTo(R + 4, -R - 3, R + 2, -5.5); c.quadraticCurveTo(0, -R + 1, -R - 2, -4.5); c.fill(); c.stroke(); c.fillStyle = '#5b2a3e'; c.beginPath(); c.ellipse(0.5, -6.6, R + 2.4, 3, -0.06, Math.PI, 0); c.fill(); c.stroke(); c.save(); c.translate(-4, -R - 3); c.rotate(-0.9 - run * 0.3 + Math.sin(t * 5) * 0.06); c.fillStyle = '#f3e6c4'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-5, -11, -15, -13); c.quadraticCurveTo(-9, -3, 0, 0); c.fill(); c.stroke(); c.restore(); }
    else if (g === 'hood') { c.fillStyle = '#9a4a38'; c.beginPath(); c.moveTo(R - 1, -5.2); c.quadraticCurveTo(R + 1, -R - 4, -1, -R - 5.4); c.quadraticCurveTo(-R - 3, -R - 9 - run * 2, -R - 7 - run * 3, -R + 2); c.quadraticCurveTo(-R - 4.5, -2, -R - 2.6, 9.5); c.lineTo(-R + 3.4, 10); c.quadraticCurveTo(-R + 0.5, 0, -R + 4, -5.5); c.quadraticCurveTo(0, -R - 0.6, R - 1, -5.2); c.fill(); c.stroke(); c.strokeStyle = '#d98a6a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(R - 2.4, -6.2); c.quadraticCurveTo(0, -R - 1.6, -R + 2.8, -6); c.stroke(); }
    else if (g === 'straw') { c.fillStyle = '#e2c07a'; c.beginPath(); c.moveTo(-R - 8, -3.4); c.quadraticCurveTo(-3, -R - 11, 1, -R - 11.5); c.quadraticCurveTo(5, -R - 11, R + 9, -4.6); c.quadraticCurveTo(0, -8.4, -R - 8, -3.4); c.fill(); c.stroke(); c.strokeStyle = 'rgba(120,84,34,0.7)'; c.lineWidth = 1; for (var i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(1, -R - 10.5); c.lineTo(1 + i * 7, -6.5); c.stroke(); } }
    else if (g === 'laurel') { c.fillStyle = '#6f9a4a'; for (var k = 0; k < 7; k++) { var a = Math.PI * 1.08 + k * 0.14 * Math.PI, x = Math.cos(a) * (R - 0.6), y = Math.sin(a) * (R - 2) - 0.8; c.save(); c.translate(x, y); c.rotate(a + 1.9); c.beginPath(); c.ellipse(0, 0, 4.6, 2, 0, 0, 7); c.fill(); c.lineWidth = 0.9; c.stroke(); c.restore(); } }
    else if (g === 'beret') { c.fillStyle = '#2d3a66'; c.beginPath(); c.ellipse(-2.5, -R - 1.6, R + 4, 5.4, -0.14, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-2.5, -R - 6.6); c.lineTo(-1.8, -R - 9.6); c.lineWidth = 2; c.stroke(); }
    else if (g === 'nightcap') { c.fillStyle = '#e8e4f2'; c.beginPath(); c.moveTo(-R - 1, -4); c.quadraticCurveTo(-R - 1, -R - 4, 1, -R - 5); c.quadraticCurveTo(R + 1, -R - 3, R + 1, -5); c.quadraticCurveTo(0, -R + 0.6, -R - 1, -4); c.fill(); c.stroke(); var sx = -R - 12 - run * 6, sy = -R + 3 - run * 4 + Math.sin(t * 4) * 1.6; c.beginPath(); c.moveTo(2, -R - 5); c.quadraticCurveTo(-R, -R - 9, sx, sy); c.quadraticCurveTo(-R - 2, -R - 1, -R - 0.6, -5); c.fill(); c.stroke(); c.fillStyle = '#f0c24a'; c.beginPath(); c.arc(sx, sy, 3.4, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#8f9ac6'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0.4, -6, R + 0.6, 2.8, -0.05, Math.PI, 0); c.stroke(); }
    else if (g === 'helmet') { c.fillStyle = 'rgba(210,228,248,0.26)'; c.strokeStyle = 'rgba(232,240,252,0.95)'; c.lineWidth = 2.2; c.beginPath(); c.arc(0.4, 0.4, R + 5.4, 0, 7); c.fill(); c.stroke(); c.strokeStyle = 'rgba(80,96,140,0.8)'; c.lineWidth = 1; c.beginPath(); c.arc(0.4, 0.4, R + 6.8, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0.4, 0.4, R + 2.4, -2.5, -1.8); c.stroke(); }
    else if (g === 'glasses') { c.strokeStyle = '#2a2031'; c.lineWidth = 1.5; var e1 = K.lerp(3.2, -1.6, look), e2 = K.lerp(8.4, 6, look); c.beginPath(); c.arc(e1, 1.2, 4, 0, 7); c.stroke(); c.beginPath(); c.arc(e2 + 1.4, 1.2, 3.6, 0, 7); c.stroke(); c.beginPath(); c.moveTo(e1 - 4, 0.8); c.lineTo(-R + 1, -0.6); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(e1, 1.2, 3.4, 0, 7); c.fill(); }
    else if (g === 'cap') { c.fillStyle = '#23283c'; c.beginPath(); c.moveTo(-R - 1.4, -4.6); c.quadraticCurveTo(-R - 4, -R - 5, 0, -R - 5.6); c.quadraticCurveTo(R + 4.5, -R - 5, R + 1.4, -5.6); c.quadraticCurveTo(0, -R + 1.6, -R - 1.4, -4.6); c.fill(); c.stroke(); c.fillStyle = '#11131f'; c.beginPath(); c.moveTo(2, -6.8); c.quadraticCurveTo(R + 5, -7, R + 7, -2.6); c.quadraticCurveTo(R, -4.4, 2, -5.2); c.fill(); c.fillStyle = '#d9a93a'; c.beginPath(); c.arc(6, -9.4, 1.7, 0, 7); c.fill(); }
  }
  function gearBack(c, g, hip, t) { if (g === 'helmet') { c.fillStyle = '#e4e8f0'; c.strokeStyle = INK; c.lineWidth = 1.4; c.fillRect(-13.5, hip - 20, 8, 16); c.strokeRect(-13.5, hip - 20, 8, 16); c.fillStyle = '#b9c2d4'; c.fillRect(-12, hip - 17, 5, 3); } }
  function gearFront(c, g, hip, t, swing) { if (g === 'pole') { c.strokeStyle = INK; c.lineWidth = 4.2; c.beginPath(); c.moveTo(-48, hip + 3 + swing * 3); c.quadraticCurveTo(2, hip - 14, 52, hip + 3 - swing * 3); c.stroke(); c.strokeStyle = '#d8a25c'; c.lineWidth = 2.6; c.stroke(); } }

  // x,y 足もと。o: phase,u,air,vy,slope,look(0..1),wave,sing,fear,blink,t,scale,dir,rot,squash,slide,scarf(bool),tone(夜の暗さ),age
  A.michi = function (ctx, x, y, o) {
    var t = o.t || 0, ph = o.phase || 0, u = o.u || 0, run = K.clamp((u - 150) / 170, 0, 1), slow = K.clamp((110 - u) / 60, 0, 1), air = o.air, look = o.look || 0, still = o.still, sit = o.slide || 0;
    // 線のふるえ（o.boil = 1秒12コマの番号。点ごとに少しずれる）
    var bj = o.boil, J = bj == null ? function () { return 0; } : function (k) { return (K.hash(k, bj, 913) - 0.5) * 1.3; };
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); var s = o.scale || 1, sq = o.squash || 0; ctx.scale((o.dir || 1) * s * (1 + sq * 0.16), s * (1 - sq * 0.2));
    var bob = still ? Math.sin(t * 2.2) * 0.5 : (air ? 0 : -Math.abs(Math.cos(ph)) * (1.2 + run * 2.2)), lean = still ? 0 : (air ? (o.vy < 0 ? -0.05 : 0.1) : 0.04 + run * 0.2 + slow * 0.13); if (sit > 0) { lean = -0.22 * sit; bob = 5 * sit; }
    // 足もとのしぐさ（js/moves.js）: o.mv 型の名前、o.mk 強さ 0〜1、o.mvT 始まってからの秒、o.climb 上りの急さ、o.brake 下りの急さ
    var mv = o.mv || null, mk = mv ? o.mk || 0 : 0, tm = o.mvT || 0, clm = still || air || sit > 0 ? 0 : o.climb || 0, brk = still || air || sit > 0 ? 0 : o.brake || 0;
    lean += clm * 0.3 - brk * 0.2;
    if (mv === 'climbW') { lean += 0.5 * mk; bob += 1.5 * mk; } else if (mv === 'wallrun') { lean += 0.55 * mk; bob -= 1.5 * mk; } else if (mv === 'roll') { lean += 0.6 * mk; bob += 4 * mk; } else if (mv === 'slip') { lean += 0.36 * mk; } else if (mv === 'sprint') { lean += 0.3 * mk; } else if (mv === 'backstep') { lean -= 0.06 * mk; } else if (mv === 'getup') { bob += 5 * mk * (1 - Math.min(1, tm / 0.45)); lean += 0.2 * mk; }
    else if (mv === 'knee') { lean += 0.22 * mk; bob += 1.6 * mk; } else if (mv === 'scramble') { lean += 0.3 * mk; bob += 3 * mk; } else if (mv === 'push') { lean += 0.32 * mk; }
    else if (mv === 'crouch') { bob += 6.5 * mk * Math.sin(Math.min(1, tm / 0.4) * Math.PI); lean += 0.18 * mk; } else if (mv === 'pose') { bob += 2.5 * mk; lean = K.lerp(lean, -0.06, mk); }
    else if (mv === 'stumble') { lean += (Math.sin(tm * 15) * 0.2 + 0.08) * mk; } else if (mv === 'surf') { lean = K.lerp(lean, -0.08, mk); bob = K.lerp(bob, 2, mk); }
    else if (mv === 'skip') { bob -= Math.max(0, Math.sin(ph)) * 5.5 * mk; } else if (mv === 'bounce') { bob -= Math.abs(Math.sin(ph)) * 5 * mk; }
    var hip = -17 + bob, i, swing = Math.sin(ph);
    // 影
    if (!o.noShadow) { ctx.save(); ctx.globalAlpha = air ? 0.1 : 0.26; ctx.fillStyle = '#1b1c34'; ctx.beginPath(); ctx.ellipse(-1, 1.5, 13, 2.6, 0, 0, 7); ctx.fill(); ctx.restore(); }
    // 脚
    function leg(k) {
      var f = ph + (k ? Math.PI : 0), st = (4 + run * 8) * (1 - 0.3 * clm), fx = Math.sin(f) * st, fy = -Math.max(0, Math.cos(f)) * (2.2 + run * 5.5 + 2.5 * clm);
      if (still) { fx = k ? 3.4 : -3.2; fy = 0; } if (air) { fx = k ? 6 : -5; fy = o.vy < 0 ? (k ? -7 : -2) : (k ? -3 : -6); } if (sit > 0) { fx = K.lerp(fx, k ? 15 : 11, sit); fy = K.lerp(fy, k ? -2 : -0.5, sit); }
      if (mk > 0.01) { var tx = null, ty = null;
        if (mv === 'tuck') { tx = k ? 5 : -1; ty = k ? -10 : -8; } else if (mv === 'roll') { tx = k ? 8 : 5; ty = k ? -15 : -13; }
        else if (mv === 'climbW') { var cw = Math.sin((o.clPh || t * 9) + k * Math.PI); tx = k ? 7 : 1; ty = -5 - Math.max(0, cw) * 9; } else if (mv === 'sprawl') { tx = k ? 3 : -3; ty = 0; } else if (mv === 'stride') { tx = k ? 13 : -11; ty = k ? -5 : -1.5; } else if (mv === 'star') { tx = k ? 10 : -9; ty = -2.5; }
        else if (mv === 'fall') { tx = (k ? 5 : -4) + Math.sin(t * 15 + k * 2) * 4; ty = -3 - Math.max(0, Math.cos(t * 15 + k * 2)) * 3; } else if (mv === 'surf') { tx = k ? 9 : -8; ty = 0; }
        else if (mv === 'push') { tx = k ? 4 : -10; ty = 0; } else if (mv === 'pose') { tx = k ? 4 : -3; ty = 0; } else if (mv === 'skip') { tx = fx + Math.max(0, Math.cos(f)) * 2; ty = fy - Math.max(0, Math.cos(f)) * 6; }
        if (tx != null) { fx = K.lerp(fx, tx, mk); fy = K.lerp(fy, ty, mk); } }
      if (!air && !sit && !o.rotFree) { var gsl = K.clamp(o.slope || 0, -1.6, 1.6) * (1 - 0.1); fy += K.clamp(fx * Math.tan(K.clamp(Math.atan(gsl) - (o.rot || 0), -1.1, 1.1)) * 0.9, -14, 14); }
      fx += J(24 + k); var kx = (fx * 0.5) + 2.6 + run * 1.4 + J(20 + k) + (mv === 'crouch' || mv === 'scramble' || mv === 'knee' ? 4 * mk : 0), ky = (hip + fy) * 0.48 + J(22 + k); limb(ctx, [[k ? 2 : -2, hip], [kx, ky], [fx - 0.5, fy - 2.6]], 5, 4, k ? PANTS : K.wc ? '#3d384b' : PANTS);
      ctx.fillStyle = BOOT; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(fx + 1.4, fy - 2.0, 5, 3, fy < -2 ? 0.3 : 0, 0, 7); ctx.fill(); ctx.stroke();
    }
    leg(0); leg(1);
    ctx.save(); ctx.translate(0, hip); ctx.rotate(lean); ctx.translate(0, -hip);
    // 奥の腕
    var aB = still ? 0.15 : (air ? (o.vy < 0 ? -1.9 : -1.6) : -swing * (0.55 + run * 0.55)), aF = still ? -0.1 : (air ? (o.vy < 0 ? -2.1 : -1.55) : swing * (0.55 + run * 0.55)); if (run > 0.5 && !air && !still) { aB -= 0.5; } if (slow > 0.4 && !air && !still) { aF = 0.5 + swing * 0.2; } if (sit > 0) { aB = K.lerp(aB, -2.1, sit); aF = K.lerp(aF, -1.9, sit); }
    if (o.fear && !air) { aB = -0.9 + Math.sin(t * 20) * 0.2; }
    // しぐさの腕（前の手が灯りを持っていても、ばんざい・ばたばた などは灯りごと上げる）
    var ovF = false; if (mk > 0.01 && (!still || mv === 'push')) { var tB = null, tF = null;
      if (mv === 'pump') { tB = -swing * 1.25; tF = swing * 1.25; } else if (mv === 'knee') { tB = 0.5; tF = 0.62; } else if (mv === 'scramble') { tB = 1.35 - swing * 0.5; tF = 1.55 + swing * 0.5; }
      else if (mv === 'push') { tB = 1.35; tF = 1.5; } else if (mv === 'brake' || mv === 'surf') { tB = -1.25; tF = 1.45; } else if (mv === 'banzai' || mv === 'pose') { tB = -2.1; tF = 2.0; } else if (mv === 'reach') { tB = 1.75; tF = 1.95; }
      else if (mv === 'flail' || mv === 'stumble') { tB = -2.05 + Math.sin(t * 17) * 0.4; tF = 1.7 + Math.cos(t * 17) * 0.5; } else if (mv === 'fall') { tB = -2.1 + Math.sin(t * 13) * 0.35; tF = 2.0 + Math.cos(t * 13) * 0.25; } else if (mv === 'tuck') { tB = 1.2; tF = 1.4; }
      else if (mv === 'climbW') { var ca = Math.sin(o.clPh || t * 9); tB = 2.0 + ca * 0.32; tF = 2.2 - ca * 0.32; } else if (mv === 'slip') { tB = -2.0 + Math.sin(t * 19) * 0.6; tF = 2.0 + Math.cos(t * 19) * 0.6; } else if (mv === 'sprint' || mv === 'wallrun') { tB = -swing * 1.6; tF = swing * 1.6; }
      else if (mv === 'sprawl') { tB = -2.5; tF = 2.5; } else if (mv === 'giveup') { tB = 0.95; tF = 1.05; } else if (mv === 'roll') { tB = 0.75; tF = 0.85; } else if (mv === 'getup') { tB = 0.9; tF = 1.2; }
      else if (mv === 'stride') { tB = -1.0; tF = 1.45; } else if (mv === 'star') { tB = -2.3; tF = 1.95; } else if (mv === 'crouch') { tB = 0.9; tF = 1.1; } else if (mv === 'skip') { tB = -swing * 0.9; tF = swing * 0.9; }
      if (tB != null) aB = K.lerp(aB, tB, mk); if (tF != null) { aF = K.lerp(aF, tF, mk); ovF = mk > 0.3; } }
    function arm(ang, sx, front) {
      // 灯りを持つ手（o.hold）: 前へ出して、少し下げる
      if (o.hold && front && !o.wave && sit < 0.5 && !ovF) ang = (air ? 0.95 : 1.2) + (still ? 0 : swing * 0.07);
      var sy = hip - 18.5, L = 13 + (front && ang > 1.75 ? 2.5 : 0), hx = sx + Math.sin(ang) * L * (ang < -1.5 ? -0.75 : 1), hy = sy + Math.cos(ang) * L; if (o.wave && front) { hx = sx - 6 + Math.sin(t * 9) * 4.5; hy = sy - 19; }
      // うしろ（左）へ手をふる: 灯りを持たない奥の手で
      if (mv === 'wipe' && !front && mk > 0.05) { hx = K.lerp(hx, 3.5 + Math.sin(t * 11) * 1.6, mk); hy = K.lerp(hy, sy - 21.5, mk); }
      var wb = o.waveB && !front; if (wb) { hx = sx - 14 + Math.sin(t * 9) * 3.5; hy = sy - 20 + Math.cos(t * 9) * 1.2; }
      var up9 = 0; if (ang < -1.5 && !(o.wave && front) && !wb) { up9 = K.clamp((-ang - 1.5) / 0.9, 0, 1); hx = sx + (front ? 1 : -1) * (12.5 - 2 * up9); hy = sy - 4 - 6 * up9; }
      hx += J(30 + (front ? 1 : 0)); hy += J(32 + (front ? 1 : 0));
      // ひじ: ふつうは少し前へ。上げた腕は外へ（肘が肩より外に出て、腕が頭に重ならない）
      var eo = up9 > 0 || ang < -1.5 ? (front ? 2.2 : -2.2) : 1.5;
      limb(ctx, [[sx, sy], [(sx + hx) / 2 + eo + J(34), (sy + hy) / 2 + (up9 > 0 ? 2.5 : 1) + J(35)], [hx, hy]], 6.6, 6, front ? COAT : COAT2); ctx.fillStyle = SKIN; ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(hx, hy + 1, 2.7, 0, 7); ctx.fill(); ctx.stroke();
      // 前の手の位置を、呼んだ側の座標で返す（灯りを下げる所）
      if (front) { var hy1 = hy + 1, cl = Math.cos(lean), sl = Math.sin(lean), qx = hx * cl - (hy1 - hip) * sl, qy = hip + hx * sl + (hy1 - hip) * cl; qx *= (o.dir || 1) * s * (1 + sq * 0.16); qy *= s * (1 - sq * 0.2); var cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0); o.hand = [x + qx * cr - qy * sr, y + qx * sr + qy * cr]; }
    }
    var late = o.waveB || mv === 'wipe' && mk > 0.3; if (!late) arm(aB, -2.5, false); if (o.gear) gearBack(ctx, o.gear, hip, t);
    // 半纏
    var hem = hip + 4.5, sw = still ? 0 : swing * 1.4, sh = hip - 21; var body = [[-6.2, sh], [6, sh], [9.5 + sw * 0.4, hem - 0.5], [4, hem + 1.2], [-4, hem + 1.4], [-10.5 - sw - run * 2.5, hem - 0.2 - run]];
    if (bj != null) body = body.map(function (q, k) { return [q[0] + J(40 + k), q[1] + J(50 + k)]; });
    ctx.lineJoin = 'round'; poly(ctx, body); ctx.fillStyle = COAT; ctx.fill(); ctx.save(); poly(ctx, body); ctx.clip();
    ctx.fillStyle = COAT2; ctx.globalAlpha = 0.75; poly(ctx, [[-12, sh], [-3.6, sh], [-5.5, hem + 3], [-16, hem + 3]]); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#dfe7f4'; ctx.globalAlpha = 0.82; for (i = 0; i < 7; i++) { var kx = -8 + (i % 3) * 6.6 + (i > 2 && i < 6 ? 2.8 : 0), ky = sh + 8 + Math.floor(i / 3) * 6; ctx.fillRect(kx - 1.4, ky - 0.45, 2.8, 0.9); ctx.fillRect(kx - 0.45, ky - 1.4, 0.9, 2.8); } ctx.globalAlpha = 1;
    ctx.fillStyle = COAT3; ctx.globalAlpha = 0.8; ctx.fillRect(-14, hem - 2.6, 30, 1.2); ctx.globalAlpha = 1;
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; poly(ctx, body); ctx.stroke();
    ctx.strokeStyle = '#e9d9b6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(2.2, sh + 1); ctx.lineTo(4.8, hem - 1); ctx.stroke();
    arm(aF, 1.5, true); if (o.gear) gearFront(ctx, o.gear, hip, t, swing);
    // 頭
    var hx = 1.2, hy = hip - 31 + (o.sing ? -0.6 : 0), R = 11.6, tilt = (o.sing ? -0.1 : 0) + (slow > 0.4 ? 0.1 : 0) + (air && o.vy > 60 ? 0.14 : 0) + (o.headTilt || 0) + clm * 0.1 + (mv === 'lookUp' ? -0.34 * mk : 0) + (mv === 'scramble' ? 0.1 * mk : 0);
    ctx.save(); ctx.translate(hx + J(60), hy + J(61)); ctx.rotate(tilt + J(62) * 0.012);
    // 後ろ髪
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.moveTo(-R - 1.2, 1); ctx.quadraticCurveTo(-R - 2, -R - 3, 0, -R - 2.4); ctx.quadraticCurveTo(R + 0.5, -R - 2, R + 0.4, 0); ctx.lineTo(R - 2.5, 5.5); ctx.lineTo(-R + 0.6, 9.4); ctx.quadraticCurveTo(-R - 2.2, 7, -R - 1.2, 1); ctx.fill();
    // 顔
    var fx = K.lerp(2.2, 0, look); ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(fx, 1, R - 2.1, R - 1.7, 0, 0, 7); ctx.fill(); ctx.fillStyle = SKIN2; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.ellipse(fx - 3.5, 4.4, 6, 5.5, 0.3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(fx + 0.9, 0.4, R - 3.4, R - 3.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = CHEEK; ctx.beginPath(); ctx.ellipse(fx + K.lerp(5.6, 5.2, look), 4.6, 2.6, 1.7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(fx + K.lerp(-2.4, -5.2, look), 4.6, 2.6, 1.7, 0, 0, 7); ctx.fill();
    // 目
    var e1 = K.lerp(1.2, -3.8, look), e2 = K.lerp(6.4, 3.8, look), bl = o.blink ? 0.12 : 1, eh = (o.fear || o.wow === true ? 3.2 : 2.6) * bl; ctx.fillStyle = INK;
    if (o.sad && !o.smile) { ctx.beginPath(); ctx.ellipse(fx + e1, 0.8, 1.75, eh * 0.86, 0, 0, 7); ctx.ellipse(fx + e2, 0.8, 1.6, eh * 0.86, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx + e1 + 0.5, 0.1, 0.85, 0, 7); ctx.arc(fx + e2 + 0.5, 0.1, 0.8, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx + e1 - 2, -3.2); ctx.lineTo(fx + e1 + 1.6, -4.6); ctx.moveTo(fx + e2 - 1.4, -4.6); ctx.lineTo(fx + e2 + 2, -3.4); ctx.stroke(); var tf = (t * 0.9) % 1; ctx.fillStyle = 'rgba(120,176,226,0.95)'; ctx.beginPath(); ctx.ellipse(fx + e1 - 0.6, 3 + tf * 7, 1.1, 1.7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(fx + e2 + 0.8, 3 + ((tf + 0.5) % 1) * 7, 1, 1.6, 0, 0, 7); ctx.fill(); }
    else if (o.effort && !o.smile && !o.fear) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(fx + e1 - 1.8, -1.6); ctx.lineTo(fx + e1 + 1.4, 0.4); ctx.lineTo(fx + e1 - 1.8, 2.4); ctx.moveTo(fx + e2 + 1.8, -1.6); ctx.lineTo(fx + e2 - 1.4, 0.4); ctx.lineTo(fx + e2 + 1.8, 2.4); ctx.stroke(); }
    else if (o.smile) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round';[e1, e2].forEach(function (ex) { ctx.beginPath(); ctx.arc(fx + ex, 1.2, 2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }); }
    else { ctx.beginPath(); ctx.ellipse(fx + e1, 0.4, 1.75, eh, 0, 0, 7); ctx.ellipse(fx + e2, 0.4, 1.6, eh, 0, 0, 7); ctx.fill(); if (bl > 0.5) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx + e1 + 0.6, -0.6, 0.65, 0, 7); ctx.arc(fx + e2 + 0.6, -0.6, 0.6, 0, 7); ctx.fill(); } }
    // 口
    var mx = fx + K.lerp(3.9, 0, look); ctx.fillStyle = '#8c2f2b'; ctx.strokeStyle = '#8c2f2b'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    if (o.sing) { ctx.beginPath(); ctx.ellipse(mx, 6, 1.7, 1.2 + o.sing * 1.7, 0, 0, 7); ctx.fill(); } else if (o.wow) { ctx.beginPath(); ctx.ellipse(mx, 6.3, 1.9, o.wow === true ? 2.4 : 1.8, 0, 0, 7); ctx.fill(); }
    else if (o.effort && !o.fear) { ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(mx - 1.9, 6.1); ctx.lineTo(mx + 1.7, 5.7); ctx.stroke(); } else if (o.fear) { ctx.beginPath(); ctx.ellipse(mx, 6.4, 1.6, 1.1, 0, 0, 7); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(mx - 1.5, 5.5); ctx.quadraticCurveTo(mx, o.smile ? 7.4 : 6.3, mx + 1.5, 5.5); ctx.stroke(); }
    // 前髪
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.moveTo(-R - 1, 0.5); ctx.quadraticCurveTo(-R - 0.5, -R - 1, 0.5, -R - 1.2); ctx.quadraticCurveTo(R + 0.4, -R - 0.4, R + 0.6, -1.2);
    var bx = [[9.2, -2.6], [6.9, -5.6], [5, -2.4], [2.2, -5.4], [0.2, -2.0], [-2.8, -5], [-4.8, -1.2], [-6.6, -2.2], [-7.2, 3.6], [-9.4, 5.4]]; bx.forEach(function (q) { ctx.lineTo(q[0] + K.lerp(0, -0.6, look), q[1]); }); ctx.closePath(); ctx.fill();
    // 髪の質感: つむじから前髪の先へ流れる細い毛すじ（明るい色と暗い色を交互に）・天使の輪（つやの帯を三つに切って、白い光を一つ）
    ctx.save(); ctx.lineCap = 'round'; var crX = -2.2, crY = -R - 0.6;
    [[9.2, -2.6], [5, -2.4], [0.2, -2.0], [-4.8, -1.2], [-7.6, 2.4]].forEach(function (q, k9) { ctx.strokeStyle = k9 % 2 ? 'rgba(30,22,40,0.55)' : HAIR2; ctx.globalAlpha = k9 % 2 ? 0.7 : 0.5; ctx.lineWidth = 0.65; ctx.beginPath(); ctx.moveTo(crX + J(70 + k9) * 0.6, crY); ctx.quadraticCurveTo((crX + q[0]) * 0.5 + 1.5, (crY + q[1]) * 0.5 - 2.6, q[0] + K.lerp(0, -0.6, look) - 0.6, q[1] - 1.2); ctx.stroke(); });
    [[-R + 0.4, 6.6], [-R + 2.6, 4.2]].forEach(function (q) { ctx.strokeStyle = HAIR2; ctx.globalAlpha = 0.45; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(crX - 1, crY + 0.5); ctx.quadraticCurveTo(-R - 0.6, -R * 0.4, q[0], q[1]); ctx.stroke(); });
    ctx.globalAlpha = 0.85; ctx.strokeStyle = 'rgba(150,130,186,0.9)'; ctx.lineWidth = 1.9; [[1.2, 1.3], [1.33, 1.43], [1.47, 1.6]].forEach(function (q) { ctx.beginPath(); ctx.arc(0, -1, R - 2.4, Math.PI * q[0], Math.PI * q[1]); ctx.stroke(); });
    ctx.globalAlpha = 0.9; ctx.fillStyle = 'rgba(255,250,240,0.85)'; ctx.beginPath(); ctx.ellipse(Math.cos(Math.PI * 1.38) * (R - 2.4), -1 + Math.sin(Math.PI * 1.38) * (R - 2.4), 1.1, 0.7, Math.PI * 0.38, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = HAIR; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-1, -R - 1.5); ctx.quadraticCurveTo(-3.5 - run * 2, -R - 5.5, -6.5 - run * 3 - Math.sin(t * 6) * 0.8, -R - 4.2); ctx.stroke();
    if (o.gear) gearHead(ctx, o.gear, R, t, run, look);
    // 汗（急な上りが続く時）: 後ろ頭に一つ、ときどき一つ飛ぶ
    if (o.sweat) { var sf = (t * 1.5) % 1; ctx.fillStyle = '#8cc3ec'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-R + 0.5, -6.5); ctx.quadraticCurveTo(-R - 3.2, -1.2, -R + 0.2, 0.6); ctx.quadraticCurveTo(-R + 3, -1.4, -R + 0.5, -6.5); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1 - sf; ctx.beginPath(); ctx.ellipse(-R - 3 - sf * 5, -5 + sf * 9, 1.2, 1.7, 0.3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (o.fear) { ctx.strokeStyle = '#6fa8d8'; ctx.lineWidth = 1.4; for (i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-9 - i * 3, -9 - i * 4 - (t * 30 % 4)); ctx.lineTo(-11.5 - i * 3, -12 - i * 4 - (t * 30 % 4)); ctx.stroke(); } }
    ctx.restore();
    // うしろへ手をふる時は、奥の手を頭より手前に描く（見えるように）
    if (late) arm(aB, -2.5, false);
    // 首の襟巻き
    if (o.scarf) { ctx.fillStyle = RED; ctx.strokeStyle = RED2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0.6, sh - 0.2, 8, 3.9, -0.06, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = RED3; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(1.2, sh - 1, 5.6, 2, -0.06, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.restore(); ctx.restore();
  };
  // 首の位置（襟巻きの付け根）
  A.neck = function (x, y, o) { var s = o.scale || 1, run = K.clamp(((o.u || 0) - 150) / 170, 0, 1), a = (o.rot || 0); var lx = -5 + run * 4, ly = -37 + (o.slide ? 5 * o.slide : 0); lx *= (o.dir || 1); return [x + (lx * Math.cos(a) - ly * Math.sin(a)) * s, y + (lx * Math.sin(a) + ly * Math.cos(a)) * s]; };

  // だれか（影の人）
  A.shade = function (ctx, x, y, o) { ctx.save(); ctx.translate(x, y); ctx.scale(o.scale || 1, o.scale || 1); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha; var sw = Math.sin(o.phase || 0) * 5; ctx.fillStyle = o.col || '#24242b'; ctx.strokeStyle = ctx.fillStyle; ctx.lineCap = 'round'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(sw, 0); ctx.moveTo(0, -16); ctx.lineTo(-sw, 0); ctx.stroke(); poly(ctx, [[-6, -37], [6, -37], [9, -13], [-9, -13]]); ctx.fill(); ctx.beginPath(); ctx.arc(0, -47, 10.5, 0, 7); ctx.fill(); ctx.restore(); };
})(typeof window !== 'undefined' ? window : globalThis);

// 旅人のしぐさ: 足もとの様子で、ふるまいを変える（急な上り・上り・急な下り・下り・でこぼこ・平ら・壁・跳ぶ・落ちる・着地）。
// 同じ足場でも毎回同じにならないように、いくつかの型から選ぶ（続けて同じ型は選ばない）。手描きの擬音を、たまに一つだけ書く。
// 遊びの決まり（sim.js）には触らない。scene.js が毎コマ K.moves.update を呼び、pose で K.moves.apply、旅人を描いたあと K.moves.draw
(function (root) {
  'use strict';
  var K = root.K, C = K.C, M = K.moves = {};
  var st;
  // 擬音（ja, en）。型ごとに二つ三つ。続けて同じ字は書かない
  var ONO = {
    upSteep: [['よいしょ', 'heave'], ['うんしょ', 'hup'], ['ふうふう', 'huff']],
    top: [['ふう', 'phew'], ['のぼれた', 'made it']],
    sit: [['すべーっ', 'wheee'], ['しゅーっ', 'whoosh']],
    surf: [['しゅーっ', 'whoosh'], ['すいーっ', 'swish']],
    flail: [['とととっ', 'whoa-oa'], ['わたたた', 'eek']],
    banzai: [['わーい', 'yay'], ['はやーい', 'so fast']],
    tuck: [['ぴょん', 'hop']], stride: [['えいっ', 'hup!']], star: [['それっ', 'there!']],
    reach: [['よっと', 'up!']],
    fall: [['わわっ', 'whoa'], ['ひゃっ', 'eep']],
    crouch: [['とっ', 'tap']], stumble: [['おっとっと', 'oops']], pose: [['ぴたっ', 'ta-da']],
    bounce: [['ぽんぽん', 'boing'], ['でこぼこ', 'bumpy']],
    push: [['むむ', 'hmph']],
    // 物理のふるまい（sim.js の T.climbing / T.slip / T.roll / T.down / T.sprint）
    climbW: [['よじよじ', 'climb climb'], ['うーん…', 'nnngh'], ['あとすこし', 'almost']],
    wallrun: [['だだだだっ', 'DASH'], ['かけあがれー！', 'run up!']],
    slip: [['ずるっ', 'SLIP'], ['ずるずるー', 'sliiide'], ['わわわっ', 'whoa-whoa']],
    retry: [['もういっかい！', 'again!'], ['よーし…', 'okay…']],
    sprint: [['とりゃー！', 'HYAAA!'], ['いっけー！', 'GO!']],
    giveup: [['むりー', 'no way'], ['たかすぎ…', 'too high…']],
    roll: [['くるっ', 'roll'], ['ころりん', 'tumble']],
    crash: [['ごろごろごろっ', 'TUMBLE'], ['どてっ', 'OOF']],
    sprawl: [['ずざーっ', 'skid'], ['べちゃ', 'splat']],
    getup: [['へいき！', "I'm OK!"], ['いたた…', 'ow…']],
    trip: [['おっと', 'oops']],
    gap: [['あっ！', 'Oh!'], ['きれてる！', 'A gap!']], gapBad: [['とどかない！', "Can't reach!"], ['ひくくして！', 'Lower it!']]
  };
  // 大きく赤で書く擬音（ころぶ・ずり落ちる・助走）
  var BIG = { slip: 1, crash: 1, sprint: 1, giveup: 1, sprawl: 1, gapBad: 1 };
  M.reset = function () { st = { phys: null, rollA: 0, dizzy: 0, wasDown: false, k: 'flat', cand: 'flat', candT: 0, kT: 0, slS: 0, mv: null, mvT: 0, mvDur: 0, mvOne: false, mk: 0, last: {}, onos: [], cd: 1.5, idleCD: 2.5, climbT: 0, airT: 0, wasAir: false, hopV: null, wall: false, flips: [], sgn: 0, dustT: 0, noteT: 0, onoK: {} }; };
  M.reset();
  function pick(key, list) { var n = list.length, l = st.last[key], v, k = 0; do { v = Math.floor(Math.random() * n); } while (n > 1 && v === l && k++ < 8); st.last[key] = v; return list[v]; }
  // 擬音を一つ書く（前の擬音から 2.6〜4 秒あける。書き込みの札が出ている間は書かない）
  function ono(sim, key, prob, force) {
    var S = K.Scene, L = ONO[key]; if (!L || (st.cd > 0 && !(force && st.cd < 2.2)) || Math.random() > (prob == null ? 0.6 : prob)) return;
    if (S && ((S.memo && S.memo.t < S.memo.dur) || S.capLine || (S.toast && S.toast.t < 2.2))) return;
    var w = pick('o:' + key, L), big = !!BIG[key]; st.cd = (force ? 1.4 : 2.6) + Math.random() * 1.2; if (force) st.onos.length = 0;
    st.onos.push({ X: sim.T.X + (big ? -10 : Math.random() < 0.5 ? -26 : 14), y: sim.T.y - (big ? 96 : 84) - Math.random() * 10, s: K.T(w[0], w[1]), t: 0, life: big ? 1.45 : 1.15, rot: (Math.random() - 0.5) * (big ? 0.5 : 0.36), big: big });
  }
  function setMv(name, dur) { if (st.mv !== name) { st.mv = name; st.mvT = 0; } st.mvDur = dur || 0; st.mvOne = !!dur; }
  // 足もとの種類（急な上り・上り・急な下り・下り・でこぼこ・平ら）。坂は 5px 先との高さの差（下りが正）
  function classify(sim, T) {
    if (T.blocked && T.onGround) return 'wall';
    var s = st.slS; if (st.flips.length >= 3 && Math.abs(s) < 0.32) return 'bumpy';
    if (s < -0.7) return 'upSteep'; if (s < -0.25) return 'up'; if (s > 0.55) return 'downSteep'; if (s > 0.2) return 'down'; return 'flat';
  }
  M.update = function (dt, sim) {
    var S = K.Scene, T = sim && sim.T; st.onos = st.onos.filter(function (q) { q.t += dt; return q.t < q.life; }); if (st.cd > 0) st.cd -= dt;
    if (!T || !T.active || T.arrived || sim.ending) { st.mv = null; st.mk = Math.max(0, st.mk - dt * 6); return; }
    var sl = T.onGround ? sim.slopeBack(T.X) : 0, now = sim.stageT ? sim.stageT() : 0, i;
    if (st.dizzy > 0) st.dizzy -= dt;
    if (physical(dt, sim, T)) { st.mk = Math.min(1, st.mk + dt * 9); st.wasAir = !T.onGround; return; }
    st.slS += (sl - st.slS) * (1 - Math.exp(-dt * 9)); if (st.idleCD > 0) st.idleCD -= dt;
    // でこぼこ: 坂の向きが 1.4 秒に 3 回以上かわる
    var sg = sl > 0.22 ? 1 : sl < -0.22 ? -1 : 0; if (sg && sg !== st.sgn) { if (st.sgn) st.flips.push(now); st.sgn = sg; } st.flips = st.flips.filter(function (f) { return now - f < 1.4; });
    if (st.mv) { st.mvT += dt; if (st.mvOne && st.mvT >= st.mvDur) st.mv = null; }
    // ---- 空中 ----
    if (!T.onGround) {
      st.airT += dt;
      if (!st.wasAir) { st.wasAir = true; st.hopV = T.inHole ? pick('hop', ['tuck', 'stride', 'star']) : T.blocked || T.vy < -150 ? 'reach' : null; if (st.hopV) { setMv(st.hopV); ono(sim, st.hopV, 0.5); } }
      if (!st.hopV && T.vy > 140 && st.airT > 0.22) { if (st.mv !== 'fall') { setMv('fall'); } if (st.airT > 0.36) ono(sim, 'fall', 0.7); }
      st.mk = Math.min(1, st.mk + dt * 9); return;
    }
    // ---- 着地 ----
    if (st.wasAir) {
      var a = st.airT; st.wasAir = false; st.airT = 0; st.hopV = null; if (st.mv === 'fall' || st.mv === 'tuck' || st.mv === 'stride' || st.mv === 'star' || st.mv === 'reach') st.mv = null;
      if (a > 0.45) { var v = Math.abs(sl) > 0.45 ? 'stumble' : a > 0.6 && Math.random() < 0.45 ? 'pose' : 'crouch'; setMv(v, v === 'stumble' ? 0.75 : v === 'pose' ? 0.6 : 0.4); ono(sim, v, v === 'crouch' ? 0.35 : 0.7); if (v !== 'crouch' && S) S.burst(T.X, T.y, 6, { col: '#fff3d6', sp: 0.45, g: 30, kind: 'puff', r: 2.2 }); }
      else if (a > 0.25) setMv('crouch', 0.3);
    }
    // ---- 切れ目の手前: 気づく（届かない時は早めに、あわてる）。跳ぶ直前は身がまえる ----
    var ga = K.gapWarn ? K.gapWarn.ahead(sim) : null;
    if (ga && ga.d > 0) { st.gapSeen = st.gapSeen || {}; var key = ga.id + ':' + Math.round(ga.q.X0);
      if (!st.gapSeen[key] && ga.d < (ga.danger ? 200 : 90)) { st.gapSeen[key] = 1; ono(sim, ga.danger ? 'gapBad' : 'gap', 1, true); if (ga.danger) setMv('flail', 0.6); }
      if (ga.d < 22 && !(st.mv && st.mvOne && st.mv === 'crouch')) setMv('crouch', 0.18); }
    // ---- 地面: 足もとの種類を決める（0.15 秒続いたら切りかえる） ----
    var c = classify(sim, T); if (c !== st.cand) { st.cand = c; st.candT = 0; } else st.candT += dt;
    var prev = st.k; if (st.cand !== st.k && (st.candT > 0.15 || st.cand === 'wall')) { st.k = st.cand; st.kT = 0; enter(sim, T, prev); } else st.kT += dt;
    var k = st.k;
    if (k === 'up' || k === 'upSteep') st.climbT += dt; else if (st.climbT > 0) { if (st.climbT > 1.3 && (k === 'flat' || k === 'down') && !(st.mv && st.mvOne)) { setMv('wipe', 0.95); ono(sim, 'top', 0.8); } st.climbT = 0; }
    // 続く型（足もとの間ずっと）
    if (!(st.mv && st.mvOne)) {
      if (k === 'upSteep') { setMv(st.vUp || 'pump'); if (st.kT > 0.4 && st.kT - dt <= 0.4) ono(sim, 'upSteep', 0.7); }
      else if (k === 'downSteep') { var dv = st.vDown || 'sit'; if (dv === 'sit' && !(sl > 0.75 && T.u > 190)) dv = 'flail'; setMv(dv); if (st.kT > 0.2 && st.kT - dt <= 0.2) ono(sim, dv, 0.65); }
      else if (k === 'down') { if (T.u > 330) { if (st.mv !== 'banzai') ono(sim, 'banzai', 0.6); setMv('banzai'); } else setMv(st.vDn || 'brake'); }
      else if (k === 'bumpy') { setMv('bounce'); if (st.kT > 0.3 && st.kT - dt <= 0.3) ono(sim, 'bounce', 0.6); }
      else if (k === 'wall') { setMv('push'); if (st.kT > 0.5 && st.kT - dt <= 0.5) ono(sim, 'push', 0.5); }
      else if (k === 'up') { if (st.mv && !st.mvOne) st.mv = null; }
      else if (k === 'flat') {
        if (st.mv && !st.mvOne) st.mv = null;
        // 平らな道が続いたら、ひとりあそび（スキップ・空を見る・鼻歌・ふり返る・灯りをふる）をひとつ
        if (st.kT > 2.2 && st.idleCD <= 0 && T.u > 100 && T.u < 300 && !(sim.stage.waveBack && now >= sim.stage.waveBack[0] - 1 && now <= sim.stage.waveBack[1] + 1)) { var iv = pick('idle', ['skip', 'lookUp', 'hum', 'glance', 'swing']); setMv(iv, iv === 'glance' ? 1.3 : 1.9 + Math.random() * 0.5); st.idleCD = 3 + Math.random() * 2.5; if (iv === 'swing' && S) S.lswV = (S.lswV || 0) + 5; }
      }
    }
    // しぐさの強さ（入りは速く、抜けはゆっくり）
    st.mk = st.mv ? Math.min(1, st.mk + dt * 7) : Math.max(0, st.mk - dt * 5);
    // 砂ぼこり（すべる・波乗り）・汗（急な上り）・音符（鼻歌）
    if (S && (st.mv === 'sit' || st.mv === 'surf')) { st.dustT -= dt; if (st.dustT <= 0) { st.dustT = 0.06; S.parts.push({ X: T.X - 10, y: T.y - 2, vx: -40 - Math.random() * 40, vy: -20 - Math.random() * 30, life: 0.5, L: 0.5, col: '#fff3d6', kind: 'puff', r: 1.6 + Math.random(), g: 10, rot: 0, w: 0 }); } }
    if (S && st.mv === 'hum') { st.noteT -= dt; if (st.noteT <= 0) { st.noteT = 0.42; S.parts.push({ X: T.X + 8, y: T.y - 70, vx: 12 + Math.random() * 10, vy: -30 - Math.random() * 14, life: 1.2, L: 1.2, col: '#4a5a8a', kind: 'note', r: 1.4, g: -8, rot: Math.random() - 0.5, w: (Math.random() - 0.5) * 2 }); } }
    if (S && st.mv === 'swing' && st.mvT > 0.7 && st.mvT - dt <= 0.7) S.lswV = (S.lswV || 0) - 6;
    void i;
  };
  // 物理のふるまい（sim.js が決める）。この間は、ほかのしぐさを選ばない。返り値: 物理の型を出した
  function physical(dt, sim, T) {
    var ph = null, q = T.slip, S = K.Scene;
    if (q) ph = q.ph === 'slide' ? 'slip' : q.ph === 'rest' ? 'plop' : q.ph === 'back' ? 'backstep' : 'giveup';
    else if (T.down > 0) ph = 'sprawl';
    else if (T.roll) ph = 'roll';
    else if (st.wasDown) { st.wasDown = false; setMv('getup', 0.5); ono(sim, 'getup', 0.8, true); st.phys = null; return false; }
    else if (T.sprint > 0 && T.onGround) ph = 'sprint';
    else if ((T.climbing && T.onGround) || ((st.phys === 'climbW' || st.phys === 'wallrun') && st.clT < 0.15)) { var vUp = T.u * (sim.upS ? sim.upS(T.X) : 0); ph = vUp > 240 || (st.phys === 'wallrun' && vUp > 180) ? 'wallrun' : 'climbW'; }
    if (T.climbing) st.clT = 0; else st.clT = (st.clT || 0) + dt;
    if (T.down > 0) st.wasDown = true;
    if (!ph) { if (st.phys) { st.phys = null; if (st.mv && !st.mvOne) st.mv = null; } return false; }
    if (ph !== st.phys) {
      var from = st.phys; st.phys = ph; setMv(ph);
      if (ph === 'slip') ono(sim, 'slip', 1, true); else if (ph === 'backstep') ono(sim, 'retry', 0.9, true); else if (ph === 'giveup') ono(sim, 'giveup', 1, true); else if (ph === 'sprint') ono(sim, 'sprint', 0.9, true);
      else if (ph === 'roll') { st.rollA = 0; ono(sim, T.roll.crash ? 'crash' : T.roll.v ? 'roll' : 'trip', T.roll.crash ? 1 : 0.55, T.roll.crash); }
      else if (ph === 'sprawl') { ono(sim, 'sprawl', 1, true); st.dizzy = 1.6; }
      else if (ph === 'climbW' && from !== 'sprint') st.climbOno = 0.7; else if (ph === 'wallrun') ono(sim, 'wallrun', 0.8, true);
    }
    st.mvT += 0; if (ph === 'roll') st.rollA += Math.max(60, T.u) * dt / 13;
    if (ph === 'climbW' || ph === 'wallrun') st.clPh = (st.clPh || 0) + Math.max(0, T.u * (sim.upS ? sim.upS(T.X) : 0)) * dt / 12 * Math.PI;
    if (ph === 'climbW') { st.kT += dt; if (st.climbOno > 0) { st.climbOno -= dt; if (st.climbOno <= 0) ono(sim, 'climbW', 0.75); } }
    if (S && ph === 'slip') { st.dustT -= dt; if (st.dustT <= 0) { st.dustT = 0.05; S.parts.push({ X: T.X + 6, y: T.y - 3, vx: 30 + Math.random() * 40, vy: -40 - Math.random() * 40, life: 0.5, L: 0.5, col: '#8a7a68', kind: 'crumb', r: 1 + Math.random(), g: 260, rot: 0, w: 4 }); } }
    if (S && (ph === 'sprint' || ph === 'wallrun') && Math.random() < dt * 14) S.parts.push({ X: T.X - 8, y: T.y - 2, vx: -60 - Math.random() * 40, vy: -10 - Math.random() * 20, life: 0.35, L: 0.35, col: '#fff3d6', kind: 'puff', r: 1.6, g: 10, rot: 0, w: 0 });
    return true;
  }
  // 足もとが変わった時: その足もとでの型を選びなおす（前と同じ型は選ばない）
  function enter(sim, T, prev) {
    var k = st.k, S = K.Scene;
    if (k === 'upSteep') st.vUp = pick('up', st.slS < -0.9 ? ['pump', 'knee', 'scramble'] : ['pump', 'knee']);
    else if (k === 'downSteep') { st.vDown = pick('down', ['sit', 'surf', 'flail']); if ((st.vDown === 'sit' || st.vDown === 'surf') && K.audio && K.audio.ev) K.audio.ev({ type: 'tmove', a: 'slide', X: T.X, y: T.y }, sim); }
    else if (k === 'down') st.vDn = pick('dn', ['brake', 'happy']);
    void prev; void S;
  }
  // pose（scene.js）に、しぐさを書きこむ。終わりの演出・三夜の手ふりなどは、あとから上書きされる
  M.apply = function (o, sim) {
    var T = sim.T; if (!T || !T.active || sim.ending) return o;
    var s = st.slS; o.climb = T.onGround ? K.clamp(-s / 0.7, 0, 1) : 0; o.brake = T.onGround ? K.clamp(s / 0.6, 0, 1) * (st.mv === 'happy' ? 0.3 : 1) : 0;
    if (st.mv && st.mk > 0.01) { o.mv = st.mv; o.mk = st.mk; o.mvT = st.mvT; }
    var m = o.mv, mk = o.mk || 0; o.clPh = st.clPh || 0;
    if (m === 'roll' || m === 'sprawl' || m === 'getup' || m === 'climbW' || m === 'wallrun' || m === 'slip') o.rotFree = true;
    if (m === 'roll') { var th = st.rollA, r = 13; o.rot = th; o.offX = -r * Math.sin(th); o.offY = -r + r * Math.cos(th) - 2; o.noShadow = true; o.air = false; o.still = false; o.wow = true; }
    else if (m === 'sprawl') { o.rot = 1.42 * mk; o.offY = -6 * mk; o.offX = -4 * mk; o.noShadow = true; o.still = true; o.blink = true; o.wow = 0.5; o.slide = 0; }
    else if (m === 'getup') { var gk = K.smooth(Math.min(1, st.mvT / 0.3)); o.rot = 1.42 * (1 - gk); o.offY = -6 * (1 - gk); o.noShadow = gk < 0.8; o.still = true; }
    else if (m === 'climbW') { o.rot = -0.04; o.offX = -5; o.effort = true; o.sweat = st.kT > 0.6 ? 1 : 0; o.slide = 0; }
    else if (m === 'wallrun') { o.rot = -0.12; o.offX = -4; o.effort = true; o.slide = 0; }
    else if (m === 'slip') { o.rot = K.clamp(o.rot || 0, -0.5, 0.5) * 0.6; o.wow = true; o.slide = 0; }
    else if (m === 'plop') { o.slide = 1; o.wow = 0.4; }
    else if (m === 'giveup') { o.slide = 1; o.sad = true; o.headTilt = 0.35; }
    else if (m === 'backstep') { o.effort = true; }
    else if (m === 'sprint') { o.effort = true; }
    if (m === 'pump' || m === 'knee' || m === 'scramble' || m === 'push') { o.effort = true; o.sweat = st.kT > 0.7 ? 1 : 0; }
    if (m === 'surf' || m === 'flail' || m === 'stumble') o.slide = 0;
    if (m === 'banzai' || m === 'surf' || m === 'sit' && o.slide > 0.3 || m === 'happy' || m === 'bounce' || m === 'skip' || m === 'pose' || m === 'hum' || m === 'star') o.smile = true;
    if (m === 'fall' || m === 'flail' || m === 'stumble') o.wow = true;
    if (m === 'banzai' || m === 'sit' && o.slide > 0.3) o.wow = 0.6;
    if (m === 'hum') o.sing = Math.max(o.sing || 0, 0.35 + 0.35 * Math.abs(Math.sin(st.mvT * 6)));
    if (m === 'glance') o.look = Math.max(o.look || 0, K.smooth(Math.min(1, Math.min(st.mvT, st.mvDur - st.mvT) / 0.25)));
    return o;
  };
  // 擬音: 鉛筆の手書きで、ふわっと出て、少し上がって消える
  M.draw = function (ctx, sim, SX, th) {
    var dk = th && (th.dark || 0) >= 0.4, T = sim.T;
    if (st.dizzy > 0 && T && T.active) { var hx = SX(T.X) + (st.mv === 'sprawl' ? 34 : 2), hy = T.y - (st.mv === 'sprawl' ? 18 : 62), a0 = (1.6 - st.dizzy) * 7, k, ad = Math.min(1, st.dizzy / 0.4);
      for (k = 0; k < 3; k++) { var an = a0 + k * 2.094, px = hx + Math.cos(an) * 15, py = hy + Math.sin(an) * 5; ctx.save(); ctx.globalAlpha = ad * (Math.sin(an) > 0 ? 1 : 0.55); ctx.translate(px, py); ctx.rotate(an); ctx.fillStyle = '#f4c23c'; ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 1; ctx.beginPath(); for (var j = 0; j < 10; j++) { var rr = j % 2 ? 2.4 : 5.6, aa = j * 0.6283 - 1.5708; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } }
    if (!st.onos.length) return;
    st.onos.forEach(function (q) {
      var x = SX(q.X), a = q.t < 0.1 ? q.t / 0.1 : q.t > q.life - 0.3 ? (q.life - q.t) / 0.3 : 1, sc = q.t < 0.14 ? 0.7 + 0.3 * K.smooth(q.t / 0.14) : 1, y = q.y - 16 * K.smooth(q.t / q.life);
      if (x < -60 || x > C.W + 60) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      if (q.big) { var pop = q.t < 0.12 ? 1.5 - 0.5 * K.smooth(q.t / 0.12) : 1; ctx.scale(pop, pop); }
      K.sceneText(ctx, q.s, 0, 0, q.big ? (K.lang === 'en' ? 24 : 27) : 19, { col: q.big ? '#c8341f' : dk ? '#f3ead2' : '#3b4661', rot: q.rot, alpha: Math.max(0, a), halo: q.big ? 5 : 4, haloCol: dk ? 'rgba(20,24,44,0.75)' : 'rgba(248,241,224,0.92)' });
      ctx.restore();
    });
  };
  M.state = function () { return st; };
  // ほかの係（showtime.js）から: 擬音を一つ、すぐに書く／しぐさを一つ
  M.say = function (sim, s) { if (!sim || !sim.T) return; st.onos.length = 0; st.cd = 1.2; st.onos.push({ X: sim.T.X - 6, y: sim.T.y - 90, s: s, t: 0, life: 1.1, rot: -0.06 }); };
  M.cue = function (name, dur) { setMv(name, dur); };
})(typeof window !== 'undefined' ? window : globalThis);

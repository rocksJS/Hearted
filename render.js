'use strict';
/* =====================================================================
   render.js — вся отрисовка: комната, автомат, руки, HUD, оверлеи, босс,
   капча, концовки. Запуск игрового цикла.
   ===================================================================== */

/* ------------------------------ палитры -------------------------------- */
const PAL = {
  normal: {
    base: '#e98cb2', top: '#f7b9d1', hi: '#f3a9c6', side: '#c86a95', rivet: '#8f4568', outline: '#2a0d1c',
    plate: '#2a0d1c', inner: '#1a0710', mtext: '#ffe066', mtextDim: '#b38a3a', bulbOff: '#8a5a2a',
    reelBg: '#fbe9f0', reelRow: '#f1cfdc', reelEdge: '#e2b6c8', reelShadow: 'rgba(70,15,40,0.28)', pool: 'rgba(233,140,178,0.14)'
  },
  angel: {
    base: '#f0d089', top: '#fff0c0', hi: '#f8e0a6', side: '#cfa650', rivet: '#9a7430', outline: '#3a2a0c',
    plate: '#2e2208', inner: '#221806', mtext: '#fff6d0', mtextDim: '#c9a850', bulbOff: '#a07a30',
    reelBg: '#fff8e4', reelRow: '#f6e8c4', reelEdge: '#e2d0a0', reelShadow: 'rgba(70,50,10,0.25)', pool: 'rgba(255,220,140,0.16)'
  },
  demon: {
    base: '#8f2230', top: '#c24150', hi: '#b23241', side: '#5f1220', rivet: '#420a14', outline: '#1c0509',
    plate: '#1c0509', inner: '#120306', mtext: '#ff8080', mtextDim: '#a03030', bulbOff: '#5a1a20',
    reelBg: '#f0d6d6', reelRow: '#e0b8b8', reelEdge: '#c08a8a', reelShadow: 'rgba(60,5,15,0.3)', pool: 'rgba(190,40,60,0.16)'
  }
};
function activePalette() {
  let sp = G.special;
  const a = G.anim;
  if (a && a.type === 'spin' && a.plan) { if (a.plan.special) sp = a.plan.special; else if (a.plan.jackpotSpin) sp = 'angel'; }
  if (a && a.type === 'jackpot') sp = 'angel';
  if (sp === 'angel') return PAL.angel;
  if (sp === 'demon') return PAL.demon;
  return PAL.normal;
}
function handGlowKind() {
  if (waferArmed()) return 'holy';
  const a = G.anim;
  if (a && a.type === 'spin' && a.plan && a.plan.special === 'demon') return 'demon';
  if (G.special === 'demon') return 'demon';
  if (G.special === 'angel') return 'holy';
  return null;
}

/* ------------------------------- комната ------------------------------- */
function drawPanel(x, y, w, h, fl) {
  r(x - 7, y - 4, w + 14, h + 8, `rgba(255,242,175,${0.06 * fl})`);
  r(x - 2, y - 2, w + 4, h + 4, '#6f5d2c');
  const cr = Math.round(205 + 50 * fl), cg = Math.round(190 + 55 * fl), cb = Math.round(120 + 80 * fl);
  r(x, y, w, h, `rgb(${cr},${cg},${cb})`);
  r(x + 3, y + 3, w - 6, 2, `rgba(255,255,240,${0.55 * fl})`);
  r(x + 3, y + h - 6, w - 6, 2, `rgba(150,120,55,${0.5})`);
  r(x + w / 2 - 1, y, 2, h, 'rgba(120,95,40,0.45)');
}

function drawDoor() {
  const open = G.doorOpen;
  r(10, 104, 52, 5, '#3a2a12'); r(10, 109, 4, 107, '#3a2a12'); r(58, 109, 4, 107, '#3a2a12');
  r(15, 86, 42, 15, '#141a12'); r(15, 86, 42, 1, '#3a2a12'); r(15, 100, 42, 1, '#3a2a12');
  const lit = open > 0.05;
  text('ВЫХОД', 36, 90, lit ? '#a8ffb8' : '#4f9a60', 1, 'center');
  if (open < 0.02) {
    r(14, 109, 44, 107, '#5a411f');
    r(19, 116, 34, 40, '#4b3516'); r(19, 116, 34, 1, '#6b4d22'); r(19, 155, 34, 1, '#3a2a10');
    r(19, 162, 34, 46, '#4b3516'); r(19, 162, 34, 1, '#6b4d22'); r(19, 207, 34, 1, '#3a2a10');
    r(51, 160, 4, 9, '#d9b24a'); r(51, 160, 4, 1, '#f5dc86');
    r(14, 109, 1, 107, '#6b4d22'); r(57, 109, 1, 107, '#2e2110');
  } else {
    const lw = Math.round(44 * open);
    r(14, 109, lw, 107, '#fff3cf');
    r(14, 109, Math.round(lw * 0.55), 107, '#fffdf0');
    if (lw < 44) {
      r(14 + lw, 109, 44 - lw, 107, '#5a411f');
      r(14 + lw, 109, 1, 107, '#2e2110'); r(14 + lw, 109, 44 - lw, 1, '#6b4d22');
      r(14 + lw + 4, 160, 4, 9, '#d9b24a');
    }
    r(14, 216, lw, 10, `rgba(255,240,200,${0.25 * open})`);
    r(14, 216, Math.round(lw * 0.6), 10, `rgba(255,250,230,${0.2 * open})`);
  }
}

function drawBreaker() {
  const hov = G.hover === 'breaker' && canPlay();
  prect(69, 111, 40, 46, 3, hov ? '#ffe066' : '#23272c');
  r(72, 114, 34, 40, '#7b838c'); r(72, 114, 34, 2, '#a6afb8'); r(72, 150, 34, 4, '#5b626a');
  r(72, 114, 1, 40, '#939ba4'); r(105, 114, 1, 40, '#666d75');
  for (let k = 0; k < 9; k++) { const half = Math.floor((k + 1) / 2); r(83 - half, 126 + k, half * 2 + 1, 1, '#f2c93a'); }
  r(83, 129, 1, 3, '#2a1f0a'); r(83, 133, 1, 1, '#2a1f0a');
  r(96, 121, 4, 18, '#3c4249');
  r(95, 121, 6, 3, '#23272c'); r(95, 136, 6, 3, '#23272c');
  const ly = G.breakerDone ? 132 : (G.breakerUnlocked ? 117 : 127);
  const lvCol = G.breakerDone ? '#3a3f45' : (G.breakerUnlocked ? '#e0483a' : '#70787f');
  r(93, ly, 10, 9, '#23272c'); r(94, ly + 1, 8, 7, lvCol);
  if (G.breakerUnlocked && !G.breakerDone) r(95, ly + 1, 4, 2, '#ff8a70');
  r(74, 156, 30, 10, '#241708');
  text('ЩИТОК', 89, 158, hov ? '#ffe066' : '#c9a25a', 1, 'center');
}

function drawRoom() {
  const t = G.t;
  r(0, 0, W, 26, '#a48c48');
  for (let x = 0; x < W; x += 48) r(x, 0, 1, 26, '#877236');
  r(0, 13, W, 1, '#877236');
  const live = G.power > 0.5;
  const fl = live ? (0.78 + 0.22 * Math.sin(t * 29) * Math.sin(t * 3.1)) : 0.15;
  drawPanel(132, 4, 84, 17, fl);
  drawPanel(292, 4, 84, 17, live ? fl * (0.9 + 0.1 * Math.sin(t * 17)) : 0.12);
  r(0, 24, W, 2, '#5f4f22');

  r(0, 26, W, 184, '#c2a046');
  for (let x = 0; x < W; x += 12) {
    if (Math.floor(x / 12) % 2 === 0) r(x, 26, 12, 184, '#ba9840');
    r(x, 26, 1, 184, '#a98a3a');
  }
  for (let x = 6; x < W; x += 24) for (let y = 38; y < 204; y += 24) {
    r(x, y, 2, 2, '#b08f3c'); r(x + 12, y + 12, 2, 2, '#b08f3c');
  }
  for (const p of DECOR.wallPix) r(p[0], p[1], 1, 1, p[2]);
  for (const p of DECOR.stainPix) if (p[1] < 209) r(p[0], p[1], 1, 1, p[2]);
  r(0, 26, W, 4, 'rgba(50,32,8,0.28)');
  r(0, 200, W, 10, 'rgba(50,32,8,0.18)');

  r(0, 210, W, 6, '#8a6f2e'); r(0, 210, W, 1, '#b0913f'); r(0, 215, W, 1, '#4a3a16');

  r(0, 216, W, 54, '#8a6a30');
  r(0, 216, W, 6, 'rgba(40,26,10,0.30)');
  for (const p of DECOR.carpetPix) r(p[0], p[1], p[2], p[3], p[4]);

  drawDoor();
  drawBreaker();
}

/* -------------------------------- автомат ------------------------------- */
function drawPool() {
  const lost = G.totalLost;
  if (lost <= 0) return;
  const w = Math.min(176, 30 + lost * 1.5), h = Math.min(13, 4 + lost * 0.07);
  const cx = 232, cy = 248;
  for (let dy = -h; dy <= h; dy++) {
    const half = Math.round(w / 2 * Math.sqrt(Math.max(0, 1 - (dy * dy) / (h * h))));
    if (half > 0) r(cx - half, cy + dy, half * 2, 1, '#5e0a14');
  }
  for (let dy = -h + 3; dy <= 0; dy++) {
    const hh = h - 3; if (hh <= 0) break;
    const half = Math.round((w / 2 - 5) * Math.sqrt(Math.max(0, 1 - (dy * dy) / (hh * hh))));
    if (half > 0) r(cx - half, cy + dy - 1, half * 2, 1, '#8f1222');
  }
}

function drawReels(pal) {
  const cols = [142, 204, 266];
  const cy = 122, rowH = 30;
  for (let i = 0; i < 3; i++) {
    const x0 = cols[i], w = 56, rl = G.reels[i], cur = rl.cur;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 77, w, 90); ctx.clip();
    r(x0, 77, w, 90, pal.reelBg);
    r(x0, 77, w, 30, pal.reelRow);
    r(x0, 137, w, 30, pal.reelRow);
    r(x0, 77, 2, 90, pal.reelEdge); r(x0 + w - 2, 77, 2, 90, pal.reelEdge);
    const j0 = Math.floor(cur) - 2, j1 = Math.floor(cur) + 2;
    for (let j = j0; j <= j1; j++) {
      const idx = ((j % 64) + 64) % 64;
      const sy = Math.round(cy + (j - cur) * rowH);
      ctx.drawImage(SPR[rl.strip[idx]], Math.round(x0 + w / 2) - 9, sy - 11);
    }
    r(x0, 77, w, 3, pal.reelShadow);
    r(x0, 164, w, 3, pal.reelShadow);
    ctx.restore();
  }
  r(134, 120, 4, 4, '#c8102e'); r(322, 120, 4, 4, '#c8102e');
  r(198, 121, 6, 2, '#c8102e'); r(260, 121, 6, 2, '#c8102e');
  if (G.payFlash > 0) {
    const al = clamp(G.payFlash, 0, 1);
    r(142, 120, 180, 4, `rgba(255,215,90,${0.55 * al})`);
    r(142, 121, 180, 2, `rgba(255,255,230,${0.8 * al})`);
  }
}

function drawTube() {
  r(322, 206, 30, 6, '#22060e'); r(348, 165, 6, 45, '#22060e'); r(350, 162, 10, 6, '#22060e');
  r(323, 208, 28, 2, '#7d0e1e'); r(350, 166, 2, 42, '#7d0e1e'); r(351, 164, 8, 2, '#7d0e1e');
  if (G.pumpT > 0 && G.power > 0.3) {
    const pts = [[323, 209], [350, 209], [350, 164], [358, 164]];
    let total = 0; const lens = [];
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); total += l; }
    const posAt = d => {
      d = ((d % total) + total) % total;
      for (let i = 0; i < lens.length; i++) {
        if (d <= lens[i]) { const u = d / lens[i]; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; }
        d -= lens[i];
      }
      return pts[pts.length - 1];
    };
    for (let k = 0; k < 5; k++) {
      const p = posAt(k * 17 - G.t * 150);
      r(p[0] - 1, p[1] - 1, 3, 3, k % 2 ? '#ff4a5c' : '#ffb0b8');
    }
  }
}

function drawTrapBack() {
  const hov = G.hover === 'play' && canPlay();
  const bx = 256, by = 199, bw = 56, bh = 20;
  const plan = hov ? planSpin() : null;
  const hot = hov && (plan.jackpotSpin || plan.special === 'angel');
  const red = hov && plan.special === 'demon';
  prect(bx - 2, by - 2, bw + 4, bh + 4, 4, '#2a050b');
  prect(bx, by, bw, bh, 3, hot ? '#ffe066' : (red ? '#a01828' : (hov ? '#ff3f4e' : '#d6202f')));
  r(bx + 3, by + 1, bw - 6, 2, hot ? '#fff6c0' : (red ? '#ff6a6a' : (hov ? '#ffa0a6' : '#ff7070')));
  r(bx + 3, by + bh - 3, bw - 6, 2, hot ? '#b38a20' : '#8f0f1c');
  text('ИГРАТЬ', 284, 205, hot ? '#2a1a05' : '#fff4f2', 1, 'center');
  if (hov) { r(bx - 2, by - 2, bw + 4, 1, '#ffe066'); r(bx - 2, by + bh + 1, bw + 4, 1, '#ffe066'); }
}

function trapClosed() {
  const a = G.anim;
  if (!a || a.type !== 'spin' || a.plan.cost <= 0) return 0;
  const t = a.t;
  if (t < 0.5) return 0;
  if (t < 0.57) return (t - 0.5) / 0.07;
  if (t < 0.84) return 1;
  if (t < 0.98) return 1 - (t - 0.84) / 0.14;
  return 0;
}

function drawJaws() {
  const closed = trapClosed();
  const jd = Math.round(closed * 12);
  for (const p of DECOR.trapSplats) if (G.snaps >= p[3]) r(p[0], p[1], p[4], p[4], p[2]);
  r(242, 190, 7, 40, '#22252a'); r(244, 192, 3, 36, '#8b939c'); r(244, 195, 3, 3, '#d0d6dc'); r(244, 221, 3, 3, '#4a5058');
  r(317, 190, 7, 40, '#22252a'); r(319, 192, 3, 36, '#8b939c'); r(319, 195, 3, 3, '#d0d6dc'); r(319, 221, 3, 3, '#4a5058');
  const topY = 187 + jd, botY = 223 - jd;
  r(250, topY - 1, 70, 9, '#22252a'); r(251, topY, 68, 7, '#9aa2ab');
  r(251, topY, 68, 1, '#d5dbe1'); r(251, topY + 6, 68, 1, '#5b626b');
  for (let i = 0; i < 6; i++) {
    const tx = 253 + i * 11;
    for (let k = 0; k < 6; k++) {
      const wk = 6 - k, ox = Math.round((6 - wk) / 2);
      r(tx + ox - 1, topY + 7 + k, wk + 2, 1, '#22252a');
      r(tx + ox, topY + 7 + k, wk, 1, '#b9c1c9');
    }
    if (G.snaps > 0 && (i === 1 || i === 4)) r(tx + 2, topY + 12, 2, 2, '#c8102e');
  }
  r(250, botY - 1, 70, 9, '#22252a'); r(251, botY, 68, 7, '#9aa2ab');
  r(251, botY, 68, 1, '#d5dbe1'); r(251, botY + 6, 68, 1, '#5b626b');
  for (let i = 0; i < 6; i++) {
    const tx = 253 + i * 11;
    for (let k = 0; k < 6; k++) {
      const wk = 6 - k, ox = Math.round((6 - wk) / 2), yy = botY - 1 - k;
      r(tx + ox - 1, yy, wk + 2, 1, '#22252a');
      r(tx + ox, yy, wk, 1, '#aab2bb');
    }
    if (G.snaps > 0 && (i === 0 || i === 3 || i === 5)) r(tx + 2, botY - 6, 2, 2, '#c8102e');
  }
}

function drawMachine(t) {
  const pal = activePalette();
  const powered = G.power;
  drawPool();
  prect(112, 238, 242, 12, 6, 'rgba(8,4,6,0.5)');
  prect(140, 244, 184, 9, 4, pal.pool);

  // корпус
  prect(114, 42, 236, 206, 16, pal.outline);
  prect(118, 46, 228, 198, 12, pal.base);
  r(125, 52, 3, 180, pal.hi);
  r(340, 56, 3, 176, pal.side);
  r(128, 238, 208, 4, pal.side);
  r(130, 49, 180, 2, pal.top);
  [[126, 56], [337, 56], [126, 236], [337, 236]].forEach(([x, y]) => { r(x, y, 3, 3, pal.rivet); r(x, y, 1, 1, pal.hi); });

  // вывеска + банк семёрок
  r(144, 52, 176, 19, pal.outline); r(146, 54, 172, 15, pal.inner);
  const bulbsOn = powered > 0.5;
  for (let i = 0; i < 3; i++) {
    const litL = bulbsOn && ((Math.floor(t * 6) + i) % 2 === 0);
    const litR = bulbsOn && ((Math.floor(t * 6) + i + 1) % 2 === 0);
    r(151 + i * 6, 59, 4, 4, litL ? '#fff2a8' : (bulbsOn ? pal.bulbOff : '#3a2530'));
    r(297 + i * 6, 59, 4, 4, litR ? '#fff2a8' : (bulbsOn ? pal.bulbOff : '#3a2530'));
  }
  let mcol = '#5a3a48';
  if (powered > 0.5) {
    const armed = !!G.special || !!(G.anim && G.anim.type === 'spin' && G.anim.plan && (G.anim.plan.special || G.anim.plan.jackpotSpin)) || (G.anim && G.anim.type === 'jackpot');
    mcol = armed ? pal.mtext : ((Math.sin(t * 6) > -0.85 ? '#ffe066' : '#b38a3a'));
  }
  text('ДЖЕКПОТ', 182, 58, mcol, 1, 'left');
  // 9 пипсов банка
  for (let i = 0; i < P.BANK_TARGET; i++) {
    const on = i < G.bank;
    const full = bankFull();
    const px = 229 + i * 6;
    r(px, 57, 5, 7, '#3a1f30');
    if (on) {
      const blink = full && (Math.floor(t * 8) % 2 === 0);
      r(px, 58, 5, 5, blink ? '#ffffff' : (powered > 0.5 ? '#ffd95a' : '#6a5a3a'));
      r(px + 1, 58, 2, 1, '#fff6c0');
    }
  }

  // рамка барабанов
  prect(130, 68, 204, 106, 6, pal.outline);
  r(134, 72, 196, 98, '#1d0812');
  drawReels(pal);
  r(142, 77, 180, 2, 'rgba(255,255,255,0.32)');
  r(142, 79, 2, 86, 'rgba(255,255,255,0.14)');

  // таблица выплат
  r(124, 177, 114, 64, '#2a0d1c'); r(126, 179, 110, 60, '#1d0812');
  r(126, 179, 110, 1, '#3f1a2c');
  text('777 — ВЫХОД', 131, 183, '#ffe066', 1, 'left');
  text('666 — +30', 131, 191, '#ffd9e6', 1, 'left');
  text('ДВЕ 7 — +20', 131, 199, '#ffd9e6', 1, 'left');
  text('ДВЕ 6 — +6', 131, 207, '#ffd9e6', 1, 'left');
  text('2 КАПЛИ — +14', 131, 215, '#ff9a8a', 1, 'left');
  text('3 КАПЛИ — +30', 131, 223, '#ff9a8a', 1, 'left');
  text('ГЛАЗ — МИМО', 131, 231, '#ff8fa6', 1, 'left');

  drawTube();
  drawTrapBack();

  if (powered < 0.999) {
    const a = (1 - clamp(powered, 0, 1)) * 0.72;
    prect(118, 46, 228, 198, 12, `rgba(8,4,10,${a})`);
    prect(144, 52, 176, 19, 2, `rgba(8,4,10,${a})`);
    r(134, 72, 196, 98, `rgba(8,4,10,${a})`);
  }
}

/* ------------------------------- обменник ------------------------------- */
function drawExchanger() {
  const powered = G.power;
  const canBuy = G.bandages > 0 && G.chips >= P.BANDAGE_PRICE;
  const hovBuy = G.hover === 'buy' && canPlay();
  prect(352, 236, 108, 10, 5, 'rgba(8,4,6,0.45)');

  prect(364, 72, 84, 22, 4, '#2a251f'); prect(366, 74, 80, 18, 3, '#efe9d6');
  r(370, 79, 72, 1, '#cfc7b2'); r(370, 88, 72, 1, '#cfc7b2');

  prect(354, 86, 104, 158, 4, '#2a251f');
  r(358, 90, 96, 150, '#ded8c4');
  r(358, 90, 96, 2, '#f2ecd9'); r(358, 236, 96, 4, '#bfb7a1');
  r(450, 92, 4, 144, '#c6bfaa'); r(358, 92, 2, 144, '#ece6d3');
  [[363, 95], [447, 95], [363, 233], [447, 233]].forEach(([bx, by]) => r(bx, by, 2, 2, '#7a7362'));

  r(369, 93, 74, 14, '#2a251f'); r(371, 95, 70, 10, '#f4efdf');
  text('ОБМЕННИК', 406, 97, '#2a251f', 1, 'center');

  // манометр
  pcircle(406, 131, 17, '#2a251f'); pcircle(406, 131, 15, '#f6f1e0');
  ctx.save(); ctx.strokeStyle = '#c8102e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(406, 131, 12.5, -35 * Math.PI / 180, 20 * Math.PI / 180); ctx.stroke(); ctx.restore();
  for (const ang of [-110, -55, 0, 55, 110]) {
    const a = ang * Math.PI / 180;
    r(406 + Math.sin(a) * 10.5 - 1, 131 - Math.cos(a) * 10.5 - 1, 2, 2, '#2a251f');
  }
  const bv = clamp(G.dispBlood * powered, 0, 100);
  const na = (-110 + 2.2 * bv) * Math.PI / 180;
  ctx.save(); ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(406, 131); ctx.lineTo(406 + Math.sin(na) * 12, 131 - Math.cos(na) * 12); ctx.stroke(); ctx.restore();
  pcircle(406, 131, 3, '#2a251f'); r(405, 130, 1, 1, '#8f8a7a');

  if (powered > 0.45) text('КРОВЬ ' + Math.round(G.dispBlood), 406, 152, '#2a251f', 1, 'center');
  else text('НЕТ СВЯЗИ', 406, 152, '#a01828', 1, 'center');
  r(360, 162, 92, 10, '#2a251f');
  const segsOn = powered > 0.45 ? Math.ceil(G.dispBlood / 10 - 0.001) : 0;
  for (let i = 0; i < 10; i++) {
    const on = i < segsOn;
    r(362 + i * 9, 164, 7, 6, on ? (G.dispBlood <= 20 ? '#ff3b4a' : '#d6152e') : '#cbc2ac');
    if (on) r(363 + i * 9, 165, 5, 1, '#ff8a94');
  }

  pcircle(375, 181, 5, '#2a251f'); pcircle(375, 181, 4, '#f2c93a'); r(374, 180, 2, 2, '#fff0a0');
  text('ЖЕТОНЫ ' + G.chips, 384, 178, '#2a251f', 1, 'left');

  r(360, 189, 92, 1, '#2a251f'); r(360, 190, 92, 1, '#f2ecd9');

  const off = !canBuy || powered < 0.45;
  const bcol = off ? '#a39e90' : (hovBuy ? '#e6514a' : '#c23a3a');
  prect(362, 193, 88, 27, 4, '#2a251f');
  prect(364, 195, 84, 23, 3, bcol);
  if (!off) { r(367, 196, 78, 2, hovBuy ? '#ff9a90' : '#e06a60'); r(367, 213, 78, 2, '#7d1f20'); }
  text('БИНТ ' + P.BANDAGE_PRICE, 406, 203, off ? '#5f5a50' : '#fff4ee', 1, 'center');

  if (G.bandages > 0) text('В НАЛИЧИИ: ' + G.bandages, 406, 223, (powered > 0.45 ? '#3a2a1f' : '#6b665c'), 1, 'center');
  else text('ПУСТО', 406, 223, '#8a2020', 1, 'center');

  r(370, 232, 72, 9, '#2a251f'); r(372, 234, 68, 5, '#14100c');
  if (G.bandages > 0) { r(395, 235, 22, 4, '#efe7d6'); r(395, 237, 22, 1, '#b9ad94'); }

  for (const p of DECOR.exchSplats) r(p[0], p[1], 1, 1, p[2]);

  if (powered < 0.999) {
    const a = (1 - clamp(powered, 0, 1)) * 0.72;
    prect(366, 74, 80, 18, 3, `rgba(8,5,10,${a})`);
    r(358, 90, 96, 150, `rgba(8,5,10,${a})`);
  }
}

/* --------------------------------- руки --------------------------------- */
const HND = { skin: '#d9a273', skinD: '#b47c52', out: '#2e1a12', slv: '#3d4b3f', slvD: '#2a342c', cop: '#c9783a', copD: '#8a4a22', copL: '#e8a25c' };

function drawHandArt(o) {
  const cu = o.copper || 0;
  const palmCop = cu >= 2, fingCop = cu >= 1, slvCop = cu >= 3;
  const pSkin = palmCop ? HND.cop : HND.skin, pSkinD = palmCop ? HND.copD : HND.skinD;
  const fSkin = fingCop ? HND.cop : HND.skin, fSkinD = fingCop ? HND.copD : HND.skinD;
  const slv = slvCop ? '#a8642e' : HND.slv, slvD = slvCop ? '#7a4520' : HND.slvD;
  const slvL = slvCop ? '#e8a25c' : '#4d5c4c';
  // рукав
  r(2, 41, 42, 8, HND.out); r(4, 42, 38, 7, slv); r(4, 45, 38, 2, slvD); r(9, 42, 2, 7, slvD); r(33, 42, 2, 7, slvD);
  if (slvCop) { r(13, 42, 18, 2, slvL); r(6, 42, 2, 7, slvL); }
  // ладонь
  prect(5, 21, 34, 22, 4, HND.out); prect(6, 22, 32, 20, 3, pSkin);
  r(9, 39, 26, 2, pSkinD);
  if (palmCop) { r(8, 24, 4, 1, HND.copL); r(10, 30, 2, 1, HND.copL); r(30, 27, 3, 1, HND.copD); r(14, 36, 3, 1, HND.copD); }
  // пальцы
  const fingers = [{ x: 9, tip: 10, lean: -2 }, { x: 16, tip: 6, lean: -1 }, { x: 23, tip: 8, lean: 0 }, { x: 30, tip: 12, lean: 2 }];
  for (const f of fingers) {
    const h = 28 - f.tip;
    for (let k = 0; k < h; k++) {
      const off = Math.round(f.lean * (1 - k / (h - 1)));
      const x = f.x + off, y = f.tip + k;
      r(x - 1, y, 8, 1, HND.out); r(x, y, 6, 1, fSkin);
      if (fingCop && (k === 1 || k === 2)) r(x + 1, y, 2, 1, HND.copL);
      if (k === 0) { r(x - 1, y - 1, 8, 1, HND.out); r(x, y - 1, 6, 1, fSkin); r(x + 1, y - 2, 4, 1, HND.out); r(x + 2, y - 2, 2, 1, fSkin); }
      if (k === 0 && fingCop) r(x + 2, y - 1, 2, 1, HND.copL);
    }
    r(f.x + 1, 25, 4, 1, fSkinD);
  }
  // большой палец слева
  for (let k = 0; k < 15; k++) {
    const yy = 23 + k, cx = 1 + Math.round(k * 0.5);
    r(cx - 1, yy, 9, 1, HND.out); r(cx, yy, 7, 1, fSkin);
    if (fingCop && (k === 1 || k === 2)) r(cx + 1, yy, 2, 1, HND.copL);
    if (k === 0) { r(cx, yy - 1, 7, 1, HND.out); r(cx + 1, yy - 1, 5, 1, fSkin); }
  }
  r(4, 28, 4, 1, fSkinD);

  if (o.bandage) {
    prect(5, 26, 34, 16, 2, '#3a2a1f'); prect(6, 27, 32, 14, 2, '#ece4d2');
    for (let yy = 30; yy < 41; yy += 4) r(6, yy, 32, 1, '#c9bea4');
    prect(7, 15, 23, 10, 2, '#3a2a1f'); prect(8, 16, 21, 8, 2, '#ece4d2');
    r(8, 19, 21, 1, '#c9bea4'); r(8, 22, 21, 1, '#cfc4aa');
  }
  if (o.bloody) {
    if (o.bandage) {
      r(12, 31, 6, 4, '#c8102e'); r(15, 32, 4, 3, '#8f0d1f'); r(26, 35, 5, 3, '#c8102e');
      r(21, 18, 4, 3, '#c8102e'); r(9, 25, 3, 2, '#8f0d1f'); r(31, 28, 3, 3, '#c8102e');
    } else {
      r(12, 30, 7, 4, '#c8102e'); r(15, 32, 5, 3, '#8f0d1f'); r(24, 34, 5, 3, '#8f0d1f');
      r(18, 13, 2, 5, '#c8102e'); r(26, 20, 2, 3, '#c8102e'); r(32, 26, 3, 3, '#c8102e');
      r(11, 36, 3, 2, '#c8102e');
    }
  }
  // стигматы, если икона потрачена в этом этаже (визуальный след)
  if (o.stigma) {
    r(15, 33, 3, 3, '#ff2a3a'); r(16, 32, 1, 5, '#ff2a3a'); r(24, 28, 3, 3, '#ff2a3a'); r(25, 27, 1, 5, '#ff2a3a');
  }
}

function drawHands(t) {
  const R = G.hand; const copper = it('knuckles');
  const glow = handGlowKind();
  const stigma = it('icon') > 0 && G.iconCharges < it('icon');
  const applyGlow = () => {
    if (glow === 'holy') { ctx.shadowColor = `rgba(255,222,130,${0.7 + 0.3 * Math.sin(t * 5)})`; ctx.shadowBlur = waferArmed() ? 17 : 12; }
    else if (glow === 'demon') { ctx.shadowColor = `rgba(255,50,70,${0.65 + 0.3 * Math.sin(t * 6)})`; ctx.shadowBlur = 13; }
  };
  ctx.save(); applyGlow();
  ctx.translate(Math.round(42 + 44 + R.lx), Math.round(226 + R.ly)); ctx.scale(-1, 1);
  drawHandArt({ bandage: G.bandaged, bloody: G.bloodyHand, copper, stigma });
  ctx.restore();
  ctx.save(); applyGlow();
  ctx.translate(Math.round(394 + R.rx), Math.round(226 + R.ry));
  drawHandArt({ bandage: G.bandaged, bloody: G.bloodyHand, copper, stigma });
  ctx.restore();
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
}

function drawParticles() {
  for (const p of G.particles) {
    const a = clamp(p.life / p.maxLife * 1.6, 0, 1);
    ctx.fillStyle = `rgba(${p.col[0]},${p.col[1]},${p.col[2]},${a})`;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
  }
}

/* ----------------------------- эффекты/оверлеи -------------------------- */
function drawBloodOverlay() {
  if (G.phase === 'ENDING' || G.phase === 'TITLE') return;
  if (G.blood < 45 && G.phase !== 'INTRO') {
    const k = clamp((45 - G.blood) / 45, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(G.t * 4.2);
    const a = k * (0.32 + 0.3 * pulse);
    const g = ctx.createRadialGradient(240, 135, 55, 240, 135, 300);
    g.addColorStop(0, 'rgba(40,0,8,0)');
    g.addColorStop(0.6, `rgba(60,0,10,${a * 0.55})`);
    g.addColorStop(1, `rgba(30,0,6,${Math.min(0.92, a + 0.35 * k)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    r(0, 0, W, H, `rgba(20,0,8,${0.14 * k})`);
  }
  if (G.eyesFlash > 0) r(0, 0, W, H, `rgba(200,16,46,${0.32 * clamp(G.eyesFlash, 0, 1)})`);
}

function drawGlitch() {
  if (G.glitchT > 0) {
    for (let i = 0; i < 6; i++) {
      const yy = Math.floor(Math.random() * (H - 12)), hh = 2 + Math.floor(Math.random() * 8);
      const dx = Math.floor((Math.random() - 0.5) * 20);
      try { ctx.drawImage(cv, 0, yy, W, hh, dx, yy, W, hh); } catch (e) { /* ignore */ }
    }
    r(0, 0, W, H, `rgba(255,60,120,${0.08 * clamp(G.glitchT, 0, 1)})`);
  }
}

function drawFlash() {
  if (G.flash > 0) r(0, 0, W, H, `rgba(${G.flashRGB},${clamp(G.flash, 0, 1) * 0.55})`);
}

function drawPost() {
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  for (let y = 1; y < H; y += 2) ctx.fillRect(0, y, W, 1);
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
    ctx.fillRect(Math.floor(Math.random() * W), Math.floor(Math.random() * H), 1, 1);
  }
  const g = ctx.createRadialGradient(240, 135, 130, 240, 135, 330);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

/* --------------------------------- HUD ---------------------------------- */
function drawMuteIcon() {
  const hm = G.hover === 'mute';
  r(452, 4, 22, 15, hm ? 'rgba(70,40,50,0.85)' : 'rgba(12,6,10,0.62)');
  r(455, 9, 3, 5, '#e8dcc0'); r(458, 8, 2, 7, '#e8dcc0'); r(460, 7, 2, 9, '#e8dcc0');
  if (G.muted) {
    for (let i = 0; i < 5; i++) { r(462 + i, 8 + i, 2, 2, '#ff5a6a'); r(466 - i, 8 + i, 2, 2, '#ff5a6a'); }
  } else {
    r(463, 10, 1, 3, '#e8dcc0'); r(464, 8, 1, 7, '#e8dcc0');
    r(466, 7, 1, 2, '#e8dcc0'); r(467, 9, 1, 5, '#e8dcc0'); r(466, 14, 1, 2, '#e8dcc0');
  }
}

function drawHUD(t) {
  // кровь
  r(4, 4, 128, 15, 'rgba(12,6,10,0.62)');
  r(8, 8, 92, 7, '#2a0a14');
  const bw = Math.round(90 * clamp(G.dispBlood / 100, 0, 1));
  if (bw > 0) { r(9, 9, bw, 5, G.dispBlood <= 20 ? '#ff3b4a' : '#d6152e'); r(9, 9, bw, 1, '#ff8a94'); }
  text(String(Math.round(G.blood)), 104, 8, G.blood <= 20 ? '#ff6a76' : '#ffd9e6', 1, 'left');

  // центр: душа/этаж или полоска хозяина
  const boss = G.boss && (G.boss.stage === 'fight' || G.boss.stage === 'win');
  if (boss) {
    r(134, 4, 196, 15, 'rgba(26,6,10,0.82)');
    text('ХОЗЯИН', 140, 8, '#ff9a9a', 1, 'left');
    r(188, 8, 136, 7, '#2a0a14');
    const w = Math.round(134 * clamp(G.boss.hp / G.boss.maxHp, 0, 1));
    if (w > 0) { r(189, 9, w, 5, '#d6152e'); r(189, 9, w, 1, '#ff8a94'); }
  } else {
    r(134, 4, 152, 15, 'rgba(12,6,10,0.66)');
    text('ЭТАЖ ' + G.floor, 140, 8, '#ffd9b0', 1, 'left');
    const armed = G.special;
    const fa = faith();
    drawAngelIcon(181, 6, (armed === 'angel' && Math.sin(t * 9) > -0.3) || (!armed && fa > 0));
    const filled = armed ? P.SOUL_TARGET : G.meter;
    for (let i = 0; i < P.SOUL_TARGET; i++) {
      const px = 196 + i * 11, on = i < filled;
      r(px, 8, 7, 7, '#34202a');
      if (on) {
        let c = '#f2c93a';
        if (armed === 'angel') c = (Math.floor(t * 7) % 2 === 0) ? '#fff2a0' : '#ffd95a';
        else if (armed === 'demon') c = (Math.floor(t * 7) % 2 === 0) ? '#ff4d5a' : '#c82032';
        else if (fa < 0) c = '#d86a70';
        r(px, 8, 7, 7, c); r(px + 1, 8, 3, 1, '#fff6d0');
      }
    }
    drawDemonIcon(264, 6, (armed === 'demon' && Math.sin(t * 9) > -0.3) || (!armed && fa < 0));
  }

  // жетоны
  r(344, 4, 104, 15, 'rgba(12,6,10,0.62)');
  pcircle(355, 11, 4, '#2a251f'); pcircle(355, 11, 3, '#f2c93a'); r(354, 10, 2, 2, '#fff0a0');
  text('ЖЕТОНЫ ' + G.chips, 362, 8, '#ffe9a8', 1, 'left');

  drawMuteIcon();
}

function drawItemColumn(t) {
  const n = Math.min(8, G.itemOrder.length);
  for (let i = 0; i < n; i++) {
    const id = G.itemOrder[i], info = ITEMS[id];
    const y = 30 + i * 23;
    const hov = G.hover === 'item:' + i;
    prect(457, y, 22, 22, 3, hov ? 'rgba(64,38,30,0.92)' : 'rgba(12,6,10,0.68)');
    r(457, y + 4, 1, 14, info.kind === 'angel' ? '#ffe066' : (info.kind === 'demon' ? '#ff4d5a' : '#8a7a5a'));
    if (hov) { r(457, y, 22, 1, '#ffe066'); r(457, y + 21, 22, 1, '#ffe066'); }
    ctx.drawImage(ITEM_ICONS[id], 460, y + 3);
    const cnt = it(id);
    if (cnt > 1 && G.itemOrder.lastIndexOf(id) === i) {
      r(469, y + 15, 9, 6, 'rgba(10,5,8,0.85)');
      microText(cnt > 9 ? '+' : ('x' + cnt), 469, y + 16, '#ffe066', 1);
    }
    // индикаторы
    if (id === 'wafer' && waferArmed()) r(458, y + 3, 2, 2, '#fff6c0');
    if (id === 'icon' && G.iconCharges > 0) r(458, y + 3, 2, 2, '#ff4d5a');
  }
  if (G.itemOrder.length > 8) microText('+' + (G.itemOrder.length - 8), 463, 30 + 8 * 23 + 2, '#ffe066', 1);
}

function drawAnnounce() {
  const a = G.announce; if (!a) return;
  const full = a.text.toUpperCase();
  const n = Math.min(full.length, Math.floor(a.t / 0.03) + 1);
  const shown = full.slice(0, n);
  const bw = Math.min(468, textW(full, 2) + 20);
  const x = Math.round(240 - bw / 2);
  const al = Math.max(0, Math.min(1, Math.min(a.t / 0.12, (a.dur - a.t) / 0.25)));
  ctx.globalAlpha = al;
  r(x, 21, bw, 21, 'rgba(18,4,12,0.9)');
  r(x, 21, bw, 1, '#c8102e'); r(x, 41, bw, 1, '#c8102e');
  text(shown, x + 10, 25, '#ffd6e2', 2, 'left');
  ctx.globalAlpha = 1;
}

function playHint() {
  const p = planSpin();
  if (p.jackpotSpin) return 'ДЖЕКПОТ-СПИН: БЕСПЛАТНО. БАНК ПОЛОН.';
  const parts = [];
  if (p.cost === 0) {
    if (p.special === 'angel') parts.push('АНГЕЛЬСКИЙ ПРОКРУТ: БЕСПЛАТНО');
    else parts.push(p.free ? 'БЕСПЛАТНЫЙ ПРОКРУТ (ОБЛАТКА)' : 'БЕСПЛАТНО');
  } else parts.push((p.special === 'demon' ? 'ДЕМОНИЧЕСКИЙ ПРОКРУТ: ' : 'СПИН: ') + p.cost + ' КРОВИ');
  if (p.special === 'angel') parts.push('+' + P.ANGEL_HEAL + ' КРОВИ, ПОТОМ ПОДАРОК');
  if (p.special === 'demon') parts.push('ВЫПЛАТЫ ×2, ПОТОМ ПОДАРОК');
  if (p.cost > 0 && !p.special) parts.push('КНОПКА С СЮРПРИЗОМ');
  if (p.free && p.special !== 'angel') parts.push('РУКИ СВЕТЯТСЯ');
  if (p.double) parts.push('ОБЕ РУКИ');
  return parts.join('. ') + '.';
}

function drawBottomText() {
  let lines = null, col = '#f6ecd8', alpha = 1;
  if (G.msg) {
    lines = G.msg.lines; const remain = G.msg.dur - G.msg.t;
    if (remain < 0.35) alpha = clamp(remain / 0.35, 0, 1);
  } else if (canPlay() && G.hover) {
    col = '#e2d2b0';
    if (G.hover === 'play') lines = wrap(playHint(), 48);
    else if (G.hover === 'buy') {
      if (G.bandages <= 0) lines = wrap('БИНТОВ БОЛЬШЕ НЕТ. ДО СЛЕДУЮЩЕГО ЭТАЖА.', 48);
      else if (G.chips < P.BANDAGE_PRICE) lines = wrap('БИНТ: +' + P.BANDAGE_HEAL + ' КРОВИ ЗА ' + P.BANDAGE_PRICE + ' ЖЕТОНОВ. НЕ ХВАТАЕТ ЖЕТОНОВ.', 48);
      else lines = wrap('БИНТ: +' + P.BANDAGE_HEAL + ' КРОВИ ЗА ' + P.BANDAGE_PRICE + ' ЖЕТОНОВ.', 48);
    }
    else if (G.hover === 'breaker') {
      if (!G.breakerUnlocked) lines = wrap('ЩИТОК ЗАПЕРТ. НУЖНО, ЧТОБЫ АВТОМАТ ДАЛ СБОЙ.', 48);
      else lines = wrap('ЩИТОК: ЗАМКНУТЬ ЦЕПЬ КРОВЬЮ (-' + P.BREAKER_COST + ' КРОВИ). ВЫЖЖЕТ АВТОМАТ.', 48);
    }
    else if (G.hover.indexOf('item:') === 0) {
      const idx = +G.hover.slice(5); const id = G.itemOrder[idx];
      if (id) { col = ITEMS[id].color; lines = wrap(itemTooltip(id), 48); }
    }
  }
  if (!lines || !lines.length) return;
  const lh = 9;
  let mw = 0; for (const l of lines) mw = Math.max(mw, l.length);
  const bw = Math.max(mw * 6 + 14, 40), bh = lines.length * lh + 6;
  const x = Math.round(240 - bw / 2), y = 268 - bh;
  ctx.globalAlpha = alpha;
  r(x, y, bw, bh, 'rgba(12,6,10,0.82)');
  r(x, y, bw, 1, 'rgba(200,16,46,0.55)');
  for (let i = 0; i < lines.length; i++) text(lines[i], 240, y + 4 + i * lh, col, 1, 'center');
  ctx.globalAlpha = 1;
}

/* ---------------------------- экраны и оверлеи --------------------------- */
function drawTitle() {
  r(0, 0, W, H, 'rgba(8,4,10,0.8)');
  const g = ctx.createRadialGradient(240, 92, 10, 240, 92, 210);
  g.addColorStop(0, 'rgba(232,110,160,0.30)'); g.addColorStop(1, 'rgba(232,110,160,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rows = [['ПОПРОБУЙ', 42], ['ВЫИГРАТЬ', 66], ['СВОЮ ЖИЗНЬ', 90]];
  for (const [s, y] of rows) {
    text(s, 243, y + 3, 'rgba(20,3,10,0.85)', 3, 'center');
    text(s, 240, y, '#ffd9e6', 3, 'center');
  }
  r(200, 118, 80, 1, '#c8102e');
  text('ПИКСЕЛЬНЫЙ ХОРРОР-РОГАЛИК', 240, 126, '#f2a7c3', 1, 'center');
  const blink = 0.55 + 0.45 * Math.sin(G.t * 3.4);
  text('НАЖМИ, ЧТОБЫ ВОЙТИ', 240, 158, '#ffe066', 2, 'center', clamp(blink, 0.25, 1));
  text('МЫШЬ — ВЗАИМОДЕЙСТВИЕ', 240, 222, '#c9b98a', 1, 'center');
  text('ПРОБЕЛ — КРУТИТЬ.   М — ЗВУК', 240, 234, '#c9b98a', 1, 'center');
  text('ДОМ ВСЕГДА В ВЫИГРЫШЕ', 240, 254, '#7a5a66', 1, 'center');
}

function drawIntro() {
  r(0, 0, W, H, 'rgba(8,4,10,0.74)');
  const lines = INTRO[Math.min(G.introIdx, INTRO.length - 1)];
  const total = lines.length * 20;
  const y0 = Math.round(118 - total / 2);
  r(200, y0 - 12, 80, 2, '#c8102e');
  for (let i = 0; i < lines.length; i++) text(lines[i], 240, y0 + i * 20, '#f4ead6', 2, 'center');
  for (let i = 0; i < INTRO.length; i++) pcircle(240 - (INTRO.length - 1) * 6 + i * 12, 222, 2, i <= G.introIdx ? '#ff9cc2' : '#4a2a3a');
  const bl = 0.5 + 0.5 * Math.sin(G.t * 4);
  text('ДАЛЕЕ >', 462, 252, '#ffd9e6', 1, 'right', clamp(bl, 0.3, 1));
  text('НАЖМИ В ЛЮБОМ МЕСТЕ', 18, 252, '#7a6a7a', 1, 'left');
}

function drawModal() {
  r(0, 0, W, H, 'rgba(6,3,8,0.68)');
  prect(100, 84, 280, 138, 4, '#2a0d1c'); prect(102, 86, 276, 134, 3, '#1a0a14');
  r(106, 89, 268, 1, '#3f1a2c');
  text('ЗАМКНУТЬ ЦЕПЬ?', 240, 96, '#ffe066', 2, 'center');
  text('АВТОМАТ ПИТАЕТСЯ ТВОЕЙ КРОВЬЮ.', 240, 120, '#efe6d2', 1, 'center');
  text('ЧТОБЫ ВЫЖЕЧЬ ЕГО, НУЖНО ОТДАТЬ', 240, 132, '#efe6d2', 1, 'center');
  text('ЕЩЁ ' + P.BREAKER_COST + ' КРОВИ. НАВСЕГДА.', 240, 144, '#efe6d2', 1, 'center');
  const fatal = G.blood < P.BREAKER_COST;
  if (fatal) text('У ТЕБЯ ' + Math.round(G.blood) + ' КРОВИ. ТЫ МОЖЕШЬ НЕ ВЫЖИТЬ.', 240, 160, '#ff6a6a', 1, 'center');
  else text('У ТЕБЯ ' + Math.round(G.blood) + ' КРОВИ. ЭТОГО ХВАТИТ.', 240, 160, '#9fe8a0', 1, 'center');
  const hov = G.hover;
  prect(114, 174, 124, 30, 4, '#2a050b'); prect(116, 176, 120, 26, 3, hov === 'confirm' ? '#ff3f4e' : '#d6202f');
  r(119, 177, 114, 2, '#ff8a90');
  text('ЗАМКНУТЬ', 176, 182, '#fff4f2', 2, 'center');
  prect(242, 174, 124, 30, 4, '#2a050b'); prect(244, 176, 120, 26, 3, hov === 'cancel' ? '#8a7a66' : '#5f5446');
  r(247, 177, 114, 2, '#a89880');
  text('НАЗАД', 304, 182, '#fff4f2', 2, 'center');
}

function drawReward() {
  const rw = G.reward; if (!rw) return;
  r(0, 0, W, H, 'rgba(6,3,8,0.82)');
  const holy = rw.special === 'angel';
  const col = holy ? '#ffe066' : '#ff5a6a';
  const g = ctx.createRadialGradient(240, 56, 10, 240, 56, 250);
  g.addColorStop(0, holy ? 'rgba(255,224,102,0.16)' : 'rgba(255,60,80,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const title = holy ? 'АНГЕЛ ПРЕДЛАГАЕТ' : 'ДЕМОН ПРЕДЛАГАЕТ';
  text(title, 242, 22, 'rgba(0,0,0,0.7)', 2, 'center');
  text(title, 240, 20, col, 2, 'center');
  text('ВЫБЕРИ ОДИН ПРЕДМЕТ', 240, 42, '#e8dcc0', 1, 'center');
  r(190, 52, 100, 1, col);
  const cards = [60, 254];
  for (let i = 0; i < 2; i++) {
    const id = rw.options[i]; if (!id) continue;
    const info = ITEMS[id];
    const x = cards[i], y = 76, w = 166, h = 146;
    const hov = G.hover === 'card:' + i;
    prect(x - 2, y - 2, w + 4, h + 4, 5, hov ? col : '#2a0d1c');
    prect(x, y, w, h, 4, hov ? 'rgba(48,22,32,0.97)' : 'rgba(24,10,20,0.96)');
    prect(x + w / 2 - 28, y + 7, 56, 56, 4, 'rgba(10,5,10,0.75)');
    ctx.drawImage(ITEM_ICONS[id], x + w / 2 - 24, y + 11, 48, 48);
    const kind = info.kind === 'angel' ? 'АНГЕЛЬСКИЙ' : (info.kind === 'demon' ? 'ДЕМОНИЧЕСКИЙ' : 'НЕЙТРАЛЬНЫЙ');
    text(kind, x + w / 2, y + 67, info.kind === 'angel' ? '#ffe066' : (info.kind === 'demon' ? '#ff6a6a' : '#b9a98a'), 1, 'center');
    const nameLines = wrap(info.name, 24);
    let ny = y + 78;
    for (const nl of nameLines) { text(nl, x + w / 2, ny, '#fff2dc', 1, 'center'); ny += 9; }
    if (it(id) > 0) { text('СТАК ' + it(id) + ' → ' + (it(id) + 1), x + w / 2, ny, col, 1, 'center'); ny += 9; }
    const dl = wrap(info.desc, 26);
    let dy = ny + 4;
    for (const d of dl) { text(d, x + w / 2, dy, '#c9bca4', 1, 'center'); dy += 9; }
  }
  text('ВЫИГРЫШ ОСТАЁТСЯ У ТЕБЯ ДО КОНЦА ЗАБЕГА', 240, 240, '#8a7a8a', 1, 'center');
}

/* --------------------------------- босс --------------------------------- */
function drawBossFight(t) {
  const b = G.boss; if (!b) return;
  const jx = b.hurtT > 0 ? Math.round((Math.random() - 0.5) * 5) : 0;
  const bob = Math.round(Math.sin(t * 2.2) * 1.4);
  const lean = b.atkT > 0 ? Math.round(Math.sin(clamp(b.atkT / 0.4, 0, 1) * Math.PI) * 8) : 0;
  ctx.drawImage(BOSS_SPR, 208 + jx, 20 + bob + lean);
  if (b.hurtT > 0) {
    ctx.globalAlpha = clamp(b.hurtT * 2.2, 0, 0.65);
    r(208 + jx, 20 + bob + lean, 64, 56, '#ffffff');
    ctx.globalAlpha = 1;
  }
}

function drawBossScene(t) {
  const b = G.boss; if (!b) return;
  r(0, 0, W, H, 'rgba(6,3,8,0.52)');
  const g = ctx.createRadialGradient(240, 110, 20, 240, 110, 230);
  g.addColorStop(0, 'rgba(200,30,50,0.22)'); g.addColorStop(1, 'rgba(200,30,50,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // трясучка при смехе / ударе
  let jx = 0, jy = 0;
  const d = G.dialog;
  const page = d ? d.pages[d.idx] : null;
  const laughing = b.stage === 'laugh' || (page && page.text.indexOf('АХАХА') !== -1);
  if (laughing) { jx = Math.round(Math.sin(t * 31) * 2.2); jy = Math.round(Math.abs(Math.sin(t * 17)) * -4); }
  else { jy = Math.round(Math.sin(t * 2.1) * 1.6); }
  if (b.hurtT > 0) jx += Math.round((Math.random() - 0.5) * 6);
  const sc = 3, sw = 64 * sc, sh = 56 * sc;
  ctx.drawImage(BOSS_SPR, 240 - sw / 2 + jx, 22 + jy, sw, sh);
  if (b.stage === 'win') {
    // рассыпается
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 20);
    r(144 + jx, 22 + jy, sw, sh, 'rgba(255,230,150,0.25)');
    ctx.globalAlpha = 1;
  }
}

function drawDialog() {
  const d = G.dialog; if (!d) return;
  const page = d.pages[d.idx];
  r(6, 190, 468, 76, 'rgba(8,4,10,0.95)');
  r(6, 190, 468, 2, '#f4ead6'); r(6, 264, 468, 2, '#f4ead6'); r(6, 190, 2, 76, '#f4ead6'); r(472, 190, 2, 76, '#f4ead6');
  text(BOSS_NAME, 20, 197, '#ff6a6a', 1, 'left');
  r(20, 207, 82, 1, '#5a2a3a');
  const lines = dialogLines(d);
  const total = page.text.length;
  let budget = Math.floor(d.t * 45);
  let y = 214;
  for (const ln of lines) {
    if (budget <= 0) break;
    text(ln.slice(0, Math.min(ln.length, budget)), 20, y, '#f4ead6', 2, 'left');
    budget -= ln.length + 1;
    y += 16;
  }
  if (d.t * 45 >= total) {
    if (Math.sin(G.t * 7) > 0) text('>', 456, 246, '#ffe066', 2, 'left');
  } else {
    text('КЛИК — ПОКАЗАТЬ ВСЁ', 462, 197, '#7a6a7a', 1, 'right');
  }
  if (d.t * 45 >= total) text('КЛИК ИЛИ ПРОБЕЛ — ДАЛЬШЕ', 462, 197, '#7a6a7a', 1, 'right');
}

/* -------------------------------- капча --------------------------------- */
function drawCapLogo(x, y) {
  ctx.save(); ctx.strokeStyle = '#4a90e2'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 7, y + 7, 5, -2.7, 0.1); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 7, y + 7, 5, 0.45, 3.3); ctx.stroke();
  ctx.restore();
  r(x + 10, y + 0, 3, 3, '#4a90e2'); r(x + 1, y + 11, 3, 3, '#4a90e2');
}

function drawCapCell(cell, x0, y0, i, c) {
  const rr = mulberry32(cell.seed);
  const bgs = [['#7d8a96', '#a8b4bd'], ['#8c7f6a', '#b5a88e'], ['#5f7a6a', '#8fb09a'], ['#6a6a8a', '#9a9ab8'], ['#8a6a6a', '#c0a0a0'], ['#6a7a8a', '#9ab0c8']];
  const bg = bgs[Math.floor(rr() * bgs.length)];
  r(x0, y0, 56, 56, bg[0]);
  r(x0, y0, 56, 26, bg[1]);
  for (let k = 0; k < 4; k++) {
    const bw = 8 + Math.floor(rr() * 14), bh = 10 + Math.floor(rr() * 22);
    const bx = x0 + Math.floor(rr() * (56 - bw));
    r(bx, y0 + 56 - bh, bw, bh, `rgba(30,30,40,${0.22 + rr() * 0.28})`);
  }
  for (let k = 0; k < 16; k++) r(x0 + Math.floor(rr() * 56), y0 + Math.floor(rr() * 56), 1, 1, rr() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)');
  if (cell.type) drawCapObject(cell.type, x0 + 28 + Math.round((rr() - 0.5) * 4), y0 + 29 + Math.round((rr() - 0.5) * 4));
  if (cell.sel) r(x0, y0, 56, 56, 'rgba(20,40,80,0.42)');
  const isHov = G.hover === 'cap:cell:' + i;
  if (cell.sel) {
    r(x0, y0, 56, 2, '#ffffff'); r(x0, y0 + 54, 56, 2, '#ffffff'); r(x0, y0, 2, 56, '#ffffff'); r(x0 + 54, y0, 2, 56, '#ffffff');
  } else if (isHov && !c.solved) {
    r(x0, y0, 56, 1, '#ffffff'); r(x0, y0 + 55, 56, 1, '#ffe066'); r(x0, y0, 1, 56, '#ffffff'); r(x0 + 55, y0, 1, 56, '#ffe066');
  }
  if (cell.sel) {
    pcircle(x0 + 10, y0 + 10, 7, '#4a90e2');
    r(x0 + 5, y0 + 9, 2, 2, '#ffffff'); r(x0 + 7, y0 + 11, 2, 2, '#ffffff'); r(x0 + 11, y0 + 7, 2, 2, '#ffffff'); r(x0 + 9, y0 + 9, 2, 2, '#ffffff'); r(x0 + 13, y0 + 5, 2, 2, '#ffffff');
  }
  if (c.solved && cell.type === c.target.id) {
    r(x0, y0, 56, 2, '#1f8a46'); r(x0, y0 + 54, 56, 2, '#1f8a46'); r(x0, y0, 2, 56, '#1f8a46'); r(x0 + 54, y0, 2, 56, '#1f8a46');
  }
}

function drawCaptcha() {
  const c = G.cap; if (!c) return;
  r(0, 0, W, H, 'rgba(6,3,8,0.55)');
  if (!c.opened) {
    r(143, 103, 202, 40, 'rgba(0,0,0,0.45)');
    r(140, 100, 200, 40, '#f9f9f9'); r(140, 100, 200, 1, '#ffffff'); r(140, 139, 200, 1, '#d0d0d0');
    const hov = G.hover === 'cap:check';
    r(152, 108, 24, 24, hov ? '#4a90e2' : '#b8b8b8'); r(154, 110, 20, 20, '#ffffff'); r(154, 110, 20, 1, '#ececec');
    text('Я НЕ РОБОТ', 186, 116, '#222222', 1, 'left');
    drawCapLogo(296, 106);
    text('CAPTCHA', 296, 124, '#555555', 1, 'left');
    return;
  }
  r(127, 21, 234, 250, 'rgba(0,0,0,0.45)');
  r(124, 18, 232, 248, '#f9f9f9'); r(124, 18, 232, 2, '#ffffff'); r(124, 264, 232, 2, '#c8c8c8');
  r(124, 18, 232, 32, '#4a90e2'); r(124, 18, 232, 1, '#6aa9ee');
  text(c.target.l1, 240, 24, '#ffffff', 1, 'center');
  text(c.target.l2, 240, 35, '#ffffff', 1, 'center');
  if (c.loading > 0) {
    const dots = Math.floor(G.t * 6) % 4;
    text('ЗАГРУЗКА…', 240, 116, '#555555', 1, 'center');
    for (let i = 0; i < 4; i++) pcircle(222 + i * 12, 136, 3, i < dots ? '#4a90e2' : '#c8d8ea');
    return;
  }
  if (c.solved) {
    // на финальном кадре показываем зелёные рамки и галочку
  }
  for (let i = 0; i < 9; i++) {
    const cx0 = 152 + (i % 3) * 60, cy0 = 52 + Math.floor(i / 3) * 60;
    drawCapCell(c.cells[i], cx0, cy0, i, c);
  }
  // кнопка обновления
  const hovR = G.hover === 'cap:refresh';
  r(133, 233, 24, 24, hovR ? '#4a90e2' : '#e0e0e0'); r(134, 234, 22, 22, hovR ? '#6aa9ee' : '#ffffff');
  ctx.save(); ctx.strokeStyle = hovR ? '#ffffff' : '#4a90e2'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(145, 245, 6, -1.1, 3.4); ctx.stroke(); ctx.restore();
  r(148, 237, 4, 4, hovR ? '#ffffff' : '#4a90e2');
  // кнопка проверки
  const hovV = G.hover === 'cap:verify';
  r(250, 234, 96, 22, c.solved ? '#1f8a46' : (hovV ? '#6aa9ee' : '#4a90e2'));
  r(250, 234, 96, 1, c.solved ? '#3fb866' : '#7ab4f0');
  text(c.solved ? 'ГОТОВО' : 'ПРОВЕРИТЬ', 298, 241, '#ffffff', 1, 'center');
  if (c.msg) text(c.msg, 240, 258, c.msgCol, 1, 'center');
}

/* ------------------------------ концовки -------------------------------- */
function drawEnding() {
  const E = ENDINGS[G.ending]; if (!E) return;
  r(0, 0, W, H, 'rgba(6,3,8,0.84)');
  if (G.ending === 'broke' || G.ending === 'pyrrhic' || G.ending === 'house') r(0, 0, W, H, 'rgba(70,0,10,0.30)');
  if (G.ending === 'truth') {
    const g = ctx.createRadialGradient(240, 60, 10, 240, 60, 240);
    g.addColorStop(0, 'rgba(159,232,255,0.12)'); g.addColorStop(1, 'rgba(159,232,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  text(E.title, 242, 18, 'rgba(0,0,0,0.75)', 3, 'center');
  text(E.title, 240, 15, E.color, 3, 'center');
  r(200, 41, 80, 1, E.color);
  const lines = E.lines;
  let lastNonEmpty = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i]) lastNonEmpty = i;
  let y = 52;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l) {
      let col = '#efe6d2';
      if (l.indexOf('«') !== -1 || l.indexOf('ДОМ НЕ ВСЕГДА') !== -1 || l.indexOf('ДОМ ПРОИГРАЛ') !== -1) col = '#ffe066';
      if (i === lastNonEmpty) col = '#ff9cc2';
      text(l, 241, y + 1, 'rgba(0,0,0,0.6)', 2, 'center');
      text(l, 240, y, col, 2, 'center');
    }
    y += 15;
  }
  if (G.endT > 0.6) {
    const hov = G.hover === 'restart';
    prect(126, 196, 228, 34, 4, '#2a0d1c');
    prect(128, 198, 224, 30, 3, hov ? '#ff9cc2' : '#3a1528');
    if (!hov) { r(132, 200, 216, 1, '#6b2a48'); r(132, 225, 216, 1, '#22091a'); }
    text(E.btn, 240, 206, hov ? '#1d0812' : '#ffe9a8', 2, 'center');
  }
  text('ЭТАЖ ' + G.stats.maxFloor + ' · ПРОКРУТОВ ' + G.stats.spins + ' · ПРЕДМЕТОВ ' + G.stats.items, 240, 242, '#9a8a9a', 1, 'center');
}

/* ------------------------------ главный рендер --------------------------- */
function render() {
  const t = G.t;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#0a0708'; ctx.fillRect(0, 0, W, H);

  ctx.save();
  if (G.shake > 0) {
    const s = G.shake * 9;
    ctx.translate(Math.round((Math.random() - 0.5) * s), Math.round((Math.random() - 0.5) * s));
  }
  drawRoom();
  drawMachine(t);
  drawExchanger();
  if (G.boss && G.boss.stage === 'fight' && !(G.phase === 'ANIM' && G.anim && G.anim.type === 'breaker')) drawBossFight(t);
  drawHands(t);
  drawJaws();
  drawParticles();
  ctx.restore();

  drawBloodOverlay();
  drawGlitch();
  drawFlash();
  drawPost();

  const inGame = G.phase === 'IDLE' || G.phase === 'ANIM' || G.phase === 'MODAL' || G.phase === 'REWARD' ||
    (G.phase === 'BOSS' && G.boss && (G.boss.stage === 'fight' || G.boss.stage === 'win'));
  if (inGame) {
    drawHUD(t);
    drawItemColumn(t);
    drawAnnounce();
    if (!G.dialog) drawBottomText();
  } else if (G.phase === 'TITLE' || G.phase === 'INTRO' || G.phase === 'ENDING') {
    drawMuteIcon();
  }

  if (G.anim && G.anim.type === 'nextfloor') {
    const w = clamp((G.anim.t - 1.8) / 0.9, 0, 1);
    if (w > 0) r(0, 0, W, H, `rgba(255,244,232,${w})`);
  }

  if (G.phase === 'TITLE') drawTitle();
  else if (G.phase === 'INTRO') drawIntro();
  else if (G.phase === 'MODAL') drawModal();
  else if (G.phase === 'REWARD') drawReward();
  else if (G.phase === 'ENDING') drawEnding();
  else if (G.phase === 'BOSS' && G.boss) {
    if (G.boss.stage === 'captcha') drawCaptcha();
    else if (G.boss.stage === 'talk' || G.boss.stage === 'laugh' || G.boss.stage === 'win') { drawBossScene(t); drawDialog(); }
  }
}

/* --------------------------------- запуск -------------------------------- */
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

resetRun();
G.phase = 'TITLE';
requestAnimationFrame(frame);

// отладочный хук (для локальных тестов): ?dbg=<js-выражение>
const qs = new URLSearchParams(location.search);
if (qs.get('dbg')) {
  try { (0, eval)(qs.get('dbg')); } catch (err) { console.error('dbg error', err); }
}

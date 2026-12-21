'use strict';
/* =====================================================================
   HEARTED (внутриигровое название: «ПОПРОБУЙ ВЫИГРАТЬ СВОЮ ЖИЗНЬ»)
   Пиксельный хоррор-рогалик: бэкрумс, розовый автомат, капкан вместо
   кнопки «ИГРАТЬ», кровь как валюта, ангельские и демонские прокруты,
   предметы столбцом справа и Хозяин Дома с настоящей капчей.
   ---------------------------------------------------------------------
   data.js — константы, шрифт, спрайты, декор, звук, тексты
   ===================================================================== */

const W = 480, H = 270;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;

/* ------------------------------ утилиты ------------------------------ */
const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function r(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function prect(x, y, w, h, rad, c) {
  ctx.fillStyle = c;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  for (let i = 0; i < h; i++) {
    let inset = 0;
    if (i < rad) { const d = rad - i; inset = Math.round(rad - Math.sqrt(Math.max(0, rad * rad - d * d))); }
    else if (i >= h - rad) { const d = i - (h - rad) + 1; inset = Math.round(rad - Math.sqrt(Math.max(0, rad * rad - d * d))); }
    if (w - inset * 2 > 0) ctx.fillRect(x + inset, y + i, w - inset * 2, 1);
  }
}
function pcircle(cx, cy, rad, c) {
  ctx.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -rad; dy <= rad; dy++) {
    const half = Math.floor(Math.sqrt(Math.max(0, rad * rad - dy * dy)));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

/* --------------------------- пиксельный шрифт -------------------------- */
const GLYPHS = {
  'А': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'Б': ['#####', '#....', '#....', '####.', '#...#', '#...#', '####.'],
  'В': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  'Г': ['#####', '#....', '#....', '#....', '#....', '#....', '#....'],
  'Д': ['.###.', '.#.#.', '.#.#.', '.#.#.', '.#.#.', '#####', '#...#'],
  'Е': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  'Ё': ['.#.#.', '.....', '#####', '#....', '####.', '#....', '#....', '#####'],
  'Ж': ['#.#.#', '#.#.#', '#.#.#', '#####', '#.#.#', '#.#.#', '#.#.#'],
  'З': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  'И': ['#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'],
  'Й': ['.#.#.', '#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#'],
  'К': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  'Л': ['..###', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '#...#'],
  'М': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  'Н': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'О': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'П': ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'],
  'Р': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  'С': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  'Т': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  'У': ['#...#', '#...#', '#...#', '.###.', '..#..', '..#..', '..#..'],
  'Ф': ['..#..', '.###.', '#.#.#', '#.#.#', '#.#.#', '.###.', '..#..'],
  'Х': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  'Ц': ['#..#.', '#..#.', '#..#.', '#..#.', '#..#.', '#..#.', '#####', '....#'],
  'Ч': ['#...#', '#...#', '#...#', '.####', '....#', '....#', '....#'],
  'Ш': ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####'],
  'Щ': ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####', '....#'],
  'Ъ': ['##...', '.#...', '.#...', '.####', '.#..#', '.#..#', '.####'],
  'Ы': ['#...#', '#...#', '#...#', '##..#', '#.#.#', '#.#.#', '##..#'],
  'Ь': ['#....', '#....', '#....', '####.', '#...#', '#...#', '####.'],
  'Э': ['####.', '....#', '....#', '..###', '....#', '....#', '####.'],
  'Ю': ['#..#.', '#.#.#', '#.#.#', '###.#', '#.#.#', '#.#.#', '#..#.'],
  'Я': ['.####', '#...#', '#...#', '.####', '..#.#', '.#..#', '#...#'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '..#..', '..#..'],
  ',': ['.....', '.....', '.....', '.....', '..#..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '—': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '«': ['.....', '..#.#', '.#.#.', '#.#..', '.#.#.', '..#.#', '.....'],
  '»': ['.....', '#.#..', '.#.#.', '..#.#', '.#.#.', '#.#..', '.....'],
  '…': ['.....', '.....', '.....', '.....', '.....', '.....', '#.#.#'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '>': ['#....', '.#...', '..#..', '...#.', '..#..', '.#...', '#....'],
  '<': ['....#', '...#.', '..#..', '.#...', '..#..', '...#.', '....#'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '→': ['.....', '..#..', '...#.', '#####', '...#.', '..#..', '.....'],
  '·': ['.....', '.....', '.....', '..#..', '.....', '.....', '.....'],
  '×': ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#']
};

const LAT2CYR = { A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', K: 'К', M: 'М', O: 'О', P: 'Р', T: 'Т', X: 'Х' };

function text(str, x, y, col, scale = 1, align = 'left', alpha = 1) {
  str = String(str).toUpperCase().replace(/[ABCEHKMOPTX]/g, ch => LAT2CYR[ch] || ch);
  let w = str.length * 6 - 1; w *= scale;
  let sx = Math.round(x);
  if (align === 'center') sx = Math.round(x - w / 2);
  else if (align === 'right') sx = Math.round(x - w);
  const prevA = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prevA * alpha;
  ctx.fillStyle = col;
  let cx = sx;
  const yy = Math.round(y);
  for (let i = 0; i < str.length; i++) {
    const g = GLYPHS[str[i]] || GLYPHS['?'];
    for (let ry = 0; ry < g.length; ry++) {
      const row = g[ry];
      for (let rx = 0; rx < 5; rx++) {
        if (row[rx] === '#') ctx.fillRect(cx + rx * scale, yy + ry * scale, scale, scale);
      }
    }
    cx += 6 * scale;
  }
  if (alpha !== 1) ctx.globalAlpha = prevA;
  return w;
}
function textW(str, scale = 1) { return (String(str).length * 6 - 1) * scale; }

function wrap(str, maxChars) {
  const words = String(str).split(' ');
  const lines = []; let cur = '';
  for (const w of words) {
    const cand = cur ? cur + ' ' + w : w;
    if (cand.length <= maxChars) cur = cand;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// микро-шрифт 3x5 для цифр стаков
const MICRO = {
  '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '..#', '..#', '..#'],
  '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'],
  'x': ['...', '#.#', '.#.', '#.#', '...'], '+': ['...', '.#.', '###', '.#.', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'], '-': ['...', '...', '###', '...', '...']
};
function microText(str, x, y, col, scale = 1) {
  ctx.fillStyle = col; str = String(str).toLowerCase();
  let cx = Math.round(x);
  for (const ch of str) {
    const g = MICRO[ch];
    if (g) for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 3; rx++) if (g[ry][rx] === '#') ctx.fillRect(cx + rx * scale, Math.round(y) + ry * scale, scale, scale);
    cx += 4 * scale;
  }
  return str.length * 4 * scale - scale;
}

/* --------------------------- спрайты символов -------------------------- */
const SYM_RAW = {
  '7': [
    '#########', '#########', '......##.', '.....##..', '....##...',
    '....##...', '...##....', '...##....', '..##.....', '..##.....', '.........'
  ],
  '6': [
    '...####..', '..##.....', '.##......', '.##......', '.#####...',
    '.##..##..', '.##..##..', '.##..##..', '.##..##..', '..#####..', '.........'
  ],
  'E': [
    '.........', '..ooooo..', '.orrrrro.', 'orwrrrrro', 'orwpprrro',
    'orppprrro', 'orpprrrro', 'orrrrrrro', '.orrrrro.', '..ooooo..', '.........'
  ],
  'D': [
    '....o....', '...oro...', '...oro...', '..orwro..', '..orwrro.',
    '.orwrrrro', '.orrrrrro', '.orrrrdro', '..orrdro.', '...oooo..', '.........'
  ]
};
const SYM_PAL = {
  '7': { '#': '#361026' },
  '6': { '#': '#361026' },
  'E': { 'o': '#4a0a14', 'r': '#d6152e', 'p': '#1c0509', 'w': '#ffe9ee' },
  'D': { 'o': '#4a0a14', 'r': '#d6152e', 'w': '#ffd0d6', 'd': '#8f0d1f' }
};
function makeSprite(raw, pal, s = 2) {
  const c = document.createElement('canvas');
  c.width = 9 * s; c.height = raw.length * s;
  const x = c.getContext('2d');
  for (let ry = 0; ry < raw.length; ry++) {
    for (let rx = 0; rx < raw[ry].length; rx++) {
      const ch = raw[ry][rx];
      if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(rx * s, ry * s, s, s); }
    }
  }
  return c;
}
const SPR = {
  '7': makeSprite(SYM_RAW['7'], SYM_PAL['7']),
  '6': makeSprite(SYM_RAW['6'], SYM_PAL['6']),
  'E': makeSprite(SYM_RAW['E'], SYM_PAL['E']),
  'D': makeSprite(SYM_RAW['D'], SYM_PAL['D'])
};

/* ------------------------ предрасчитанный декор ------------------------ */
const DECOR = (() => {
  const rr = mulberry32(20241207);
  const wallPix = [];
  const wcols = ['#b39140', '#c9a74c', '#ad8d3b', '#c8a64a'];
  for (let i = 0; i < 950; i++) wallPix.push([Math.floor(rr() * W), 27 + Math.floor(rr() * 180), wcols[Math.floor(rr() * 4)]]);

  const stainPix = [];
  const clusters = [
    { x: 92, y: 176, w: 36, h: 24, c: '#8a6d2e' }, { x: 350, y: 56, w: 24, h: 18, c: '#8a6d2e' },
    { x: 18, y: 48, w: 32, h: 14, c: '#8a6d2e' }, { x: 414, y: 168, w: 44, h: 26, c: '#87692c' },
    { x: 76, y: 68, w: 18, h: 22, c: '#94762f' }, { x: 258, y: 30, w: 56, h: 12, c: '#8a6d2e' },
    { x: 4, y: 130, w: 12, h: 44, c: '#87692c' }, { x: 456, y: 150, w: 22, h: 42, c: '#8a6d2e' },
    { x: 352, y: 188, w: 26, h: 12, c: '#7a5d28' }
  ];
  for (const cl of clusters) {
    for (let dy = 0; dy < cl.h; dy++) for (let dx = 0; dx < cl.w; dx++) {
      const u = (dx / cl.w - 0.5) * 2, v = (dy / cl.h - 0.5) * 2;
      const d = u * u + v * v + (rr() - 0.5) * 0.55;
      if (d < 1 && rr() < 0.6) stainPix.push([cl.x + dx, cl.y + dy, cl.c]);
    }
  }

  const carpetPix = [];
  for (let i = 0; i < 1200; i++) {
    const y = 216 + Math.floor(Math.pow(rr(), 1.5) * 54);
    const x = Math.floor(rr() * W);
    const c = rr() < 0.45 ? '#76592a' : (rr() < 0.5 ? '#a17f3d' : '#6a5024');
    carpetPix.push([x, y, rr() < 0.35 ? 2 : 1, 1, c]);
  }
  const damp = [{ x: 66, y: 228, w: 62, h: 20 }, { x: 376, y: 246, w: 74, h: 18 }, { x: 6, y: 250, w: 52, h: 14 }, { x: 176, y: 256, w: 120, h: 12 }];
  for (const cl of damp) {
    for (let dy = 0; dy < cl.h; dy++) for (let dx = 0; dx < cl.w; dx++) {
      const u = (dx / cl.w - 0.5) * 2, v = (dy / cl.h - 0.5) * 2;
      if (u * u + v * v + (rr() - 0.5) * 0.5 < 1 && rr() < 0.55) carpetPix.push([cl.x + dx, cl.y + dy, 1, 1, '#6b4f23']);
    }
  }

  const exchSplats = [];
  const ecl = [
    { x: 431, y: 104, w: 18, h: 18, n: 60 }, { x: 363, y: 228, w: 10, h: 14, n: 26 },
    { x: 447, y: 182, w: 10, h: 14, n: 26 }, { x: 372, y: 120, w: 8, h: 10, n: 12 },
    { x: 441, y: 230, w: 14, h: 10, n: 22 }, { x: 406, y: 158, w: 10, h: 10, n: 8 }
  ];
  for (const cl of ecl) {
    for (let i = 0; i < cl.n; i++) {
      const a = rr() * 6.283, d = Math.pow(rr(), 0.7);
      const x = Math.floor(cl.x + Math.cos(a) * d * cl.w / 2), y = Math.floor(cl.y + Math.sin(a) * d * cl.h / 2);
      exchSplats.push([x, y, rr() < 0.6 ? '#c8102e' : '#9c1024']);
    }
  }

  const trapSplats = [];
  for (let i = 0; i < 96; i++) {
    const a = rr() * 6.283, d = Math.pow(rr(), 0.6) * 30;
    const x = Math.floor(284 + Math.cos(a) * d * 1.25), y = Math.floor(205 + Math.sin(a) * d * 0.85);
    if (y < 179 || y > 237) continue;
    trapSplats.push([x, y, rr() < 0.55 ? '#c8102e' : '#8f0d1f', Math.floor(i / 20) + 1, rr() < 0.35 ? 2 : 1]);
  }

  return { wallPix, stainPix, carpetPix, exchSplats, trapSplats };
})();

/* ------------------------------- звук -------------------------------- */
let AC = null, master = null, noiseBuf = null, humGain = null, lastHum = -1;

function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    AC = new Ctor();
    master = AC.createGain(); master.gain.value = (typeof G !== 'undefined' && G.muted) ? 0 : 0.85; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    humGain = AC.createGain(); humGain.gain.value = 0.045; humGain.connect(master);
    [[100, 'sine', 0.6], [100.7, 'sine', 0.5], [50, 'triangle', 0.35], [200, 'sine', 0.1]].forEach(([f, ty, v]) => {
      const o = AC.createOscillator(); o.type = ty; o.frequency.value = f;
      const g = AC.createGain(); g.gain.value = v;
      o.connect(g); g.connect(humGain); o.start();
    });
    const ns = AC.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
    const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 420; nf.Q.value = 0.6;
    const ng = AC.createGain(); ng.gain.value = 0.05;
    ns.connect(nf); nf.connect(ng); ng.connect(humGain); ns.start();
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
}

function tone(type, f0, f1, dur, vol, delay = 0) {
  if (!AC) return;
  try {
    const t0 = AC.currentTime + delay;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(Math.max(1, f0), t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* ignore */ }
}

function noise(dur, type, f0, f1, vol, delay = 0, q = 1) {
  if (!AC) return;
  try {
    const t0 = AC.currentTime + delay;
    const src = AC.createBufferSource(); src.buffer = noiseBuf;
    const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = AC.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, vol), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0, Math.random() * 1.0); src.stop(t0 + dur + 0.03);
  } catch (e) { /* ignore */ }
}

const sfx = {
  uiClick() { tone('square', 520, 640, 0.04, 0.06); },
  tick(v = 1) { tone('square', 1100, 980, 0.022, 0.04 * v); },
  reelStop() { tone('square', 190, 120, 0.07, 0.12); noise(0.06, 'lowpass', 900, 300, 0.18); },
  snap() {
    noise(0.18, 'bandpass', 1800, 500, 0.9, 0, 0.8);
    tone('sine', 120, 45, 0.3, 0.8);
    tone('square', 80, 40, 0.1, 0.3);
    noise(0.3, 'lowpass', 600, 140, 0.5, 0.04);
  },
  press() { tone('square', 420, 520, 0.05, 0.08); noise(0.05, 'lowpass', 1200, 600, 0.12); },
  drip() { tone('sine', 1000, 500, 0.05, 0.07); },
  pair() { tone('square', 660, 660, 0.08, 0.07); tone('square', 880, 880, 0.14, 0.07, 0.08); },
  pairBig() {
    tone('square', 523, 523, 0.08, 0.08); tone('square', 659, 659, 0.08, 0.08, 0.08);
    tone('square', 784, 784, 0.08, 0.08, 0.16); tone('square', 1046, 1046, 0.22, 0.08, 0.24);
  },
  bloodWin() { tone('triangle', 392, 523, 0.12, 0.1); tone('triangle', 523, 659, 0.16, 0.1, 0.1); tone('sine', 300, 520, 0.2, 0.07, 0.05); },
  nearMiss() { tone('sawtooth', 240, 205, 0.2, 0.055); tone('sawtooth', 190, 130, 0.34, 0.055, 0.22); },
  eyes() {
    tone('sawtooth', 58, 48, 1.0, 0.2); tone('sine', 87, 70, 1.0, 0.14, 0.04);
    tone('sine', 1500, 1150, 0.8, 0.022, 0.05); noise(0.9, 'lowpass', 320, 110, 0.28);
  },
  jackpot() {
    [[523, 0], [659, 0.09], [784, 0.18], [1046, 0.27], [1318, 0.38], [1568, 0.5]].forEach(([f, d]) => tone('square', f, f, 0.16, 0.07, d));
    tone('square', 2093, 2093, 0.4, 0.055, 0.62);
    noise(0.5, 'highpass', 5000, 3000, 0.12, 0.3);
    tone('sine', 70, 45, 0.3, 0.5, 0);
  },
  bandage() { noise(0.28, 'highpass', 2600, 1600, 0.18); tone('sine', 520, 800, 0.16, 0.1, 0.1); tone('sine', 780, 1040, 0.2, 0.09, 0.2); },
  deny() { tone('square', 200, 160, 0.12, 0.08); },
  spark() {
    noise(0.3, 'highpass', 3200, 1200, 0.45); tone('sawtooth', 95, 60, 0.4, 0.22);
    noise(0.5, 'bandpass', 700, 300, 0.25, 0.12, 2);
  },
  powerDown() { tone('sawtooth', 230, 32, 1.2, 0.26); tone('sine', 110, 28, 1.3, 0.28, 0.02); },
  door() { noise(0.9, 'lowpass', 220, 80, 0.3); tone('sine', 85, 55, 0.6, 0.22, 0.55); tone('square', 300, 200, 0.08, 0.05, 0); },
  death() { tone('sine', 220, 38, 1.8, 0.35); noise(0.8, 'lowpass', 420, 80, 0.3, 0.2); tone('sine', 70, 250, 1.5, 0.05, 0.1); },
  heart(v = 0.5) { tone('sine', 75, 45, 0.11, 0.35 * v); tone('sine', 68, 42, 0.11, 0.28 * v, 0.16); },
  holy() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, f, 0.55, 0.085, i * 0.07));
    noise(0.9, 'highpass', 4200, 2600, 0.055, 0.1);
  },
  demon() {
    tone('sawtooth', 58, 48, 0.95, 0.22); tone('sawtooth', 87, 70, 0.95, 0.11, 0.05);
    noise(0.95, 'lowpass', 300, 110, 0.3); tone('sine', 1400, 900, 0.6, 0.03);
  },
  item() { tone('square', 784, 784, 0.07, 0.07); tone('square', 1046, 1046, 0.07, 0.07, 0.07); tone('square', 1318, 1318, 0.2, 0.07, 0.14); },
  rewardOpen() { tone('triangle', 660, 660, 0.12, 0.08); tone('triangle', 880, 880, 0.2, 0.08, 0.1); },
  shield() { noise(0.4, 'highpass', 3500, 2000, 0.15); tone('triangle', 880, 1320, 0.3, 0.12); tone('triangle', 1320, 1760, 0.4, 0.1, 0.12); },
  floorUp() { [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.25, 0.09, i * 0.08)); },
  capClick() { tone('square', 700, 900, 0.03, 0.06); },
  capFail() { tone('square', 180, 120, 0.28, 0.1); tone('square', 120, 80, 0.3, 0.1, 0.12); },
  capOk() { tone('triangle', 659, 659, 0.12, 0.1); tone('triangle', 988, 988, 0.25, 0.1, 0.1); },
  bossLaugh() { for (let i = 0; i < 7; i++) tone('sawtooth', i % 2 ? 170 : 200, i % 2 ? 120 : 140, 0.1, 0.1, i * 0.135); },
  bossHurt() { noise(0.12, 'bandpass', 1400, 600, 0.4); tone('square', 160, 90, 0.12, 0.15); },
  bossHit() { noise(0.2, 'bandpass', 900, 300, 0.5, 0, 0.8); tone('sine', 90, 40, 0.25, 0.6); },
  bossDie() { tone('sawtooth', 220, 30, 1.4, 0.3); noise(1.2, 'lowpass', 600, 80, 0.4); tone('sine', 70, 40, 0.5, 0.5); }
};

/* ---------------------------- параметры игры --------------------------- */
const P = {
  COST_BASE: 12, COST_STEP: 3, COST_MIN: 4, KNUCKLE_DISC: 3,
  BANK_TARGET: 9, SOUL_TARGET: 6,
  W_N: { '7': 0.23, '6': 0.28, 'E': 0.19, 'D': 0.30 },
  W_A: { '7': 0.30, '6': 0.34, 'E': 0.08, 'D': 0.28 },
  W_D: { '7': 0.30, '6': 0.12, 'E': 0.32, 'D': 0.26 },
  CHIP77: 20, CHIP66: 6, CHIP666: 30, BLOOD_DD: 14, BLOOD_DDD: 30,
  BANDAGE_PRICE: 15, BANDAGE_HEAL: 15, BANDAGES_PER_FLOOR: 2,
  ANGEL_HEAL: 8, DEMON_COST: 1.5, DEMON_PAYOUT: 2, DOUBLE_MULT: 2, SHARE_MULT: 1.5,
  BOSS_HP: 28, BOSS_MISS: 5, BOSS_EYES: 3, BOSS_SEVEN: 4, BOSS_REWARD: 15,
  WAFER_BASE: 10, BREAKER_COST: 30, MAX_BLOOD: 100
};

/* ------------------------------- предметы ------------------------------ */
const ITEM_ORDER = ['wafer', 'icon', 'monocle', 'knuckles', 'candle', 'double', 'share'];
const ITEMS = {
  wafer: { name: 'ОБЛАТКА', kind: 'angel', color: '#ffe066', desc: 'Раз в 10 прокрутов — бесплатный. Пока ждёт — руки светятся.' },
  icon: { name: 'КРОВОТОЧАЩАЯ ИКОНА', kind: 'angel', color: '#ffe066', desc: 'Раз за этаж смертельный укус не убивает: остаёшься с 1 крови.' },
  monocle: { name: 'МОНОКЛЬ КРУПЬЕ', kind: 'neutral', color: '#e8d8b0', desc: 'ГЛАЗ больше не портит пары. Со 2-го стака такие пары платят вдвое.' },
  knuckles: { name: 'МЕДНЫЕ КОСТЯШКИ', kind: 'neutral', color: '#e8d8b0', desc: 'Прокрут дешевле на 3 крови за стак (минимум 4). Пальцы серебрятся.' },
  candle: { name: 'ЧЁРНАЯ СВЕЧА', kind: 'demon', color: '#ff6a6a', desc: 'Каждый ГЛАЗ на линии: +4 крови и +2 жетона. Тянет душу к демону.' },
  double: { name: 'ДВОЙНАЯ СТАВКА', kind: 'demon', color: '#ff6a6a', desc: 'Обе руки в капкан: цена ×2, все выплаты ×2. Тянет душу к демону.' },
  share: { name: 'ДОЛЯ ХОЗЯИНА', kind: 'neutral', color: '#ffe066', desc: 'Трофей с босса: выплаты жетонов +50%.' }
};
const POOLS = {
  angel: ['wafer', 'icon', 'monocle', 'knuckles'],
  demon: ['candle', 'double', 'monocle', 'knuckles']
};

/* ------------------------------- тексты -------------------------------- */
const INTRO = [
  ['ТЫ НЕ ПОМНИШЬ,', 'КАК ЗДЕСЬ ОКАЗАЛСЯ.'],
  ['МОКРЫЙ КОВЁР. ГУЛ ЛАМП.', 'РОЗОВЫЙ СВЕТ В КОНЦЕ ЗАЛА.'],
  ['НА АВТОМАТЕ ТАБЛИЧКА:', '«ПОПРОБУЙ ВЫИГРАТЬ', 'СВОЮ ЖИЗНЬ».'],
  ['А КНОПКА «ИГРАТЬ»', 'ВЫГЛЯДИТ НЕПРАВИЛЬНО.', 'КАК КАПКАН.'],
  ['МЫШЬ — ВЗАИМОДЕЙСТВИЕ.', 'НАЧНИ С КНОПКИ «ИГРАТЬ».']
];

const ENDINGS = {
  broke: {
    title: 'БАНКРОТ', color: '#ff4d5a', btn: 'ПОПРОБОВАТЬ СНОВА',
    lines: [
      'КАПКАН ЩЁЛКНУЛ.', 'КРОВИ БОЛЬШЕ НЕТ.', '',
      'АВТОМАТ НЕ ДОСЧИТАЛСЯ ПЛАТЫ', 'И НЕ ОТКРЫЛ ДВЕРЬ.', '',
      '«ЖАЛЬ. ТЫ БЫЛ ТАК БЛИЗОК».', '',
      'ДОМ НЕ В УБЫТКЕ.'
    ]
  },
  house: {
    title: 'ХОЗЯИН ЗАБРАЛ ВСЁ', color: '#ff4d5a', btn: 'ПОПРОБОВАТЬ СНОВА',
    lines: [
      'ХОЗЯИН ДОМА НЕ ПРОИГРЫВАЕТ.', '',
      'ОН ЗАБИРАЕТ ВСЁ:', 'КРОВЬ, ЖЕТОНЫ, ТЕБЯ.', '',
      'АВТОМАТ ЖДЁТ СЛЕДУЮЩЕГО.', '',
      'ДОМ ВСЕГДА В ВЫИГРЫШЕ.'
    ]
  },
  truth: {
    title: 'КОРОТКОЕ ЗАМЫКАНИЕ', color: '#9fe8ff', btn: 'СЫГРАТЬ ЕЩЁ РАЗ',
    lines: [
      'ТЫ ЗАМКНУЛ ЩИТОК СВОЕЙ КРОВЬЮ.',
      'АВТОМАТ ЗАДЫМИЛСЯ И ПОГАС.', '',
      'ДВЕРЬ ОТКРЫЛАСЬ САМА.',
      'БЕЗ ДЖЕКПОТА. БЕЗ СТАВКИ.', '',
      'ДОМ НЕ ВСЕГДА В ВЫИГРЫШЕ.',
      'ИНОГДА ДОСТАТОЧНО ВЫДЕРНУТЬ ШНУР.', ''
    ]
  },
  pyrrhic: {
    title: 'ЦЕНОЙ ЖИЗНИ', color: '#ff8f6b', btn: 'СЫГРАТЬ ЕЩЁ РАЗ',
    lines: [
      'ТЫ ВЫЖЕГ АВТОМАТ ДОТЛА.',
      'НО КРОВИ НЕ ХВАТИЛО, ЧТОБЫ ВСТАТЬ.', '',
      'ДВЕРЬ ОТКРЫТА. ТЫ ЕЁ НЕ УВИДИШЬ.', '',
      'ДОМ ПРОИГРАЛ. ТЫ — ТОЖЕ.', '',
      'КТО-ТО ЕЩЁ ВОЙДЁТ В ЭТУ КОМНАТУ.', ''
    ]
  }
};

// первые 6 прокрутов первого этажа — обучающие, 7-й — ангельский (скриптовый)
const FLOOR1_SCRIPT = [
  ['7', '7', 'E'],
  ['D', 'D', '7'],
  ['E', '6', '6'],
  ['7', '7', '6'],
  ['6', '6', '7'],
  ['E', 'E', '7']
];
const FLOOR1_SPECIAL = ['7', '7', '6'];

const CAP_TYPES = [
  { id: 'exit', l1: 'ВЫБЕРИТЕ ВСЕ КЛЕТКИ,', l2: 'ГДЕ ЕСТЬ ВЫХОД' },
  { id: 'light', l1: 'ВЫБЕРИТЕ ВСЕ КЛЕТКИ,', l2: 'ГДЕ ЕСТЬ СВЕТОФОР' },
  { id: 'bus', l1: 'ВЫБЕРИТЕ ВСЕ КЛЕТКИ,', l2: 'ГДЕ ЕСТЬ АВТОБУС' },
  { id: 'eye', l1: 'ВЫБЕРИТЕ ВСЕ КЛЕТКИ,', l2: 'ГДЕ ЕСТЬ ГЛАЗА' }
];
const CAP_FAILS = [
  'НЕВЕРНО. ПОПРОБУЙТЕ ЕЩЁ РАЗ.',
  'МИМО. ДАЖЕ ОБЕЗЬЯНА БЫ СПРАВИЛАСЬ.',
  'НЕВЕРНО. ТЫ ЧТО, БОТ?',
  'ЕЩЁ РАЗ. ВНИМАТЕЛЬНЕЕ.'
];
const BOSS_NAME = 'ХОЗЯИН ДОМА';

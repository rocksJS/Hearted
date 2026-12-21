'use strict';
/* =====================================================================
   ПОПРОБУЙ ВЫИГРАТЬ СВОЮ ЖИЗНЬ
   Пиксельный хоррор-прототип: бэкрумс, розовый автомат, капкан вместо
   кнопки «ИГРАТЬ» и кровь как единственная валюта.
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
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....']
};

function text(str, x, y, col, scale = 1, align = 'left', alpha = 1) {
  str = String(str).toUpperCase().replace(/M/g, 'М');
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

/* --------------------------- спрайты символов -------------------------- */
const SYM_RAW = {
  '7': [
    '#########',
    '#########',
    '......##.',
    '.....##..',
    '....##...',
    '....##...',
    '...##....',
    '...##....',
    '..##.....',
    '..##.....',
    '.........'
  ],
  '6': [
    '...####..',
    '..##.....',
    '.##......',
    '.##......',
    '.#####...',
    '.##..##..',
    '.##..##..',
    '.##..##..',
    '.##..##..',
    '..#####..',
    '.........'
  ],
  'E': [
    '.........',
    '..ooooo..',
    '.orrrrro.',
    'orwrrrrro',
    'orwpprrro',
    'orppprrro',
    'orpprrrro',
    'orrrrrrro',
    '.orrrrro.',
    '..ooooo..',
    '.........'
  ]
};
const SYM_PAL = {
  '7': { '#': '#361026' },
  '6': { '#': '#361026' },
  'E': { 'o': '#4a0a14', 'r': '#d6152e', 'p': '#1c0509', 'w': '#ffe9ee', 'u': '#ff5a6a' }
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
  'E': makeSprite(SYM_RAW['E'], SYM_PAL['E'])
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
    { x: 4, y: 130, w: 12, h: 44, c: '#87692c' }, { x: 456, y: 64, w: 22, h: 42, c: '#8a6d2e' },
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
    master = AC.createGain(); master.gain.value = G.muted ? 0 : 0.85; master.connect(AC.destination);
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
  drip() { tone('sine', 1000, 500, 0.05, 0.07); },
  pair() { tone('square', 660, 660, 0.08, 0.07); tone('square', 880, 880, 0.14, 0.07, 0.08); },
  pairBig() {
    tone('square', 523, 523, 0.08, 0.08); tone('square', 659, 659, 0.08, 0.08, 0.08);
    tone('square', 784, 784, 0.08, 0.08, 0.16); tone('square', 1046, 1046, 0.22, 0.08, 0.24);
  },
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
  heart(v = 0.5) { tone('sine', 75, 45, 0.11, 0.35 * v); tone('sine', 68, 42, 0.11, 0.28 * v, 0.16); }
};

/* ---------------------------- данные игры ----------------------------- */
const COST = 12, BANDAGE_PRICE = 20, BANDAGE_HEAL = 15, BREAKER_COST = 30, MAX_BLOOD = 100;

const SCRIPT = [
  ['7', '7', 'E'], // 1  почти: глаз всё портит
  ['6', '6', '7'], // 2  пара шестёрок +6
  ['E', '7', '6'], // 3  пусто (глаз всё портит)
  ['7', '7', '6'], // 4  две семёрки +20
  ['E', 'E', '7'], // 5  ДОМ СМОТРИТ -> щиток разблокирован
  ['7', '6', 'E'], // 6  пусто (глаз всё портит)
  ['6', '6', '7'], // 7  пара шестёрок +6
  ['7', '7', 'E'], // 8  почти: глаз всё портит
  ['7', '7', '7']  // 9  ДЖЕКПОТ
];

const INTRO = [
  ['ТЫ НЕ ПОМНИШЬ,', 'КАК ЗДЕСЬ ОКАЗАЛСЯ.'],
  ['МОКРЫЙ КОВЁР. ГУЛ ЛАМП.', 'РОЗОВЫЙ СВЕТ В КОНЦЕ ЗАЛА.'],
  ['НА АВТОМАТЕ ТАБЛИЧКА:', '«ПОПРОБУЙ ВЫИГРАТЬ', 'СВОЮ ЖИЗНЬ».'],
  ['А КНОПКА «ИГРАТЬ»', 'ВЫГЛЯДИТ НЕПРАВИЛЬНО.', 'КАК КАПКАН.'],
  ['МЫШЬ — ВЗАИМОДЕЙСТВИЕ.', 'НАЧНИ С КНОПКИ «ИГРАТЬ».']
];

const ENDINGS = {
  loop: {
    title: 'ДЖЕКПОТ', color: '#ffe066', btn: 'СЫГРАТЬ ЕЩЁ РАЗ',
    lines: [
      '7 7 7. ТЫ ВЫИГРАЛ.',
      'ДВЕРЬ ОТКРЫВАЕТСЯ…',
      '',
      'ЗА НЕЙ — ТА ЖЕ КОМНАТА.',
      'ТОТ ЖЕ АВТОМАТ. ТЕ ЖЕ РУКИ.',
      '',
      '«НОВАЯ СТАВКА — 100».',
      '',
      'ДОМ ВСЕГДА В ВЫИГРЫШЕ.'
    ]
  },
  broke: {
    title: 'БАНКРОТ', color: '#ff4d5a', btn: 'ПОПРОБОВАТЬ СНОВА',
    lines: [
      'КАПКАН ЩЁЛКНУЛ.',
      'КРОВИ БОЛЬШЕ НЕТ.',
      '',
      'АВТОМАТ НЕ ДОСЧИТАЛСЯ ПЛАТЫ',
      'И НЕ ОТКРЫЛ ДВЕРЬ.',
      '',
      '«ЖАЛЬ. ТЫ БЫЛ ТАК БЛИЗОК».',
      '',
      'ДОМ НЕ В УБЫТКЕ.'
    ]
  },
  truth: {
    title: 'КОРОТКОЕ ЗАМЫКАНИЕ', color: '#9fe8ff', btn: 'СЫГРАТЬ ЕЩЁ РАЗ',
    lines: [
      'ТЫ ЗАМКНУЛ ЩИТОК СВОЕЙ КРОВЬЮ.',
      'АВТОМАТ ЗАДЫМИЛСЯ И ПОГАС.',
      '',
      'ДВЕРЬ ОТКРЫЛАСЬ САМА.',
      'БЕЗ ДЖЕКПОТА. БЕЗ СТАВКИ.',
      '',
      'ДОМ НЕ ВСЕГДА В ВЫИГРЫШЕ.',
      'ИНОГДА ДОСТАТОЧНО ВЫДЕРНУТЬ ШНУР.',
      ''
    ]
  },
  pyrrhic: {
    title: 'ЦЕНОЙ ЖИЗНИ', color: '#ff8f6b', btn: 'СЫГРАТЬ ЕЩЁ РАЗ',
    lines: [
      'ТЫ ВЫЖЕГ АВТОМАТ ДОТЛА.',
      'НО КРОВИ НЕ ХВАТИЛО, ЧТОБЫ ВСТАТЬ.',
      '',
      'ДВЕРЬ ОТКРЫТА. ТЫ ЕЁ НЕ УВИДИШЬ.',
      '',
      'ДОМ ПРОИГРАЛ. ТЫ — ТОЖЕ.',
      '',
      'КТО-ТО ЕЩЁ ВОЙДЁТ В ЭТУ КОМНАТУ.',
      ''
    ]
  }
};

/* ----------------------------- состояние ------------------------------ */
function randSym() { const v = Math.random(); return v < 0.26 ? '7' : (v < 0.63 ? '6' : 'E'); }
function makeReel(sym) { return { cur: 30, strip: Array.from({ length: 64 }, () => randSym()), init: sym }; }

const G = {
  phase: 'TITLE', t: 0, phaseT: 0,
  blood: 100, dispBlood: 100, chips: 0, spins: 0, bandages: 1,
  breakerUnlocked: false, breakerDone: false,
  bandaged: false, bloodyHand: false,
  power: 1, doorOpen: 0,
  snaps: 0, totalLost: 0,
  muted: false,
  anim: null,
  reels: [makeReel('6'), makeReel('7'), makeReel('E')],
  hand: { rx: 0, ry: 0, lx: 0, ly: 0 },
  particles: [],
  msg: null, announce: null,
  modal: null, ending: null,
  introIdx: 0,
  flash: 0, flashRGB: '255,40,60', shake: 0, payFlash: 0,
  eyesFlash: 0, glitchT: 0, pumpT: 0, hbT: 0,
  hover: null, endT: 0
};

const mouse = { x: -1, y: -1 };

/* --------------------------- вспомогательное --------------------------- */
function say(str, dur = 3.6) {
  const lines = wrap(str, 48);
  G.msg = { lines, t: 0, dur };
}
function announce(str, dur = 3.1) {
  G.announce = { text: str, t: 0, dur };
}
function resetRoom() {
  G.blood = 100; G.dispBlood = 100; G.chips = 0; G.spins = 0; G.bandages = 1;
  G.breakerUnlocked = false; G.breakerDone = false;
  G.bandaged = false; G.bloodyHand = false;
  G.power = 1; G.doorOpen = 0;
  G.snaps = 0; G.totalLost = 0;
  G.anim = null; G.particles = []; G.msg = null; G.announce = null; G.modal = null; G.ending = null;
  G.hover = null; G.endT = 0;
  G.hand = { rx: 0, ry: 0, lx: 0, ly: 0 };
  G.flash = 0; G.shake = 0; G.payFlash = 0; G.eyesFlash = 0; G.glitchT = 0; G.pumpT = 0; G.hbT = 0;
  G.reels.forEach((rl, i) => {
    rl.strip = Array.from({ length: 64 }, () => randSym());
    rl.strip[30] = ['6', '7', 'E'][i];
    rl.cur = 30;
  });
}

function spawnBlood(x, y, n) {
  const cols = [[200, 16, 46], [143, 13, 31], [255, 51, 68], [120, 8, 22]];
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), sp = rnd(40, 190);
    const life = rnd(0.45, 1.0);
    G.particles.push({
      x: x + rnd(-4, 4), y: y + rnd(-3, 3), vx: Math.cos(a) * sp + rnd(-20, 40), vy: Math.sin(a) * sp,
      grav: 430, life, maxLife: life, s: Math.random() < 0.3 ? 2 : 1, col: cols[Math.floor(rnd(0, 4))]
    });
  }
}
function spawnSparks(x, y, n) {
  const cols = [[255, 230, 120], [255, 170, 60], [255, 255, 220]];
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0), sp = rnd(30, 150), life = rnd(0.2, 0.6);
    G.particles.push({
      x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      grav: 300, life, maxLife: life, s: Math.random() < 0.4 ? 2 : 1, col: cols[Math.floor(rnd(0, 3))]
    });
  }
}
function spawnHeal(x, y, n) {
  const cols = [[125, 216, 125], [255, 240, 200], [255, 160, 190]];
  for (let i = 0; i < n; i++) {
    const life = rnd(0.5, 1.0);
    G.particles.push({
      x: x + rnd(-22, 22), y: y + rnd(-14, 14), vx: rnd(-14, 14), vy: rnd(-45, -15),
      grav: -20, life, maxLife: life, s: 2, col: cols[Math.floor(rnd(0, 3))]
    });
  }
}
function spawnDrip() {
  const hx = 394 + 22 + G.hand.rx, hy = 226 + 16 + G.hand.ry;
  const life = 0.7;
  G.particles.push({ x: hx + rnd(-6, 6), y: hy + rnd(-2, 4), vx: rnd(-10, 10), vy: rnd(10, 40), grav: 380, life, maxLife: life, s: 2, col: [200, 16, 46] });
  if (Math.random() < 0.35) sfx.drip();
}

/* ---------------------------- игровые действия -------------------------- */
function evaluate(res) {
  const cnt = { '7': 0, '6': 0, 'E': 0 };
  res.forEach(s => cnt[s]++);
  if (cnt['7'] === 3) return { type: 'jackpot', chips: 0 };
  if (cnt['E'] >= 2) return { type: 'eyes', chips: 0 };
  if (cnt['E'] >= 1) return { type: 'miss', chips: 0 }; // глаз всё портит: пары с глазом не платят
  if (cnt['7'] === 2) return { type: 'pair7', chips: 20 };
  if (cnt['6'] === 2) return { type: 'pair6', chips: 6 };
  return { type: 'miss', chips: 0 };
}

function startSpin() {
  if (G.phase !== 'IDLE') return;
  initAudio(); sfx.uiClick();
  const idx = Math.min(G.spins, SCRIPT.length - 1);
  const lethal = G.blood <= COST;
  const res = lethal ? ['7', '7', 'E'] : SCRIPT[idx];
  G.reels.forEach((rl, i) => {
    rl.strip = Array.from({ length: 64 }, () => randSym());
    rl.strip[30] = res[i];
    rl.cur = 30;
  });
  G.phase = 'ANIM';
  G.anim = {
    type: 'spin', t: 0, idx, lethal, res, outcome: evaluate(res),
    snapped: false, resolved: false, ended: false, deathSnd: false,
    spinStart: 0.55, resolveT: 3.05, stopTimes: [1.35, 1.82, 2.29]
  };
  G.msg = null;
}

function onSnap(a) {
  sfx.snap();
  G.shake = 0.35; G.flash = 0.85; G.flashRGB = '255,30,40';
  const pay = Math.min(G.blood, COST);
  G.blood = Math.max(0, G.blood - COST);
  G.totalLost += pay;
  G.snaps++;
  G.pumpT = 0.9;
  G.bloodyHand = true;
  spawnBlood(284, 206, 34);
}

function updateReelsAnim(a, t) {
  for (let i = 0; i < 3; i++) {
    const rl = G.reels[i]; const st = a.stopTimes[i];
    if (t < a.spinStart) { rl.cur = 30; continue; }
    if (t < st) {
      rl.cur = 30 + (t - a.spinStart) * 34;
      const k3 = Math.floor(rl.cur / 3);
      if (k3 !== a['mod' + i]) { a['mod' + i] = k3; sfx.tick(0.28); }
    } else {
      const u = clamp((t - st) / 0.47, 0, 1);
      rl.cur = 30 - 8 * (1 - u) * (1 - u);
      const k = Math.floor(rl.cur);
      if (u < 1 && k !== a['k' + i]) { a['k' + i] = k; sfx.tick(0.7); }
      if (u >= 1 && !a['ln' + i]) { a['ln' + i] = true; rl.cur = 30; sfx.reelStop(); }
    }
  }
}

function resolveSpin(a) {
  const idx = a.idx, o = a.outcome;
  G.spins = idx + 1;
  if (o.chips > 0) { G.chips += o.chips; G.payFlash = 1.0; }
  if (idx === 0) { announce('ПОЧТИ. ЕЩЁ ОДИН СПИН?'); say('Две семёрки и глаз. Не считается. Капкан сработал.'); sfx.nearMiss(); }
  else if (idx === 1) { sfx.pair(); say('Пара шестёрок. +6 жетонов.'); }
  else if (idx === 2) { sfx.nearMiss(); say('Пусто. Барабаны словно разглядывают тебя.'); }
  else if (idx === 3) { sfx.pairBig(); announce('ВОТ ВИДИШЬ? ТЕБЕ ВЕЗЁТ.'); say('ДВЕ СЕМЁРКИ! +20 жетонов. Удача улыбнулась.'); }
  else if (idx === 4) {
    sfx.eyes(); G.eyesFlash = 1.0; G.glitchT = 0.7; G.shake = 0.4;
    G.breakerUnlocked = true;
    announce('ДОМ СМОТРИТ.', 3.4);
    say('Три глаза. Автомат сбоит... Щиток на стене заискрил - его можно замкнуть.', 4.6);
    spawnSparks(89, 130, 12);
  }
  else if (idx === 5) { sfx.nearMiss(); say('Снова почти. Дом не спешит.'); }
  else if (idx === 6) { sfx.pair(); say('Пара шестёрок. +6 жетонов.'); }
  else if (idx === 7) { sfx.nearMiss(); announce('ПОСЛЕДНИЙ ШАНС.'); say('Две семёрки и глаз. Крови почти не осталось.'); }
}

function startJackpot() {
  G.phase = 'ANIM';
  G.anim = { type: 'jackpot', t: 0, doorSnd: false, ended: false };
  G.power = 1; G.payFlash = 1.6; G.flash = 1.0; G.flashRGB = '255,225,140'; G.shake = 0.4;
  G.msg = null;
  sfx.jackpot(); announce('ДЖЕКПОТ.', 3.4);
  say('Три семёрки. Замок двери щёлкнул.', 3.0);
}

function tryBuy() {
  if (G.phase !== 'IDLE') return;
  if (G.bandages <= 0) { say('Бинтов больше нет. Автомат пуст.'); sfx.deny(); return; }
  if (G.chips < BANDAGE_PRICE) { say('Не хватает жетонов. Бинт стоит 20.'); sfx.deny(); return; }
  sfx.uiClick();
  G.phase = 'ANIM';
  G.anim = { type: 'buy', t: 0, bought: false };
  G.msg = null;
}

function tryBreaker() {
  if (G.phase !== 'IDLE') return;
  if (!G.breakerUnlocked) { say('Щиток заперт. Нужно, чтобы автомат дал сбой.'); sfx.deny(); return; }
  sfx.uiClick();
  G.phase = 'MODAL'; G.modal = 'breaker'; G.msg = null;
}

function confirmBreaker() {
  G.modal = null;
  G.phase = 'ANIM';
  G.anim = { type: 'breaker', t: 0, struck: false, fatal: G.blood < BREAKER_COST, ended: false, doorSnd: false };
  G.msg = null; G.announce = null;
}

function startEnding(name) {
  G.phase = 'ENDING'; G.ending = name; G.endT = 0;
  G.anim = null; G.msg = null; G.announce = null; G.hover = null; G.modal = null;
  G.particles = [];
  if (name === 'broke') G.power = 0.3;
}

function restartFromEnding() {
  const wasLoop = G.ending === 'loop';
  resetRoom();
  G.phase = 'IDLE'; G.phaseT = 0;
  sfx.uiClick();
  if (wasLoop) { announce('ДОБРО ПОЖАЛОВАТЬ ОБРАТНО.', 3.0); say('Новая ставка. Те же барабаны. Те же руки.'); }
  else say('Ты снова в комнате. Автомат ждёт.');
}

/* ------------------------------ обновление ----------------------------- */
function update(dt) {
  G.t += dt; G.phaseT += dt;

  // плавное отображение крови
  G.dispBlood += (G.blood - G.dispBlood) * Math.min(1, dt * 6);
  if (Math.abs(G.dispBlood - G.blood) < 0.2) G.dispBlood = G.blood;

  G.flash = Math.max(0, G.flash - dt * 1.7);
  G.shake = Math.max(0, G.shake - dt);
  G.payFlash = Math.max(0, G.payFlash - dt);
  G.pumpT = Math.max(0, G.pumpT - dt);
  G.eyesFlash = Math.max(0, G.eyesFlash - dt * 1.1);
  G.glitchT = Math.max(0, G.glitchT - dt);

  if (G.msg) { G.msg.t += dt; if (G.msg.t > G.msg.dur) G.msg = null; }
  if (G.announce) { G.announce.t += dt; if (G.announce.t > G.announce.dur) G.announce = null; }

  // гул лампы следует за питанием
  if (AC && humGain) {
    const hv = 0.045 * clamp(G.power, 0, 1);
    if (Math.abs(hv - lastHum) > 0.004) { lastHum = hv; try { humGain.gain.setTargetAtTime(hv, AC.currentTime, 0.1); } catch (e) { /* ignore */ } }
  }

  updateParticles(dt);

  // сердцебиение
  if ((G.phase === 'IDLE' || G.phase === 'ANIM') && G.blood > 0 && G.blood <= 70 && G.power > 0.3) {
    G.hbT += dt;
    const iv = 0.5 + (G.blood / 70) * 0.55;
    if (G.hbT >= iv) { G.hbT = 0; sfx.heart(0.25 + (1 - G.blood / 70) * 0.6); }
  }

  if (G.phase === 'ANIM' && G.anim) updateAnim(dt);
  if (G.phase === 'ENDING') G.endT += dt;

  const h = hitTest(mouse.x, mouse.y);
  G.hover = h;
  const cur = (h && h !== 'modal-other') ? 'pointer' : 'default';
  if (cv.style.cursor !== cur) cv.style.cursor = cur;
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
  }
  G.particles = G.particles.filter(p => p.life > 0 && p.y < 300 && p.x > -24 && p.x < 504);
  // редкие искры от разблокированного щитка
  if (G.breakerUnlocked && !G.breakerDone && (G.phase === 'IDLE' || G.phase === 'ANIM') && Math.random() < dt * 3.5) {
    spawnSparks(89, 130, 1);
  }
}

function updateAnim(dt) {
  const a = G.anim; a.t += dt;
  const t = a.t;

  if (a.type === 'spin') {
    const R = G.hand; const PLAY = [-132, -28];
    // рука тянется к кнопке
    if (t < 0.5) { const p = easeInOut(clamp(t / 0.5, 0, 1)); R.rx = lerp(0, PLAY[0], p); R.ry = lerp(0, PLAY[1], p); }
    else if (t < 0.85) { R.rx = PLAY[0]; R.ry = PLAY[1]; }
    else if (t < 1.3) { const p = easeInOut(clamp((t - 0.85) / 0.45, 0, 1)); R.rx = lerp(PLAY[0], 0, p); R.ry = lerp(PLAY[1], 0, p); }
    else { R.rx = 0; R.ry = 0; }

    if (!a.snapped && t >= 0.5) { a.snapped = true; onSnap(a); }

    updateReelsAnim(a, t);

    // капли с руки после капкана
    if (t > 0.86 && t < 1.8) {
      a.dripAcc = (a.dripAcc || 0) + dt;
      if (a.dripAcc > 0.085) { a.dripAcc = 0; spawnDrip(); }
    }

    if (a.lethal) {
      if (t > 0.55) G.power = Math.max(0.16, 1 - (t - 0.55) * 0.55);
      if (!a.deathSnd && t >= 0.9) { a.deathSnd = true; sfx.death(); }
      if (t >= 2.35 && !a.ended) { a.ended = true; startEnding('broke'); }
      return;
    }

    // сбой питания после «ДОМ СМОТРИТ» с последующим восстановлением
    if (a.idx === 4 && a.resolved) {
      const e = t - a.resolveT;
      if (e < 0.7) G.power = 0.35 + 0.45 * (Math.sin(e * 42) > 0 ? 1 : 0.15);
      else G.power = Math.min(1, G.power + dt * 1.4);
      if (e < 1.2 && Math.random() < dt * 14) spawnSparks(89, 130, 1);
    }

    if (!a.resolved && t >= a.resolveT) {
      a.resolved = true;
      if (a.idx === SCRIPT.length - 1) { G.spins = a.idx + 1; startJackpot(); return; }
      resolveSpin(a);
    }
    if (a.resolved && t >= a.resolveT + 0.65) { G.phase = 'IDLE'; G.anim = null; }
  }

  else if (a.type === 'buy') {
    const BUY = [-10, -34]; const R = G.hand;
    if (t < 0.4) { const p = easeInOut(t / 0.4); R.rx = lerp(0, BUY[0], p); R.ry = lerp(0, BUY[1], p); }
    else if (t < 0.62) { R.rx = BUY[0]; R.ry = BUY[1] + (Math.sin((t - 0.4) * 40) > 0 ? 1 : 0); }
    else if (t < 1.05) { const p = easeInOut(clamp((t - 0.62) / 0.43, 0, 1)); R.rx = lerp(BUY[0], 0, p); R.ry = lerp(BUY[1], 0, p); }
    else { R.rx = 0; R.ry = 0; }
    if (!a.bought && t >= 0.4) {
      a.bought = true;
      G.chips -= BANDAGE_PRICE; G.bandages -= 1;
      G.blood = Math.min(MAX_BLOOD, G.blood + BANDAGE_HEAL);
      G.totalLost = Math.max(0, G.totalLost - BANDAGE_HEAL);
      G.bandaged = true; G.bloodyHand = false;
      sfx.bandage(); spawnHeal(406, 126, 16);
      say('Бинт. +15 крови. Дом щедр, пока ты платишь.');
    }
    if (t >= 1.1) { G.phase = 'IDLE'; G.anim = null; }
  }

  else if (a.type === 'breaker') {
    const BRK = [25, -96]; const L = G.hand;
    if (t < 0.5) { const p = easeInOut(t / 0.5); L.lx = lerp(0, BRK[0], p); L.ly = lerp(0, BRK[1], p); }
    else if (t < 0.66) { L.lx = BRK[0]; L.ly = BRK[1]; }
    else if (t < 1.15) { const p = easeInOut(clamp((t - 0.66) / 0.49, 0, 1)); L.lx = lerp(BRK[0], 0, p); L.ly = lerp(BRK[1], 0, p); }
    else { L.lx = 0; L.ly = 0; }

    if (!a.struck && t >= 0.5) {
      a.struck = true;
      G.breakerDone = true; G.bloodyHand = true;
      sfx.spark(); sfx.powerDown();
      G.flash = 1.0; G.flashRGB = a.fatal ? '255,90,70' : '200,230,255'; G.shake = 0.6;
      spawnSparks(89, 134, 42);
      if (a.fatal) G.blood = 0;
      else { G.blood = Math.max(0, G.blood - BREAKER_COST); G.totalLost += BREAKER_COST; }
    }
    if (a.struck) {
      const e = t - 0.5;
      let p = 1 - e / 0.9;
      if (e < 0.55) p += 0.28 * Math.sin(e * 55);
      G.power = clamp(p, 0, 1);
      if (e < 1.1 && Math.random() < dt * 30) spawnSparks(89, 134, 1);
      if (e > 1.4) {
        if (!a.doorSnd) { a.doorSnd = true; sfx.door(); }
        G.doorOpen = easeInOut(clamp((e - 1.4) / 1.5, 0, 1));
      }
      if (t >= 4.0 && !a.ended) { a.ended = true; startEnding(a.fatal ? 'pyrrhic' : 'truth'); }
    }
  }

  else if (a.type === 'jackpot') {
    G.power = 1;
    if (t >= 0.9) {
      if (!a.doorSnd) { a.doorSnd = true; sfx.door(); }
      G.doorOpen = easeInOut(clamp((t - 0.9) / 1.3, 0, 1));
    }
    if (t >= 3.7 && !a.ended) {
      a.ended = true;
      resetRoom();
      startEnding('loop');
    }
  }
}

/* ------------------------------ ввод ---------------------------------- */
function hitTest(x, y) {
  if (x < 0 || y < 0) return null;
  if (x >= 452 && x <= 474 && y >= 4 && y <= 20) return 'mute';
  if (G.phase === 'TITLE' || G.phase === 'INTRO') return 'advance';
  if (G.phase === 'ENDING') {
    if (G.endT > 0.6 && x >= 130 && x <= 350 && y >= 212 && y <= 238) return 'restart';
    return null;
  }
  if (G.phase === 'MODAL') {
    if (x >= 116 && x <= 236 && y >= 162 && y <= 188) return 'confirm';
    if (x >= 244 && x <= 364 && y >= 162 && y <= 188) return 'cancel';
    if (x < 100 || x > 380 || y < 66 || y > 208) return 'cancel';
    return 'modal-other';
  }
  if (G.phase === 'IDLE') {
    if (x >= 238 && x <= 328 && y >= 182 && y <= 234) return 'play';
    if (x >= 360 && x <= 452 && y >= 186 && y <= 220) return 'buy';
    if (x >= 66 && x <= 112 && y >= 110 && y <= 164) return 'breaker';
  }
  return null;
}

function toggleMute() {
  G.muted = !G.muted;
  if (master) master.gain.value = G.muted ? 0 : 0.85;
}

function handleClick(h) {
  if (h === 'mute') { initAudio(); toggleMute(); sfx.uiClick(); return; }
  if (G.phase === 'TITLE') {
    initAudio(); sfx.uiClick();
    G.phase = 'INTRO'; G.introIdx = 0; G.phaseT = 0;
    return;
  }
  if (G.phase === 'INTRO') {
    initAudio(); sfx.uiClick();
    G.introIdx++;
    if (G.introIdx >= INTRO.length) {
      G.phase = 'IDLE'; G.phaseT = 0;
      announce('ХОЧЕШЬ ВЫЙТИ? СЫГРАЙ.');
      say('Щёлкни по кнопке «ИГРАТЬ». Один спин — 12 крови.', 4.6);
    }
    return;
  }
  if (G.phase === 'IDLE') {
    if (h === 'play') startSpin();
    else if (h === 'buy') tryBuy();
    else if (h === 'breaker') tryBreaker();
    return;
  }
  if (G.phase === 'MODAL') {
    if (h === 'confirm') { sfx.uiClick(); confirmBreaker(); }
    else if (h === 'cancel') { sfx.uiClick(); G.modal = null; G.phase = 'IDLE'; }
    return;
  }
  if (G.phase === 'ENDING') {
    if (h === 'restart') restartFromEnding();
  }
}

function toGame(e) {
  const rect = cv.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
}
cv.addEventListener('pointermove', e => { const p = toGame(e); mouse.x = p.x; mouse.y = p.y; });
cv.addEventListener('pointerleave', () => { mouse.x = -1; mouse.y = -1; });
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  const p = toGame(e); mouse.x = p.x; mouse.y = p.y;
  handleClick(hitTest(p.x, p.y));
});
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'm' || k === 'ь') { initAudio(); toggleMute(); return; }
  if (k === ' ' || k === 'enter') {
    e.preventDefault(); initAudio();
    if (G.phase === 'TITLE') handleClick('advance');
    else if (G.phase === 'INTRO') handleClick('advance');
    else if (G.phase === 'IDLE') startSpin();
    else if (G.phase === 'ENDING' && G.endT > 0.6) restartFromEnding();
  }
});

/* ================================ РЕНДЕР ================================ */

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
  // рама
  r(10, 104, 52, 5, '#3a2a12'); r(10, 109, 4, 107, '#3a2a12'); r(58, 109, 4, 107, '#3a2a12');
  // табличка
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
  const hov = G.hover === 'breaker' && G.phase === 'IDLE';
  prect(69, 111, 40, 46, 3, hov ? '#ffe066' : '#23272c');
  r(72, 114, 34, 40, '#7b838c'); r(72, 114, 34, 2, '#a6afb8'); r(72, 150, 34, 4, '#5b626a');
  r(72, 114, 1, 40, '#939ba4'); r(105, 114, 1, 40, '#666d75');
  // знак опасности
  for (let k = 0; k < 9; k++) { const half = Math.floor((k + 1) / 2); r(83 - half, 126 + k, half * 2 + 1, 1, '#f2c93a'); }
  r(83, 129, 1, 3, '#2a1f0a'); r(83, 133, 1, 1, '#2a1f0a');
  // рычаг
  r(96, 121, 4, 18, '#3c4249');
  r(95, 121, 6, 3, '#23272c'); r(95, 136, 6, 3, '#23272c');
  const ly = G.breakerDone ? 132 : (G.breakerUnlocked ? 117 : 127);
  const lvCol = G.breakerDone ? '#3a3f45' : (G.breakerUnlocked ? '#e0483a' : '#70787f');
  r(93, ly, 10, 9, '#23272c'); r(94, ly + 1, 8, 7, lvCol);
  if (G.breakerUnlocked && !G.breakerDone) r(95, ly + 1, 4, 2, '#ff8a70');
  // подпись
  r(74, 156, 30, 10, '#241708');
  text('ЩИТОК', 89, 158, hov ? '#ffe066' : '#c9a25a', 1, 'center');
}

function drawRoom() {
  const t = G.t;
  // потолок
  r(0, 0, W, 26, '#a48c48');
  for (let x = 0; x < W; x += 48) r(x, 0, 1, 26, '#877236');
  r(0, 13, W, 1, '#877236');
  const live = G.power > 0.5;
  const fl = live ? (0.78 + 0.22 * Math.sin(t * 29) * Math.sin(t * 3.1)) : 0.15;
  drawPanel(132, 4, 84, 17, fl);
  drawPanel(292, 4, 84, 17, live ? fl * (0.9 + 0.1 * Math.sin(t * 17)) : 0.12);
  r(0, 24, W, 2, '#5f4f22');

  // стена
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

  // плинтус
  r(0, 210, W, 6, '#8a6f2e'); r(0, 210, W, 1, '#b0913f'); r(0, 215, W, 1, '#4a3a16');

  // ковёр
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

function drawReels() {
  const cols = [142, 204, 266];
  const cy = 122, rowH = 30;
  for (let i = 0; i < 3; i++) {
    const x0 = cols[i], w = 56, rl = G.reels[i], cur = rl.cur;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 77, w, 90); ctx.clip();
    r(x0, 77, w, 90, '#fbe9f0');
    r(x0, 77, w, 30, '#f1cfdc');
    r(x0, 137, w, 30, '#f1cfdc');
    r(x0, 77, 2, 90, '#e2b6c8'); r(x0 + w - 2, 77, 2, 90, '#e2b6c8');
    const j0 = Math.floor(cur) - 2, j1 = Math.floor(cur) + 2;
    for (let j = j0; j <= j1; j++) {
      const idx = ((j % 64) + 64) % 64;
      const sy = Math.round(cy + (j - cur) * rowH);
      ctx.drawImage(SPR[rl.strip[idx]], Math.round(x0 + w / 2) - 9, sy - 11);
    }
    r(x0, 77, w, 3, 'rgba(70,15,40,0.28)');
    r(x0, 164, w, 3, 'rgba(70,15,40,0.28)');
    ctx.restore();
  }
  // линия выигрыша
  r(134, 120, 4, 4, '#c8102e'); r(322, 120, 4, 4, '#c8102e');
  r(198, 121, 6, 2, '#c8102e'); r(260, 121, 6, 2, '#c8102e');
  if (G.payFlash > 0) {
    const al = clamp(G.payFlash, 0, 1);
    r(142, 120, 180, 4, `rgba(255,215,90,${0.55 * al})`);
    r(142, 121, 180, 2, `rgba(255,255,230,${0.8 * al})`);
  }
}

function drawTube() {
  const route = [[322, 207], [350, 207], [350, 164], [358, 164]];
  const seg = (x, y, w, h, c) => r(x, y, w, h, c);
  // внешняя тёмная оболочка
  seg(322, 206, 30, 6, '#22060e'); seg(348, 165, 6, 45, '#22060e'); seg(350, 162, 10, 6, '#22060e');
  // внутренняя трубка
  seg(323, 208, 28, 2, '#7d0e1e'); seg(350, 166, 2, 42, '#7d0e1e'); seg(351, 164, 8, 2, '#7d0e1e');
  if (G.pumpT > 0 && G.power > 0.3) {
    // бегущая кровь по трубке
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
  const hov = G.hover === 'play' && G.phase === 'IDLE';
  const bx = 256, by = 199, bw = 56, bh = 20;
  prect(bx - 2, by - 2, bw + 4, bh + 4, 4, '#2a050b');
  prect(bx, by, bw, bh, 3, hov ? '#ff3f4e' : '#d6202f');
  r(bx + 3, by + 1, bw - 6, 2, hov ? '#ffa0a6' : '#ff7070');
  r(bx + 3, by + bh - 3, bw - 6, 2, '#8f0f1c');
  text('ИГРАТЬ', 284, 205, '#fff4f2', 1, 'center');
  if (hov) { r(bx - 2, by - 2, bw + 4, 1, '#ffe066'); r(bx - 2, by + bh + 1, bw + 4, 1, '#ffe066'); }
}

function trapClosed() {
  const a = G.anim;
  if (!a || a.type !== 'spin') return 0;
  const t = a.t;
  if (t < 0.5) return 0;
  if (t < 0.57) return (t - 0.5) / 0.07;
  if (t < 0.84) return 1;
  if (t < 0.98) return 1 - (t - 0.84) / 0.14;
  return 0;
}

// челюсти капкана рисуются поверх руки
function drawJaws() {
  const closed = trapClosed();
  const jd = Math.round(closed * 12);
  // капли и пятна на панели (появляются с каждым щелчком)
  for (const p of DECOR.trapSplats) if (G.snaps >= p[3]) r(p[0], p[1], p[4], p[4], p[2]);
  // стойки-петли
  r(242, 190, 7, 40, '#22252a'); r(244, 192, 3, 36, '#8b939c'); r(244, 195, 3, 3, '#d0d6dc'); r(244, 221, 3, 3, '#4a5058');
  r(317, 190, 7, 40, '#22252a'); r(319, 192, 3, 36, '#8b939c'); r(319, 195, 3, 3, '#d0d6dc'); r(319, 221, 3, 3, '#4a5058');
  // верхняя челюсть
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
  // нижняя челюсть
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

function drawMachine() {
  const t = G.t;
  const powered = G.power;
  drawPool();
  // тень и розовое отражение на ковре
  prect(112, 238, 242, 12, 6, 'rgba(8,4,6,0.5)');
  prect(140, 244, 184, 9, 4, 'rgba(233,140,178,0.14)');

  // корпус
  prect(114, 42, 236, 206, 16, '#2a0d1c');
  prect(118, 46, 228, 198, 12, '#e98cb2');
  r(125, 52, 3, 180, '#f3a9c6');
  r(340, 56, 3, 176, '#c86a95');
  r(128, 238, 208, 4, '#c86a95');
  r(130, 49, 180, 2, '#f7b9d1');
  // заклёпки
  [[126, 56], [337, 56], [126, 236], [337, 236]].forEach(([x, y]) => { r(x, y, 3, 3, '#8f4568'); r(x, y, 1, 1, '#f3a9c6'); });

  // вывеска
  r(144, 52, 176, 19, '#2a0d1c'); r(146, 54, 172, 15, '#1a0710');
  const bulbsOn = powered > 0.5;
  for (let i = 0; i < 3; i++) {
    const litL = bulbsOn && ((Math.floor(t * 6) + i) % 2 === 0);
    const litR = bulbsOn && ((Math.floor(t * 6) + i + 1) % 2 === 0);
    r(152 + i * 6, 59, 4, 4, litL ? '#fff2a8' : (bulbsOn ? '#8a5a2a' : '#3a2530'));
    r(298 + i * 6, 59, 4, 4, litR ? '#fff2a8' : (bulbsOn ? '#8a5a2a' : '#3a2530'));
  }
  let mcol = '#5a3a48';
  if (powered > 0.5) mcol = (Math.sin(t * 6) > -0.85 && powered > 0.99) || powered < 0.99 ? '#ffe066' : '#b38a3a';
  text('ДЖЕКПОТ', 234, 58, mcol, 1, 'center');

  // рамка барабанов
  prect(130, 68, 204, 106, 6, '#2a0d1c');
  r(134, 72, 196, 98, '#1d0812');
  drawReels();
  // блик стекла
  r(142, 77, 180, 2, 'rgba(255,255,255,0.32)');
  r(142, 79, 2, 86, 'rgba(255,255,255,0.14)');

  // таблица выплат
  r(127, 181, 110, 52, '#2a0d1c'); r(129, 183, 106, 48, '#1d0812');
  r(129, 183, 106, 1, '#3f1a2c');
  text('777 — ВЫХОД', 134, 188, '#ffe066', 1, 'left');
  text('ДВЕ 7 — +20', 134, 198, '#ffd9e6', 1, 'left');
  text('ДВЕ 6 — +6', 134, 208, '#ffd9e6', 1, 'left');
  text('ГЛАЗ — МИМО', 134, 218, '#ff8fa6', 1, 'left');

  drawTube();
  drawTrapBack();

  // затемнение при потере питания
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
  const canBuy = G.bandages > 0 && G.chips >= BANDAGE_PRICE;
  const hovBuy = G.hover === 'buy' && G.phase === 'IDLE';
  prect(352, 236, 108, 10, 5, 'rgba(8,4,6,0.45)');

  // верхняя крышка
  prect(364, 72, 84, 22, 4, '#2a251f'); prect(366, 74, 80, 18, 3, '#efe9d6');
  r(370, 79, 72, 1, '#cfc7b2'); r(370, 88, 72, 1, '#cfc7b2');

  // корпус
  prect(354, 86, 104, 158, 4, '#2a251f');
  r(358, 90, 96, 150, '#ded8c4');
  r(358, 90, 96, 2, '#f2ecd9'); r(358, 236, 96, 4, '#bfb7a1');
  r(450, 92, 4, 144, '#c6bfaa'); r(358, 92, 2, 144, '#ece6d3');
  [[363, 95], [447, 95], [363, 233], [447, 233]].forEach(([bx, by]) => r(bx, by, 2, 2, '#7a7362'));

  // название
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

  // кровь
  if (powered > 0.45) text('КРОВЬ ' + Math.round(G.dispBlood), 406, 152, '#2a251f', 1, 'center');
  else text('НЕТ СВЯЗИ', 406, 152, '#a01828', 1, 'center');
  r(360, 162, 92, 10, '#2a251f');
  const segsOn = powered > 0.45 ? Math.ceil(G.dispBlood / 10 - 0.001) : 0;
  for (let i = 0; i < 10; i++) {
    const on = i < segsOn;
    r(362 + i * 9, 164, 7, 6, on ? (G.dispBlood <= 20 ? '#ff3b4a' : '#d6152e') : '#cbc2ac');
    if (on) r(363 + i * 9, 165, 5, 1, '#ff8a94');
  }

  // жетоны
  pcircle(375, 181, 5, '#2a251f'); pcircle(375, 181, 4, '#f2c93a'); r(374, 180, 2, 2, '#fff0a0');
  text('ЖЕТОНЫ ' + G.chips, 384, 178, '#2a251f', 1, 'left');

  r(360, 189, 92, 1, '#2a251f'); r(360, 190, 92, 1, '#f2ecd9');

  // кнопка бинта
  const off = !canBuy || powered < 0.45;
  const bcol = off ? '#a39e90' : (hovBuy ? '#e6514a' : '#c23a3a');
  prect(362, 193, 88, 27, 4, '#2a251f');
  prect(364, 195, 84, 23, 3, bcol);
  if (!off) { r(367, 196, 78, 2, hovBuy ? '#ff9a90' : '#e06a60'); r(367, 213, 78, 2, '#7d1f20'); }
  text('БИНТ 20', 406, 203, off ? '#5f5a50' : '#fff4ee', 1, 'center');

  // статус
  if (G.bandages > 0) text('В НАЛИЧИИ: ' + G.bandages, 406, 223, (powered > 0.45 ? '#3a2a1f' : '#6b665c'), 1, 'center');
  else text('ПУСТО', 406, 223, '#8a2020', 1, 'center');

  // лоток выдачи
  r(370, 232, 72, 9, '#2a251f'); r(372, 234, 68, 5, '#14100c');
  if (G.bandages > 0) { r(395, 235, 22, 4, '#efe7d6'); r(395, 237, 22, 1, '#b9ad94'); }

  // брызги
  for (const p of DECOR.exchSplats) r(p[0], p[1], 1, 1, p[2]);

  if (powered < 0.999) {
    const a = (1 - clamp(powered, 0, 1)) * 0.72;
    prect(366, 74, 80, 18, 3, `rgba(8,5,10,${a})`);
    r(358, 90, 96, 150, `rgba(8,5,10,${a})`);
  }
}

/* --------------------------------- руки --------------------------------- */
const SKIN = '#d9a273', SKIN_D = '#b47c52', HOUT = '#2e1a12', SLV = '#3d4b3f', SLV_D = '#2a342c';

function drawHandArt(o) {
  // рукав
  r(2, 41, 42, 8, HOUT); r(4, 42, 38, 7, SLV); r(4, 45, 38, 2, SLV_D); r(9, 42, 2, 7, SLV_D); r(33, 42, 2, 7, SLV_D);
  // ладонь
  prect(5, 21, 34, 22, 4, HOUT); prect(6, 22, 32, 20, 3, SKIN);
  r(9, 39, 26, 2, SKIN_D);
  // пальцы
  const fingers = [{ x: 9, tip: 10, lean: -2 }, { x: 16, tip: 6, lean: -1 }, { x: 23, tip: 8, lean: 0 }, { x: 30, tip: 12, lean: 2 }];
  for (const f of fingers) {
    const h = 28 - f.tip;
    for (let k = 0; k < h; k++) {
      const off = Math.round(f.lean * (1 - k / (h - 1)));
      const x = f.x + off, y = f.tip + k;
      r(x - 1, y, 8, 1, HOUT); r(x, y, 6, 1, SKIN);
      if (k === 0) { r(x - 1, y - 1, 8, 1, HOUT); r(x, y - 1, 6, 1, SKIN); r(x + 1, y - 2, 4, 1, HOUT); r(x + 2, y - 2, 2, 1, SKIN); }
    }
    r(f.x + 1, 25, 4, 1, SKIN_D);
  }
  // большой палец слева
  for (let k = 0; k < 15; k++) {
    const yy = 23 + k, cx = 1 + Math.round(k * 0.5);
    r(cx - 1, yy, 9, 1, HOUT); r(cx, yy, 7, 1, SKIN);
    if (k === 0) { r(cx, yy - 1, 7, 1, HOUT); r(cx + 1, yy - 1, 5, 1, SKIN); }
  }
  r(4, 28, 4, 1, SKIN_D);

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
}

function drawHands() {
  const R = G.hand;
  // правая рука
  ctx.save();
  ctx.translate(Math.round(394 + R.rx), Math.round(226 + R.ry));
  drawHandArt({ bandage: G.bandaged, bloody: G.bloodyHand });
  ctx.restore();
  // левая рука (зеркальная)
  ctx.save();
  ctx.translate(Math.round(42 + 44 + R.lx), Math.round(226 + R.ly));
  ctx.scale(-1, 1);
  drawHandArt({ bandage: false, bloody: false });
  ctx.restore();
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
  if (G.blood < 45) {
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
  // лёгкая виньетка
  const g = ctx.createRadialGradient(240, 135, 130, 240, 135, 330);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function drawHUD() {
  // кровь
  r(4, 4, 128, 15, 'rgba(12,6,10,0.62)');
  r(8, 8, 92, 7, '#2a0a14');
  const bw = Math.round(90 * clamp(G.dispBlood / 100, 0, 1));
  if (bw > 0) {
    r(9, 9, bw, 5, G.dispBlood <= 20 ? '#ff3b4a' : '#d6152e');
    r(9, 9, bw, 1, '#ff8a94');
  }
  text(String(Math.round(G.blood)), 104, 8, G.blood <= 20 ? '#ff6a76' : '#ffd9e6', 1, 'left');
  // жетоны
  r(344, 4, 104, 15, 'rgba(12,6,10,0.62)');
  pcircle(355, 11, 4, '#2a251f'); pcircle(355, 11, 3, '#f2c93a'); r(354, 10, 2, 2, '#fff0a0');
  text('ЖЕТОНЫ ' + G.chips, 362, 8, '#ffe9a8', 1, 'left');

  // звук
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

function drawAnnounce() {
  const a = G.announce; if (!a) return;
  const full = a.text.toUpperCase();
  const n = Math.min(full.length, Math.floor(a.t / 0.03) + 1);
  const shown = full.slice(0, n);
  const bw = textW(full, 2) + 20;
  const x = Math.round(240 - bw / 2);
  const al = Math.max(0, Math.min(1, Math.min(a.t / 0.12, (a.dur - a.t) / 0.25)));
  ctx.globalAlpha = al;
  r(x, 21, bw, 21, 'rgba(18,4,12,0.9)');
  r(x, 21, bw, 1, '#c8102e'); r(x, 41, bw, 1, '#c8102e');
  text(shown, x + 10, 25, '#ffd6e2', 2, 'left');
  ctx.globalAlpha = 1;
}

function drawBottomText() {
  let lines = null, col = '#f6ecd8', alpha = 1;
  if (G.msg) {
    lines = G.msg.lines; const remain = G.msg.dur - G.msg.t;
    if (remain < 0.35) alpha = clamp(remain / 0.35, 0, 1);
  } else if (G.phase === 'IDLE' && G.hover) {
    col = '#e2d2b0';
    if (G.hover === 'play') lines = wrap('СПИН — 12 КРОВИ. КНОПКА С СЮРПРИЗОМ.', 48);
    else if (G.hover === 'buy') {
      if (G.bandages <= 0) lines = wrap('БИНТОВ БОЛЬШЕ НЕТ.', 48);
      else if (G.chips < BANDAGE_PRICE) lines = wrap('БИНТ: +15 КРОВИ ЗА 20 ЖЕТОНОВ. НЕ ХВАТАЕТ ЖЕТОНОВ.', 48);
      else lines = wrap('БИНТ: +15 КРОВИ ЗА 20 ЖЕТОНОВ.', 48);
    }
    else if (G.hover === 'breaker') {
      if (!G.breakerUnlocked) lines = wrap('ЩИТОК ЗАПЕРТ. НУЖНО, ЧТОБЫ АВТОМАТ ДАЛ СБОЙ.', 48);
      else lines = wrap('ЩИТОК: ЗАМКНУТЬ ЦЕПЬ КРОВЬЮ (-30 КРОВИ).', 48);
    }
  }
  if (!lines || !lines.length) return;
  const lh = 9;
  let mw = 0; for (const l of lines) mw = Math.max(mw, l.length);
  const bw = mw * 6 + 14, bh = lines.length * lh + 6;
  const x = Math.round(240 - bw / 2), y = 268 - bh;
  ctx.globalAlpha = alpha;
  r(x, y, bw, bh, 'rgba(12,6,10,0.82)');
  r(x, y, bw, 1, 'rgba(200,16,46,0.55)');
  for (let i = 0; i < lines.length; i++) text(lines[i], 240, y + 4 + i * lh, col, 1, 'center');
  ctx.globalAlpha = 1;
}

/* --------------------------- экраны и оверлеи --------------------------- */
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
  text('ПИКСЕЛЬНЫЙ ХОРРОР-ПРОТОТИП', 240, 126, '#f2a7c3', 1, 'center');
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
  // индикатор шагов
  for (let i = 0; i < INTRO.length; i++) {
    const on = i <= G.introIdx;
    pcircle(240 - (INTRO.length - 1) * 6 + i * 12, 222, 2, on ? '#ff9cc2' : '#4a2a3a');
  }
  const bl = 0.5 + 0.5 * Math.sin(G.t * 4);
  text('ДАЛЕЕ >', 462, 252, '#ffd9e6', 1, 'right', clamp(bl, 0.3, 1));
  text('НАЖМИ В ЛЮБОМ МЕСТЕ', 18, 252, '#7a6a7a', 1, 'left');
}

function drawModal() {
  r(0, 0, W, H, 'rgba(6,3,8,0.68)');
  prect(100, 66, 280, 142, 4, '#2a0d1c'); prect(102, 68, 276, 138, 3, '#1a0a14');
  r(106, 71, 268, 1, '#3f1a2c');
  text('ЗАМКНУТЬ ЦЕПЬ?', 240, 80, '#ffe066', 2, 'center');
  text('АВТОМАТ ПИТАЕТСЯ ТВОЕЙ КРОВЬЮ.', 240, 106, '#efe6d2', 1, 'center');
  text('ЧТОБЫ ВЫЖЕЧЬ ЕГО, НУЖНО ОТДАТЬ', 240, 118, '#efe6d2', 1, 'center');
  text('ЕЩЁ 30 КРОВИ. НАВСЕГДА.', 240, 130, '#efe6d2', 1, 'center');
  const fatal = G.blood < BREAKER_COST;
  if (fatal) text('У ТЕБЯ ' + Math.round(G.blood) + ' КРОВИ. ТЫ МОЖЕШЬ НЕ ВЫЖИТЬ.', 240, 146, '#ff6a6a', 1, 'center');
  else text('У ТЕБЯ ' + Math.round(G.blood) + ' КРОВИ. ЭТОГО ХВАТИТ.', 240, 146, '#9fe8a0', 1, 'center');
  // кнопки
  const hov = G.hover;
  prect(114, 160, 124, 30, 4, '#2a050b'); prect(116, 162, 120, 26, 3, hov === 'confirm' ? '#ff3f4e' : '#d6202f');
  r(119, 163, 114, 2, '#ff8a90');
  text('ЗАМКНУТЬ', 176, 168, '#fff4f2', 2, 'center');
  prect(242, 160, 124, 30, 4, '#2a050b'); prect(244, 162, 120, 26, 3, hov === 'cancel' ? '#8a7a66' : '#5f5446');
  r(247, 163, 114, 2, '#a89880');
  text('НАЗАД', 304, 168, '#fff4f2', 2, 'center');
}

function drawEnding() {
  const E = ENDINGS[G.ending]; if (!E) return;
  r(0, 0, W, H, 'rgba(6,3,8,0.82)');
  if (G.ending === 'broke' || G.ending === 'pyrrhic') r(0, 0, W, H, 'rgba(70,0,10,0.30)');
  if (G.ending === 'loop') {
    const g = ctx.createRadialGradient(240, 60, 10, 240, 60, 240);
    g.addColorStop(0, 'rgba(255,224,102,0.14)'); g.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (G.ending === 'truth') {
    const g = ctx.createRadialGradient(240, 60, 10, 240, 60, 240);
    g.addColorStop(0, 'rgba(159,232,255,0.12)'); g.addColorStop(1, 'rgba(159,232,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  text(E.title, 243, 23, 'rgba(0,0,0,0.75)', 3, 'center');
  text(E.title, 240, 20, E.color, 3, 'center');
  r(200, 46, 80, 1, E.color);
  const lines = E.lines;
  let lastNonEmpty = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i]) lastNonEmpty = i;
  let y = 58;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l) {
      let col = '#efe6d2';
      if (l.indexOf('«') !== -1 || l.indexOf('ДОМ НЕ ВСЕГДА') !== -1 || l.indexOf('ДОМ ПРОИГРАЛ') !== -1 || l.indexOf('НОВАЯ СТАВКА') !== -1) col = '#ffe066';
      if (i === lastNonEmpty) col = '#ff9cc2';
      text(l, 241, y + 1, 'rgba(0,0,0,0.6)', 2, 'center');
      text(l, 240, y, col, 2, 'center');
    }
    y += 16;
  }
  // кнопка
  if (G.endT > 0.6) {
    const hov = G.hover === 'restart';
    prect(128, 210, 224, 30, 4, '#2a0d1c');
    prect(130, 212, 220, 26, 3, hov ? '#ff9cc2' : '#3a1528');
    if (!hov) { r(134, 214, 212, 1, '#6b2a48'); r(134, 235, 212, 1, '#22091a'); }
    text(E.btn, 240, 218, hov ? '#1d0812' : '#ffe9a8', 2, 'center');
  }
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
  drawMachine();
  drawExchanger();
  drawHands();
  drawJaws();
  drawParticles();
  ctx.restore();

  drawBloodOverlay();
  drawGlitch();
  drawFlash();
  drawPost();

  const inGame = (G.phase !== 'TITLE' && G.phase !== 'INTRO' && G.phase !== 'ENDING');
  if (inGame) {
    drawHUD();
    drawAnnounce();
    drawBottomText();
  } else {
    // только иконка звука
    drawHUDMuteOnly();
  }

  if (G.phase === 'TITLE') drawTitle();
  else if (G.phase === 'INTRO') drawIntro();
  else if (G.phase === 'MODAL') drawModal();
  else if (G.phase === 'ENDING') drawEnding();
  else {
    if (G.anim && G.anim.type === 'jackpot') {
      const w = clamp((G.anim.t - 2.5) / 1.2, 0, 1);
      if (w > 0) r(0, 0, W, H, `rgba(255,235,245,${w})`);
    }
  }
}

function drawHUDMuteOnly() {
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

resetRoom();
G.phase = 'TITLE';
requestAnimationFrame(frame);

// отладочный хук (для локальных тестов): ?dbg=<js-выражение>
const qs = new URLSearchParams(location.search);
if (qs.get('dbg')) {
  try { (0, eval)(qs.get('dbg')); } catch (err) { console.error('dbg error', err); }
}

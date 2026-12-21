'use strict';
/* =====================================================================
   game.js — состояние, правила, анимации, ввод
   ===================================================================== */

/* ----------------------------- состояние ------------------------------ */
function randSym() { const v = Math.random(); return v < 0.30 ? '7' : (v < 0.58 ? '6' : (v < 0.77 ? 'E' : 'D')); }
function pickSym(w) { const r0 = Math.random(); let acc = 0; for (const k in w) { acc += w[k]; if (r0 < acc) return k; } return 'D'; }
function makeReel(sym) { return { cur: 30, strip: Array.from({ length: 64 }, () => randSym()), init: sym }; }

const G = {
  phase: 'TITLE', t: 0, phaseT: 0,
  floor: 1, blood: 100, dispBlood: 100, chips: 0, bandages: P.BANDAGES_PER_FLOOR,
  items: {}, itemOrder: [], iconCharges: 0, waferCount: 0,
  bank: 0, meter: 0, special: null, lastSpecial: null, scriptIdx: 0,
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
  modal: null, modalReturn: null, ending: null,
  introIdx: 0, endT: 0,
  reward: null, boss: null, dialog: null, cap: null,
  bossDefeated: false, deathPending: null,
  flash: 0, flashRGB: '255,40,60', shake: 0, payFlash: 0,
  eyesFlash: 0, glitchT: 0, pumpT: 0, hbT: 0,
  hover: null,
  stats: { spins: 0, items: 0, maxFloor: 1 }
};

const mouse = { x: -1, y: -1 };

/* ------------------------- предметы и производные ---------------------- */
const it = k => G.items[k] || 0;
function faith() { return (it('wafer') + it('icon')) - (it('candle') + it('double')); }
function costBase() { return Math.max(P.COST_MIN, P.COST_BASE + (G.floor - 1) * P.COST_STEP - P.KNUCKLE_DISC * it('knuckles')); }
function waferNeed() { return Math.max(3, Math.ceil(P.WAFER_BASE / Math.max(1, it('wafer')))); }
function waferArmed() { return it('wafer') > 0 && G.waferCount >= waferNeed(); }
function bankFull() { return G.bank >= P.BANK_TARGET; }
function specialType() { return faith() < 0 ? 'demon' : 'angel'; }
function canPlay() {
  if (G.deathPending) return false;
  return G.phase === 'IDLE' || (G.phase === 'BOSS' && G.boss && G.boss.stage === 'fight' && !G.dialog);
}

function planSpin() {
  const jackpotSpin = bankFull();
  const special = jackpotSpin ? null : G.special;
  const free = waferArmed();
  let cost = costBase();
  if (it('double') > 0) cost *= P.DOUBLE_MULT;
  if (special === 'demon') cost = Math.round(cost * P.DEMON_COST);
  if (special === 'angel' || free || jackpotSpin) cost = 0;
  return { jackpotSpin, special, free, cost, double: it('double') > 0 };
}

function evaluateSpin(res, plan) {
  const cnt = { '7': 0, '6': 0, 'E': 0, 'D': 0 };
  res.forEach(s => cnt[s]++);
  const special = plan.special, dbl = it('double') > 0, mono = it('monocle');
  const spMul = special === 'demon' ? P.DEMON_PAYOUT : 1;
  const dblMul = dbl ? P.DOUBLE_MULT : 1;
  const out = { chips: 0, blood: 0, jackpot: false, eyes: false, sevens: cnt['7'], cnt, kind: 'miss', eyedPair: false };
  if (cnt['7'] === 3) { out.jackpot = true; out.kind = 'jackpot'; return out; }
  if (cnt['E'] >= 2) {
    out.eyes = true; out.kind = 'eyes';
    if (it('candle') > 0) { out.blood += cnt['E'] * 4 * it('candle'); out.chips += cnt['E'] * 2 * it('candle'); }
  } else {
    const eye = cnt['E'] === 1;
    const monoOk = eye && mono >= 1;
    const eyedMul = (eye && mono >= 2) ? 2 : 1;
    if (cnt['6'] === 3) { out.chips += P.CHIP666; out.kind = '666'; }
    else if (cnt['D'] === 3) { out.blood += P.BLOOD_DDD; out.kind = 'DDD'; }
    else if (cnt['7'] === 2) { if (!eye || monoOk) { out.chips += P.CHIP77 * eyedMul; out.kind = 'p77'; out.eyedPair = eye; } else out.kind = 'eyeBlock'; }
    else if (cnt['6'] === 2) { if (!eye || monoOk) { out.chips += P.CHIP66 * eyedMul; out.kind = 'p66'; out.eyedPair = eye; } else out.kind = 'eyeBlock'; }
    else if (cnt['D'] === 2) { if (!eye || monoOk) { out.blood += P.BLOOD_DD * eyedMul; out.kind = 'pDD'; out.eyedPair = eye; } else out.kind = 'eyeBlock'; }
    else out.kind = eye ? 'eyeBlock' : 'miss';
  }
  out.chips *= dblMul * spMul; out.blood *= dblMul * spMul;
  if (it('share') > 0) out.chips = Math.ceil(out.chips * P.SHARE_MULT);
  out.chips = Math.round(out.chips); out.blood = Math.round(out.blood);
  return out;
}

/* ------------------------------ сообщения ------------------------------ */
function say(str, dur = 3.8) {
  G.msg = { lines: wrap(str, 48), t: 0, dur };
}
function announce(str, dur = 3.1) {
  G.announce = { text: str, t: 0, dur };
}

/* ------------------------------- частицы ------------------------------- */
function spawnBlood(x, y, n) {
  const cols = [[200, 16, 46], [143, 13, 31], [255, 51, 68], [120, 8, 22]];
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), sp = rnd(40, 190), life = rnd(0.45, 1.0);
    G.particles.push({ x: x + rnd(-4, 4), y: y + rnd(-3, 3), vx: Math.cos(a) * sp + rnd(-20, 40), vy: Math.sin(a) * sp, grav: 430, life, maxLife: life, s: Math.random() < 0.3 ? 2 : 1, col: cols[Math.floor(rnd(0, 4))] });
  }
}
function spawnSparks(x, y, n) {
  const cols = [[255, 230, 120], [255, 170, 60], [255, 255, 220]];
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0), sp = rnd(30, 150), life = rnd(0.2, 0.6);
    G.particles.push({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 300, life, maxLife: life, s: Math.random() < 0.4 ? 2 : 1, col: cols[Math.floor(rnd(0, 3))] });
  }
}
function spawnHeal(x, y, n) {
  const cols = [[125, 216, 125], [255, 240, 200], [255, 160, 190]];
  for (let i = 0; i < n; i++) {
    const life = rnd(0.5, 1.0);
    G.particles.push({ x: x + rnd(-22, 22), y: y + rnd(-14, 14), vx: rnd(-14, 14), vy: rnd(-45, -15), grav: -20, life, maxLife: life, s: 2, col: cols[Math.floor(rnd(0, 3))] });
  }
}
function spawnChips(x, y, n) {
  const cols = [[255, 224, 102], [242, 201, 58], [255, 246, 200], [214, 150, 30]];
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0), sp = rnd(40, 170), life = rnd(0.5, 1.1);
    G.particles.push({ x: x + rnd(-8, 8), y: y + rnd(-4, 4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 360, life, maxLife: life, s: rnd(1, 2.9) | 0, col: cols[Math.floor(rnd(0, 4))] });
  }
}
function spawnSparkle(x, y, kind) {
  const cols = kind === 'demon' ? ['#ff3b4a', '#b06aff', '#ff8a8a'] : (kind === 'holy' ? ['#fff6c0', '#ffe066', '#ffffff'] : ['#ffe066', '#fff2b0']);
  const col = cols[Math.floor(rnd(0, cols.length))];
  const rgb = col === '#ff3b4a' ? [255, 59, 74] : (col === '#b06aff' ? [176, 106, 255] : (col === '#ffe066' ? [255, 224, 102] : [255, 246, 190]));
  const life = rnd(0.4, 0.9);
  G.particles.push({ x: x + rnd(-14, 14), y: y + rnd(-12, 12), vx: rnd(-8, 8), vy: rnd(-26, -8), grav: -6, life, maxLife: life, s: Math.random() < 0.4 ? 2 : 1, col: rgb });
}
function spawnDrip() {
  const hx = 394 + 22 + G.hand.rx, hy = 226 + 16 + G.hand.ry;
  const life = 0.7;
  G.particles.push({ x: hx + rnd(-6, 6), y: hy + rnd(-2, 4), vx: rnd(-10, 10), vy: rnd(10, 40), grav: 380, life, maxLife: life, s: 2, col: [200, 16, 46] });
  if (Math.random() < 0.35) sfx.drip();
}

/* ------------------------------- кровь --------------------------------- */
// возвращает 'ok' | 'saved' | 'dead'
function payBlood(cost, source) {
  const before = G.blood;
  if (G.blood - cost <= 0) {
    if (G.iconCharges > 0) {
      G.iconCharges--; G.totalLost += Math.min(before, cost);
      G.blood = 1; G.flash = 1.0; G.flashRGB = '255,240,200'; sfx.shield();
      return 'saved';
    }
    G.totalLost += Math.min(before, cost); G.blood = 0;
    return 'dead';
  }
  G.blood -= cost; G.totalLost += cost;
  return 'ok';
}

/* ------------------------------ предметы ------------------------------- */
function addItem(id) {
  G.items[id] = it(id) + 1; G.itemOrder.push(id); G.stats.items++;
  if (id === 'icon') G.iconCharges++;
  sfx.item();
}
function itemStatus(id) {
  const n = it(id); if (!n) return '';
  if (id === 'wafer') return 'ЗАРЯД ' + Math.min(G.waferCount, waferNeed()) + '/' + waferNeed() + '. ';
  if (id === 'icon') return 'ЗАРЯДОВ: ' + G.iconCharges + '. ';
  return '';
}
function itemTooltip(id) { return ITEMS[id].name + ' ×' + it(id) + ': ' + itemStatus(id) + ITEMS[id].desc; }

function pickRewardOptions(pool, count = 2) {
  const arr = pool.slice(); const out = [];
  while (out.length < count && arr.length) {
    const ws = arr.map(k => (it(k) ? 1 : 2)); let total = 0; ws.forEach(w => total += w);
    let r0 = Math.random() * total, idx = 0;
    for (let i = 0; i < arr.length; i++) { r0 -= ws[i]; if (r0 <= 0) { idx = i; break; } idx = i; }
    out.push(arr[idx]); arr.splice(idx, 1);
  }
  return out;
}
function openReward(special, pending) {
  G.reward = { special, options: pickRewardOptions(POOLS[special], 2), pending: pending || null, t: 0 };
  G.phase = 'REWARD'; G.anim = null; G.msg = null; G.announce = null;
  sfx.rewardOpen();
}
function rewardPick(i) {
  const rw = G.reward; if (!rw || !rw.options[i]) return;
  const id = rw.options[i], pending = rw.pending;
  addItem(id);
  G.reward = null;
  if (pending === 'jackpot') { startJackpot(); return; }
  backToPlay();
  announce('ПОЛУЧЕНО: ' + ITEMS[id].name, 3.0);
  say(itemTooltip(id), 4.8);
}

/* ------------------------------- сцена -------------------------------- */
function backToPlay() {
  G.phase = (G.boss && G.boss.stage === 'fight') ? 'BOSS' : 'IDLE';
  G.anim = null;
}

function resetRun() {
  G.floor = 1; G.blood = P.MAX_BLOOD; G.dispBlood = P.MAX_BLOOD; G.chips = 0; G.bandages = P.BANDAGES_PER_FLOOR;
  G.items = {}; G.itemOrder = []; G.iconCharges = 0; G.waferCount = 0;
  G.bank = 0; G.meter = 0; G.special = null; G.lastSpecial = null; G.scriptIdx = 0;
  G.breakerUnlocked = false; G.breakerDone = false;
  G.bandaged = false; G.bloodyHand = false; G.power = 1; G.doorOpen = 0;
  G.snaps = 0; G.totalLost = 0;
  G.anim = null; G.particles = []; G.msg = null; G.announce = null; G.modal = null; G.modalReturn = null; G.ending = null;
  G.reward = null; G.boss = null; G.dialog = null; G.cap = null; G.bossDefeated = false; G.deathPending = null;
  G.introIdx = 0; G.endT = 0; G.endT = 0;
  G.hand = { rx: 0, ry: 0, lx: 0, ly: 0 };
  G.flash = 0; G.shake = 0; G.payFlash = 0; G.eyesFlash = 0; G.glitchT = 0; G.pumpT = 0; G.hbT = 0;
  G.stats = { spins: 0, items: 0, maxFloor: 1 };
  G.reels.forEach((rl, i) => {
    rl.strip = Array.from({ length: 64 }, () => randSym());
    rl.strip[30] = ['6', '7', 'E'][i];
    rl.cur = 30;
  });
}

function nextFloor() {
  G.floor++; if (G.floor > G.stats.maxFloor) G.stats.maxFloor = G.floor;
  G.blood = P.MAX_BLOOD; G.dispBlood = P.MAX_BLOOD; G.bandages = P.BANDAGES_PER_FLOOR;
  G.iconCharges = it('icon'); G.bank = 0; G.doorOpen = 0; G.power = 1;
  G.snaps = 0; G.totalLost = 0; G.bloodyHand = false; G.bandaged = false;
  G.reels.forEach((rl, i) => { rl.strip = Array.from({ length: 64 }, () => randSym()); rl.strip[30] = ['6', '7', 'E'][i]; rl.cur = 30; });
  G.anim = null; G.msg = null; G.announce = null; G.particles = [];
  backToPlay();
  sfx.floorUp();
  announce('ЭТАЖ ' + G.floor + '. СТАВКИ ВЫШЕ.', 3.2);
  say('Новая ставка: 100 крови. Прокрут стоит ' + costBase() + ' крови. Бинтов: ' + G.bandages + '.', 4.8);
}

/* ------------------------------- диалоги ------------------------------- */
function startDialog(pages, onDone) {
  G.dialog = { pages, idx: 0, t: 0, onDone, lines: null };
  G.msg = null; G.announce = null;
}
function dialogLines(d) {
  if (!d.lines) d.lines = wrap(d.pages[d.idx].text, 34);
  return d.lines;
}
function dialogAdvance() {
  const d = G.dialog; if (!d) return;
  const page = d.pages[d.idx];
  if (d.t * 45 < page.text.length) { d.t = 99; return; }
  d.idx++; d.t = 0; d.lines = null;
  if (d.idx >= d.pages.length) {
    const cb = d.onDone; G.dialog = null; sfx.uiClick();
    if (cb) cb();
    return;
  }
  sfx.uiClick();
}

/* -------------------------------- капча -------------------------------- */
function makeCaptcha() {
  const c = { opened: false, loading: 0, target: null, cells: [], msg: '', msgCol: '#a01828', msgT: 0, solved: false, doneT: 0, doneFired: false, fails: 0, regenT: 0 };
  G.cap = c; capNew(); return c;
}
function capNew() {
  const c = G.cap; if (!c) return;
  const tgt = CAP_TYPES[Math.floor(rnd(0, CAP_TYPES.length))];
  c.target = tgt;
  const nTarget = 2 + Math.floor(rnd(0, 3));
  const order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd(0, i + 1)); const tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
  const tset = new Set(order.slice(0, nTarget));
  const others = CAP_TYPES.filter(t => t.id !== tgt.id);
  c.cells = [];
  for (let i = 0; i < 9; i++) {
    let type = null;
    if (tset.has(i)) type = tgt.id;
    else if (rnd() < 0.62) type = others[Math.floor(rnd(0, others.length))].id;
    c.cells.push({ type, seed: Math.floor(rnd(0, 1e9)), sel: false });
  }
  c.msg = ''; c.msgT = 0; c.solved = false; c.doneT = 0; c.doneFired = false; c.regenT = 0; c.loading = 0;
}
function capVerify() {
  const c = G.cap; if (!c || c.solved) return;
  const sel = [], want = [];
  c.cells.forEach((cell, i) => { if (cell.sel) sel.push(i); if (cell.type === c.target.id) want.push(i); });
  if (sel.length === 0) { c.msg = 'ВЫБЕРИТЕ ХОТЯ БЫ ОДНУ КЛЕТКУ.'; c.msgCol = '#a06010'; c.msgT = 2.0; sfx.deny(); return; }
  const ok = sel.length === want.length && sel.every((v, i) => v === want[i]);
  if (ok) { c.solved = true; c.doneT = 0; c.msg = 'ГОТОВО'; c.msgCol = '#1f8a46'; sfx.capOk(); }
  else {
    c.fails++; c.msg = CAP_FAILS[Math.min(c.fails - 1, CAP_FAILS.length - 1)]; c.msgCol = '#c01828'; c.msgT = 2.0;
    c.regenT = 0.95; sfx.capFail();
  }
}
function openCaptcha() {
  if (!G.boss) return;
  G.boss.stage = 'captcha';
  makeCaptcha();
  G.msg = null; G.announce = null;
}
function onCaptchaSolved() {
  G.cap = null;
  if (!G.boss) return;
  G.boss.stage = 'laugh';
  sfx.bossLaugh();
  startDialog([
    { who: 'boss', text: 'АХАХАХА! ТЫ ТОЧНО НЕ БОТ. ТЫ ЖЕ ЗДЕСЬ!' },
    { who: 'boss', text: 'НЕ БОТ. ПРОСТО МЯСО, КОТОРОЕ ЗАПЕРЛИ С АВТОМАТОМ.' },
    { who: 'boss', text: 'ЛАДНО. ВЫЙТИ ЗАХОТЕЛ? ОТЫГРАЙ СВОЮ ЖИЗНЬ. ПО-КРУПНОМУ.' }
  ], () => startBossFight());
}

/* --------------------------------- босс -------------------------------- */
function startBossEncounter() {
  G.anim = null; G.phase = 'BOSS'; G.msg = null; G.announce = null;
  G.boss = { stage: 'talk', hp: P.BOSS_HP, maxHp: P.BOSS_HP, t: 0, hurtT: 0, atkT: 0 };
  G.doorOpen = 0; G.power = 1; G.cap = null;
  sfx.door(); G.shake = 0.35;
  startDialog([
    { who: 'boss', text: 'СТОЙ, МЯСО. ДАЛЬШЕ — ТОЛЬКО ПО ПРОПУСКУ.' },
    { who: 'boss', text: 'ТЫ ЖЕ НЕ БОТ? ДОКАЖИ. ПРОЙДИ КАПЧУ.' }
  ], () => openCaptcha());
}
function startBossFight() {
  if (!G.boss) return;
  G.boss.stage = 'fight'; G.boss.t = 0;
  backToPlay();
  announce('ХОЗЯИН ДОМА.', 3.4);
  say('Выигрыш бьёт по хозяину. Пустой прокрут — он бьёт тебя (-' + P.BOSS_MISS + ' крови). Семёрки: +' + P.BOSS_SEVEN + ' урона.', 6.0);
}
function bossDefeated() {
  const b = G.boss; if (!b) return;
  b.stage = 'win'; b.hp = 0;
  G.anim = null; G.phase = 'BOSS'; G.msg = null;
  sfx.bossDie(); G.shake = 0.6; G.flash = 0.9; G.flashRGB = '255,220,120';
  spawnSparks(240, 50, 40); spawnChips(240, 50, 30);
  startDialog([
    { who: 'boss', text: 'КХХ... КАК?.. ТЫ ЖЕ НЕ БОТ...' },
    { who: 'boss', text: 'ЛАДНО. ЗАБИРАЙ СВОЮ ДОЛЮ.' }
  ], () => {
    if (it('share') === 0) addItem('share');
    G.blood = Math.min(P.MAX_BLOOD, G.blood + P.BOSS_REWARD);
    G.bossDefeated = true; G.boss.stage = 'ended';
    spawnHeal(240, 130, 18);
    announce('ДОЛЯ ХОЗЯИНА ПОЛУЧЕНА.', 3.0);
    say('Трофей с босса: выплаты жетонов +50%. Дверь открывается.', 4.2);
    G.phase = 'ANIM'; G.anim = { type: 'nextfloor', t: 0, ended: false };
  });
}

/* ------------------------------- прокрут ------------------------------- */
function startSpin() {
  if (!canPlay()) return;
  initAudio();
  const plan = planSpin();
  let res, scriptN = 0;
  if (plan.jackpotSpin) { res = ['7', '7', '7']; }
  else if (G.floor === 1 && G.scriptIdx < 6) { res = FLOOR1_SCRIPT[G.scriptIdx].slice(); scriptN = G.scriptIdx + 1; }
  else if (G.floor === 1 && G.scriptIdx === 6) {
    res = FLOOR1_SPECIAL.slice(); scriptN = 7;
    if (plan.special !== 'angel') { plan.special = 'angel'; plan.cost = 0; }
  } else {
    const w = plan.special === 'angel' ? P.W_A : (plan.special === 'demon' ? P.W_D : P.W_N);
    res = [pickSym(w), pickSym(w), pickSym(w)];
  }
  const willDie = plan.cost > 0 && G.blood <= plan.cost && G.iconCharges <= 0;
  G.reels.forEach((rl, i) => {
    rl.strip = Array.from({ length: 64 }, () => randSym());
    rl.strip[30] = res[i]; rl.cur = 30;
  });
  G.phase = 'ANIM'; G.msg = null;
  G.anim = {
    type: 'spin', t: 0, plan, res, scriptN, ev: evaluateSpin(res, plan),
    snapped: false, resolved: false, ended: false, willDie, deathSnd: false, iconSaved: false,
    spinStart: 0.55, resolveT: 3.05, stopTimes: [1.35, 1.82, 2.29],
    bossFight: !!(G.boss && G.boss.stage === 'fight')
  };
  if (plan.jackpotSpin) announce('ДЖЕКПОТ-СПИН.', 2.4);
  else if (plan.special === 'angel') announce('АНГЕЛЬСКИЙ ПРОКРУТ.', 2.4);
  else if (plan.special === 'demon') announce('ДЕМОНИЧЕСКИЙ ПРОКРУТ.', 2.4);
  if (plan.special === 'angel' || plan.jackpotSpin) sfx.holy();
  else if (plan.special === 'demon') sfx.demon();
  else sfx.uiClick();
}

function onSnap(a) {
  sfx.snap();
  G.shake = it('double') > 0 ? 0.5 : 0.35; G.flash = 0.85; G.flashRGB = '255,30,40';
  G.snaps++; G.pumpT = 0.9;
  const res = payBlood(a.plan.cost, 'trap');
  a.payRes = res;
  if (res === 'dead') { a.willDie = true; G.bloodyHand = true; spawnBlood(284, 206, 30); return; }
  if (res === 'saved') { a.iconSaved = true; G.bloodyHand = true; spawnBlood(284, 206, 18); return; }
  G.bloodyHand = true;
  spawnBlood(284, 206, it('double') > 0 ? 46 : 30);
}

function onPress(a) {
  sfx.press();
  G.flash = 0.3;
  if (a.plan.special === 'demon') { G.flashRGB = '255,40,60'; }
  else { G.flashRGB = '255,240,170'; }
  for (let i = 0; i < 8; i++) spawnSparkle(284 + rnd(-16, 16), 205 + rnd(-8, 8), a.plan.special === 'demon' ? 'demon' : 'holy');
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
  const plan = a.plan, ev = a.ev;
  const bossFight = a.bossFight && G.boss && G.boss.stage === 'fight';
  G.stats.spins++;
  if (ev.chips > 0) G.chips += ev.chips;
  const beforeBlood = G.blood;
  if (ev.blood > 0) G.blood = Math.min(P.MAX_BLOOD, G.blood + ev.blood);
  if (plan.special === 'angel') G.blood = Math.min(P.MAX_BLOOD, G.blood + P.ANGEL_HEAL);
  a.healed = G.blood - beforeBlood;
  if (ev.chips > 0 || ev.blood > 0 || a.healed > 0) G.payFlash = 1.0;

  const wasBankFull = bankFull();
  if (ev.jackpot) G.bank = 0; else if (!wasBankFull) G.bank = Math.min(P.BANK_TARGET, G.bank + ev.sevens);

  let armedNow = false;
  if (!bossFight) {
    if (plan.special) { G.special = null; G.meter = 0; }
    else if (!plan.jackpotSpin) {
      G.meter++;
      if (G.meter >= P.SOUL_TARGET) { G.meter = 0; G.special = specialType(); G.lastSpecial = G.special; armedNow = true; }
    }
    // облатка
    if (!plan.jackpotSpin) {
      if (plan.free) G.waferCount = 0;
      else if (it('wafer') > 0) G.waferCount = Math.min(waferNeed(), G.waferCount + 1);
    }
  }
  if (a.scriptN) G.scriptIdx++;

  // ----- бой с боссом -----
  if (bossFight) { resolveBossSpin(a, ev, plan); return; }

  // ----- тексты -----
  const scriptN = a.scriptN;
  let sayText = '', annText = '';
  if (scriptN === 1) { annText = 'ПОЧТИ. ЕЩЁ ОДИН СПИН?'; sayText = 'Две семёрки и ГЛАЗ. Глаз всё портит — пара не считается.'; sfx.nearMiss(); }
  else if (scriptN === 2) { sayText = 'Две капли! +' + ev.blood + ' крови. Кровь можно выигрывать.'; sfx.bloodWin(); }
  else if (scriptN === 3) { sayText = 'Глаз и две шестёрки. Опять мимо: ГЛАЗ всё портит.'; sfx.nearMiss(); }
  else if (scriptN === 4) { annText = 'ВОТ ВИДИШЬ? ТЕБЕ ВЕЗЁТ.'; sayText = 'ДВЕ СЕМЁРКИ! +' + ev.chips + ' жетонов. Семёрки копятся в банке.'; sfx.pairBig(); }
  else if (scriptN === 5) { sayText = 'Пара шестёрок. +' + ev.chips + ' жетонов.'; sfx.pair(); }
  else if (scriptN === 6) { annText = 'ДОМ СМОТРИТ.'; sayText = 'Три глаза... Щиток на стене заискрил. А душа полна — готов АНГЕЛЬСКИЙ ПРОКРУТ!'; }
  else if (scriptN === 7) {
    sayText = 'Ангел не берёт крови: +' + ev.chips + ' жетонов и +' + (ev.blood + P.ANGEL_HEAL) + ' крови.';
    sfx.holy();
  } else {
    switch (ev.kind) {
      case '666': sayText = 'ТРИ ШЕСТЁРКИ! +' + ev.chips + ' жетонов.'; sfx.pairBig(); break;
      case 'DDD': sayText = 'ТРИ КАПЛИ! +' + ev.blood + ' крови.'; sfx.bloodWin(); break;
      case 'p77': sfx.pairBig(); sayText = (ev.eyedPair ? 'Монокль не дал глазу испортить пару: +' : 'ДВЕ СЕМЁРКИ! +') + ev.chips + ' жетонов.'; break;
      case 'p66': sfx.pair(); sayText = (ev.eyedPair ? 'Монокль спас пару шестёрок: +' : 'Пара шестёрок. +') + ev.chips + ' жетонов.'; break;
      case 'pDD': sfx.bloodWin(); sayText = (ev.eyedPair ? 'Монокль спас капли: +' : 'Две капли. +') + ev.blood + ' крови.'; break;
      case 'eyes':
        if (it('candle') > 0) sayText = (ev.cnt['E'] === 3 ? 'Три глаза... ' : 'Два глаза... ') + 'Дом смотрит — и платит: +' + ev.blood + ' крови, +' + ev.chips + ' жетонов.';
        else sayText = ev.cnt['E'] === 3 ? 'Три глаза. Дом смотрит. Платы нет.' : 'Два глаза. Дом смотрит. Платы нет.';
        break;
      case 'eyeBlock': sfx.nearMiss(); sayText = 'Глаз всё испортил. Мимо.'; break;
      default: sfx.nearMiss(); sayText = ['Пусто. Барабаны ухмыляются.', 'Мимо. Дом не спешит.', 'Ничего. Глазницы пусты.'][Math.floor(rnd(0, 3))];
    }
  }
  const eyesKind = ev.kind === 'eyes';
  if (eyesKind) {
    sfx.eyes(); G.eyesFlash = 0.9;
    if (scriptN !== 6) { G.glitchT = 0.45; G.shake = 0.3; }
    if (!G.breakerUnlocked) {
      G.breakerUnlocked = true;
      if (!annText) annText = 'ДОМ СМОТРИТ.';
      if (scriptN === 0 && it('candle') === 0) sayText = 'Дом смотрит. Щиток на стене заискрил — его можно замкнуть.';
    } else if (scriptN === 0 && it('candle') === 0 && Math.random() < 0.5) annText = annText || 'ДОМ СМОТРИТ.';
  }
  const nowBankFull = bankFull() && !ev.jackpot;
  if (nowBankFull) {
    annText = 'БАНК ПОЛОН! ДЖЕКПОТ-СПИН.'; sayText = 'Семёрки заполнили банк. Следующий прокрут сорвёт джекпот — бесплатно.';
  } else if (armedNow && scriptN !== 6) {
    annText = G.special === 'angel' ? 'АНГЕЛЬСКИЙ ПРОКРУТ ГОТОВ.' : 'ДЕМОНИЧЕСКИЙ ПРОКРУТ ГОТОВ.';
    sayText = G.special === 'angel' ? 'Душа полна: следующий прокрут — ангельский. Бесплатно, +' + P.ANGEL_HEAL + ' крови и подарок.' : 'Душа полна: следующий прокрут — демонический. Цена ×1.5, выплаты ×2 и подарок.';
  }
  if (a.iconSaved) {
    annText = 'ИКОНА ЗАПЛАКАЛА КРОВЬЮ.';
    sayText = 'Смертельный укус не убил: ты остался с 1 крови. ' + sayText;
  }
  if (annText) announce(annText, 3.4);
  if (sayText) say(sayText, 4.6);

  if (plan.special) { openReward(plan.special, ev.jackpot ? 'jackpot' : null); return; }
  if (ev.jackpot) { startJackpot(); return; }
}

function resolveBossSpin(a, ev, plan) {
  const b = G.boss;
  if (!b || b.stage !== 'fight') { backToPlay(); return; }
  if (ev.jackpot) {
    G.bank = 0; announce('ДЖЕКПОТ.', 3.0); say('ТЫ СОРВАЛ БАНК ХОЗЯИНА!', 3.4);
    bossDefeated(); return;
  }
  const dmg = ev.chips + ev.blood * 2 + ev.sevens * P.BOSS_SEVEN;
  if (a.iconSaved) { announce('ИКОНА ЗАПЛАКАЛА КРОВЬЮ.', 2.8); }
  if (dmg > 0) {
    b.hp = Math.max(0, b.hp - dmg); b.hurtT = 0.35; G.shake = Math.max(G.shake, 0.3); G.payFlash = 1.0;
    sfx.bossHit(); spawnChips(240, 44, 12 + Math.min(22, dmg));
    const parts = [];
    if (ev.chips > 0) parts.push('+' + ev.chips + ' жетонов');
    if (ev.blood > 0) parts.push('+' + ev.blood + ' крови');
    if (ev.sevens > 0) parts.push(ev.sevens + ' сем. ×' + P.BOSS_SEVEN);
    announce('ХОЗЯИН ТЕРЯЕТ ' + dmg + ' ЖИЗНИ.', 2.8);
    say('Выигрыш бьёт по хозяину: -' + dmg + ' (' + parts.join(', ') + ').', 4.0);
    if (b.hp <= 0) bossDefeated();
    return;
  }
  // хозяин бьёт
  const hit = ev.eyes ? P.BOSS_EYES : P.BOSS_MISS;
  const r2 = payBlood(hit, 'boss');
  b.atkT = 0.4; G.shake = 0.55; G.flash = 0.8; G.flashRGB = '255,30,40'; sfx.bossHit();
  if (r2 === 'dead') {
    announce('ХОЗЯИН ЗАБИРАЕТ СВОЁ.', 3.0);
    say((ev.eyes ? 'Дом смотрит. ' : 'Пустой прокрут. ') + 'Хозяин бьёт — и ты падаешь.', 3.0);
    G.deathPending = { t: 1.5, ending: 'house' };
    return;
  }
  if (r2 === 'saved') {
    announce('ИКОНА ЗАПЛАКАЛА КРОВЬЮ.', 2.8);
    say('Удар хозяина не убил: ты остался с 1 крови. Икона треснула.', 4.2);
  } else {
    announce('ХОЗЯИН ЗАБИРАЕТ СВОЁ.', 2.6);
    say((ev.eyes ? 'Дом смотрит. ' : 'Пустой прокрут. ') + 'Хозяин бьёт тебя: -' + hit + ' крови.', 3.8);
  }
}

function startJackpot() {
  G.phase = 'ANIM';
  G.anim = { type: 'jackpot', t: 0, doorSnd: false, ended: false };
  G.power = 1; G.doorOpen = 0; G.payFlash = 1.6; G.flash = 1.0; G.flashRGB = '255,225,140'; G.shake = 0.4;
  G.msg = null;
  sfx.jackpot(); announce('ДЖЕКПОТ.', 3.4);
  say('Три семёрки. Замок двери щёлкнул.', 3.0);
}

/* ------------------------------- обменник ------------------------------ */
function tryBuy() {
  if (!canPlay()) return;
  if (G.bandages <= 0) { say('Бинтов больше нет. Обменник пуст до следующего этажа.'); sfx.deny(); return; }
  if (G.chips < P.BANDAGE_PRICE) { say('Не хватает жетонов. Бинт стоит ' + P.BANDAGE_PRICE + '.'); sfx.deny(); return; }
  sfx.uiClick();
  G.phase = 'ANIM'; G.anim = { type: 'buy', t: 0, bought: false }; G.msg = null;
}

/* -------------------------------- щиток -------------------------------- */
function tryBreaker() {
  if (!canPlay()) return;
  if (!G.breakerUnlocked) { say('Щиток заперт. Нужно, чтобы автомат дал сбой.'); sfx.deny(); return; }
  sfx.uiClick();
  G.modalReturn = (G.boss && G.boss.stage === 'fight') ? 'BOSS' : 'IDLE';
  G.phase = 'MODAL'; G.modal = 'breaker'; G.msg = null;
}
function confirmBreaker() {
  G.modal = null;
  G.phase = 'ANIM';
  G.anim = { type: 'breaker', t: 0, struck: false, fatal: G.blood < P.BREAKER_COST, ended: false, doorSnd: false };
  G.msg = null; G.announce = null; G.dialog = null; G.deathPending = null;
}

/* ------------------------------- концовки ------------------------------ */
function startEnding(name) {
  G.phase = 'ENDING'; G.ending = name; G.endT = 0;
  G.anim = null; G.msg = null; G.announce = null; G.hover = null; G.modal = null;
  G.particles = []; G.reward = null; G.dialog = null; G.cap = null; G.deathPending = null;
  if (name === 'broke') G.power = 0.3;
  if (name === 'house') G.power = 0.45;
  if (name === 'truth' || name === 'pyrrhic') { G.power = 0; }
}
function restartFromEnding() {
  if (G.endT < 0.6) return;
  resetRun();
  G.phase = 'IDLE'; G.phaseT = 0;
  sfx.uiClick();
  announce('ДОБРО ПОЖАЛОВАТЬ ОБРАТНО.', 3.0);
  say('Новая ставка: 100 крови. Этаж 1. Капкан скучает.', 4.2);
}

/* ------------------------------ обновление ----------------------------- */
function update(dt) {
  G.t += dt; G.phaseT += dt;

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

  if (AC && humGain) {
    const hv = 0.045 * clamp(G.power, 0, 1);
    if (Math.abs(hv - lastHum) > 0.004) { lastHum = hv; try { humGain.gain.setTargetAtTime(hv, AC.currentTime, 0.1); } catch (e) { /* ignore */ } }
  }

  updateParticles(dt);

  if ((canPlay() || (G.phase === 'ANIM' && G.anim && G.anim.type === 'spin')) && G.blood > 0 && G.blood <= 70 && G.power > 0.3) {
    G.hbT += dt;
    const iv = 0.5 + (G.blood / 70) * 0.55;
    if (G.hbT >= iv) { G.hbT = 0; sfx.heart(0.25 + (1 - G.blood / 70) * 0.6); }
  }

  if (G.dialog) G.dialog.t += dt;

  if (G.boss) {
    G.boss.t += dt;
    if (G.boss.hurtT > 0) G.boss.hurtT -= dt;
    if (G.boss.atkT > 0) G.boss.atkT -= dt;
  }

  if (G.cap) {
    const c = G.cap;
    if (c.msgT > 0) c.msgT -= dt;
    if (c.loading > 0) { c.loading -= dt; if (c.loading < 0) c.loading = 0; }
    if (c.regenT > 0) { c.regenT -= dt; if (c.regenT <= 0) { c.regenT = 0; capNew(); c.loading = 0.3; } }
    if (c.solved && c.opened) {
      c.doneT += dt;
      if (c.doneT >= 1.0 && !c.doneFired) { c.doneFired = true; onCaptchaSolved(); }
    }
  }

  if (G.deathPending) {
    G.deathPending.t -= dt;
    if (G.deathPending.t <= 0) { const e = G.deathPending.ending; G.deathPending = null; startEnding(e); }
  }

  if (G.phase === 'ANIM' && G.anim) updateAnim(dt);
  if (G.phase === 'ENDING') G.endT += dt;

  const h = hitTest(mouse.x, mouse.y);
  G.hover = h;
  const cur = (h && h !== 'modal-other' && h !== 'reward-other') ? 'pointer' : 'default';
  if (cv.style.cursor !== cur) cv.style.cursor = cur;
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
  }
  G.particles = G.particles.filter(p => p.life > 0 && p.y < 300 && p.y > -20 && p.x > -24 && p.x < 504);

  if (G.breakerUnlocked && !G.breakerDone && (canPlay() || G.phase === 'ANIM') && Math.random() < dt * 3.5) spawnSparks(89, 130, 1);

  // искры вокруг рук, когда заряжены Облатка или особый прокрут
  if (canPlay() || (G.phase === 'ANIM' && G.anim && G.anim.type === 'spin')) {
    const w = waferArmed();
    if (w && Math.random() < dt * 9) spawnSparkle(394 + G.hand.rx + 16, 226 + G.hand.ry + 8, 'holy');
    if (G.special === 'angel' && Math.random() < dt * 5) spawnSparkle(416, 240, 'holy');
    if (G.special === 'demon' && Math.random() < dt * 5) spawnSparkle(416, 240, 'demon');
    if (G.boss && G.boss.stage === 'fight' && G.boss.hurtT > 0 && Math.random() < dt * 30) spawnChips(240 + rnd(-24, 24), 48 + rnd(-16, 16), 1);
  }
}

function updateAnim(dt) {
  const a = G.anim; if (!a) return;
  a.t += dt; const t = a.t;

  if (a.type === 'spin') {
    const plan = a.plan; const R = G.hand; const both = it('double') > 0;
    const PLAY = [-132, -28], PLAY_L = [206, -18];
    if (t < 0.5) {
      const p = easeInOut(clamp(t / 0.5, 0, 1));
      R.rx = lerp(0, PLAY[0], p); R.ry = lerp(0, PLAY[1], p);
      if (both) { R.lx = lerp(0, PLAY_L[0], p); R.ly = lerp(0, PLAY_L[1], p); }
    } else if (t < 0.85) {
      R.rx = PLAY[0]; R.ry = PLAY[1];
      if (both) { R.lx = PLAY_L[0]; R.ly = PLAY_L[1]; }
    } else if (t < 1.3) {
      const p = easeInOut(clamp((t - 0.85) / 0.45, 0, 1));
      R.rx = lerp(PLAY[0], 0, p); R.ry = lerp(PLAY[1], 0, p);
      if (both) { R.lx = lerp(PLAY_L[0], 0, p); R.ly = lerp(PLAY_L[1], 0, p); }
    } else { R.rx = 0; R.ry = 0; if (both) { R.lx = 0; R.ly = 0; } }

    if (!a.snapped && t >= 0.5) {
      a.snapped = true;
      if (plan.cost > 0) onSnap(a); else onPress(a);
    }

    updateReelsAnim(a, t);

    if (a.snapped && plan.cost > 0 && !a.willDie && t > 0.86 && t < 1.8) {
      a.dripAcc = (a.dripAcc || 0) + dt;
      if (a.dripAcc > 0.085) { a.dripAcc = 0; spawnDrip(); }
    }

    if (a.willDie) {
      if (t > 0.55) G.power = Math.max(0.16, 1 - (t - 0.55) * 0.55);
      if (!a.deathSnd && t >= 0.9) { a.deathSnd = true; sfx.death(); }
      if (t >= 2.35 && !a.ended) { a.ended = true; startEnding('broke'); }
      return;
    }

    if (!a.resolved && t >= a.resolveT) {
      a.resolved = true;
      resolveSpin(a);
      if (G.anim !== a) return; // дальше сценой управляет resolve (подарок, джекпот, босс)
    }
    if (a.resolved && t >= a.resolveT + 0.65 && G.anim === a) { backToPlay(); }
  }

  else if (a.type === 'buy') {
    const BUY = [-10, -34]; const R = G.hand;
    if (t < 0.4) { const p = easeInOut(t / 0.4); R.rx = lerp(0, BUY[0], p); R.ry = lerp(0, BUY[1], p); }
    else if (t < 0.62) { R.rx = BUY[0]; R.ry = BUY[1] + (Math.sin((t - 0.4) * 40) > 0 ? 1 : 0); }
    else if (t < 1.05) { const p = easeInOut(clamp((t - 0.62) / 0.43, 0, 1)); R.rx = lerp(BUY[0], 0, p); R.ry = lerp(BUY[1], 0, p); }
    else { R.rx = 0; R.ry = 0; }
    if (!a.bought && t >= 0.4) {
      a.bought = true;
      G.chips -= P.BANDAGE_PRICE; G.bandages -= 1;
      G.blood = Math.min(P.MAX_BLOOD, G.blood + P.BANDAGE_HEAL);
      G.totalLost = Math.max(0, G.totalLost - P.BANDAGE_HEAL);
      G.bandaged = true; G.bloodyHand = false; G.iconCharges = Math.min(G.iconCharges, it('icon'));
      sfx.bandage(); spawnHeal(406, 126, 16);
      say('Бинт. +' + P.BANDAGE_HEAL + ' крови. Дом щедр, пока ты платишь.');
    }
    if (t >= 1.1) backToPlay();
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
      else { G.blood = Math.max(0, G.blood - P.BREAKER_COST); G.totalLost += P.BREAKER_COST; }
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
    if (t >= 0.8) {
      if (!a.doorSnd) { a.doorSnd = true; sfx.door(); }
      G.doorOpen = easeInOut(clamp((t - 0.8) / 1.1, 0, 1));
    }
    if (t >= 2.5 && !a.ended) {
      a.ended = true;
      if (G.floor === 1 && !G.bossDefeated) { startBossEncounter(); }
      else { G.anim = { type: 'nextfloor', t: 0, ended: false }; }
    }
  }

  else if (a.type === 'nextfloor') {
    G.doorOpen = Math.min(1, G.doorOpen + dt * 1.3);
    if (t >= 1.8 && !a.ended) G.doorFade = true;
    if (t >= 2.8 && !a.ended) { a.ended = true; nextFloor(); }
  }
}

/* --------------------------------- ввод -------------------------------- */
function capHit(x, y) {
  const c = G.cap; if (!c) return null;
  if (!c.opened) { if (x >= 136 && x <= 344 && y >= 98 && y <= 142) return 'cap:check'; return null; }
  if (c.loading > 0 || c.solved) return null;
  if (x >= 134 && x <= 156 && y >= 234 && y <= 256) return 'cap:refresh';
  if (x >= 250 && x <= 346 && y >= 234 && y <= 256) return 'cap:verify';
  for (let i = 0; i < 9; i++) {
    const cx0 = 152 + (i % 3) * 60, cy0 = 52 + Math.floor(i / 3) * 60;
    if (x >= cx0 && x < cx0 + 56 && y >= cy0 && y < cy0 + 56) return 'cap:cell:' + i;
  }
  return null;
}
function playHit(x, y) {
  if (x >= 238 && x <= 328 && y >= 182 && y <= 236) return 'play';
  if (x >= 360 && x <= 452 && y >= 186 && y <= 220) return 'buy';
  if (x >= 66 && x <= 112 && y >= 110 && y <= 164) return 'breaker';
  if (x >= 457 && x <= 479 && y >= 30 && y <= 192) {
    const idx = Math.floor((y - 30) / 23);
    if (idx >= 0 && idx < Math.min(8, G.itemOrder.length)) return 'item:' + idx;
  }
  return null;
}
function hitTest(x, y) {
  if (x < 0 || y < 0) return null;
  if (x >= 452 && x <= 474 && y >= 4 && y <= 20) return 'mute';
  if (G.dialog) return 'dialog';
  if (G.phase === 'TITLE' || G.phase === 'INTRO') return 'advance';
  if (G.phase === 'ENDING') {
    if (G.endT > 0.6 && x >= 128 && x <= 352 && y >= 198 && y <= 228) return 'restart';
    return null;
  }
  if (G.phase === 'MODAL') {
    if (x >= 116 && x <= 236 && y >= 176 && y <= 202) return 'confirm';
    if (x >= 244 && x <= 364 && y >= 176 && y <= 202) return 'cancel';
    if (x < 100 || x > 380 || y < 84 || y > 222) return 'cancel';
    return 'modal-other';
  }
  if (G.phase === 'REWARD') {
    if (x >= 58 && x <= 228 && y >= 74 && y <= 224) return 'card:0';
    if (x >= 252 && x <= 422 && y >= 74 && y <= 224) return 'card:1';
    return 'reward-other';
  }
  if (G.phase === 'BOSS' && G.boss) {
    if (G.boss.stage === 'captcha' && G.cap) return capHit(x, y);
    if (G.boss.stage === 'fight') return playHit(x, y);
    return null;
  }
  if (G.phase === 'IDLE') return playHit(x, y);
  return null;
}

function toggleMute() {
  G.muted = !G.muted;
  if (master) master.gain.value = G.muted ? 0 : 0.85;
}

function handleClick(h) {
  if (h === 'mute') { initAudio(); toggleMute(); sfx.uiClick(); return; }
  if (G.dialog) { dialogAdvance(); return; }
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
      say('Щёлкни по кнопке «ИГРАТЬ». Один прокрут — 12 крови.', 4.6);
    }
    return;
  }
  if (G.phase === 'MODAL') {
    if (h === 'confirm') { sfx.uiClick(); confirmBreaker(); }
    else if (h === 'cancel') { sfx.uiClick(); G.modal = null; G.phase = G.modalReturn || 'IDLE'; }
    return;
  }
  if (G.phase === 'REWARD') {
    if (h === 'card:0') rewardPick(0);
    else if (h === 'card:1') rewardPick(1);
    return;
  }
  if (G.phase === 'ENDING') { if (h === 'restart') restartFromEnding(); return; }
  if (G.phase === 'BOSS' && G.boss && G.boss.stage === 'captcha' && G.cap) {
    const c = G.cap;
    if (h === 'cap:check') { if (!c.opened) { c.opened = true; c.loading = 0.5; sfx.capClick(); } return; }
    if (h && h.indexOf('cap:cell:') === 0) { if (c.loading <= 0 && !c.solved) { const i = +h.slice(9); c.cells[i].sel = !c.cells[i].sel; sfx.capClick(); } return; }
    if (h === 'cap:refresh') { if (c.loading <= 0 && !c.solved) { capNew(); c.loading = 0.35; sfx.capClick(); } return; }
    if (h === 'cap:verify') { if (c.loading <= 0 && !c.solved) capVerify(); return; }
    return;
  }
  if (canPlay()) {
    if (h === 'play') startSpin();
    else if (h === 'buy') tryBuy();
    else if (h === 'breaker') tryBreaker();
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
    if (G.dialog) { dialogAdvance(); return; }
    if (G.phase === 'TITLE' || G.phase === 'INTRO') handleClick('advance');
    else if (G.phase === 'ENDING' && G.endT > 0.6) restartFromEnding();
    else if (G.cap && G.cap.opened && !G.cap.solved && G.cap.loading <= 0) capVerify();
    else if (canPlay()) startSpin();
  }
});

'use strict';
/* =====================================================================
   art.js — пиксель-арт: иконки предметов, босс, мини-иконки, объекты капчи
   ===================================================================== */

/* ------------------------------ иконки 16x16 --------------------------- */
function mkIcon16(draw) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const x = c.getContext('2d');
  const R = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  const RR = (px, py, w, h, rad, col) => {
    x.fillStyle = col;
    for (let i = 0; i < h; i++) {
      let inset = 0;
      if (i < rad) { const d = rad - i; inset = Math.round(rad - Math.sqrt(Math.max(0, rad * rad - d * d))); }
      else if (i >= h - rad) { const d = i - (h - rad) + 1; inset = Math.round(rad - Math.sqrt(Math.max(0, rad * rad - d * d))); }
      if (w - inset * 2 > 0) x.fillRect(px + inset, py + i, w - inset * 2, 1);
    }
  };
  const C = (cx, cy, rad, col) => {
    x.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
    for (let dy = -rad; dy <= rad; dy++) { const half = Math.floor(Math.sqrt(Math.max(0, rad * rad - dy * dy))); x.fillRect(cx - half, cy + dy, half * 2 + 1, 1); }
  };
  draw(R, RR, C);
  return c;
}

const ITEM_ICONS = {
  // облатка — круглый хлебец с крестом
  wafer: mkIcon16((R, RR, C) => {
    C(8, 8, 7, '#5a4628'); C(8, 8, 6, '#dcc99c'); C(8, 8, 5, '#f6ebcd');
    R(7, 4, 2, 9, '#c9b48a'); R(4, 7, 9, 2, '#c9b48a');
    R(8, 4, 1, 9, '#efe2bf'); R(4, 8, 9, 1, '#efe2bf');
    R(5, 5, 1, 1, '#fffbe8');
  }),
  // кровоточащая икона
  icon: mkIcon16((R, RR, C) => {
    RR(1, 1, 14, 14, 1, '#2a1708');
    RR(2, 2, 12, 12, 1, '#e8c15a'); RR(3, 3, 10, 10, 1, '#5a3a1c');
    R(5, 2, 6, 1, '#ffe066'); R(4, 3, 8, 1, '#ffe066');
    R(5, 5, 6, 7, '#e0c9a0'); R(4, 5, 8, 2, '#4a2a12'); R(4, 7, 2, 4, '#4a2a12'); R(10, 7, 2, 4, '#4a2a12');
    R(6, 8, 1, 1, '#2a1408'); R(9, 8, 1, 1, '#2a1408');
    R(6, 9, 1, 4, '#c8102e'); R(6, 12, 1, 1, '#8f0d1f');
    R(9, 9, 1, 2, '#c8102e');
    R(11, 4, 1, 1, '#3a2410'); R(10, 5, 1, 1, '#3a2410');
  }),
  // монокль крупье
  monocle: mkIcon16((R, RR, C) => {
    R(12, 11, 1, 1, '#e8c15a'); R(13, 12, 1, 2, '#e8c15a'); R(14, 14, 1, 1, '#e8c15a');
    R(11, 10, 2, 1, '#e8c15a');
    C(7, 7, 6, '#3a2a0c'); C(7, 7, 5, '#e8c15a'); C(7, 7, 4, '#a9d6ea'); C(7, 7, 3, '#c9e8f6');
    R(4, 5, 2, 1, '#ffffff'); R(4, 6, 1, 1, '#ffffff');
    R(5, 9, 2, 1, '#7fb6cf');
  }),
  // медные костяшки
  knuckles: mkIcon16((R, RR, C) => {
    RR(0, 4, 16, 8, 2, '#2a1408'); RR(1, 5, 14, 6, 2, '#c9783a');
    R(2, 5, 12, 1, '#e8a25c'); R(2, 10, 12, 1, '#8a4a22');
    R(3, 7, 2, 2, '#2a1408'); R(7, 7, 2, 2, '#2a1408'); R(11, 7, 2, 2, '#2a1408');
    R(12, 12, 3, 3, '#c9783a'); R(12, 12, 3, 1, '#e8a25c'); R(14, 13, 1, 2, '#8a4a22');
  }),
  // чёрная свеча с фиолетовым пламенем
  candle: mkIcon16((R, RR, C) => {
    C(8, 4, 5, 'rgba(150,80,230,0.22)');
    R(7, 1, 2, 2, '#c88aff'); R(6, 2, 4, 2, '#b06aff'); R(6, 4, 4, 1, '#8a4ae0');
    R(7, 4, 2, 2, '#ffe6ff'); R(7, 3, 2, 1, '#ffe6ff');
    R(7, 6, 2, 1, '#e8c15a');
    RR(4, 7, 8, 9, 1, '#1a1222'); R(5, 8, 6, 7, '#3a2c4a'); R(5, 8, 1, 7, '#5a4a70');
    R(4, 7, 8, 1, '#4a3a5c'); R(5, 9, 1, 2, '#3a2c4a'); R(10, 9, 1, 3, '#2a2038');
  }),
  // двойная ставка — красная кнопка x2
  double: mkIcon16((R, RR, C) => {
    C(8, 8, 7, '#2a050b'); C(8, 8, 6, '#d6202f'); R(4, 4, 8, 1, '#ff7070'); R(4, 11, 8, 1, '#8f0f1c');
    R(4, 5, 1, 6, '#ff5a5a'); R(11, 5, 1, 6, '#a81424');
    // x2 (3x5 микро-глифы, масштаб 2)
    const g = [['x', ['...', '#.#', '.#.', '#.#', '...']], ['2', ['###', '..#', '###', '#..', '###']]];
    let ox = 2;
    for (const [ch, rows] of g) {
      for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 3; rx++) if (rows[ry][rx] === '#') R(ox + rx * 2, 3 + ry * 2, 2, 2, '#fff4f2');
      ox += 7;
    }
  }),
  // доля хозяина — золотая монета с красным сектором
  share: mkIcon16((R, RR, C) => {
    C(8, 8, 7, '#3a2a0c'); C(8, 8, 6, '#c99a30'); C(8, 8, 5, '#ffd95a');
    R(4, 5, 2, 1, '#fff2b0');
    // красный сектор-«доля» сверху справа
    R(9, 3, 2, 1, '#ff4d5a'); R(8, 4, 3, 1, '#ff4d5a'); R(8, 5, 4, 1, '#ff4d5a'); R(8, 6, 4, 1, '#d6202f'); R(8, 7, 4, 1, '#d6202f');
    R(8, 3, 1, 6, '#3a2a0c'); R(8, 8, 5, 1, '#3a2a0c');
  })
};

/* --------------------------- мини-иконки души -------------------------- */
function drawAngelIcon(px, py, lit) {
  const c1 = lit ? '#ffe066' : '#5a4a2a', c2 = lit ? '#fff6d8' : '#4a4030', c3 = lit ? '#e8d8b0' : '#3a3428';
  // крылья
  r(px, py + 4, 3, 1, c2); r(px, py + 5, 2, 2, c2); r(px + 1, py + 7, 1, 1, c3);
  r(px + 6, py + 4, 3, 1, c2); r(px + 7, py + 5, 2, 2, c2); r(px + 7, py + 7, 1, 1, c3);
  // тело и голова
  r(px + 4, py + 4, 2, 2, c2); r(px + 3, py + 6, 4, 3, c2); r(px + 3, py + 8, 4, 1, c3);
  // нимб
  r(px + 1, py + 1, 8, 1, c1); r(px, py + 2, 1, 1, c1); r(px + 9, py + 2, 1, 1, c1);
}
function drawDemonIcon(px, py, lit) {
  const c1 = lit ? '#ff3b4a' : '#5a2a30', c2 = lit ? '#b01828' : '#4a2a30', c3 = lit ? '#1c0509' : '#2a1a20';
  // рога
  r(px, py, 2, 1, c1); r(px, py + 1, 2, 2, c1); r(px + 8, py, 2, 1, c1); r(px + 8, py + 1, 2, 2, c1);
  // голова
  r(px + 2, py + 2, 6, 2, c2); r(px + 1, py + 4, 8, 4, c2); r(px + 2, py + 8, 6, 1, c2);
  // глаза и ухмылка
  r(px + 2, py + 5, 2, 1, c3); r(px + 6, py + 5, 2, 1, c3);
  r(px + 3, py + 7, 4, 1, '#ffe9ee');
}

/* -------------------------------- босс --------------------------------- */
const BOSS_SPR = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 56;
  const x = c.getContext('2d');
  const R = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  const RR = (px, py, w, h, rad, col) => {
    x.fillStyle = col;
    for (let i = 0; i < h; i++) {
      let inset = 0;
      if (i < rad) { const d = rad - i; inset = Math.round(rad - Math.sqrt(Math.max(0, rad * rad - d * d))); }
      else if (i >= h - rad) { const d = i - (h - rad) + 1; inset = Math.round(rad - Math.sqrt(Math.max(0, rad * rad - d * d))); }
      if (w - inset * 2 > 0) x.fillRect(px + inset, py + i, w - inset * 2, 1);
    }
  };
  const C = (cx, cy, rad, col) => {
    x.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
    for (let dy = -rad; dy <= rad; dy++) { const half = Math.floor(Math.sqrt(Math.max(0, rad * rad - dy * dy))); x.fillRect(cx - half, cy + dy, half * 2 + 1, 1); }
  };
  // пиджак
  RR(3, 42, 58, 14, 4, '#101018'); R(6, 42, 52, 2, '#242436'); R(3, 54, 58, 2, '#07070c');
  // рубашка
  RR(25, 40, 14, 16, 2, '#e6dfcf'); R(25, 40, 14, 1, '#f6f1e4');
  // лацканы
  R(20, 42, 5, 12, '#1c1c2a'); R(39, 42, 5, 12, '#1c1c2a'); R(19, 42, 2, 10, '#2a2a3c'); R(43, 42, 2, 10, '#0c0c14');
  // бабочка
  R(26, 43, 5, 1, '#b01828'); R(25, 44, 6, 2, '#c82032'); R(33, 43, 5, 1, '#b01828'); R(33, 44, 6, 2, '#c82032');
  R(30, 43, 4, 4, '#7a1420'); R(31, 44, 2, 2, '#e04050');
  // шея
  R(27, 37, 10, 4, '#bfa988');
  // голова
  RR(17, 13, 30, 25, 6, '#e6d7bb');
  R(43, 17, 3, 17, '#cdbb9c'); R(18, 14, 28, 2, '#f4e9d4');
  R(15, 22, 2, 6, '#cbb896'); R(47, 22, 2, 6, '#cbb896');
  // глазницы и красные зрачки
  C(25, 22, 4, '#120a0e'); C(39, 22, 4, '#120a0e');
  C(25, 22, 1.4, '#ff2a3a'); C(39, 22, 1.4, '#ff2a3a');
  R(24, 20, 1, 1, '#ff9a9a'); R(38, 20, 1, 1, '#ff9a9a');
  // брови
  R(20, 16, 9, 2, '#3a2a1c'); R(35, 16, 9, 2, '#3a2a1c');
  // нос
  R(31, 24, 2, 4, '#c2ab86'); R(30, 28, 4, 1, '#b39a76');
  // ухмылка
  R(19, 30, 26, 1, '#120a0e'); R(17, 29, 2, 2, '#120a0e'); R(45, 29, 2, 2, '#120a0e');
  R(20, 31, 24, 4, '#120a0e');
  for (let tx = 21; tx < 42; tx += 3) R(tx, 31, 2, 3, '#f4efe0');
  R(21, 35, 22, 1, '#7a2030');
  // шляпа
  RR(10, 11, 44, 4, 1, '#15151d'); R(10, 11, 44, 1, '#34344a');
  RR(19, 0, 26, 12, 2, '#1a1a26'); R(21, 1, 3, 10, '#3a3a55'); R(19, 7, 26, 3, '#b01828');
  R(30, 7, 4, 3, '#e8c15a'); R(31, 8, 2, 1, '#7a5a14');
  // блик
  R(18, 15, 4, 1, '#fff6e2');
  return c;
})();

/* --------------------------- объекты для капчи -------------------------- */
function drawCapObject(type, cx, cy) {
  cx = Math.round(cx); cy = Math.round(cy);
  if (type === 'exit') {
    // табличка со стрелкой
    r(cx - 14, cy - 24, 28, 8, '#0f3a1c');
    r(cx - 13, cy - 23, 26, 6, '#1f8a46');
    r(cx - 9, cy - 21, 12, 2, '#ffffff');
    r(cx + 1, cy - 23, 2, 6, '#ffffff'); r(cx + 3, cy - 22, 2, 4, '#ffffff'); r(cx + 5, cy - 21, 1, 2, '#ffffff');
    // дверь
    r(cx - 13, cy - 15, 26, 35, '#231409');
    r(cx - 10, cy - 12, 20, 30, '#2f9f52');
    r(cx - 10, cy - 12, 20, 2, '#57c274'); r(cx - 10, cy - 12, 2, 30, '#3fb866'); r(cx + 8, cy - 12, 2, 30, '#247a40');
    r(cx - 6, cy - 8, 12, 11, '#278544'); r(cx - 6, cy - 8, 12, 1, '#1f6e38');
    r(cx - 6, cy + 6, 12, 9, '#278544'); r(cx - 6, cy + 6, 12, 1, '#1f6e38');
    r(cx + 4, cy + 1, 3, 5, '#ffe066'); r(cx + 4, cy + 1, 1, 2, '#fff6c0');
  } else if (type === 'light') {
    // столб
    r(cx - 2, cy + 8, 4, 14, '#3a3a44'); r(cx - 2, cy + 8, 1, 14, '#5a5a68'); r(cx - 6, cy + 20, 12, 2, '#2a2a32');
    // корпус
    prect(cx - 9, cy - 22, 18, 32, 4, '#15151b');
    r(cx - 7, cy - 20, 14, 28, '#26262e'); r(cx - 7, cy - 20, 2, 28, '#3a3a46');
    // лампы
    pcircle(cx, cy - 14, 4, '#ff3b30'); r(cx - 2, cy - 16, 2, 1, '#ff9a90');
    pcircle(cx, cy - 4, 4, '#ffcc00'); r(cx - 2, cy - 6, 2, 1, '#fff2a0');
    pcircle(cx, cy + 6, 4, '#34c759'); r(cx - 2, cy + 4, 2, 1, '#a8f0b8');
  } else if (type === 'bus') {
    // кузов
    prect(cx - 21, cy - 12, 42, 22, 3, '#f2b31c');
    r(cx - 21, cy - 12, 42, 2, '#ffd25a'); r(cx - 21, cy + 1, 42, 3, '#c98a10'); r(cx - 21, cy + 6, 42, 4, '#e09f16');
    // окна
    r(cx - 17, cy - 8, 9, 7, '#bfe3f2'); r(cx - 6, cy - 8, 9, 7, '#bfe3f2'); r(cx + 9, cy - 8, 9, 7, '#bfe3f2');
    r(cx - 17, cy - 8, 9, 1, '#e8f6fb'); r(cx - 6, cy - 8, 9, 1, '#e8f6fb'); r(cx + 9, cy - 8, 9, 1, '#e8f6fb');
    // дверь
    r(cx + 4, cy - 8, 3, 15, '#c98a10'); r(cx + 4, cy - 8, 1, 15, '#8a5a08');
    // фары
    r(cx + 17, cy + 3, 3, 3, '#fff3a0');
    // колёса
    pcircle(cx - 12, cy + 11, 5, '#15151b'); pcircle(cx - 12, cy + 11, 2, '#8a8a96');
    pcircle(cx + 12, cy + 11, 5, '#15151b'); pcircle(cx + 12, cy + 11, 2, '#8a8a96');
    r(cx - 19, cy + 14, 38, 3, 'rgba(0,0,0,0.35)');
  } else if (type === 'eye') {
    // веко-миндалина
    const wHalf = 19, hHalf = 10;
    for (let dy = -hHalf; dy <= hHalf; dy++) {
      const k = 1 - (dy * dy) / (hHalf * hHalf + 1);
      const half = Math.round(wHalf * Math.sqrt(Math.max(0, k)));
      r(cx - half, cy + dy, half * 2 + 1, 1, '#1a0a10');
    }
    for (let dy = -hHalf + 1; dy <= hHalf - 1; dy++) {
      const k = 1 - (dy * dy) / (hHalf * hHalf + 1);
      const half = Math.round((wHalf - 1) * Math.sqrt(Math.max(0, k)));
      r(cx - half, cy + dy, half * 2 + 1, 1, '#f4efe6');
    }
    pcircle(cx, cy, 7, '#8a1020'); pcircle(cx, cy, 6, '#b0182a'); pcircle(cx, cy, 3, '#1a0508');
    r(cx - 4, cy - 5, 3, 2, '#ffe9ee'); r(cx - 5, cy - 3, 2, 2, '#ffb0b8');
    // ресницы / вены
    r(cx - 14, cy - 6, 4, 1, '#c8404a'); r(cx + 10, cy + 5, 4, 1, '#c8404a'); r(cx + 6, cy - 7, 3, 1, '#c8404a');
  }
}

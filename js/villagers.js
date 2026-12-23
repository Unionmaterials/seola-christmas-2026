/* 생일 당일(12월 23일)에만 놀러 오는 마을 친구들.
   기존 캐릭터처럼 흰 몸통 + 굵은 손그림 선 + 분홍 볼 + 흰 스티커 테두리로 캔버스에 그려요 */
import * as THREE from 'three';
import { canvas } from './paper.js';
import { PAPER } from './config.js';

const W = 400, H = 470, INK = '#2E241E', CHEEK = 'rgba(247,150,175,.75)';

/* 손으로 그린 듯 살짝 울퉁불퉁한 타원 */
function blob(cx, cy, rx, ry, seed = 1, rot = 0, wob = .025) {
  const p = new Path2D(), n = 44;
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, k = 1 + Math.sin(a * 3 + seed) * wob + Math.sin(a * 5 + seed * 2.3) * wob * .6;
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    const X = cx + x * Math.cos(rot) - y * Math.sin(rot), Y = cy + x * Math.sin(rot) + y * Math.cos(rot);
    if (i) p.lineTo(X, Y); else p.moveTo(X, Y);
  }
  p.closePath();
  return p;
}
function poly(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
function line(g, pts, w = 6, color = INK) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = color; g.lineWidth = w; g.stroke();
}
const fillInk = (g, path, fill, w = 6) => { g.fillStyle = fill; g.fill(path); g.strokeStyle = INK; g.lineWidth = w; g.stroke(path); };

/* 공통 얼굴: 반짝이는 점 눈, 분홍 볼, 작은 입 */
function face(g, cx, cy, gap = 44, mouth = 'w') {
  [-1, 1].forEach((s) => {
    g.fillStyle = INK; g.fill(blob(cx + s * gap, cy, 10, 13, s + 3, 0, .04));
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + s * gap + 3, cy - 5, 3.6, 0, 7); g.fill();
    g.fillStyle = CHEEK; g.fill(blob(cx + s * (gap + 30), cy + 30, 20, 11, s * 2, 0, .06));
  });
  if (mouth === 'w') line(g, [[cx - 13, cy + 22], [cx - 6, cy + 30], [cx, cy + 24], [cx + 6, cy + 30], [cx + 13, cy + 22]], 5);
  else if (mouth === 'o') { g.fillStyle = '#E8696F'; g.fill(blob(cx, cy + 27, 9, 10, 2)); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(blob(cx, cy + 27, 9, 10, 2)); }
  else line(g, [[cx - 9, cy + 22], [cx, cy + 30], [cx + 9, cy + 22]], 5);
}
/* 고깔모자: 줄무늬 + 방울 */
function hat(cx, baseY, tilt, color, stripe) {
  const h = 108, w = 46, c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (x, y) => [cx + x * c - y * s, baseY + x * s + y * c];
  const tri = [at(-w, 0), at(0, -h), at(w, 0)];
  return {
    path: poly(tri),
    fill: color,
    after(g) {
      g.save(); g.clip(poly(tri));
      for (let i = 0; i < 4; i++) { const y = -18 - i * 26; g.fillStyle = stripe; g.fill(poly([at(-60, y), at(60, y - 14), at(60, y - 24), at(-60, y - 10)])); }
      g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(poly(tri));
      const [px, py] = at(0, -h - 6); fillInk(g, blob(px, py, 15, 15, 4, 0, .08), PAPER.white, 5);
    }
  };
}
const legs = (fill, y = 420) => [blob(168, y, 15, 30, 2), blob(232, y, 15, 30, 5)].map((path) => ({ path, fill }));

/* 각 친구 그리기: parts는 테두리를 함께 두르는 조각, marks는 그 위에 그리는 얼굴과 무늬 */
const KINDS = {
  bunny: () => {
    const ears = [blob(160, 112, 30, 88, 1, -.16), blob(246, 108, 30, 90, 2, .18)];
    const h = hat(203, 170, .05, PAPER.pink, PAPER.white);
    return {
      parts: [...legs('#FFFDF6'), ...ears.map((path) => ({ path, fill: '#FFFDF6' })), { path: blob(200, 305, 128, 138, 1), fill: '#FFFDF6' }],
      top: [h],
      marks(g) {
        [[160, 118, -.16], [246, 114, .18]].forEach(([x, y, r]) => { g.fillStyle = '#F9C6D3'; g.fill(blob(x, y, 12, 58, x, r)); });
        face(g, 200, 300, 44, 'v');
      }
    };
  },
  bear: () => {
    const ears = [blob(108, 192, 40, 38, 1), blob(292, 192, 40, 38, 3)];
    const h = hat(212, 172, .2, PAPER.blue, PAPER.yellow);
    return {
      parts: [...legs('#E3B582'), ...ears.map((path) => ({ path, fill: '#E3B582' })), { path: blob(200, 305, 132, 138, 4), fill: '#E3B582' }],
      top: [h],
      marks(g) {
        [[108, 192], [292, 192]].forEach(([x, y]) => { g.fillStyle = '#C99363'; g.fill(blob(x, y + 2, 20, 18, x)); });
        fillInk(g, blob(200, 330, 52, 38, 2), '#F7E4C8', 5);
        g.fillStyle = INK; g.fill(blob(200, 312, 15, 11, 1));
        face(g, 200, 292, 50, 'w');
      }
    };
  },
  cat: () => {
    const ears = [poly([[104, 230], [112, 128], [190, 182]]), poly([[296, 230], [288, 128], [210, 182]])];
    const h = hat(196, 178, -.22, PAPER.green, PAPER.white);
    return {
      parts: [...legs('#F9CF96'), ...ears.map((path) => ({ path, fill: '#F9CF96' })), { path: blob(200, 308, 130, 134, 6), fill: '#F9CF96' }],
      top: [h],
      marks(g) {
        g.fillStyle = '#F7A9BE'; g.fill(poly([[122, 200], [126, 152], [164, 182]])); g.fill(poly([[278, 200], [274, 152], [236, 182]]));
        [[-30, 0], [0, -6], [30, 0]].forEach(([dx, dy]) => line(g, [[200 + dx, 196 + dy], [200 + dx * .9, 222 + dy]], 9, '#E39A55'));
        [[-1, 0], [-1, 1], [1, 0], [1, 1]].forEach(([s, i]) => line(g, [[200 + s * 66, 322 + i * 12], [200 + s * 118, 314 + i * 22]], 3.5));
        face(g, 200, 298, 46, 'w');
      }
    };
  },
  penguin: () => {
    const wings = [blob(84, 318, 26, 62, 1, .45), blob(316, 318, 26, 62, 2, -.45)];
    const feet = [blob(166, 440, 30, 14, 3), blob(234, 440, 30, 14, 4)];
    const h = hat(204, 168, .12, PAPER.red, PAPER.white);
    return {
      parts: [...feet.map((path) => ({ path, fill: PAPER.orange })), ...wings.map((path) => ({ path, fill: '#4F5F96' })), { path: blob(200, 300, 124, 140, 7), fill: '#4F5F96' }],
      top: [h],
      marks(g) {
        fillInk(g, blob(200, 322, 96, 108, 3), '#FFFDF6', 5);
        face(g, 200, 286, 40, 'none');
        fillInk(g, poly([[184, 300], [216, 300], [200, 322]]), PAPER.orange, 5);
      }
    };
  },
  sheep: () => {
    const wool = [];
    for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; wool.push({ path: blob(200 + Math.cos(a) * 112, 300 + Math.sin(a) * 118, 44, 42, i), fill: '#FFFDF6' }); }
    const h = hat(194, 176, -.1, PAPER.purple, PAPER.yellow);
    return {
      parts: [...legs('#7B6253'), ...wool, { path: blob(200, 300, 122, 128, 8), fill: '#FFFDF6' }, { path: blob(80, 300, 30, 17, 1, .5), fill: '#EED7BF' }, { path: blob(320, 300, 30, 17, 2, -.5), fill: '#EED7BF' }],
      top: [h],
      marks(g) {
        fillInk(g, blob(200, 312, 74, 82, 5), '#EED7BF', 5);
        [[-28, 0], [0, -8], [28, 0]].forEach(([dx, dy]) => fillInk(g, blob(200 + dx, 214 + dy, 26, 22, dx), '#FFFDF6', 5));
        face(g, 200, 304, 36, 'o');
      }
    };
  },
  /* 아래 넷은 종이섬에서 건물을 지키는 친구들이에요 */
  squirrel: () => {
    const tail = blob(322, 250, 58, 108, 3, .28, .05), ears = [poly([[112, 214], [118, 132], [178, 184]]), poly([[288, 214], [282, 132], [222, 184]])];
    return {
      parts: [{ path: tail, fill: '#C9855A' }, ...legs('#D99A6C'), ...ears.map((path) => ({ path, fill: '#D99A6C' })), { path: blob(200, 308, 124, 134, 5), fill: '#D99A6C' }],
      top: [],
      marks(g) {
        line(g, [[318, 330], [346, 262], [326, 196], [304, 214], [318, 240]], 6, '#A86A44');
        g.fillStyle = '#F7E4C8'; g.fill(blob(200, 356, 74, 74, 2)); g.fill(blob(158, 300, 48, 44, 3)); g.fill(blob(242, 300, 48, 44, 4));
        g.fillStyle = '#F7A9BE'; g.fill(poly([[126, 196], [128, 154], [158, 182]])); g.fill(poly([[274, 196], [272, 154], [242, 182]]));
        [-20, 0, 20].forEach((dx) => line(g, [[200 + dx, 180], [200 + dx * .9, 214]], 9, '#A86A44'));
        face(g, 200, 294, 44, 'w'); g.fillStyle = INK; g.fill(blob(200, 308, 9, 7, 1));
        /* 사무소 나비넥타이와 도장 */
        fillInk(g, poly([[200, 398], [160, 380], [160, 418]]), PAPER.red, 5); fillInk(g, poly([[200, 398], [240, 380], [240, 418]]), PAPER.red, 5); fillInk(g, blob(200, 398, 11, 11, 1), PAPER.yellow, 5);
      }
    };
  },
  turtle: () => shellFriend('#9CCB7A', '#B98A55', '#D9AC73', true),
  turtle2: () => shellFriend('#7CC4C0', '#3D7FB8', '#6FB7E8', false),
  hedgehog: () => {
    const spikes = []; for (let i = 0; i < 17; i++) { const a = Math.PI * (.88 + i / 16 * 1.24), c = Math.cos(a), s = Math.sin(a), n = 15; spikes.push({ path: poly([[200 + c * 118 - s * n, 306 + s * 120 + c * n], [200 + c * 160, 306 + s * 164], [200 + c * 118 + s * n, 306 + s * 120 - c * n]]), fill: '#8C6A55' }); }
    return {
      parts: [...legs('#F0D3B0'), ...spikes, { path: blob(200, 306, 128, 134, 3), fill: '#8C6A55' }],
      top: [],
      marks(g) {
        [[-70, 210], [-26, 192], [26, 192], [70, 210], [-48, 230], [0, 222], [48, 230]].forEach(([dx, y]) => line(g, [[200 + dx - 8, y + 8], [200 + dx, y - 10], [200 + dx + 8, y + 8]], 5, '#6B4F3E'));
        fillInk(g, blob(200, 336, 96, 98, 6), '#F7E1C4', 5); face(g, 200, 312, 42, 'v'); g.fillStyle = INK; g.fill(blob(200, 326, 13, 10, 1));
        /* 찻집 앞치마 */
        fillInk(g, poly([[146, 382], [254, 382], [262, 430], [138, 430]]), '#4FB38A', 5); fillInk(g, blob(200, 406, 13, 12, 2), '#FFFDF6', 4);
      }
    };
  }
};
function shellFriend(skin, shell, light, old) {
  return {
    parts: [blob(104, 414, 34, 20, 2), blob(296, 414, 34, 20, 4)].map((path) => ({ path, fill: skin })).concat([{ path: blob(200, 338, 138, 104, 3), fill: shell }, { path: blob(200, 254, 96, 92, 6), fill: skin }]),
    top: [],
    marks(g) {
      fillInk(g, blob(200, 372, 88, 60, 5), '#F7E9C4', 5); line(g, [[126, 356], [274, 356]], 4, '#D9C08C'); line(g, [[118, 384], [282, 384]], 4, '#D9C08C'); line(g, [[134, 410], [266, 410]], 4, '#D9C08C');
      [[-104, 330], [104, 330], [-112, 366], [112, 366]].forEach(([dx, y], i) => { g.fillStyle = light; g.fill(blob(200 + dx, y, 13, 13, i)); });
      face(g, 200, 246, 40, 'v');
      if (old) { /* 관장님 안경과 눈썹 */ [-1, 1].forEach((s) => { g.strokeStyle = INK; g.lineWidth = 5; g.stroke(blob(200 + s * 40, 246, 27, 27, s + 2)); line(g, [[200 + s * 24, 206], [200 + s * 44, 198], [200 + s * 64, 208]], 9, '#FFFDF6'); }); line(g, [[187, 246], [213, 246]], 5); }
      else { fillInk(g, poly([[128, 196], [272, 196], [262, 164], [138, 164]]), '#FFFDF6', 6); fillInk(g, poly([[118, 206], [282, 206], [272, 190], [128, 190]]), '#2F6FB0', 5); fillInk(g, blob(200, 180, 11, 10, 2), PAPER.yellow, 4); }
    }
  };
}

function paint(spec) {
  return canvas(W, H, (g) => {
    g.lineJoin = 'round'; g.lineCap = 'round';
    /* 크라프트 그림자 → 흰 스티커 테두리 → 색칠 + 선 */
    const pass = (dx, dy, color, lw) => {
      g.save(); g.translate(dx, dy); g.fillStyle = g.strokeStyle = color; g.lineWidth = lw;
      [...spec.parts, ...spec.top].forEach(({ path }) => { g.stroke(path); g.fill(path); });
      g.restore();
    };
    pass(5, 8, PAPER.kraft, 36);
    pass(0, 0, '#FFFDF6', 32);
    spec.parts.forEach((p) => fillInk(g, p.path, p.fill, 7));
    spec.marks(g);
    spec.top.forEach((p) => { fillInk(g, p.path, p.fill, 7); p.after(g); });   /* 모자는 맨 위에 */
  });
}

/* Sticker가 쓰는 앞면·뒷면 텍스처 */
export function villagerArt(ids, { hats = true } = {}) {
  const art = {};
  ids.forEach((id) => {
    const spec = KINDS[id]();
    if (!hats) spec.top = [];      /* 고깔모자는 생일 마을에서만 써요 */
    const front = paint(spec);
    const back = canvas(W, H, (g) => { g.drawImage(front, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = PAPER.kraft; g.fillRect(0, 0, W, H); });
    const tex = (src) => { const t = new THREE.CanvasTexture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    art[id] = { front: tex(front), back: tex(back), ratio: W / H, src: front };
  });
  return art;
}

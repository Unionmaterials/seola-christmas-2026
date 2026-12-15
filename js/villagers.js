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
  }
};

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
export function villagerArt(ids) {
  const art = {};
  ids.forEach((id) => {
    const front = paint(KINDS[id]());
    const back = canvas(W, H, (g) => { g.drawImage(front, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = PAPER.kraft; g.fillRect(0, 0, W, H); });
    const tex = (src) => { const t = new THREE.CanvasTexture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    art[id] = { front: tex(front), back: tex(back), ratio: W / H, src: front };
  });
  return art;
}

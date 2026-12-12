/* 마을이 들어 있는 커다란 종이카드: 바닥 + 뒤로 젖혀지는 표지 */
import * as THREE from 'three';
import { Kit, rect, circle, starPts } from './paper.js';
import { stitches, tape, button } from './props.js';
import { PAPER } from './config.js';

const W = 68, L = 38.25, HINGE_Z = -17, HINGE_Y = -1.6, THICK = .9, HALF = Math.PI / 2, SNOW = '#FFFDF6';
export const SEA_FIT = 66 / 124;      /* 카드 안에서는 바다 폭을 카드에 맞춰요 */
export const CARD_FRONT = HINGE_Z + L;

/* 표지 안쪽: 색지를 찢어 붙인 밤하늘 */
function insideCover() {
  const k = new Kit();
  k.sheet(rect(W, L), '#E3B982', { t: THICK, p: [0, 0, -THICK / 2], bucket: 'kraft', wobble: .03 });
  k.sheet(rect(W - 2.4, L - 2), '#7A80C4', { t: .12, p: [0, 1, .06], bucket: 'crayon', wobble: .05 });
  const ridge = (base, amp, color, phase, z) => {
    const half = W / 2 - 1.3, top = [];
    for (let x = half; x >= -half; x -= .8) top.push([x, base + Math.sin(x * .13 + phase) * amp + Math.sin(x * .41 + phase * 2) * amp * .3]);
    k.sheet([[-half, 1], [half, 1], ...top.map(([x, y]) => [x, y + .4 + Math.sin(x * 3.1) * .12])], SNOW, { t: .1, p: [0, 0, z - .08], bucket: 'snow', wobble: .05 });
    k.sheet([[-half, 1], [half, 1], ...top], color, { t: .12, p: [0, 0, z], bucket: 'crayon', wobble: .03 });
  };
  ridge(25, 1.5, '#9A92CC', 1, .2); ridge(18, 1.6, '#C3A6CE', 3, .4); ridge(11.5, 1.7, '#EDBDB8', 5, .6);
  k.sheet(circle(4.2, 40), '#FFEBB0', { t: .4, p: [19, 27, .6], bucket: 'glow', wobble: .03 });
  [[-1.3, 1, .8], [1.2, -.9, .6], [.3, 2.2, .4]].forEach(([x, y, r]) => k.sheet(circle(r, 16), '#F1D58A', { t: .06, p: [19 + x, 27 + y, .84], bucket: 'glow' }));
  [[-26, 31, .9], [-17, 27.5, .6], [-7, 32, .75], [3, 28.5, .6], [10, 33, .7], [28, 33, .6], [-29, 22, .55], [29, 20, .7], [-11, 22.5, .5]].forEach(([x, y, r]) => {
    k.sheet(starPts(r), PAPER.yellow, { t: .2, p: [x, y, .5], r: [0, 0, x], bucket: 'glow' }).box(.06, 37 - y - r, .03, '#F2E9FA', { p: [x, y + r + (37 - y - r) / 2, .3] });
  });
  [[-20, 24, 1.5], [6, 23.5, 1.2], [25.5, 22.5, 1.1], [-3, 27, .9]].forEach(([x, y, s]) => {
    k.push([x, y, .8], [0, 0, 0], s);
    [[0, 0, .95], [-1.25, -.2, .72], [1.3, -.22, .75], [.6, .35, .7]].forEach(([cx, cy, r], i) => k.sheet(circle(r, 18, cx, cy), '#F1EEFC', { t: .2, p: [0, 0, i * .02], bucket: 'crayon' }));
    k.sheet([[-2, -.95], [2.1, -.95], [1.9, -.3], [-1.8, -.3]], '#F1EEFC', { t: .2, p: [0, 0, .1], bucket: 'crayon' });
    k.pop();
  });
  /* 카드 테두리를 따라 꿰맨 실 */
  const hx = W / 2 - 1.9, y0 = 1.9, y1 = L - 1.8;
  const edge = (a, b, n) => stitches(k, (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .78], n, SNOW, .09);
  edge([-hx, y1], [hx, y1], 46); edge([-hx, y0], [-hx, y1], 24); edge([hx, y0], [hx, y1], 24);
  tape(k, 6, PAPER.yellow, { p: [-W / 2 + 3, L - 4.4, .9], r: [0, 0, .7], h: 1.6 }); tape(k, 6, PAPER.pink, { p: [W / 2 - 3, L - 4.4, .9], r: [0, 0, -.7], h: 1.6 });
  return k.build({ cast: false, receive: false });
}
function basePage() {
  const k = new Kit(), mid = HINGE_Z + L / 2;
  k.sheet(rect(W, L, 0, -L / 2), '#E3B982', { t: 1, p: [0, -2.4, mid], r: [-HALF, 0, 0], bucket: 'kraft', wobble: .03 });
  k.sheet(rect(W - 2.2, L - 2, 0, -(L - 2) / 2), '#84A9E4', { t: .1, p: [0, -1.86, mid], r: [-HALF, 0, 0], bucket: 'crayon', wobble: .05 });
  const x = W / 2 - .6;
  [-1, 1].forEach((q) => stitches(k, (t) => [q * x, -1.84, HINGE_Z + .8 + t * (L - 1.6)], 26, PAPER.red, .09));
  stitches(k, (t) => [-x + t * x * 2, -1.84, CARD_FRONT - .5], 46, PAPER.red, .09);
  [[-1, PAPER.yellow], [1, PAPER.pink]].forEach(([q, c]) => button(k, 1, c, [q * (W / 2 - 1.9), -1.8, CARD_FRONT - 1.9]));
  return k.build({ cast: false });
}

const corners = [[-W / 2, THICK, 0], [W / 2, THICK, 0], [W / 2, THICK, L], [-W / 2, THICK, L]].map((p) => new THREE.Vector3(...p));

export function createCard(scene, frontEl) {
  const group = new THREE.Group(), base = basePage(), pivot = new THREE.Group(), inner = insideCover();
  inner.rotation.x = HALF;
  pivot.position.set(0, HINGE_Y, HINGE_Z); pivot.add(inner);
  group.add(base, pivot); scene.add(group);
  const w = 1280, h = 720, v = new THREE.Vector3();
  frontEl.style.width = `${w}px`; frontEl.style.height = `${h}px`;
  return {
    group, base, hingeY: HINGE_Y,
    setAngle(a) { pivot.rotation.x = -a; },
    /* 표지 그림(HTML)을 3D 표지의 네 모서리에 맞춰 붙여요 */
    pinFront(camera) {
      pivot.updateWorldMatrix(true, false);
      const [a, b, c, d] = corners.map((p) => { v.copy(p).applyMatrix4(pivot.matrixWorld).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
      const facing = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 60;
      frontEl.style.visibility = facing ? 'visible' : 'hidden';
      if (!facing) return false;
      const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
      const det = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
      const m = [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1];
      frontEl.style.transform = `matrix3d(${m.map((n) => n.toFixed(9)).join(',')})`;
      return true;
    }
  };
}

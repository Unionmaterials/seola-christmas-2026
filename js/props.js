/* 마을 소품: 붕어빵 포장마차, 이글루, 장난감 기차, 줄에 매달린 장식 등 */
import * as THREE from 'three';
import { Kit, rect, circle, arch, starPts, textPlane } from './paper.js';
import { PAPER } from './config.js';

const HALF = Math.PI / 2, SNOW = '#FFFDF6', INK = '#3B2A1E', GOLD = '#E8B83A';
const snowPad = (k, rx, rz, p = [0, 0, 0]) => k.ball(1, SNOW, { p, s: [rx, .16, rz], n: 18, m: 8, bucket: 'snow' });

/* ---------- 공예 디테일 ---------- */
/* 마스킹 테이프: 끝이 톱니 모양이에요 */
export function tape(k, w, color, { p, r, h = .22 } = {}) {
  const pts = [[-w / 2, 0], [w / 2, 0]], n = 4;
  for (let i = 0; i <= n; i++) pts.push([w / 2 + (i % 2 ? .05 : 0), h * i / n]);
  for (let i = n; i >= 0; i--) pts.push([-w / 2 - (i % 2 ? .05 : 0), h * i / n]);
  return k.sheet(pts, color, { t: .02, p, r, wobble: 0, edge: color });
}
/* 바느질 땀: fn(0~1)이 돌려주는 선을 따라 점선으로 꿰매요 */
export function stitches(k, fn, n, color, r = .026) {
  for (let i = 0; i < n; i++) k.stick(fn(i / n), fn((i + .58) / n), r, color, { n: 5 });
  return k;
}
export function button(k, r, color, p, rot = [-HALF, 0, 0]) {
  k.push(p, rot);
  k.cyl(r, r, .09, color, { r: [HALF, 0, 0], n: 20 }).ring(r * .84, r * .1, color, { p: [0, 0, .05], n: 20 });
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, y]) => k.cyl(r * .11, r * .11, .02, INK, { p: [x * r * .24, y * r * .24, .05], r: [HALF, 0, 0], n: 8 }));
  k.stick([-r * .24, -r * .24, .07], [r * .24, r * .24, .07], r * .05, SNOW).stick([r * .24, -r * .24, .07], [-r * .24, r * .24, .07], r * .05, SNOW);
  k.pop();
}

/* ---------- 붕어빵 포장마차 ---------- */
const fishPts = (s) => [[-.5, 0], [-.3, .2], [.1, .24], [.36, .1], [.62, .24], [.56, 0], [.62, -.24], [.36, -.1], [.1, -.24], [-.3, -.2]].map(([x, y]) => [x * s, y * s]);
function fish(k, s, p, r) {
  k.push(p, r);
  k.sheet(fishPts(s), '#D9913F', { t: .12 }).ball(.05 * s, INK, { p: [-.3 * s, .06 * s, .07], n: 6, m: 5 });
  [-.08, .06, .2].forEach((x) => k.ring(.1 * s, .018 * s, '#A8662A', { p: [x * s, 0, .07], r: [0, 0, 1.6], arc: 3, n: 8 }));
  k.pop();
}
export function fishStall() {
  const k = new Kit();
  snowPad(k, 2.1, 1.5);
  k.sheet(rect(2.7, .95), '#F2A65A', { t: 1.15, p: [0, .42, 0], bucket: 'crayon' });
  k.sheet(rect(3, .12), '#E3B982', { t: 1.5, p: [0, 1.38, 0], bucket: 'kraft' });
  [-.9, .9].forEach((x) => { k.cyl(.36, .36, .12, '#8A6440', { p: [x, .36, .68], r: [HALF, 0, 0], n: 16 }).cyl(.1, .1, .16, GOLD, { p: [x, .36, .7], r: [HALF, 0, 0], n: 8 }); });
  [[-1.3, .55], [1.3, .55], [-1.3, -.55], [1.3, -.55]].forEach(([x, z]) => k.cyl(.06, .06, 1.75, PAPER.bark, { p: [x, 2.2, z], n: 7, bucket: 'kraft' }));
  /* 줄무늬 천막: 종이띠를 번갈아 붙였어요 */
  k.push([0, 3.3, -.15], [-.98, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const x = -1.58 + i * .45;
    k.sheet([[x - .225, 0], [x - .225, -1.5], [x - .16, -1.66], [x, -1.74], [x + .16, -1.66], [x + .225, -1.5], [x + .225, 0]], i % 2 ? SNOW : PAPER.red, { t: .07 });
  }
  k.sheet([[-1.8, .06], [1.8, .06], [1.8, -.3], [1.2, -.48], [.6, -.34], [0, -.52], [-.7, -.36], [-1.3, -.5], [-1.8, -.32]], SNOW, { t: .12, p: [0, 0, .08], bucket: 'snow' });
  k.pop();
  k.sheet(rect(3.2, 1.1), '#FFF4E2', { t: .08, p: [0, 2.2, -.62], bucket: 'crayon' });
  k.box(1.3, .14, .8, '#4A4F5C', { p: [-.55, 1.57, 0] });
  [[-.95, -.1], [-.5, .12], [-.1, -.1]].forEach(([x, z], i) => fish(k, .55, [x, 1.68, z], [-HALF, 0, i * .5 - .3]));
  [[.55, 1.72], [.85, 1.74], [1.12, 1.71]].forEach(([x, y], i) => fish(k, .6, [x, y + .05, .25], [-.25, 0, 1.35 + i * .12]));
  fish(k, 1.5, [0, 3.78, .1], [0, 0, .06]);
  k.ball(.17, '#FFE27A', { p: [1.5, 2.55, .75], bucket: 'glow' }).stick([1.5, 2.7, .75], [1.5, 3, .6], .02, INK);
  tape(k, .8, PAPER.yellow, { p: [-1.25, 1.1, .6], r: [0, 0, -.5] });
  k.sheet(rect(1.4, .5), SNOW, { t: .05, p: [.2, .66, .62], r: [0, 0, -.03] });
  stitches(k, (t) => [-.45 + t * 1.3, .72 - t * .04, .66], 9, PAPER.red, .016);
  const g = k.build(), label = textPlane('붕어빵', 1.2, { w: 256, h: 92, size: 74, color: '#B8541F' });
  label.position.set(.2, .93, .66); label.rotation.z = -.03; g.add(label);
  return g;
}

/* ---------- 이글루와 펭귄 ---------- */
export function igloo() {
  const k = new Kit();
  snowPad(k, 2.1, 1.9);
  const R = 1.6;
  k.solid(new THREE.SphereGeometry(R, 22, 9, 0, Math.PI * 2, 0, HALF), '#EEF4FF', { bucket: 'snow' });
  [.18, .4, .62, .82].forEach((q, row) => {
    const y = R * Math.sin(q * HALF), r = R * Math.cos(q * HALF);
    k.ring(r + .01, .024, '#A9C3EE', { p: [0, y, 0], r: [HALF, 0, 0], n: 28 });
    const y2 = R * Math.sin(Math.max(0, q - .21) * HALF), r2 = R * Math.cos(Math.max(0, q - .21) * HALF), n = 12 - row * 2;
    for (let i = 0; i < n; i++) { const a = (i + row * .5) / n * 6.283; k.stick([Math.cos(a) * (r + .01), y, Math.sin(a) * (r + .01)], [Math.cos(a) * (r2 + .01), y2, Math.sin(a) * (r2 + .01)], .02, '#A9C3EE', { n: 4 }); }
  });
  k.sheet(arch(1.35, 1.2), '#E3ECFC', { t: .9, p: [0, 0, 1.5], bucket: 'snow', edge: '#CFE0FA' });
  k.sheet(arch(.95, .95), '#4B5A94', { t: .06, p: [0, .02, 1.95] });
  k.stick([0, R, 0], [0, R + .9, 0], .035, PAPER.bark).sheet([[0, 0], [.62, .2], [0, .4]], PAPER.red, { t: .05, p: [0, R + .48, 0] });
  return k.build();
}
export function penguin(scarf = PAPER.red) {
  const k = new Kit();
  k.ball(.46, '#3D4A7A', { p: [0, .52, 0], s: [1, 1.18, .85], n: 14, m: 11, bucket: 'crayon' }).ball(.36, SNOW, { p: [0, .46, .13], s: [.92, 1.12, .86], n: 12, m: 10 });
  k.ball(.3, '#3D4A7A', { p: [0, 1.12, 0], n: 12, m: 10, bucket: 'crayon' }).ball(.2, SNOW, { p: [0, 1.08, .14], n: 10, m: 8 });
  [-.1, .1].forEach((x) => { k.ball(.035, INK, { p: [x, 1.16, .33], n: 6, m: 5 }); k.ball(.13, PAPER.orange, { p: [x * 1.6, .04, .16], s: [1, .4, 1.4], n: 8, m: 5 }); k.sheet([[0, 0], [.16, -.08], [.12, -.55], [0, -.45]], '#3D4A7A', { t: .06, p: [x * 4.2, .82, 0], r: [0, x < 0 ? Math.PI : 0, .35] }); });
  k.solid(new THREE.ConeGeometry(.07, .2, 7), PAPER.orange, { p: [0, 1.08, .4], r: [HALF, 0, 0] });
  k.ring(.25, .075, scarf, { p: [0, .88, 0], r: [HALF, 0, 0], n: 14 }).sheet(rect(.15, .34), scarf, { t: .05, p: [.14, .52, .34] });
  return k.build();
}

/* ---------- 산타 썰매 ---------- */
export function sled() {
  const k = new Kit();
  snowPad(k, 1.9, 1.1);
  const side = [[-1.2, .35], [.7, .35], [1.05, .6], [1.2, 1.05], [.95, 1.1], [.6, .85], [-.3, .85], [-.75, 1.35], [-1.3, 1.45]];
  [-.5, .5].forEach((z) => {
    k.sheet(side, PAPER.red, { t: .1, p: [0, 0, z], bucket: 'crayon' });
    k.stick([-1.4, .08, z], [1.1, .08, z], .05, GOLD).ring(.32, .05, GOLD, { p: [1.1, .4, z], r: [0, 0, -HALF], arc: 3.6, n: 14 });
    [-.8, .5].forEach((x) => k.stick([x, .08, z], [x, .4, z], .04, GOLD));
    stitches(k, (t) => [-1.12 + t * 1.75, .45, z + Math.sign(z) * .07], 9, SNOW, .02);
  });
  k.box(1.9, .1, 1, '#C23A30', { p: [-.25, .4, 0] }).box(.1, .9, 1, '#C23A30', { p: [-1.18, .9, 0] });
  k.ball(.58, '#D9AC73', { p: [-.5, 1.05, 0], s: [1, 1.05, .8], bucket: 'kraft' }).cyl(.2, .12, .25, '#C3925A', { p: [-.5, 1.7, 0] }).ring(.16, .04, PAPER.red, { p: [-.5, 1.6, 0], r: [HALF, 0, 0] });
  [[.2, .7, .18, .46, PAPER.sky], [.5, .62, -.2, .36, PAPER.yellow], [.12, 1.1, .05, .3, PAPER.pink]].forEach(([x, y, z, s, c]) => k.box(s, s, s, c, { p: [x, y, z], r: [0, x * 2, 0] }).box(s * .2, s + .02, s + .02, SNOW, { p: [x, y, z], r: [0, x * 2, 0] }));
  return k.build();
}

/* ---------- 호두까기 인형 ---------- */
export function nutcracker(coat = PAPER.red) {
  const k = new Kit();
  snowPad(k, .65, .55);
  k.cyl(.45, .5, .16, '#E2BE8C', { p: [0, .14, 0], bucket: 'kraft' });
  [-.16, .16].forEach((x) => k.cyl(.13, .13, .75, SNOW, { p: [x, .58, 0], n: 10 }).ball(.16, INK, { p: [x, .24, .06], s: [1, .6, 1.3], n: 8, m: 6 }));
  k.cyl(.36, .32, .85, coat, { p: [0, 1.36, 0], bucket: 'crayon' }).ring(.35, .05, INK, { p: [0, 1.04, 0], r: [HALF, 0, 0] });
  [1.22, 1.42, 1.62].forEach((y) => k.ball(.05, GOLD, { p: [0, y, .36], n: 7, m: 5 }));
  [-1, 1].forEach((q) => { k.cyl(.11, .11, .68, coat, { p: [q * .46, 1.4, 0], n: 8 }).ball(.12, SNOW, { p: [q * .46, 1.02, 0], n: 8, m: 6 }).ball(.17, GOLD, { p: [q * .42, 1.76, 0], s: [1.1, .45, 1], n: 10, m: 6 }); });
  k.cyl(.3, .3, .55, '#FBD9BE', { p: [0, 2.06, 0] });
  [-.1, .1].forEach((x) => k.ball(.04, INK, { p: [x, 2.16, .29], n: 6, m: 5 }).ball(.06, '#F2A0A0', { p: [x * 1.8, 2.04, .26], s: [1, .8, .5], n: 7, m: 5 }));
  k.box(.22, .12, .06, SNOW, { p: [0, 1.93, .3] }).box(.34, .06, .05, '#8A6440', { p: [0, 2.03, .31] });
  k.cyl(.33, .33, .62, '#3D4A7A', { p: [0, 2.6, 0] }).ring(.33, .045, GOLD, { p: [0, 2.34, 0], r: [HALF, 0, 0] }).ball(.1, PAPER.red, { p: [0, 2.98, 0], n: 8, m: 6 });
  return k.build();
}

/* ---------- 사탕 지팡이 · 진저브레드 · 공예 도구 ---------- */
export function candyCane(k, p, h = 1.1, turn = 0) {
  k.push(p, [0, turn, 0]);
  const at = (t) => { if (t < .62) return [0, t / .62 * h, 0]; const a = (t - .62) / .38 * Math.PI; return [.2 - Math.cos(a) * .2, h + Math.sin(a) * .22, 0]; };
  for (let i = 0; i < 15; i++) k.stick(at(i / 15), at((i + 1.06) / 15), .075, i % 2 ? SNOW : PAPER.red, { n: 8 });
  k.ball(.2, SNOW, { p: [0, 0, 0], s: [1.2, .5, 1.2], n: 8, m: 5, bucket: 'snow' });
  k.pop();
}
export function gingerbread(k, p, turn = 0, s = 1) {
  k.push(p, [-.08, turn, 0], s);
  const C = '#C98747';
  [[circle(.36, 18, 0, 1.36)], [circle(.4, 18, 0, .78, 1.15)], [[[-.3, .5], [-.02, .5], [-.08, 0], [-.42, 0]]], [[[.02, .5], [.3, .5], [.42, 0], [.08, 0]]], [[[-.2, 1.05], [-.2, .78], [-.72, .74], [-.74, .98]]], [[[.2, .78], [.2, 1.05], [.74, .98], [.72, .74]]]].forEach(([pts], i) => k.sheet(pts, C, { t: .14, p: [0, 0, i * .004], bucket: 'crayon' }));
  [-.12, .12].forEach((x) => k.ball(.045, INK, { p: [x, 1.42, .1], n: 6, m: 5 }));
  k.ring(.15, .025, SNOW, { p: [0, 1.36, .09], r: [0, 0, Math.PI + .5], arc: 2.1, n: 8 });
  [[.95, PAPER.red], [.75, PAPER.green]].forEach(([y, c]) => k.ball(.06, c, { p: [0, y, .1], n: 7, m: 5 }));
  [[-.4, .12, -.1, .12], [.1, .12, .4, .12], [-.66, .78, -.64, .95], [.66, .78, .64, .95]].forEach(([a, b, c, d]) => k.stick([a, b, .09], [c, d, .09], .022, SNOW));
  k.sheet([[0, 0], [-.2, .13], [-.2, -.13]], PAPER.red, { t: .05, p: [0, 1.06, .12] }).sheet([[0, 0], [.2, -.13], [.2, .13]], PAPER.red, { t: .05, p: [0, 1.06, .12] });
  k.pop();
}
export function spool(k, p, color, s = 1) {
  k.push(p, [0, 0, 0], s);
  k.cyl(.42, .42, .12, '#E3B982', { p: [0, .06, 0], bucket: 'kraft' }).cyl(.42, .42, .12, '#E3B982', { p: [0, .74, 0], bucket: 'kraft' }).cyl(.3, .3, .58, color, { p: [0, .4, 0] });
  for (let i = 0; i < 8; i++) k.ring(.3, .04, color, { p: [0, .16 + i * .07, 0], r: [HALF + (i % 2 ? .05 : -.05), 0, 0], n: 14 });
  k.ball(.34, SNOW, { p: [0, .8, 0], s: [1, .2, 1], bucket: 'snow' });
  k.pop();
}
export function yarn(k, p, color, s = 1) {
  k.push(p, [0, 0, 0], s);
  k.ball(.46, color, { p: [0, .42, 0], n: 14, m: 10 });
  for (let i = 0; i < 11; i++) k.ring(.45, .032, color, { p: [0, .42, 0], r: [i * .9, i * 1.7, i * .5], n: 18 });
  k.stick([-.5, .1, .2], [.45, 1.15, -.1], .03, '#E9C48E').ball(.07, PAPER.red, { p: [.45, 1.15, -.1], n: 7, m: 5 }).stick([.5, .1, .25], [-.4, 1.2, 0], .03, '#E9C48E').ball(.07, PAPER.red, { p: [-.4, 1.2, 0], n: 7, m: 5 });
  k.pop();
}
export function pencil(k, p, color, r, len = 2.4) {
  k.push(p, r);
  k.cyl(.17, .17, len, color, { p: [0, len / 2, 0], n: 6, bucket: 'crayon' });
  k.cyl(.18, .18, .14, '#C9CCDA', { p: [0, len + .07, 0], n: 10 }).cyl(.16, .16, .2, PAPER.pink, { p: [0, len + .23, 0], n: 10 });
  k.pop();
}
export function craftCorner() {
  const k = new Kit();
  snowPad(k, 1.7, 1.1);
  pencil(k, [-.75, -.1, -.2], PAPER.yellow, [.1, 0, .22], 2.5);
  pencil(k, [-.2, -.1, -.35], PAPER.sky, [.05, .4, -.08], 2);
  spool(k, [.55, .05, -.1], PAPER.red); spool(k, [.62, .83, -.12], PAPER.blue, .8);
  yarn(k, [-.35, .05, .55], PAPER.pink, .85);
  button(k, .32, PAPER.yellow, [.5, .32, .5], [-.35, .2, 0]); button(k, .25, PAPER.green, [1.05, .24, .4], [-.4, -.3, 0]);
  return k.build();
}
export function spoolSeats(colors) {
  return colors.map((c) => { const k = new Kit(); snowPad(k, .6, .55); spool(k, [0, .04, 0], c, 1.05); return k.build(); });
}

/* ---------- 트리 둘레를 도는 장난감 기차 ---------- */
export function toyTrain(R) {
  const track = new Kit(), n = 54;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; track.box(.62, .05, .13, PAPER.bark, { p: [Math.cos(a) * R, .08, Math.sin(a) * R], r: [0, -a, 0], bucket: 'kraft' }); }
  [-.17, .17].forEach((q) => track.ring(R + q, .03, '#8E93AE', { p: [0, .13, 0], r: [HALF, 0, 0], n: 72 }));
  const wheels = (k) => [[-.24, .23], [.24, .23], [-.24, -.23], [.24, -.23]].forEach(([x, z]) => k.cyl(.12, .12, .07, INK, { p: [x, .13, z], r: [HALF, 0, 0], n: 10 }).cyl(.05, .05, .09, GOLD, { p: [x, .13, z], r: [HALF, 0, 0], n: 7 }));
  const engine = new Kit();
  wheels(engine);
  engine.box(.86, .12, .42, PAPER.navy, { p: [0, .25, 0] }).cyl(.19, .19, .5, PAPER.red, { p: [.16, .48, 0], r: [0, 0, HALF], n: 14 }).box(.34, .56, .42, PAPER.red, { p: [-.26, .56, 0], bucket: 'crayon' }).box(.46, .07, .54, PAPER.yellow, { p: [-.26, .87, 0] });
  engine.cyl(.09, .06, .26, PAPER.navy, { p: [.28, .76, 0], n: 9 }).ball(.07, '#FFE27A', { p: [.44, .48, 0], bucket: 'glow', n: 8, m: 6 }).box(.16, .18, .44, '#FFE27A', { p: [-.26, .65, 0], bucket: 'glow' });
  const cars = [[PAPER.green, PAPER.pink], [PAPER.blue, PAPER.yellow], [PAPER.yellow, PAPER.red]].map(([c, load], i) => {
    const k = new Kit(); wheels(k);
    k.box(.72, .3, .42, c, { p: [0, .36, 0], bucket: 'crayon' });
    if (i === 1) [[-.18, 0], [.16, .06], [0, -.08]].forEach(([x, z], j) => k.ball(.14, [load, PAPER.red, SNOW][j], { p: [x, .58 + j * .06, z], n: 9, m: 7 }));
    else k.box(.32, .3, .3, load, { p: [0, .64, 0] }).box(.07, .32, .32, SNOW, { p: [0, .64, 0] });
    return k.build();
  });
  const group = new THREE.Group(), wagons = [engine.build(), ...cars];
  group.add(track.build({ cast: false }), ...wagons);
  return { group, update(time) { wagons.forEach((w, i) => { const a = -(time * .28) + i * .9 / R; w.position.set(Math.cos(a) * R, .04 + Math.abs(Math.sin(time * 7 + i)) * .012, Math.sin(a) * R); w.rotation.y = -a + HALF; }); } };
}

/* ---------- 하늘에서 실로 내려온 장식 ---------- */
function crane(k, color, light) {
  k.sheet([[0, -.18], [.5, .1], [0, .26], [-.5, .1]], color, { t: .08 });
  k.sheet([[0, 0], [.34, 0], [.2, 1]], light, { t: .04, p: [-.12, .12, .06], r: [.95, 0, .1] }).sheet([[0, 0], [.34, 0], [.2, 1]], color, { t: .04, p: [-.12, .12, -.06], r: [-.95, 0, .1] });
  k.sheet([[.32, .08], [.5, .02], [.95, .62], [.86, .66]], color, { t: .05 }).sheet([[.95, .62], [.86, .7], [1.15, .5]], light, { t: .05 });
  k.sheet([[-.32, .08], [-.5, .02], [-1.02, .6], [-.95, .64]], light, { t: .05 });
}
function snowflake(k, r, color = SNOW) {
  for (let i = 0; i < 6; i++) {
    k.push([0, 0, 0], [0, 0, i * Math.PI / 3]);
    k.sheet(rect(r * .13, r), color, { t: .05, wobble: 0 });
    [.45, .72].forEach((q) => [1, -1].forEach((s) => k.sheet(rect(r * .09, r * .3), color, { t: .05, p: [0, r * q, 0], r: [0, 0, s * .95], wobble: 0 })));
    k.pop();
  }
}
function balloon(k) {
  const n = 10, colors = [PAPER.red, SNOW, PAPER.yellow, SNOW];
  for (let i = 0; i < n; i++) k.solid(new THREE.SphereGeometry(1.5, 3, 12, i / n * 6.2832, 6.2832 / n), colors[i % 4], { s: [1, 1.12, 1], bucket: 'crayon' });
  k.cyl(.5, .3, .35, PAPER.red, { p: [0, -1.62, 0], n: 10 });
  [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]].forEach(([x, z]) => k.stick([x, -1.7, z], [x * .95, -2.5, z * .95], .02, INK, { n: 4 }));
  k.box(.75, .5, .75, '#D9AC73', { p: [0, -2.7, 0], bucket: 'kraft' }).ring(.5, .05, PAPER.bark, { p: [0, -2.45, 0], r: [HALF, Math.PI / 4, 0], n: 4 });
  k.ball(.2, SNOW, { p: [0, -2.35, 0], n: 8, m: 6 }).ball(.14, PAPER.pink, { p: [.2, -2.35, .1], n: 8, m: 6 });
}
export function hangings() {
  const all = [], TOP = 26;
  const hang = (x, y, z, top, draw, sway = 1, turn = 0) => {
    const k = new Kit();
    k.push([0, y - TOP, 0], [0, turn, 0]); draw(k); k.pop();
    k.stick([0, y - TOP + top, 0], [0, 0, 0], .018, '#F2E9FA', { n: 4 });
    tape(k, .26, PAPER.yellow, { p: [0, y - TOP + top - .04, .06], h: .13, r: [0, 0, .2] });
    const g = k.build({ cast: false, receive: false });
    g.position.set(x, TOP, z); g.userData.sway = sway;
    all.push(g);
  };
  [[-7.2, 6.4, -7.5, PAPER.pink, '#FFD3E0'], [-13.5, 7.6, -5, PAPER.sky, '#CBE7FA'], [6.6, 7, -8, PAPER.yellow, '#FFEDB0'], [14, 6.6, -5.5, '#B9A3E3', '#E2D8F7'], [-3.6, 8, -9.5, PAPER.lime, '#D3F0C9']].forEach(([x, y, z, a, b], i) => hang(x, y, z, .26, (k) => crane(k, a, b), 1.2, i % 2 ? .5 : 2.7));
  [[-10, 8, -9, .6], [-5.4, 7.6, -6, .42], [4.2, 8.3, -9, .5], [9.4, 8, -9.5, .62], [17.5, 7.4, -7, .55], [-18, 6.6, -6, .55], [11.8, 5.9, -11, .4]].forEach(([x, y, z, r]) => hang(x, y, z, r, (k) => snowflake(k, r), 1));
  [[-16, 8.6, -10, PAPER.red], [2.6, 7.2, -10.5, PAPER.blue], [12.4, 8.6, -8, PAPER.red]].forEach(([x, y, z, c]) => hang(x, y, z, .4, (k) => { k.sheet(starPts(.4), c, { t: .12 }); }, 1));
  hang(22.5, 7.2, -10, 1.68, balloon, .4);
  hang(-24, 6.4, -13, 1.68, balloon, .35);
  return all;
}

/* ---------- 수상비행기 (앞쪽이 +z) ---------- */
export function seaplane() {
  const k = new Kit(), side = [0, -HALF, 0];
  const body = [[2.2, .85], [2.35, 1.2], [2.2, 1.6], [1.2, 1.78], [-.9, 1.74], [-2.9, 1.5], [-3.1, 1.22], [-1.2, .62], [1.3, .55]];
  k.sheet(body, '#E3B982', { t: 1.02, r: side, bucket: 'kraft' }).sheet(body.map(([x, y]) => [x * .985, 1.2 + (y - 1.2) * .94]), PAPER.red, { t: 1.2, r: side, bucket: 'crayon' });
  k.sheet([[2.1, 1.02], [2.1, 1.22], [-2.9, 1.36], [-2.9, 1.2]], SNOW, { t: 1.26, r: side });
  [-1, 1].forEach((q) => {
    stitches(k, (t) => [q * .64, 1.62 - t * .08, 1.9 - t * 4.4], 17, '#FFE9B0', .022);
    k.sheet(circle(.2, 16), SNOW, { t: .04, p: [q * .64, 1.42, -2.05], r: [0, HALF, 0] });
  });
  /* 날개: 골판지 위에 색종이 */
  k.sheet(rect(7.2, 1.55, 0, -.78), '#E3B982', { t: .1, p: [0, .98, .55], r: [-HALF, 0, 0], bucket: 'kraft' }).sheet(rect(7, 1.4, 0, -.7), '#FFF4E2', { t: .1, p: [0, 1.06, .55], r: [-HALF, 0, 0], bucket: 'crayon' });
  [-1, 1].forEach((q) => {
    k.sheet(rect(.5, 1.42, 0, -.71), PAPER.red, { t: .04, p: [q * 2.95, 1.13, .55], r: [-HALF, 0, 0] }).sheet(starPts(.42), PAPER.blue, { t: .05, p: [q * 2.05, 1.14, .55], r: [-HALF, 0, 0] });
    stitches(k, (t) => [q * (.75 + t * 2.6), 1.12, 1.16], 11, PAPER.red, .02); stitches(k, (t) => [q * (.75 + t * 2.6), 1.12, -.06], 11, PAPER.red, .02);
    /* 물 위에 뜨는 발 */
    const float = [[-1.9, .34], [-1.5, .06], [1.5, 0], [2.2, .3], [2.3, .5], [1.6, .56], [-1.8, .52]];
    k.sheet(float, PAPER.yellow, { t: .52, p: [q * 1.35, 0, .2], r: side, bucket: 'crayon' }).sheet(float.map(([x, y]) => [x * .98, y * .34 + .28]), SNOW, { t: .56, p: [q * 1.35, 0, .2], r: side });
    [[1.15, .7], [-.75, -.35]].forEach(([a, b]) => k.stick([q * 1.35, .5, a], [q * .55, .85, b], .05, PAPER.bark).stick([q * 1.35, .5, a], [q * 1.9, 1, b], .04, PAPER.bark));
  });
  /* 꼬리 */
  k.sheet(rect(2.5, .8, 0, -.4), '#FFF4E2', { t: .09, p: [0, 1.5, -2.75], r: [-HALF, 0, 0], bucket: 'crayon' });
  k.sheet([[-2.2, 1.4], [-3.2, 1.4], [-3.45, 2.55], [-2.95, 2.62]], PAPER.blue, { t: .12, r: side, bucket: 'crayon' });
  [-1, 1].forEach((q) => k.sheet(starPts(.24), PAPER.yellow, { t: .03, p: [q * .08, 2.05, -2.95], r: [0, HALF, 0] }));
  /* 앞유리와 코 */
  k.sheet(arch(.95, .62), '#CFE9FA', { t: .06, p: [0, 1.7, .95], r: [-.35, 0, 0] }).ring(.46, .04, SNOW, { p: [0, 1.86, .9], r: [-.35, 0, 0], arc: Math.PI, n: 14 });
  k.cyl(.6, .5, .4, PAPER.yellow, { p: [0, 1.2, 2.3], r: [HALF, 0, 0], n: 18 }).ring(.56, .05, SNOW, { p: [0, 1.2, 2.5], n: 20 });
  k.ball(.14, '#FFE27A', { p: [-.35, 1.0, 2.5], bucket: 'glow', n: 8, m: 6 }).ball(.14, '#FFE27A', { p: [.35, 1.0, 2.5], bucket: 'glow', n: 8, m: 6 });
  const group = k.build();
  [-1, 1].forEach((q) => { const t = textPlane('설아호', 1.15, { w: 256, h: 100, size: 82, color: '#FFFDF6' }); t.position.set(q * .635, 1.5, -.75); t.rotation.y = q * HALF; group.add(t); });
  const p = new Kit();
  [0, 1].forEach((i) => p.sheet([[-.07, 0], [.07, 0], [.17, .95], [.05, 1.15], [-.13, .95]], '#D9AC73', { t: .06, r: [0, 0, i * Math.PI], bucket: 'kraft' }));
  p.ball(.17, PAPER.red, { p: [0, 0, .08], n: 10, m: 8 });
  const prop = p.build();
  prop.position.set(0, 1.2, 2.62);
  const root = new THREE.Group();
  root.add(group); group.add(prop);
  root.rotation.order = 'YXZ';
  root.traverse((o) => { o.frustumCulled = false; });
  return { root, prop, seat: new THREE.Vector3(0, 1.05, -.1) };
}

/* ---------- 결과 보고 게시판: 코르크판에 쪽지와 그날 사진을 압정으로 꽂았어요 (물 위 말뚝에 서 있어요) ---------- */
export function noticeBoard() {
  const k = new Kit(), CORK = '#C99A62', LEAF = '#9BDB8A';
  [-1.32, 1.32].forEach((x) => k.cyl(.1, .13, 4.9, PAPER.bark, { p: [x, .75, -.02], n: 8, bucket: 'kraft' }));
  k.sheet(rect(3.15, 2.2, 0, .92), PAPER.bark, { t: .14, p: [0, 0, .02], bucket: 'kraft' });
  k.sheet(rect(2.88, 1.94, 0, 1.05), CORK, { t: .06, p: [0, 0, .1], bucket: 'kraft' });
  /* 눈 덮인 작은 지붕 */
  k.sheet([[-1.8, 0], [1.8, 0], [1.5, .4], [-1.5, .4]], PAPER.red, { t: .55, p: [0, 3.1, .04], bucket: 'crayon' });
  k.ball(1, SNOW, { p: [0, 3.5, .04], s: [1.62, .15, .32], bucket: 'snow' });
  /* 머리띠 · 쪽지 · 폴라로이드 사진 */
  k.sheet(rect(1.8, .48), PAPER.red, { t: .04, p: [0, 2.6, .15], r: [0, 0, -.02] });
  k.sheet(rect(1.78, .8), SNOW, { t: .03, p: [-.43, 1.6, .14], r: [0, 0, .03] });
  k.sheet(rect(.74, .86), '#FFFFFF', { t: .03, p: [.92, 1.5, .15], r: [0, 0, -.06] });
  k.ball(.1, PAPER.red, { p: [.98, 2.3, .22], s: [1, 1, .5], n: 10, m: 8 }).ball(.04, SNOW, { p: [.98, 2.31, .27], n: 6, m: 5 });
  k.sheet(rect(2.4, .42), LEAF, { t: .03, p: [0, 1.12, .14], r: [0, 0, -.015] });
  [[-1.22, 2.36, PAPER.blue], [.36, 2.37, PAPER.pink], [-1.1, 1.5, PAPER.yellow], [1.1, 1.36, PAPER.red]].forEach(([x, y, c]) => k.ball(.065, c, { p: [x, y, .19], n: 8, m: 6 }));
  tape(k, .5, PAPER.pink, { p: [-1.32, 2.88, .15], r: [0, 0, .6] });
  tape(k, .5, PAPER.yellow, { p: [1.3, 1.08, .15], r: [0, 0, .7] });
  /* 물에 꽂힌 말뚝 아래로 동그랗게 이는 물결 */
  [-1.32, 1.32].forEach((x) => k.ring(.28, .04, SNOW, { p: [x, -1.24, -.02], r: [HALF, 0, 0], n: 16 }));
  const g = k.build();
  const font = { font: 'Gaegu', weight: 700 };
  [['결과 보고', 1.5, 2.84, 0, { w: 384, h: 110, size: 80, color: SNOW }],
    ['12.16 생신모임', 1.6, 2.15, -.43, { w: 512, h: 110, size: 72, color: INK }],
    ['대성공! 냠냠', 1.3, 1.84, -.43, { w: 448, h: 110, size: 70, color: '#B33429' }],
    ['그날의 앨범 보기 →', 1.9, 1.33, 0, { w: 576, h: 110, size: 70, color: '#2C6B3A' }]
  ].forEach(([text, w, y, x, o]) => { const t = textPlane(text, w, { ...o, ...font }); t.position.set(x, y, .19); g.add(t); });
  /* 폴라로이드 안 사진(연포탕)과 밑에 적은 한마디. 사진이 늦게 와도 하얀 종이가 먼저 보여요 */
  const tex = new THREE.TextureLoader().load('album/thumbs/02.jpg');
  tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set(1, .62); tex.offset.set(0, .24);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(.62, .52), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2 }));
  const snap = new THREE.Group(); snap.position.set(.92, 1.5, .2); snap.rotation.z = -.06; g.add(snap);
  photo.position.set(0, .54, 0); photo.receiveShadow = true; snap.add(photo);
  const memo = textPlane('연포탕 최고!', .62, { w: 384, h: 96, size: 62, color: INK, ...font }); memo.position.set(0, .14, 0); snap.add(memo);
  g.traverse((o) => { o.frustumCulled = false; });
  return g;
}

/* ---------- 1차 고토위 결재판: 물 위 작은 나무 단 위 이젤에 검은 결재판을 세워 뒀어요 (1차 페이지의 가죽 결재판 + 가을 낙엽) ---------- */
export function meetingBinder() {
  const k = new Kit(), WOOD = PAPER.bark, LEATHER = '#2B2A30', SILVER = '#D8D3C6';
  /* 말뚝 네 개와 나무 단, 말뚝 아래 물결 */
  [[-.62, -.42], [.62, -.42], [-.62, .42], [.62, .42]].forEach(([x, z]) => {
    k.cyl(.08, .1, 1.5, WOOD, { p: [x, -.6, z], n: 8, bucket: 'kraft' });
    k.ring(.18, .03, SNOW, { p: [x, -.955, z], r: [HALF, 0, 0], n: 14 });
  });
  k.sheet(rect(1.6, 1.15, 0, -.575), PAPER.kraft, { t: .1, p: [0, .12, 0], r: [-HALF, 0, 0], bucket: 'kraft' });
  [-.38, 0, .38].forEach((z) => k.stick([-.8, .18, z], [.8, .18, z], .012, '#A57A55'));
  /* 이젤: 앞다리 둘, 뒷다리 하나, 결재판 받침 */
  k.stick([-.68, .17, .3], [-.62, 1.75, -.06], .04, WOOD).stick([.68, .17, .3], [.62, 1.75, -.06], .04, WOOD).stick([0, .17, -.42], [0, 1.7, -.1], .04, WOOD);
  k.stick([-.7, .46, .27], [.7, .46, .27], .05, WOOD);
  /* 단 위 가을 낙엽 두 장 */
  const leaf = [[0, 0], [.08, .1], [.2, .08], [.13, .2], [.2, .3], [.06, .27], [0, .38], [-.06, .27], [-.2, .3], [-.13, .2], [-.2, .08], [-.08, .1]];
  k.sheet(leaf, '#E0663A', { t: .02, p: [.5, .19, .3], r: [-HALF, 0, .8] });
  k.sheet([[0, 0], [.17, .16], [.1, .26], [0, .2], [-.1, .26], [-.17, .16]], '#F2B51C', { t: .02, p: [-.55, .19, .18], r: [-HALF, 0, -.5] });
  const g = k.build();
  /* 결재판: 뒤로 살짝 기대 서 있어요. 겉장 위에 은색 줄과 글씨, 아래에 흰 이름표 */
  const cover = new Kit();
  cover.sheet(rect(1.12, 1.46), LEATHER, { t: .1, edge: '#F4EFE2' });
  cover.sheet(rect(.05, 1.46, -.535, 0), '#1C1B20', { t: .12 });
  [1.13, .87].forEach((y) => cover.sheet(rect(.9, .018, 0, y), SILVER, { t: .02, p: [0, 0, .06], wobble: 0 }));
  cover.sheet(rect(.92, .44, 0, .14), '#FFFDF6', { t: .02, p: [0, 0, .06] });
  const book = cover.build();
  const font = { font: 'Gaegu', weight: 700 };
  [['결재를 바랍니다', .98, 1, { w: 448, h: 96, size: 72, color: '#F1ECE0' }],
    ['1차 고토위', .82, .44, { w: 384, h: 96, size: 82, color: INK }],
    ['2026.11 회동', .6, .25, { w: 384, h: 80, size: 60, color: '#6A6A72' }]
  ].forEach(([text, w, y, o]) => { const t = textPlane(text, w, { ...o, ...font }); t.position.set(0, y, .08); book.add(t); });
  book.position.set(0, .48, .2); book.rotation.x = -.2;
  g.add(book);
  g.traverse((o) => { o.frustumCulled = false; });
  return g;
}

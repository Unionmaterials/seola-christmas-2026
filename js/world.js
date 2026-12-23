/* 마을 만들기: 섬, 바다, 집, 트리, 소품 */
import * as THREE from 'three';
import { Kit, MAT, rect, circle, arch, starPts, wob, seeded, textPlane, glowTexture, canvas } from './paper.js';
import { PAPER } from './config.js';
import { tape, stitches, button, fishStall, igloo, penguin, sled, nutcracker, candyCane, gingerbread, yarn, craftCorner, spoolSeats, toyTrain, hangings, noticeBoard, meetingBinder } from './props.js';

const BULBS = [PAPER.red, PAPER.yellow, PAPER.blue, PAPER.green, PAPER.pink];
const WINDOW = '#FFE27A';
const SNOW = '#FFFDF6';
/* 트리에 매다는 소원카드 색 (화면에 띄우는 카드도 같은 색을 써요) */
export const WISH_COLORS = [PAPER.pink, PAPER.yellow, PAPER.sky, '#9BDB8A', SNOW, PAPER.orange, '#C9B5F2'];
const HALF = Math.PI / 2;

/* ---------- 걸을 수 있는 땅 ---------- */
const ISLAND = { rx: 20, rz: 13.6, n: 2.6 };
export const POND = { x: -11.2, z: 6.7, rx: 4.1, rz: 2.5 };
/* 자리 배치: 트리가 광장 한가운데, 우체통·표지판·솥은 광장 둘레 */
export const PLACE = {
  plaza: { x: 0, z: -1.4, rx: 8.8, rz: 6.5 },
  tree: { x: 0, z: -3 }, cake: { x: 0, z: 2.5 },
  mail: { x: -7.6, z: -4.3 }, sign: { x: 6.3, z: -6.4 }, fire: { x: 9.9, z: -1 },
  man: { x: 9.8, z: 7.8 }, stall: { x: 16.8, z: 7 }, igloo: { x: -16.6, z: 3.5 }, gate: { x: 0, z: 10.7 },
  /* 친구들은 말 거는 범위가 다른 물건과 겹치지 않게 떨어져 서 있어요 */
  seola: { x: 6.1, z: 3.5 }, puppy: { x: 14.4, z: 2 }, bird: { x: -6, z: 2.7 }, dock: { x: 0, z: 18 },
  /* 약속 장소 게시판: 비행기에서 내리면 바로 보이게 선착장 왼쪽 물 위에 */
  board: { x: -2.75, z: 14.4 },
  /* 1차 고토위 결재판: 게시판 맞은편, 선착장 오른쪽 물 위 */
  binder: { x: 2.7, z: 13.4 }
};
export const TRAIN_R = 3.7;
export function walkable(x, z) {
  if (Math.abs(x) < 1.15 && z > 10 && z < 20.4) return true;
  if (z < -9.6) return false;
  return Math.pow(Math.abs(x) / (ISLAND.rx - .9), ISLAND.n) + Math.pow(Math.abs(z) / (ISLAND.rz - .9), ISLAND.n) < 1;
}
export const onIce = (x, z) => ((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2 < .92;
const islandPts = (grow) => Array.from({ length: 130 }, (_, i) => {
  const a = i / 130 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  const w = 1 + .012 * Math.sin(a * 7) + .01 * Math.sin(a * 13 + 1);
  return [Math.sign(c) * Math.pow(Math.abs(c), 2 / ISLAND.n) * (ISLAND.rx + grow) * w, Math.sign(s) * Math.pow(Math.abs(s), 2 / ISLAND.n) * (ISLAND.rz + grow) * w];
});

/* ---------- 집 조각 공통 ---------- */
/* 용마루가 x축 방향인 몸통. w: 용마루 길이, d: 폭, h: 벽 높이, rh: 지붕 높이 */
export function body(k, { w, d, h, rh, wall, side = wall, roof, roofBucket = 'crayon', over = .35, snow = .5 }) {
  const t = .14, walls = h > .05;
  const gable = walls ? [[-d / 2, 0], [d / 2, 0], [d / 2, h], [0, h + rh], [-d / 2, h]] : [[-d / 2, 0], [d / 2, 0], [0, rh]];
  if (walls) [1, -1].forEach((q) => k.sheet(rect(w, h), wall, { t, p: [0, 0, q * (d / 2 - t / 2)], bucket: 'crayon' }));
  [1, -1].forEach((q) => k.sheet(gable, side, { t, p: [q * (w / 2 - t / 2), 0, 0], r: [0, HALF, 0], bucket: walls ? 'crayon' : 'kraft' }));
  /* 벽 모서리를 마스킹 테이프로 붙였어요 */
  if (walls) [[1, 1, '#FFE08A'], [-1, 1, '#F9C7D5']].forEach(([a, b, c], i) => tape(k, .8, c, { p: [a * (w / 2 - .22), h * (i ? .78 : .3), b * (d / 2 + .02)], r: [0, 0, a * .35] }));
  const slope = Math.atan2(rh, d / 2), len = Math.hypot(rh, d / 2) + (walls ? over : .05), W = w + over * 1.6;
  [0, Math.PI].forEach((turn, i) => {
    k.push([0, h + rh + .1, 0], [0, turn, 0]).push([0, 0, 0], [slope - HALF, 0, 0]);
    k.sheet(rect(W + .12, len + .1, 0, -len - .1), '#E3B982', { t: .07, p: [0, 0, -.12], bucket: 'kraft' });
    k.sheet(rect(W, len, 0, -len), roof, { t: .16, bucket: roofBucket });
    stitches(k, (q) => [-W / 2 + .15 + (W - .3) * q, -len + .16, .11], Math.round(W * 3.4), SNOW, .024);
    if (snow) {
      const rnd = seeded(Math.round(w * 31 + i * 7 + rh * 5)), low = [];
      for (let s = 0; s <= 14; s++) low.push([W / 2 - W * s / 14, -len * snow * (.72 + rnd() * .5)]);
      k.sheet([[-W / 2 - .04, .1], [W / 2 + .04, .1], ...low], SNOW, { t: .16, p: [0, 0, .13], bucket: 'snow' });
    }
    k.pop().pop();
  });
}
export function windowPane(k, w, h, p, { round = false, bar = '#B8541F', r } = {}) {
  k.push(p, r);
  k.sheet(round ? circle(w / 2 + .09) : rect(w + .18, h + .18, 0, -h / 2 - .09), SNOW, { t: .08 });
  k.sheet(round ? circle(w / 2) : rect(w, h, 0, -h / 2), WINDOW, { t: .1, bucket: 'glow', p: [0, 0, .01] });
  k.box(.06, h, .13, bar).box(w, .06, .13, bar);
  if (!round) k.sheet(rect(w + .28, .17, 0, -h / 2 - .14), SNOW, { t: .2, p: [0, 0, .05], bucket: 'snow', wobble: .03 });
  k.pop();
}
export function wreath(k, r, p, rot) {
  k.push(p, rot);
  k.ring(r, r * .3, PAPER.green, { n: 10 });
  for (let i = 0; i < 5; i++) k.ball(r * .13, PAPER.red, { p: [Math.cos(i * 1.26) * r, Math.sin(i * 1.26) * r, r * .28], n: 6, m: 5 });
  [1, -1].forEach((q) => k.sheet([[0, 0], [.5 * r * q, .35 * r], [.5 * r * q, -.3 * r]], PAPER.red, { t: .05, p: [0, r, r * .3] }));
  k.pop();
}
export function bulbLine(k, a, b, n, sag) {
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const q = i / n, p = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * q);
    p[1] -= sag * 4 * q * (1 - q);
    if (prev) k.stick(prev, p, .018, '#2B2B40', { n: 4 });
    if (i && i < n) k.ball(.085, BULBS[i % 5], { p: [p[0], p[1] - .09, p[2]], n: 7, m: 6, bucket: 'glow' });
    prev = p;
  }
}
const groundSnow = (k, rx, rz, p = [0, 0, 0]) => k.ball(1, SNOW, { p, s: [rx, .16, rz], n: 18, m: 8, bucket: 'snow' });

/* ---------- 서로 다른 집 네 채 ---------- */
function barn() {
  const k = new Kit();
  groundSnow(k, 3.9, 2.7);
  body(k, { w: 5.8, d: 4, h: 2.3, rh: 1.7, wall: '#FFF4E2', side: '#EBD7B8', roof: PAPER.red, roofBucket: 'ridge', snow: .42 });
  const z = 2.02;
  k.sheet(rect(1.5, 1.75), PAPER.red, { p: [0, .02, z] });
  [[-.62, .62], [.62, -.62]].forEach(([x0, x1]) => k.sheet([[x0 - .07, .12], [x0 + .07, .12], [x1 + .07, 1.62], [x1 - .07, 1.62]], SNOW, { t: .04, p: [0, 0, z + .08] }));
  k.sheet(rect(.08, 1.7), SNOW, { t: .05, p: [0, .05, z + .08] });
  windowPane(k, .9, .8, [-1.85, 1.15, z], { bar: '#B8352C' });
  windowPane(k, .9, .8, [1.85, 1.15, z], { bar: '#B8352C' });
  windowPane(k, .8, .8, [2.95, 1.9, 0], { round: true, bar: '#B8352C', r: [0, HALF, 0] });
  bulbLine(k, [-3, 2.08, 2.5], [3, 2.08, 2.5], 13, .22);
  return k.build();
}
function orangeHouse() {
  const k = new Kit();
  groundSnow(k, 3, 2.8);
  k.push([0, 0, 0], [0, HALF, 0]);
  body(k, { w: 3.8, d: 4, h: 3.2, rh: 2, wall: '#E2733A', side: PAPER.orange, roof: '#F5A3B5', snow: .34 });
  k.pop();
  const z = 1.95;
  k.sheet(arch(1.1, 1.75), '#B8541F', { p: [-.9, .02, z] });
  k.ball(.07, PAPER.yellow, { p: [-.55, .8, z + .1], n: 7, m: 6, bucket: 'glow' });
  windowPane(k, .85, .85, [.95, 1.2, z]);
  windowPane(k, .7, .75, [-.85, 2.75, z]);
  windowPane(k, .7, .75, [.85, 2.75, z]);
  windowPane(k, .85, .85, [0, 4, z], { round: true });
  wreath(k, .26, [-.9, 1.22, z + .12]);
  windowPane(k, .8, .85, [-2.02, 1.9, .2], { r: [0, -HALF, 0] });
  k.box(.62, 2.2, .62, '#7C7F99', { p: [1.25, 4.5, -.7] }).box(.82, .2, .82, '#5F6280', { p: [1.25, 5.6, -.7] });
  k.ball(.42, SNOW, { p: [1.25, 5.72, -.7], s: [1, .4, 1], bucket: 'snow' });
  bulbLine(k, [-2.2, 3.1, 2.3], [0, 5.2, 2.35], 7, .12);
  bulbLine(k, [0, 5.2, 2.35], [2.2, 3.1, 2.3], 7, .12);
  return k.build();
}
function cupTower() {
  const k = new Kit();
  groundSnow(k, 2.7, 2.6);
  const H = 3.3, r0 = 1.95, r1 = 1.5;
  k.cyl(r1, r0, H, '#A9E3C5', { p: [0, H / 2, 0], n: 26, bucket: 'crayon' });
  stitches(k, (q) => { const a = q * 6.283, r = r1 + .1; return [Math.sin(a) * r, H - .28, Math.cos(a) * r]; }, 34, SNOW, .024);
  k.ring(r0 + .03, .13, '#E8F7EF', { p: [0, .12, 0], r: [HALF, 0, 0], n: 26 });
  const at = (a, y, out = .03) => { const r = r0 + (r1 - r0) * y / H + out; return { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] }; };
  [[-1, 2.6], [-.45, .55], [.55, 2.7], [1.05, 1.9], [1.2, .7], [-1.25, 1.5], [.5, 1.1], [-.75, 1.95], [.95, 2.85]].forEach(([a, y]) => k.sheet(circle(.15, 12), '#FFFFFF', { t: .04, ...at(a, y, .02) }));
  k.cone(2.46, 2.95, '#E3B982', { p: [0, H - .2, 0], n: 13, tooth: .08, fold: .93, bucket: 'kraft' }).cone(2.35, 2.9, '#F05A4C', { p: [0, H - .08, 0], n: 13, tooth: .08, fold: .93, bucket: 'crayon' });
  k.cone(1.02, 1.28, SNOW, { p: [0, H + 1.62, 0], n: 9, tooth: .25, fold: .86, bucket: 'snow' });
  k.stick([0, H + 2.7, 0], [0, H + 3.5, 0], .035, '#5B4636').sheet([[0, 0], [.75, .22], [0, .44]], PAPER.yellow, { t: .05, p: [0, H + 3, 0] });
  k.sheet(arch(.95, 1.45), PAPER.blue, at(0, .02, .02));
  k.ball(.06, PAPER.yellow, { p: [.3, .72, 2], n: 7, m: 6, bucket: 'glow' });
  windowPane(k, .85, .85, at(0, 2.45, .04).p, { round: true, bar: '#3F8F6B' });
  for (let i = 0; i < 8; i++) {
    const a = -1.3 + i * .37, b = a + .37, y = (x) => 1.75 + Math.cos(x * 8.5) * .07;
    const A = at(a, y(a), .1).p, B = at(b, y(b), .1).p;
    k.stick(A, B, .018, '#2B2B40', { n: 4 }).ball(.085, BULBS[i % 5], { p: [B[0], B[1] - .09, B[2]], n: 7, m: 6, bucket: 'glow' });
  }
  return k.build();
}
function aFrame() {
  const k = new Kit();
  groundSnow(k, 3, 2.7);
  k.push([0, 0, 0], [0, HALF, 0]);
  body(k, { w: 3.4, d: 4.8, h: 0, rh: 4.3, wall: PAPER.kraft, side: '#E3B47A', roof: PAPER.blue, snow: .36, over: .5 });
  k.pop();
  const z = 1.75;
  k.sheet([[-.7, 0], [.7, 0], [0, 1.25]], SNOW, { t: .08, p: [0, 2.05, z] }).sheet([[-.52, 0], [.52, 0], [0, .95]], WINDOW, { t: .1, p: [0, 2.13, z + .02], bucket: 'glow' });
  k.box(.06, .9, .13, '#9C6F42', { p: [0, 2.55, z + .02] });
  k.sheet(rect(.95, 1.5), PAPER.red, { p: [0, .02, z] });
  k.box(1.7, .16, .5, SNOW, { p: [0, 1.66, z + .18], bucket: 'snow' });
  wreath(k, .22, [0, 1.02, z + .12]);
  windowPane(k, .5, .55, [-1.1, .85, z]);
  windowPane(k, .5, .55, [1.1, .85, z]);
  bulbLine(k, [-2.3, .35, 2.12], [0, 4.25, 2.12], 9, .05);
  bulbLine(k, [0, 4.25, 2.12], [2.3, .35, 2.12], 9, .05);
  return k.build();
}

/* ---------- 나무 ---------- */
function pineKit(shade) {
  const k = new Kit();
  const greens = [['#36984B', '#43A955', '#57B862'], ['#2F8A5B', '#3C9D6A', '#58B582']][shade];
  groundSnow(k, .8, .75);
  k.cyl(.16, .2, .7, PAPER.bark, { p: [0, .35, 0], n: 8, bucket: 'kraft' });
  /* 색종이 아래로 골판지가 한 겹씩 보여요 */
  [[1.12, 1.35, .5, 9], [.88, 1.2, 1.15, 8], [.62, 1.1, 1.8, 7]].forEach(([r, h, y, n], i) => k.cone(r + .07, h, '#DDB27B', { p: [0, y - .07, 0], n, bucket: 'kraft' }).cone(r, h, greens[i], { p: [0, y, 0], n, bucket: 'crayon' }));
  k.cone(.32, .56, SNOW, { p: [0, 2.37, 0], n: 6, tooth: .1, bucket: 'snow' });
  [[0, .62, .98, .9], [2.1, .62, 1, .8], [4.2, .65, .96, .8], [1, 1.28, .76, .7], [3.4, 1.28, .74, .6]].forEach(([a, y, r, s]) => k.ball(.2 * s, SNOW, { p: [Math.cos(a) * r, y + .1, Math.sin(a) * r], s: [1.3, .5, 1], n: 8, m: 6, bucket: 'snow' }));
  return k.build();
}

let glowTex = null;
export function spriteMaterial(opacity = 1) {
  glowTex = glowTex || glowTexture();
  return new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
}

export function bigTree() {
  const group = new THREE.Group();
  const k = new Kit();
  groundSnow(k, 3.6, 3.1);
  k.cyl(.42, .52, 1.4, PAPER.bark, { p: [0, .7, 0], bucket: 'kraft' });
  const tiers = [[2.95, 3.1, .85, '#36984B', 15], [2.4, 2.8, 2.3, '#43A955', 14], [1.85, 2.5, 3.75, '#57B862', 12], [1.25, 2.2, 5.15, '#72C86D', 10]];
  tiers.forEach(([r, h, y, c, n]) => {
    k.cone(r + .13, h, '#DDB27B', { p: [0, y - .13, 0], n, tooth: .32, fold: .88, bucket: 'kraft' }).cone(r, h, c, { p: [0, y, 0], n, tooth: .32, fold: .88, bucket: 'crayon' });
    stitches(k, (q) => { const a = q * 6.283, rr = r * .9 * .9 + .02; return [Math.sin(a) * rr, y + h * .1 + .42, Math.cos(a) * rr]; }, Math.round(r * 13), '#DFF5C8', .024);
  });
  /* 크래프트 장식: 단추, 리본, 사탕 지팡이 */
  [[0, .9, .2, PAPER.yellow], [0, -1.1, .22, PAPER.pink], [1, .35, .2, PAPER.red], [1, -.7, .2, PAPER.sky], [2, .7, .16, PAPER.yellow]].forEach(([i, a, up, c]) => { const [r, h, y] = tiers[i], q = r * .9 * (1 - up) + .1; button(k, .2, c, [Math.sin(a) * q, y + h * up + .05, Math.cos(a) * q], [-.6 * Math.cos(a), a, 0]); });
  /* (층, 각도, 높이 비율) -> 잎 표면 위치 */
  const on = (i, a, up, out = .04) => { const [r, h, y] = tiers[i]; const q = r * .94 * (1 - up) + out; return [Math.sin(a) * q, y + h * up + .1, Math.cos(a) * q]; };
  const colors = [PAPER.red, PAPER.yellow, PAPER.blue, PAPER.pink, SNOW, PAPER.orange];
  tiers.forEach((tier, i) => {
    const count = 11 - i * 2;
    for (let j = 0; j < count; j++) {
      const a = j / count * 6.283 + i * .7, size = .21 - i * .022;
      const p = on(i, a, .06 + (j % 2) * .1, .12);
      k.ball(size, colors[(j + i * 2) % 6], { p, n: 10, m: 8 });
      k.cyl(.05, .05, .09, '#E8B83A', { p: [p[0], p[1] + size + .02, p[2]], n: 6 });
    }
  });
  group.add(k.build());
  /* 전구는 세 묶음으로 나눠 번갈아 깜빡여요 */
  const lights = [0, 1, 2].map((phase) => {
    const b = new Kit();
    tiers.forEach((tier, i) => {
      const n = 24 - i * 5;
      for (let j = phase; j < n; j += 3) {
        const a = j / n * 6.283;
        b.ball(.085, BULBS[(j + i) % 5], { p: on(i, a, .24 + Math.sin(a * 3) * .04, .07), n: 7, m: 6, bucket: 'glow' });
      }
    });
    const g = b.build({ cast: false, receive: false });
    g.children[0].material = MAT.glow.clone();
    group.add(g);
    return g.children[0].material;
  });
  const star = new Kit().sheet(starPts(.85), PAPER.yellow, { t: .22, bucket: 'glow', edge: '#FFE9B0' }).build({ receive: false });
  star.position.set(0, 7.85, 0);
  const halo = new THREE.Sprite(spriteMaterial(1));
  halo.scale.setScalar(5); halo.position.set(0, 7.85, .2);
  group.add(star, halo);
  return { group, lights, star, halo };
}

/* ---------- 소품 ---------- */
function lamp() {
  const k = new Kit();
  groundSnow(k, .55, .5);
  k.cyl(.07, .1, 2.6, PAPER.navy, { p: [0, 1.3, 0], n: 8 });
  k.cyl(.36, .24, .62, WINDOW, { p: [0, 2.9, 0], n: 6, bucket: 'glow' });
  k.cyl(.04, .52, .38, PAPER.navy, { p: [0, 3.38, 0], n: 6 }).cyl(.27, .27, .08, PAPER.navy, { p: [0, 2.58, 0], n: 6 });
  k.ball(.3, SNOW, { p: [0, 3.48, 0], s: [1, .42, 1], bucket: 'snow' });
  wreath(k, .27, [0, 1.95, .12]);
  const g = k.build();
  const halo = new THREE.Sprite(spriteMaterial(.8));
  halo.scale.setScalar(3.4); halo.position.set(0, 2.9, .3);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: halo.material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .4 }));
  pool.rotation.x = -HALF; pool.position.y = .09;
  g.add(halo, pool);
  g.userData.glow = [[halo.material, .8], [pool.material, .4]];
  return g;
}
function mailbox() {
  const k = new Kit();
  groundSnow(k, .8, .7);
  k.cyl(.11, .13, 1.2, PAPER.bark, { p: [0, .6, 0], n: 8, bucket: 'kraft' });
  k.sheet(arch(1.05, 1), PAPER.red, { t: 1.1, p: [0, 1.1, 0], edge: '#F2796C' });
  k.sheet(arch(.8, .76), '#F26B5E', { t: .08, p: [0, 1.2, .58] });
  k.box(.5, .07, .05, '#7A2E2A', { p: [0, 1.62, .63] });
  k.sheet(rect(.42, .28), SNOW, { t: .03, p: [.02, 1.64, .64], r: [0, 0, .12] });
  k.ball(.62, SNOW, { p: [0, 2.06, 0], s: [.92, .26, 1], bucket: 'snow' });
  k.stick([.58, 1.35, .1], [.58, 2.05, .1], .035, '#7A5A3A').sheet([[0, 0], [.42, 0], [.3, .14], [.42, .28], [0, .28]], PAPER.yellow, { t: .05, p: [.58, 1.78, .1] });
  k.sheet(rect(1.25, .44), SNOW, { t: .08, p: [0, .5, .22], r: [0, 0, .05] });
  const g = k.build();
  const label = textPlane('방명록', 1.15, { w: 256, h: 92, size: 74, color: PAPER.red });
  label.position.set(0, .72, .275); label.rotation.z = .05;
  g.add(label);
  return g;
}
function signpost(dday) {
  const k = new Kit();
  groundSnow(k, .8, .65);
  k.cyl(.1, .12, 3.1, PAPER.bark, { p: [0, 1.55, 0], n: 8, bucket: 'kraft' });
  k.ball(.24, SNOW, { p: [0, 3.1, 0], s: [1, .5, 1], bucket: 'snow' });
  const boards = [[2.45, 1, PAPER.yellow, '12.16 WED', '#3B2A1E'], [1.72, -1, PAPER.pink, '대성공!', '#3B2A1E'], [.99, 1, '#9BDB8A', dday, '#B33429']];
  const texts = boards.map(([y, dir, color, text, ink], i) => {
    const r = [0, (i - 1) * -.06, 0];
    const pts = [[-1.1, 0], [.9, 0], [1.28, .29], [.9, .58], [-1.1, .58]].map(([x, yy]) => [x * dir, yy]);
    k.sheet(pts, PAPER.kraft, { t: .1, p: [0, y, .16], r, bucket: 'kraft' }).sheet(pts.map(([x, yy]) => [x * .93, .04 + yy * .86]), color, { t: .05, p: [0, y, .23], r });
    const label = textPlane(text, 1.8, { w: 384, h: 110, size: 80, color: ink, font: 'Gaegu', weight: 700 });
    label.position.set(0, y + .29, .28); label.rotation.y = r[1];
    return label;
  });
  const g = k.build();
  g.add(...texts);
  return g;
}
function campfire() {
  const k = new Kit();
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.ball(.25, i % 2 ? '#B8B4C8' : '#A6A1BA', { p: [Math.cos(a) * 1.05, .12, Math.sin(a) * 1.05], s: [1.2, .75, 1], n: 7, m: 5 }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + .3; k.stick([Math.cos(a) * .8, .16, Math.sin(a) * .8], [-Math.cos(a) * .8, .3, -Math.sin(a) * .8], .13, PAPER.bark, { n: 8, bucket: 'kraft' }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .52; k.stick([Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15], [0, 3.1, 0], .06, '#E9C48E'); }
  k.stick([0, 3.05, 0], [0, 1.9, 0], .025, '#3B2A1E', { n: 4 });
  const profile = [[.1, 0], [.5, .05], [.78, .3], [.85, .62], [.8, .9], [.92, .95]].map(([x, y]) => new THREE.Vector2(x, y));
  k.solid(new THREE.LatheGeometry(profile, 20), PAPER.navy, { p: [0, .95, 0] });
  k.ring(.88, .07, '#56608F', { p: [0, 1.9, 0], r: [HALF, 0, 0] });
  k.cyl(.8, .8, .05, '#F6C38A', { p: [0, 1.82, 0], n: 20 });
  [[.2, .3], [-.35, .1], [.1, -.35]].forEach(([x, z]) => k.sheet([[-.2, 0], [0, .14], [.2, 0], [0, -.1]], '#FFF1DC', { t: .06, p: [x, 1.9, z], r: [-HALF, 0, x * 4] }));
  k.ring(.16, .05, '#F08A7A', { p: [.4, 1.88, .05], r: [HALF, 0, 0], arc: 4, n: 8 });
  [1, -1].forEach((q) => k.ring(.2, .05, PAPER.navy, { p: [q * .95, 1.6, 0], n: 10 }));
  k.sheet(rect(1.2, .6), SNOW, { t: .08, p: [1.75, .75, .5], r: [0, -.1, -.1] }).stick([1.75, 0, .45], [1.75, .9, .45], .05, PAPER.bark);
  [[-2.3, .2, .5], [.2, -2.1, 1.5]].forEach(([x, z, a]) => { k.push([x, .3, z], [0, a, 0]); k.cyl(.3, .3, 1.5, PAPER.bark, { r: [HALF, 0, 0], bucket: 'kraft', n: 10 }); k.box(.5, .12, 1.4, SNOW, { p: [0, .27, 0], bucket: 'snow' }); k.pop(); });
  const g = k.build();
  const label = textPlane('MENU?', 1.1, { w: 256, h: 120, size: 82, color: PAPER.red });
  label.position.set(1.8, 1.04, .56); label.rotation.set(0, -.1, -.1);
  g.add(label);
  const shape = (s) => [[0, 0], [.34, .12], [.42, .42], [.22, .62], [.2, .95], [-.02, 1.2], [-.14, .82], [-.3, .66], [-.42, .36], [-.3, .1]].map(([x, y]) => [x * s, y * s]);
  const flames = [[0, 1, PAPER.orange], [1.05, .95, '#FF9D4A'], [2.1, 1, PAPER.orange], [.3, .62, PAPER.yellow], [1.6, .62, PAPER.yellow]].map(([a, s, c], i) => {
    const f = new Kit().sheet(shape(s * .9), c, { t: .06, bucket: 'glow', edge: '#FFD98A' }).build({ cast: false, receive: false });
    f.rotation.y = a; f.position.set(i > 2 ? .06 : 0, .18, i > 2 ? .24 : 0);
    g.add(f);
    return f;
  });
  const light = new THREE.PointLight('#FF9A4A', 14, 10, 1.8);
  light.position.set(0, 1.2, 1.3);
  const halo = new THREE.Sprite(spriteMaterial(.7));
  halo.scale.setScalar(4.5); halo.position.set(0, .8, .6);
  g.add(light, halo);
  return { group: g, flames, light };
}
function cakeTable() {
  const g = new THREE.Group();
  const k = new Kit();
  k.cyl(1.35, 1.35, .14, SNOW, { p: [0, 1, 0], n: 26 });
  k.cyl(1.36, 1.5, .95, '#FFE1EA', { p: [0, .48, 0], n: 26 });
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; k.ball(.17, i % 2 ? '#F9C7D5' : SNOW, { p: [Math.cos(a) * 1.36, .92, Math.sin(a) * 1.36], s: [1, 1, .6], r: [0, -a + HALF, 0], n: 7, m: 5 }); }
  k.cyl(.92, .92, .55, '#FFF4E2', { p: [0, 1.34, 0], n: 26 }).cyl(.62, .62, .46, '#F9C7D5', { p: [0, 1.84, 0], n: 22 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.ball(.12, '#F58FB0', { p: [Math.cos(a) * .84, 1.63, Math.sin(a) * .84], n: 7, m: 5 }).ball(.09, SNOW, { p: [Math.cos(a) * .92, 1.1, Math.sin(a) * .92], n: 7, m: 5 }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.ball(.1, i % 2 ? PAPER.red : SNOW, { p: [Math.cos(a) * .54, 2.1, Math.sin(a) * .54], n: 7, m: 5 }); }
  /* 가운데 단 둘레에 줄무늬 초 8개 */
  const SMALL = [PAPER.sky, PAPER.yellow, '#9BDB8A', '#C9B5F2', PAPER.orange, PAPER.sky, PAPER.yellow, '#9BDB8A'], tips = [];
  SMALL.forEach((c, i) => {
    const a = (i + .5) / 8 * 6.283, x = Math.sin(a) * .77, z = Math.cos(a) * .77;
    for (let s = 0; s < 4; s++) k.cyl(.052, .052, .12, s % 2 ? SNOW : c, { p: [x, 1.68 + s * .12, z], n: 8 });
    k.stick([x, 2.1, z], [x, 2.17, z], .012, '#3B2A1E', { n: 4 });
    tips.push([x, 2.17, z]);
  });
  g.add(k.build());
  const flame = (x, y, z, s) => {
    const f = new Kit().sheet([[0, 0], [.1, .12], [0, .34], [-.1, .12]], PAPER.yellow, { t: .04, bucket: 'glow', edge: '#FFD98A' }).build({ cast: false, receive: false });
    f.position.set(x, y, z); f.scale.setScalar(s);
    const halo = new THREE.Sprite(spriteMaterial(.8)); halo.scale.setScalar(1.3); halo.position.y = .15;
    f.add(halo); g.add(f); f.userData.base = s;
    return f;
  };
  const small = tips.map(([x, y, z]) => flame(x, y, z, .72));
  /* 숫자 초 3·1: 노란 종이에 흰 테두리를 둘러서 트리 앞에서도 잘 보여요 */
  const digits = ['3', '1'].map((n, i) => {
    const x = i ? .3 : -.3;
    const digit = textPlane(n, .92, { w: 160, h: 200, size: 196, color: i ? '#FF7FAE' : '#FFC21A', font: 'Jua', outline: [['#FFFDF6', 40], ['#6B4226', 12]] });
    digit.position.set(x, 2.66, .08);
    g.add(digit);
    return flame(x, 3.2, .1, 1.05);
  });
  return { group: g, flames: [...small, ...digits] };
}
export function snowman() {
  const k = new Kit();
  groundSnow(k, 1.3, 1.1);
  k.ball(.85, SNOW, { p: [0, .72, 0], n: 18, m: 12, bucket: 'snow' }).ball(.6, SNOW, { p: [0, 1.78, 0], n: 16, m: 12, bucket: 'snow' });
  [-.2, .2].forEach((x) => k.ball(.07, '#3B2A1E', { p: [x, 1.9, .56], n: 7, m: 5 }));
  k.solid(new THREE.ConeGeometry(.09, .5, 8), PAPER.orange, { p: [0, 1.76, .78], r: [HALF, 0, 0] });
  k.ring(.5, .13, PAPER.red, { p: [0, 1.36, 0], r: [HALF, 0, 0] }).sheet(rect(.26, .7), PAPER.red, { t: .08, p: [.35, .72, .78], r: [.2, 0, .15] });
  [.95, .65].forEach((y) => k.ball(.07, PAPER.blue, { p: [0, y, .83], n: 7, m: 5 }));
  k.stick([-.7, 1, 0], [-1.45, 1.55, .1], .045, '#8A6440').stick([.7, 1, 0], [1.4, 1.35, .2], .045, '#8A6440').stick([-1.2, 1.37, .07], [-1.25, 1.75, .07], .03, '#8A6440');
  k.cyl(.68, .68, .07, PAPER.navy, { p: [0, 2.24, 0], n: 18 }).cyl(.4, .44, .6, PAPER.navy, { p: [0, 2.55, 0], n: 16 }).cyl(.455, .455, .14, PAPER.red, { p: [0, 2.36, 0], n: 16 });
  return k.build();
}

/* ---------- 가랜드 문 ---------- */
export function garlandGate(bday, lines) {
  const g = new THREE.Group();
  const k = new Kit();
  const X = 5.2;
  [-X, X].forEach((x) => {
    groundSnow(k, .7, .6, [x, 0, 0]);
    for (let i = 0; i < 7; i++) k.cyl(.14, .14, .92, i % 2 ? PAPER.red : SNOW, { p: [x, .46 + i * .92, 0], n: 10 });
    k.ball(.3, PAPER.yellow, { p: [x, 6.6, 0], n: 10, m: 8, bucket: 'glow' });
  });
  g.add(k.build());
  const colors = [PAPER.red, PAPER.yellow, PAPER.green, PAPER.blue, PAPER.pink, PAPER.orange, SNOW];
  let ci = 0;
  const rows = (lines || [[bday ? 'HAPPY BIRTHDAY' : 'HAPPY BIRTHDAY &', 6.35, .85], [bday ? '설아야 생일 축하해!' : 'MERRY CHRISTMAS', 5.15, .75]]).map(([text, y, sag]) => {
    const row = new THREE.Group(), kit = new Kit();
    const at = (t) => [-X + X * 2 * t, -sag * 4 * t * (1 - t), 0];
    for (let i = 0; i < 24; i++) kit.stick(at(i / 24), at((i + 1) / 24), .035, i % 2 ? SNOW : PAPER.red, { n: 5 });
    [...text].forEach((ch, i) => {
      if (ch === ' ') return;
      const t = (i + .75) / (text.length + .5), p = at(t), tilt = -sag * 4 * (1 - 2 * t) / (X * 2);
      const fill = colors[ci++ % 7];
      kit.sheet([[-.3, 0], [-.3, -.6], [0, -.84], [.3, -.6], [.3, 0]], fill, { t: .07, p, r: [0, 0, tilt] });
      const letter = textPlane(ch, .62, { w: 96, h: 96, size: 78, font: 'Gaegu', weight: 700, color: fill === PAPER.yellow || fill === SNOW ? '#3B2A1E' : SNOW });
      letter.position.set(p[0] + tilt * .34, p[1] - .36, .05); letter.rotation.z = tilt;
      row.add(letter);
    });
    row.add(kit.build());
    row.position.y = y;
    g.add(row);
    return row;
  });
  return { group: g, rows };
}

/* ---------- 땅 · 바다 · 먼 풍경 ---------- */
function ground() {
  const k = new Kit();
  const flat = (pts, color, y, t, bucket) => k.sheet(pts, color, { t, p: [0, y - t / 2, 0], r: [-HALF, 0, 0], bucket, wobble: 0 });
  flat(islandPts(0), '#F3F5FC', 0, .34, 'snow');
  flat(islandPts(.28), '#DDE3F4', -.34, .34, 'paper');
  flat(islandPts(.6), '#E2BE8C', -.68, .42, 'kraft');
  flat(islandPts(1), '#C99A62', -1.1, .5, 'kraft');
  /* 섬 가장자리 바느질 */
  const hem = islandPts(-.5);
  stitches(k, (q) => { const f = (q % 1) * 130, i = Math.floor(f), a = hem[i % 130], b = hem[(i + 1) % 130], t = f - i; return [a[0] + (b[0] - a[0]) * t, .015, -(a[1] + (b[1] - a[1]) * t)]; }, 180, '#8FA6DE', .035);
  /* 트리를 둘러싼 광장: 종이 도일리 세 겹을 겹쳐 깔고 실로 꿰맸어요 */
  const P = PLACE.plaza;
  const oval2 = (s, teeth, depth) => Array.from({ length: 200 }, (_, i) => { const a = i / 200 * 6.283, r = s * (1 + depth * Math.abs(Math.sin(a * teeth))); return [Math.cos(a) * P.rx * r, Math.sin(a) * P.rz * r]; });
  k.sheet(oval2(1, 22, .026), '#E9C08F', { t: .05, p: [P.x, .02, P.z], r: [-HALF, 0, 0], wobble: 0, bucket: 'kraft' });
  k.sheet(oval2(.965, 22, .026), '#FBEBD3', { t: .05, p: [P.x, .05, P.z], r: [-HALF, 0, 0], wobble: 0 });
  k.sheet(oval2(.8, 1, 0), '#F8D9DF', { t: .03, p: [P.x, .075, P.z], r: [-HALF, 0, 0], wobble: 0, bucket: 'crayon' });
  k.sheet(oval2(.765, 1, 0), '#FFF3E0', { t: .03, p: [P.x, .09, P.z], r: [-HALF, 0, 0], wobble: 0, bucket: 'crayon' });
  stitches(k, (q) => [P.x + Math.cos(q * 6.283) * P.rx * .9, .085, P.z + Math.sin(q * 6.283) * P.rz * .9], 96, PAPER.red, .03);
  for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * 6.283; button(k, .19, [PAPER.red, PAPER.yellow, PAPER.green, PAPER.sky, PAPER.pink][i % 5], [P.x + Math.cos(a) * P.rx * .69, .1, P.z + Math.sin(a) * P.rz * .69]); }
  /* 광장에서 눈사람·연못으로 이어지는 단추 징검다리 */
  [[-9.2, 3.8], [-8.6, 2.6], [8.2, 4.6], [7.6, 5.7], [8.6, 6.4], [13.6, 3.8], [14.2, 4.7]].forEach(([x, z], i) => button(k, .42, [PAPER.sky, PAPER.pink, PAPER.yellow, PAPER.red, PAPER.lime, PAPER.orange, PAPER.sky][i], [x, .03, z]));
  /* 나무길과 선착장 */
  const rnd = seeded(9);
  for (let z = 20.2, i = 0; z > 5.2; z -= .74, i++) {
    const w = 2.5 + rnd() * .2;
    k.push([(rnd() - .5) * .1, .05, z], [-HALF, 0, (rnd() - .5) * .05]);
    k.sheet(rect(w, .62, 0, -.31), i % 2 ? '#D9AC73' : '#E3B982', { t: .12, bucket: 'kraft' });
    k.sheet(rect(w * .72, .07, 0, -.035), PAPER.yellow, { t: .02, p: [0, 0, .07], wobble: .012 });
    k.pop();
  }
  [14.2, 17, 20].forEach((z) => [-1.3, 1.3].forEach((x) => { k.cyl(.14, .14, 2.6, PAPER.bark, { p: [x, -.35, z], n: 8, bucket: 'kraft' }); k.ball(.18, SNOW, { p: [x, .95, z], s: [1, .5, 1], n: 8, m: 6, bucket: 'snow' }); }));
  /* 얼음 연못 */
  const oval = (rx, rz) => circle(1, 40).map(([x, y]) => [x * rx, y * rz]);
  k.sheet(oval(POND.rx + .4, POND.rz + .36), SNOW, { t: .12, p: [POND.x, .03, POND.z], r: [-HALF, 0, 0], bucket: 'snow', wobble: .06 });
  k.sheet(oval(POND.rx, POND.rz), '#A9D6F2', { t: .06, p: [POND.x, .075, POND.z], r: [-HALF, 0, 0] });
  [[-1.8, .5, .5], [.4, -.8, .4], [1.5, .7, .55], [-.5, 1.3, .45], [2.2, -.4, .3]].forEach(([x, z, r]) => k.sheet([[-r * 1.4, -.04], [r * 1.4, .02], [r * 1.2, .07], [-r * 1.2, .03]], '#E6F6FF', { t: .02, p: [POND.x + x, .11, POND.z + z], r: [-HALF, 0, .5] }));
  return k.build({ cast: false });
}
function fences() {
  const k = new Kit(), rnd = seeded(23);
  const line = (a, b) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / .52), ang = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    k.push([a[0], 0, a[1]], [0, ang, 0]);
    for (let i = 0; i <= n; i++) { const h = .82 + rnd() * .12; k.sheet([[-.15, 0], [.15, 0], [.15, h - .14], [0, h], [-.15, h - .14]], SNOW, { t: .07, p: [i * len / n, 0, 0], r: [0, 0, (rnd() - .5) * .07] }); }
    [.28, .58].forEach((y) => k.box(len, .11, .05, '#FFF4E2', { p: [len / 2, y, -.06] }));
    k.pop();
  };
  line([-6.6, 11.9], [-1.9, 12.3]); line([1.9, 12.3], [6.6, 11.9]);
  line([-19, 1.6], [-19, -1.6]); line([19, -1.2], [18.8, 3.2]);
  [[-7.2, 11.7], [7.2, 11.7], [-2.6, 12], [2.6, 12]].forEach(([x, z], i) => {
    const c = ['#3FAE5A', '#4FB866', '#36984B'];
    k.ball(.5, c[i % 3], { p: [x, .3, z + .5], n: 9, m: 7 }).ball(.36, c[(i + 1) % 3], { p: [x + .5, .22, z + .55], n: 8, m: 6 });
    [[.1, .62, .95], [-.22, .45, .95], [.5, .4, .9]].forEach(([dx, y, dz]) => k.ball(.075, PAPER.red, { p: [x + dx, y, z + dz], n: 6, m: 5 }));
  });
  return k.build();
}
function farScenery() {
  const k = new Kit(), rnd = seeded(31);
  const ridge = (z, base, amp, color, phase) => {
    const pts = [[-75, -5], [75, -5]];
    for (let x = 75; x >= -75; x -= 1.5) pts.push([x, base + Math.sin(x * .11 + phase) * amp + Math.sin(x * .27 + phase * 2) * amp * .35]);
    /* 손으로 찢은 흰 테두리 위에 색종이를 겹쳤어요 */
    const torn = pts.map(([x, y], i) => [x, i < 2 ? y : y + .16 + rnd() * .16]);
    k.sheet(torn, SNOW, { t: .2, p: [0, 0, z - .3], bucket: 'snow', wobble: 0 });
    k.sheet(pts, color, { t: .4, p: [0, 0, z], bucket: 'crayon', wobble: 0 });
  };
  ridge(-16.5, 1, .55, '#EEF1FA', 0); ridge(-21, 2.6, 1, '#D3D8F0', 2); ridge(-27, 4.6, 1.7, '#B9BFE4', 4.4);
  const walls = ['#F7B2C6', '#9FD0F0', '#B9A3E3', '#A7DB9A', '#FFE08A', '#F9B48A'], roofs = [PAPER.red, PAPER.blue, PAPER.purple, PAPER.green, PAPER.orange];
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  for (let x = -40; x < 40;) {
    const w = 1.7 + rnd() * 1.2, h = 1.5 + rnd() * 1.5, z = -18.6 - rnd() * 1.2, y = .9;
    k.sheet(rect(w, h), pick(walls), { p: [x, y, z], bucket: 'crayon' }).sheet([[-w / 2 - .2, 0], [w / 2 + .2, 0], [0, 1.05]], pick(roofs), { p: [x, y + h - .05, z + .05], bucket: 'crayon' });
    k.sheet([[-w / 2 * .5, .62], [0, 1.14], [w / 2 * .5, .62], [0, .78]], SNOW, { t: .16, p: [x, y + h - .03, z + .08], bucket: 'snow' });
    for (let c = 0; c < 2; c++) if (rnd() > .25) k.sheet(rect(.36, .42), WINDOW, { t: .05, p: [x - w * .22 + c * w * .44, y + h * .45, z + .08], bucket: 'glow' });
    if (rnd() < .5) k.sheet([[-.5, 0], [.5, 0], [0, 1.9]], PAPER.green, { p: [x + w / 2 + .5, y, z + .4] });
    x += w + .5 + rnd() * 1.6;
  }
  return k.build({ cast: false });
}
function sea() {
  const g = new THREE.Group(), rows = [];
  const tones = ['#8FB4EC', '#A3C4F3', '#84A9E4', '#B2D0F7'];
  for (let i = 0; i < 25; i++) {
    const k = new Kit(), pts = [[-62, -1.4], [62, -1.4]];
    for (let x = 62; x >= -62; x -= .3) pts.push([x, Math.pow(Math.abs(Math.sin(x * .95 + i)), .7) * -.3 + .1]);
    k.sheet(pts, tones[i % 4], { t: .1, wobble: 0, edge: '#EAF2FF', bucket: 'crayon' });
    const row = k.build({ cast: false });
    row.position.set(0, -1.15, -15 + i * 2.1);
    rows.push(row); g.add(row);
  }
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(170, 110, 1, 60), new THREE.MeshLambertMaterial({ color: '#7FA4E0' }));
  bed.rotation.x = -HALF; bed.position.y = -1.75; bed.frustumCulled = false;
  g.add(bed);
  return { group: g, rows, bed };
}

/* ---------- 하늘: 색 그라데이션, 달, 구름, 별, 산타 썰매 ---------- */
function sleighTexture() {
  const c = canvas(880, 264, (g) => {
    const ink = '#2B3263';
    g.translate(500, 170); g.scale(1.75, 1.75);
    g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
    const dot = (x, y, r, f) => { g.fillStyle = f || ink; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = ink; };
    const line = (d, w) => { g.lineWidth = w; g.stroke(new Path2D(d)); };
    [[-190, -4, 4.5], [-216, 4, 3.8], [-242, 11, 3.2], [-268, 18, 2.6]].forEach(([x, y, r]) => dot(x, y, r, '#FFE9A3'));
    dot(-150, -40, 16); dot(-120, -38, 16); dot(-108, -58, 9); dot(-93, -80, 4);
    g.fill(new Path2D('M-114 -64 L-96 -80 L-91 -69Z'));
    g.fill(new Path2D('M-170 0 Q-172 -26 -150 -28 L-96 -28 Q-80 -28 -76 -12 L-72 4 L-160 8 Q-170 8 -170 0Z'));
    line('M-176 22 H-90 Q-70 22 -66 8 M-150 8 V22 M-100 6 V22 M-104 -42 L-72 -40', 5);
    line('M-72 -39 Q-20 -30 150 -42', 2);
    [[10, 0], [75, -5], [140, -10, 1]].forEach(([x, y, nose]) => {
      g.beginPath(); g.ellipse(x, y - 30, 20, 8, 0, 0, 7); g.fill();
      g.fill(new Path2D(`M${x + 14} ${y - 34} L${x + 24} ${y - 50} L${x + 33} ${y - 52} L${x + 35} ${y - 47} L${x + 26} ${y - 44} L${x + 20} ${y - 28}Z`));
      line(`M${x + 25} ${y - 51} l-4 -11 M${x + 23} ${y - 58} l-6 -2 M${x + 28} ${y - 51} l3 -11 M${x + 30} ${y - 58} l6 -2 M${x + 12} ${y - 26} l13 7 M${x + 8} ${y - 25} l9 11 M${x - 14} ${y - 26} l-15 4 M${x - 17} ${y - 27} l-13 9 M${x - 20} ${y - 33} l-6 -4`, 3.5);
      if (nose) dot(x + 36, y - 48, 3.4, '#FF6B5E');
    });
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function sky() {
  const uniforms = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, shift: { value: 0 }, slide: { value: 0 }, aspect: { value: 1.6 } };
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
    /* 색지를 손으로 찢어 층층이 붙인 하늘 */
    fragmentShader: `varying vec2 vP; uniform vec3 top, mid, low; uniform float shift, slide, aspect;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      vec3 ramp(float y){ vec3 c = mix(low, mid, smoothstep(.5, .78, y)); c = mix(c, top, smoothstep(.78, 1., y)); return c * (1. - .3 * smoothstep(1., 2.1, y)); }
      void main(){
        float x = vP.x * aspect + slide, y = vP.y + shift, c0 = 0.;
        float band = floor(y * 7.), id = band, edge = 1.;
        for (int k = 1; k >= -1; k--) {
          float b = band + float(k);
          float line = b / 7. + .115 * (n(vec2(x * 1.15 + b * 7.3, b)) - .5) + .03 * (n(vec2(x * 4.1 + b * 3.7, b)) - .5) + .008 * (n(vec2(x * 16., b * 3.1)) - .5) + .004 * (n(vec2(x * 60., b)) - .5);
          if (y >= line) { id = b; edge = y - line; break; }
        }
        vec3 c = ramp((id + .6) / 7.);
        float rim = .0035 + .0035 * n(vec2(x * 40., id));
        c = mix(c * 1.16 + .035, c, smoothstep(rim, rim + .002, edge));
        c *= 1. - .075 * exp(-max(0., edge - rim) * 60.);
        c *= 1. - .05 * (n(vec2(x * 22. + y * 46., y * 130. - x * 70.)) - .3) - .04 * h(floor(gl_FragCoord.xy * .5));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  }));
  dome.frustumCulled = false; dome.renderOrder = -20;
  const g = new THREE.Group();
  const mats = {};
  Object.keys(MAT).forEach((name) => { const m = MAT[name].clone(); m.defines = { NO_BEND: '' }; m.fog = false; mats[name] = m; });
  const piece = (kit) => { const o = kit.build({ cast: false, receive: false }); o.children.forEach((m) => { m.material = mats[Object.keys(MAT).find((n) => MAT[n] === m.material)]; }); return o; };
  const thread = (k, x, y0, len) => k.box(.05, len, .02, '#E8DFF5', { p: [x, y0 + len / 2, -.1] });

  const moonKit = new Kit();
  moonKit.sheet(circle(4.4, 48), '#FFEBB0', { t: .7, bucket: 'glow', wobble: .03 });
  [[-1.5, 1.1, .8], [1.3, -.9, .55], [.3, 2.5, .4], [-.6, -2.2, .45]].forEach(([x, y, r]) => moonKit.sheet(circle(r, 16), '#F1D58A', { t: .06, p: [x, y, .37], bucket: 'glow' }));
  const moon = piece(moonKit);
  moon.position.set(15, 1.4, -66);
  const halo = new THREE.Sprite(spriteMaterial(.55));
  halo.material.defines = { NO_BEND: '' }; halo.scale.setScalar(24); halo.position.set(15, 1.4, -67);

  const starKit = new Kit();
  [[-22, 6.5, .75], [-12, 9.5, .55], [-30, 2, .5], [2, 8.5, .5], [-5, 4.6, .4], [25, 7.5, .6], [9, 6.6, .4], [31, 1, .5], [-17, 1.4, .35]].forEach(([x, y, r]) => {
    starKit.push([0, 0, -62]).sheet(starPts(r), PAPER.yellow, { t: .2, p: [x, y, 0], bucket: 'glow', r: [0, 0, x] });
    thread(starKit, x, y + r, 30);
    starKit.pop();
  });
  /* 불꽃놀이를 올려다볼 때 보이는 높은 별들 */
  const high = seeded(77);
  for (let i = 0; i < 22; i++) { const x = -36 + i * 3.4 + high() * 2, y = 13 + high() * 26, r = .3 + high() * .4; starKit.push([0, 0, -62]).sheet(starPts(r), PAPER.yellow, { t: .2, p: [x, y, 0], bucket: 'glow', r: [0, 0, x] }); if (i % 3 === 0) thread(starKit, x, y + r, 45 - y); starKit.pop(); }
  const stars = piece(starKit);

  const puffs = [[0, 0, .95], [-1.25, -.2, .72], [1.3, -.22, .75], [-2.2, -.45, .48], [2.25, -.48, .5], [.6, .35, .7]];
  const clouds = [[-19, 3.2, -54, 1.75, '#ECE9FB'], [-27, -.4, -50, 1.35, '#D9D5F3'], [8, -.6, -52, 1.3, '#F5F3FF'], [26, -1.6, -50, 1.5, '#ECE9FB'], [-5, -1.8, -56, 1.2, '#F5F3FF']].map(([x, y, z, s, c]) => {
    const k = new Kit();
    puffs.forEach(([cx, cy, r], i) => k.sheet(circle(r, 18, cx, cy), c, { t: .3, p: [0, 0, i * .015], bucket: 'crayon' }));
    k.sheet([[-2.6, -.95], [2.7, -.95], [2.3, -.3], [-2.2, -.3]], c, { t: .3, p: [0, 0, .1], bucket: 'crayon' });
    thread(k, -.9, .6, 26); thread(k, 1, .6, 26);
    stitches(k, (q) => { const a = Math.PI * (1 - q); return [Math.cos(a) * 2.1, -.5 + Math.sin(a) * .75, .33]; }, 14, '#B9BEE6', .03);
    [-.9, 1].forEach((x, i) => tape(k, .5, i ? '#F9C7D5' : '#FFE08A', { p: [x, .5, .3], r: [0, 0, i ? -.2 : .25], h: .2 }));
    const o = piece(k); o.position.set(x, y, z); o.scale.setScalar(s); o.userData.x = x;
    return o;
  });

  const sleigh = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.3), new THREE.MeshBasicMaterial({ map: sleighTexture(), transparent: true, depthWrite: false, fog: false }));
  sleigh.material.defines = { NO_BEND: '' };
  sleigh.position.set(-40, 2, -60);
  g.add(halo, moon, stars, ...clouds, sleigh);
  g.traverse((m) => { m.frustumCulled = false; });
  return { dome, group: g, uniforms, clouds, sleigh, moon, stars, halo, mats };
}

/* ---------- 전체 조립 ---------- */
export function buildWorld(scene, { dday, bday = false }) {
  const pops = [];       /* 팝업북처럼 일어설 조각들 */
  const colliders = [];
  const glows = [];
  const put = (obj, x, z, ry = 0, s = 1) => {
    const holder = new THREE.Group();
    holder.position.set(x, 0, z); obj.rotation.y = ry; obj.scale.setScalar(s);
    holder.add(obj); scene.add(holder);
    holder.traverse((o) => { o.frustumCulled = false; });
    if (obj.userData.glow) glows.push(...obj.userData.glow);
    pops.push(holder);
    return holder;
  };
  const round = (x, z, r) => colliders.push({ x, z, r });
  const boxed = (x, z, hx, hz, a) => colliders.push({ x, z, hx, hz, a });

  const far = farScenery();
  scene.add(ground(), fences(), far);
  const water = sea(); scene.add(water.group);
  const heaven = sky(); scene.add(heaven.dome, heaven.group);

  put(barn(), -11.6, -6.9, .24); boxed(-11.6, -6.9, 3.1, 2.3, .24);
  put(orangeHouse(), 11.4, -7, -.24); boxed(11.4, -7, 2.3, 2.3, -.24);
  put(cupTower(), -16, -1.2, .35); round(-16, -1.2, 2.3);
  put(aFrame(), 15.9, -2.6, -.5); boxed(15.9, -2.6, 2.4, 1.9, -.5);

  /* 광장 한가운데: 트리와 그 둘레를 도는 장난감 기차 */
  const P = PLACE, spot = (obj, at, ry, r, s) => { const h = put(obj, at.x, at.z, ry, s); round(at.x, at.z, r); return h; };
  const tree = bigTree(); spot(tree.group, P.tree, 0, 2.35);
  const train = toyTrain(TRAIN_R); put(train.group, P.tree.x, P.tree.z);
  /* 광장 둘레: 우체통 · 표지판 · 솥 */
  spot(mailbox(), P.mail, .3, .7, 1.12);
  spot(signpost(dday), P.sign, -.2, .5, 1.08);
  const fire = campfire(); spot(fire.group, P.fire, 0, 1.5); round(P.fire.x - 2.3, P.fire.z + .2, .6);
  [[-9.6, 1.4], [9.5, 3.3], [-4, -7.6], [4, -7.7], [-2.5, 11.3], [2.5, 11.3]].forEach(([x, z]) => { put(lamp(), x, z); round(x, z, .35); });
  const gate = garlandGate(bday); put(gate.group, P.gate.x, P.gate.z); round(-5.2, P.gate.z, .35); round(5.2, P.gate.z, .35);

  /* 광장 바깥: 놀 거리와 소품 */
  const man = spot(snowman(), P.man, -.2, 1);
  put(noticeBoard(), P.board.x, P.board.z, .24);
  put(meetingBinder(), P.binder.x, P.binder.z, -.32, 1.3);
  spot(fishStall(), P.stall, -.5, 1.65);
  spot(igloo(), P.igloo, .55, 1.75);
  [[-14, 4.6, PAPER.red, .6, 1], [-14.6, 5.6, PAPER.yellow, .2, .72], [-9.4, 8.9, PAPER.sky, -.5, .85]].forEach(([x, z, c, a, s]) => { put(penguin(c), x, z, a, s); round(x, z, .35 * s); });
  put(sled(), 14.4, 9.8, .3); round(14.4, 9.8, 1.2);
  [[-5.6, -7.3, PAPER.red, .25], [8, -7.3, PAPER.green, -.2]].forEach(([x, z, c, a]) => { put(nutcracker(c), x, z, a); round(x, z, .5); });
  put(craftCorner(), -12, .2, .3, .9); round(-12, .2, 1.1);
  spoolSeats([PAPER.red, PAPER.sky, PAPER.yellow]).forEach((o, i) => { const [x, z] = [[12.2, -1.9], [12.1, -.6], [7.9, 1.5]][i]; put(o, x, z); round(x, z, .42); });
  const sweets = new Kit();
  [8.6, 6.8].forEach((z) => { candyCane(sweets, [-1.95, 0, z], 1, Math.PI); candyCane(sweets, [1.95, 0, z], 1); });
  [[-13.2, -3.2, .3, 1], [-12.2, -3.4, .1, .8], [13.6, -4.2, -.3, .9]].forEach(([x, z, a, s]) => { groundSnow(sweets, .5 * s, .4 * s, [x, 0, z]); gingerbread(sweets, [x, 0, z], a, s); });
  yarn(sweets, [12.2, 0, 8.6], PAPER.purple, .8); yarn(sweets, [-17.6, 0, 6.4], PAPER.orange, .9);
  put(sweets.build(), 0, 0);
  const hung = hangings(); hung.forEach((h) => { h.traverse((o) => { o.frustumCulled = false; }); scene.add(h); });
  const cake = cakeTable(), cakeHolder = put(cake.group, P.cake.x, P.cake.z);
  pops.pop(); cakeHolder.visible = false;

  const kinds = [pineKit(0), pineKit(1)];
  const pines = [[-6.3, 9.3, .95], [18.3, 1, 1], [6.4, 10.3, .85], [11.2, 11.4, .9], [-15.2, 9.3, .9], [-2.6, -9.5, 1.05], [2.9, -9.7, 1.15], [-16.2, -6.4, 1.3], [17, -5.6, 1.3], [-18.6, -3.2, 1], [18.8, -2.2, .95], [-14.6, -10.6, 1.4], [14.4, -10.8, 1.35], [-6, -11.4, 1.25], [.4, -11.9, 1.35], [6.4, -11.6, 1.3], [-9.6, -11.8, 1.3], [10, -12, 1.25]].map(([x, z, s], i) => {
    const obj = kinds[i % 2].clone();
    put(obj, x, z, i * 1.3, s);
    round(x, z, .45 * s + .1);
    return { x, z, s, obj, shake: 0 };
  });

  /* 트리 아래 선물(장식 3개)과, 방명록 편지 수만큼 트리 가지 끝에 매달리는 소원카드 */
  const gifts = new THREE.Group();
  scene.add(gifts);
  const cards = new THREE.Group();
  cards.position.set(PLACE.tree.x, 0, PLACE.tree.z);
  gifts.add(cards);
  const CARD_COLORS = WISH_COLORS;
  const cardKinds = CARD_COLORS.map((c) => {
    const k = new Kit(), tagPts = [[-.11, 0], [.11, 0], [.17, -.06], [.17, -.44], [-.17, -.44], [-.17, -.06]];
    k.stick([0, .02, 0], [0, -.15, -.01], .011, '#FFFDF6', { n: 4 });
    k.sheet(tagPts, c, { t: .03, p: [0, -.14, 0], edge: c === SNOW ? '#E9DCC6' : '#FFFFFF', wobble: .006 });
    k.ring(.032, .012, '#E8B83A', { p: [0, -.19, .02], n: 8 });
    [-.27, -.34, -.41].forEach((y, i) => k.stick([-.1, y, .02], [.1 - i * .04, y + .005, .02], .009, '#8A6B55', { n: 4 }));
    return k.build({ receive: false });
  });
  /* 매달 자리: 층마다 가지 끝(테두리)을 따라, 앞쪽부터 채워요 */
  const RIMS = [[2.95, .85, 12, 1.1], [2.4, 2.3, 11, 1.5], [1.85, 3.75, 9, 1.35], [1.25, 5.15, 6, 1.1]];
  const cardSlots = [];
  RIMS.forEach(([r, y, n, s], t) => {
    for (let j = 0; j < n; j++) {
      const a = (j + (t % 2) * .5) / n * Math.PI * 2, rnd = seeded(300 + t * 20 + j), R = r * .97 + (t ? .2 : .1) + (t === 3 ? .06 : 0);
      cardSlots.push({ a, s, p: [Math.sin(a) * R, y + .02, Math.cos(a) * R], order: Math.cos(a) + rnd() * .55 });
    }
  });
  cardSlots.sort((p, q) => q.order - p.order);
  let cardsReady = false;
  function setCards(count) {
    const want = Math.min(cardSlots.length, count);
    while (cards.children.length < want) {
      const i = cards.children.length, slot = cardSlots[i], g = cardKinds[i % cardKinds.length].clone();
      g.position.set(...slot.p); g.rotation.set(0, slot.a + (seeded(500 + i)() - .5) * .3, 0); g.scale.setScalar(slot.s);
      g.userData = { slot, born: cardsReady ? performance.now() : 0, kick: 0 };
      g.traverse((o) => { o.frustumCulled = false; });
      cards.add(g);
    }
    cardsReady = true;
  }
  function setGifts(count) {
    setCards(count);
    while (gifts.children.length < 4) {
      const i = gifts.children.length - 1, rnd = seeded(100 + i), a = -1.5 + ((i * .618) % 1) * 3, r = 2.15 + (i % 3) * .4, w = .46 + rnd() * .3, h = .36 + rnd() * .36;
      const c = [PAPER.pink, PAPER.sky, PAPER.yellow, PAPER.red, PAPER.lime, PAPER.purple][i % 6], band = i % 2 ? SNOW : c === PAPER.red ? PAPER.yellow : PAPER.red;
      const k = new Kit();
      k.box(w, h, w, c, { p: [0, h / 2, 0] }).box(w * .2, h + .02, w + .02, band, { p: [0, h / 2, 0] }).box(w + .02, h + .02, w * .2, band, { p: [0, h / 2, 0] });
      [.5, -.5].forEach((q) => k.ring(w * .16, .035, band, { p: [q * w * .3, h + w * .12, 0], n: 9 }));
      const g = k.build();
      g.position.set(PLACE.tree.x + Math.sin(a) * r, 0, PLACE.tree.z + Math.cos(a) * r); g.rotation.y = rnd() * 1.5;
      g.traverse((o) => { o.frustumCulled = false; });
      gifts.add(g);
    }
  }
  setGifts(0); cardsReady = false;
  return { pops, colliders, glows, train, hung, water, heaven, tree, gate, fire, man, cake, cakeHolder, pines, gifts, cards, setGifts, far };
}

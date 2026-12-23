/* 종이섬 만들기: 땅, 강, 연못, 길, 건물. 움직이지 않는 조각은 재질별로 하나로 합쳐서 가볍게 그려요 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, MAT, rect, circle, arch, starPts, seeded, textPlane } from '../../js/paper.js';
import { PAPER } from '../../js/config.js';
import { sky, spriteMaterial, body, windowPane } from '../../js/world.js';
import { stitches, button, spool, pencil } from '../../js/props.js';
import { XMAS, ROOF_SNOW, pick } from './season.js';

const HALF = Math.PI / 2, SNOW = '#FFFDF6', TAU = Math.PI * 2;
export const SIZE = { rx: 40, rz: 27 };
const SHAPE = 2.5, SEG = 240, BAND = .75;

/* ---------- 섬 모양 ---------- */
const outline = (grow, south = 0) => Array.from({ length: SEG }, (_, i) => {
  const a = i / SEG * TAU, c = Math.cos(a), s = Math.sin(a), w = 1 + .022 * Math.sin(a * 5 + .7) + .014 * Math.sin(a * 9 + 2) + .008 * Math.sin(a * 17);
  const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / SHAPE) * (SIZE.rx + grow) * w, z = Math.sign(s) * Math.pow(Math.abs(s), 2 / SHAPE) * (SIZE.rz + grow) * w;
  return [x, z > 0 ? z - south * Math.pow(z / SIZE.rz, 2) : z];
});
export const SAND = outline(0), GRASS = outline(-1.6, 4.6);
const EDGE = outline(-.75);
export function inside(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
export const riverX = (z) => 14 + 2.6 * Math.sin(z * .16 + .6);
export const riverHalf = (z) => 2.15 + .2 * Math.sin(z * .45) + Math.max(0, z - 18) * .16;
export const POND = { x: -20, z: -12.5, rx: 5.2, rz: 3.3 };
const pondHalf = (z) => POND.rx * Math.sqrt(Math.max(0, 1 - ((z - POND.z) / POND.rz) ** 2));

export const PLACE = {
  dock: { x: 0, z: 29.4 }, plane: { x: 4.75, z: 29 }, plaza: { x: 0, z: 4, rx: 7.2, rz: 4.8 },
  shop: { x: -6.6, z: -3.6 }, office: { x: 7.4, z: -4.6 }, board: { x: 2.9, z: -2.2 }, sign: { x: 3.6, z: 9.8 },
  bridge: { x: riverX(3), z: 3 }, mill: { x: 30, z: -7 },
  bunny: { x: -15.5, z: 6.6 }, penguin: { x: 9.6, z: 11.6 }, cat: { x: -7.5, z: -13.2 }, sheep: { x: 24.4, z: 4.6 }
};
/* 건물 문 앞자리: 들어갈 때와 나올 때 서는 곳 */
export const DOORS = { shop: { x: -7.75, z: -.75 }, office: { x: 7.4, z: -1.55 } };
const BR = { l: PLACE.bridge.x - riverHalf(3) - .9, r: PLACE.bridge.x + riverHalf(3) + .9, z: 3, half: 1.2 };
export const state = { bridge: false, props: [], roads: [] };
const onBridge = (x, z) => state.bridge && Math.abs(z - BR.z) < BR.half - .1 && x > BR.l && x < BR.r;
export const onDock = (x, z) => Math.abs(x) < 1.15 && z > 24 && z < 32;
const wet = (x, z, pad) => Math.abs(x - riverX(z)) < riverHalf(z) + pad || ((x - POND.x) / (POND.rx + pad)) ** 2 + ((z - POND.z) / (POND.rz + pad)) ** 2 < 1;
export function walkable(x, z) {
  if (onDock(x, z) || onBridge(x, z)) return true;
  return !wet(x, z, .35) && inside(EDGE, x, z);
}
export function groundY(x, z) {
  if (Math.abs(x) < 1.3 && z > 5 && z < 32) return .02;
  if (onBridge(x, z)) return .08 + Math.sin((x - BR.l) / (BR.r - BR.l) * Math.PI) * .55;
  return inside(GRASS, x, z) ? 0 : -.14;
}
export const onSand = (x, z) => !inside(GRASS, x, z);
export const eastSide = (x, z) => x > riverX(z);

/* ---------- 무언가를 놓아도 되는 땅인지. 안 되면 까닭을 돌려줘요 ---------- */
const P0 = PLACE, FIXED = [
  [P0.shop.x, P0.shop.z + .3, 3.4, 2.9, '상점 자리예요'], [P0.office.x, P0.office.z + .5, 3.3, 2.9, '마을사무소 자리예요'], [P0.board.x, P0.board.z + .5, 1.7, .9, '게시판 앞은 비워 주세요'], [P0.mill.x, P0.mill.z + .4, 2.3, 2.4, '풍차 자리예요'],
  [P0.sign.x, P0.sign.z, .7, .6, '안내판이 있어요'], [0, 26, 1.8, 6, '선착장 길이에요'], [BR.l - .8, BR.z, 1.8, 1.9, '다리 앞은 비워 주세요'], [BR.r + .8, BR.z, 1.8, 1.9, '다리 앞은 비워 주세요'],
  ...['bunny', 'penguin', 'cat', 'sheep'].map((k) => [P0[k].x, P0[k].z, 1, 1, '친구가 서 있는 자리예요'])
];
export function terrain(x, z, kind) {
  const loose = kind === 'decor' || kind === 'fence';
  if (wet(x, z, .25)) return '물이 있어요';
  if (!inside(GRASS, x, z) && !(loose && inside(EDGE, x, z))) return '풀밭에만 놓을 수 있어요';
  if (eastSide(x, z) && !state.bridge) return '다리가 놓이면 갈 수 있어요';
  if (((x - P0.plaza.x) / (P0.plaza.rx + .15)) ** 2 + ((z - P0.plaza.z) / (P0.plaza.rz + .15)) ** 2 < 1) return '광장은 비워 주세요';
  const f = FIXED.find((b) => Math.abs(x - b[0]) < b[2] && Math.abs(z - b[1]) < b[3]) || state.props.find((b) => Math.abs(x - b[0]) < b[2] && Math.abs(z - b[1]) < b[3]); if (f) return f[4];
  if (!loose && state.roads.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 1.5)) return '큰길을 막으면 안 돼요';
  return '';
}

/* ---------- 넓은 종이 깔기: 둥근 땅을 따라 휘도록 가로띠로 잘라서 깔아요 ---------- */
function clip(poly, nx, nz, d) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = nx * a[0] + nz * a[1] - d, db = nx * b[0] + nz * b[1] - d;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const lineClip = (poly, x0, x1, z, side) => { const m = (x1 - x0) / BAND; return clip(poly, side, -side * m, side * (x0 - m * z)); };
/* 띠 하나에서 파낼 물길의 왼쪽·오른쪽 선 */
const RIVER = (z) => [riverX(z) - riverHalf(z), riverX(z) + riverHalf(z)];
const PONDS = (z) => (Math.abs(z - POND.z) > POND.rz + BAND ? null : [POND.x - pondHalf(z), POND.x + pondHalf(z)]);
function lay(k, pts, y, color, bucket, { holes = [RIVER, PONDS], keep = null } = {}) {
  let lo = 1e9, hi = -1e9; pts.forEach(([, z]) => { lo = Math.min(lo, z); hi = Math.max(hi, z); });
  const pos = [];
  for (let n = Math.floor(lo / BAND); n * BAND < hi; n++) {
    const z = n * BAND, band = clip(clip(pts, 0, -1, -z), 0, 1, z + BAND);
    if (band.length < 3) continue;
    let parts = [band];
    if (keep) { const a = keep(z), b = keep(z + BAND); if (!a || !b) continue; parts = [lineClip(lineClip(band, a[0], b[0], z, -1), a[1], b[1], z, 1)]; }
    else holes.forEach((h) => { const a = h(z), b = h(z + BAND); if (a && b) parts = parts.flatMap((q) => [lineClip(q, a[0], b[0], z, 1), lineClip(q, a[1], b[1], z, -1)]); });
    parts.forEach((q) => {
      const c = q.filter((p, i) => { const o = q[(i + 1) % q.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 1e-4; });
      if (c.length < 3) return;
      THREE.ShapeUtils.triangulateShape(c.map(([x, zz]) => new THREE.Vector2(x, zz)), []).forEach(([i, j, l]) => {
        const A = c[i], B = c[j], C = c[l], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
        if (Math.abs(up) < 1e-7) return;
        (up > 0 ? [A, B, C] : [A, C, B]).forEach(([x, zz]) => pos.push(x, y, zz));
      });
    });
  }
  if (pos.length) addFlat(k, pos, color, bucket);
}
function addFlat(k, pos, color, bucket, uv) {
  const g = new THREE.BufferGeometry();
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  k.raw(bucket, g, color);
}
/* 길을 따라 세우는 옆면. 진행 방향의 왼쪽이 바깥이에요 */
function wall(k, path, y0, y1, color, bucket, closed = true) {
  const pos = [], uv = [], n = path.length;
  let run = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, az] = path[i], [bx, bz] = path[(i + 1) % n], a0 = typeof y0 === 'function' ? y0(ax, az) : y0, b0 = typeof y0 === 'function' ? y0(bx, bz) : y0;
    const u0 = run; run += Math.hypot(bx - ax, bz - az);
    /* 물길을 가로지르는 곳에는 벽을 세우지 않아요 */
    if (closed && y0 > -.5 && wet((ax + bx) / 2, (az + bz) / 2, 0)) continue;
    pos.push(ax, a0, az, bx, b0, bz, ax, y1, az, bx, b0, bz, bx, y1, bz, ax, y1, az);
    const p = u0 * 2.4, q = run * 2.4; uv.push(p, 1, q, 1, p, 0, q, 1, q, 0, p, 0);
  }
  addFlat(k, pos, color, bucket, bucket === 'edge' ? uv : null);
}
const blob = (cx, cz, rx, rz, seed, n = 26) => { const r = seeded(seed), a0 = r() * 6, a1 = r() * 6; return Array.from({ length: n }, (_, i) => { const a = i / n * TAU, w = 1 + .1 * Math.sin(a * 3 + a0) + .06 * Math.sin(a * 5 + a1); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; }); };
/* 꺾인 선을 따라 폭이 있는 길 */
function road(points, w) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.round(curve.getLength() / .8), l = [], r = [];
  for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), q = w / 2 * (1 + .05 * Math.sin(i * 1.7)); l.push([p.x - t.z * q, p.z + t.x * q]); r.push([p.x + t.z * q, p.z - t.x * q]); }
  return [...l, ...r.reverse()];
}

/* ---------- 땅 ---------- */
export const ROADS = [
  [[0, 21.5], [0, 14], [0, 7.5]], [[5.5, 4], [9, 3.4], [13, 3]], [[-6, 4.6], [-11, 5.4], [-17, 4.4], [-24, 4.8]],
  [[-1, 0], [-.6, -5], [-2.6, -10], [-7, -14.4], [-13, -16.4]], [[19, 3], [23, 2.6], [27, .4], [29.6, -3.4]]
];
function ground(k) {
  lay(k, GRASS, 0, pick('#8FCB6B', '#F1F6FD'), pick('crayon', 'snow')); lay(k, SAND, -.14, pick('#F6DFAE', '#F7E8C8'), 'snow');
  const rim = [outline(.35), outline(.8)];
  wall(k, GRASS, 0, -.14, pick('#6FAE52', '#C9D8EC'), 'paper'); wall(k, SAND, -.14, -.55, '#EBCB90', 'edge');
  lay(k, rim[0], -.55, '#E2BE8C', 'kraft', { holes: [] }); wall(k, rim[0], -.55, -1, '#D2A66C', 'edge');
  lay(k, rim[1], -1, '#C99A62', 'kraft', { holes: [] }); wall(k, rim[1], -1, -2, '#B88950', 'edge');
  /* 강과 연못: 땅을 파내고 물색 종이를 깔았어요 */
  lay(k, SAND, -.34, '#6FB9E8', 'crayon', { keep: RIVER }); lay(k, SAND, -.34, '#7CC4EC', 'crayon', { keep: PONDS });
  const mid = (z) => { const h = riverHalf(z) * .55; return [riverX(z) - h, riverX(z) + h]; };
  lay(k, SAND, -.325, '#8ACBF1', 'crayon', { keep: mid });
  const mouth = SAND.filter(([x, z]) => Math.abs(x - riverX(z)) < riverHalf(z) + .4), south = mouth.filter(([, z]) => z > 0), north = mouth.filter(([, z]) => z < 0);
  [south, north].forEach((p) => { if (p.length > 1) wall(k, p, -.34, -1.3, '#8ACBF1', 'paper', false); });
  const zs = []; for (let n = Math.ceil(-28 / BAND); n * BAND <= 28; n++) if (inside(SAND, riverX(n * BAND), n * BAND)) zs.push(n * BAND);
  const lip = (x, z) => (inside(GRASS, x, z) ? 0 : -.14);
  wall(k, zs.map((z) => [RIVER(z)[0], z]), lip, -.36, '#C79A62', 'edge', false); wall(k, zs.slice().reverse().map((z) => [RIVER(z)[1], z]), lip, -.36, '#C79A62', 'edge', false);
  const pz = []; for (let n = Math.ceil((POND.z - POND.rz) / BAND) - 1; n * BAND <= POND.z + POND.rz + BAND; n++) pz.push(n * BAND);
  wall(k, pz.map((z) => [POND.x - pondHalf(z), z]), 0, -.36, '#C79A62', 'edge', false); wall(k, pz.slice().reverse().map((z) => [POND.x + pondHalf(z), z]), 0, -.36, '#C79A62', 'edge', false);
  /* 물결과 연잎 */
  const rnd = seeded(5);
  for (let z = -24; z < 25; z += 1.9) { const x = riverX(z) + (rnd() - .5) * 2.2, w = .5 + rnd() * .5; k.sheet([[-w, -.03], [w, .02], [w * .8, .07], [-w * .8, .05]], '#E6F6FF', { t: .02, p: [x, -.3, z], r: [-HALF, 0, (rnd() - .5) * .6], wobble: 0 }); }
  [[-22.6, -11, .5], [-21.6, -10.6, .38], [-17.4, -13.8, .45], [-23, -13.6, .4]].forEach(([x, z, r], i) => { k.sheet([[0, 0], ...circle(r, 16).slice(1, 15)], '#5DB56B', { t: .03, p: [x, -.29, z], r: [-HALF, 0, i * 2], wobble: 0 }); if (i % 2 === 0) k.push([x + .1, -.24, z]).ball(.13, PAPER.pink, { p: [0, .06, 0], s: [1, .8, 1], n: 7, m: 5 }).pop(); });
  /* 풀밭 얼룩: 다른 초록 색종이를 덧붙였어요 */
  const green = pick(['#83C261', '#9BD477', '#7DBD63', '#A5D981'], ['#E4EDF9', '#FAFCFF', '#DCE8F7', '#FFFFFF']);
  let made = 0;
  for (let i = 0; i < 400 && made < 58; i++) {
    const x = (rnd() - .5) * 74, z = (rnd() - .5) * 48, r = 1.2 + rnd() * 2.2, p = blob(x, z, r, r * .7, i + 40);
    if (!p.every(([a, b]) => inside(GRASS, a, b) && !wet(a, b, .1))) continue;
    lay(k, p, .008 + (made % 4) * .003, green[made++ % 4], pick('crayon', 'snow'), { holes: [] });
  }
  /* 흙길과 광장 */
  ROADS.forEach((r, i) => { lay(k, road(r, 2.5), .024 + i * .0012, '#D9B27A', 'kraft'); lay(k, road(r, 2.15), .034 + i * .0012, '#F0D9A8', 'paper'); });
  const P = PLACE.plaza, oval = (s, teeth = 0, d = 0) => Array.from({ length: 160 }, (_, i) => { const a = i / 160 * TAU, q = s * (1 + d * Math.abs(Math.sin(a * teeth))); return [P.x + Math.cos(a) * P.rx * q, P.z + Math.sin(a) * P.rz * q]; });
  lay(k, oval(1, 20, .03), .045, '#E0B57C', 'kraft'); lay(k, oval(.955, 20, .03), .06, '#FBEBD3', 'paper'); lay(k, oval(.72), .072, '#CFE8F6', 'crayon'); lay(k, oval(.67), .082, '#FFF6E4', 'crayon');
  stitches(k, (q) => [P.x + Math.cos(q * TAU) * P.rx * .86, .08, P.z + Math.sin(q * TAU) * P.rz * .86], 84, PAPER.blue, .028);
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; button(k, .2, [PAPER.red, PAPER.yellow, PAPER.green, PAPER.sky, PAPER.pink][i % 5], [P.x + Math.cos(a) * P.rx * .55, .11, P.z + Math.sin(a) * P.rz * .55]); }
  k.sheet(starPts(1.15, .5), PAPER.yellow, { t: .04, p: [P.x, .1, P.z], r: [-HALF, 0, 0] });
  /* 풀밭 가장자리 바느질 */
  const hem = outline(-2.05, 4.6), at = (q) => { const f = (q % 1) * SEG, i = Math.floor(f), a = hem[i % SEG], b = hem[(i + 1) % SEG], t = f - i; return [a[0] + (b[0] - a[0]) * t, .015, a[1] + (b[1] - a[1]) * t]; };
  for (let i = 0; i < 300; i++) { const a = at(i / 300), b = at((i + .55) / 300); if (!wet(a[0], a[2], .2) && !wet(b[0], b[2], .2)) k.stick(a, b, .035, pick('#F4FBE6', '#A9C6E6'), { n: 4 }); }
  /* 선착장 */
  for (let z = 32, i = 0; z > 21.4; z -= .74, i++) {
    k.push([(rnd() - .5) * .1, .0, z], [-HALF, 0, (rnd() - .5) * .05]);
    k.sheet(rect(2.5 + rnd() * .2, .62, 0, -.31), i % 2 ? '#D9AC73' : '#E3B982', { t: .12, bucket: 'kraft' }).sheet(rect(1.8, .07, 0, -.035), PAPER.sky, { t: .02, p: [0, 0, .07], wobble: .012 });
    k.pop();
  }
  [27.6, 29.6, 31.8].forEach((z) => [-1.35, 1.35].forEach((x) => { k.cyl(.14, .14, 2.6, PAPER.bark, { p: [x, -.4, z], n: 8, bucket: 'kraft' }); k.ball(.17, PAPER.red, { p: [x, .92, z], s: [1, .6, 1], n: 8, m: 6 }); }));
}

/* ---------- 건물과 소품 (모두 한 Kit에 모아요) ---------- */
function shop(k) {
  body(k, { w: 5.4, d: 3.8, h: 2.5, rh: 1.7, wall: '#FFF4E2', side: '#F3DDB4', roof: '#4FB38A', snow: ROOF_SNOW });
  const z = 1.92;
  k.sheet(arch(1.15, 1.8), '#C97B3F', { p: [-1.5, .02, z] }); k.ball(.07, PAPER.yellow, { p: [-1.12, .85, z + .1], n: 7, m: 6 });
  windowPane(k, 1.9, .95, [1.05, 1.25, z], { bar: '#A8632E' });
  /* 줄무늬 차양 */
  for (let i = 0; i < 9; i++) k.sheet([[-.3, 0], [.3, 0], [.3, -.72], [.15, -.86], [0, -.9], [-.15, -.86], [-.3, -.72]], i % 2 ? SNOW : PAPER.red, { t: .06, p: [-2.4 + i * .6, 2.42, z + .12], r: [-.85, 0, 0], wobble: 0 });
  k.sheet(rect(2.9, .82), '#E3B982', { t: .1, p: [0, 3.02, z + .02], bucket: 'kraft' }).sheet(rect(2.7, .64), '#FFF8E6', { t: .05, p: [0, 3.11, z + .08] });
  /* 가게 앞 과일 상자 */
  [[2.3, '#EC5448'], [3.2, '#F9A13B']].forEach(([x, c], i) => {
    k.push([x, 0, z + .95 - i * .15], [0, -.15 + i * .3, 0]); k.box(.85, .42, .6, '#D9AC73', { p: [0, .21, 0], bucket: 'kraft' });
    for (let j = 0; j < 6; j++) k.ball(.15, c, { p: [-.26 + (j % 3) * .26, .48, -.13 + Math.floor(j / 3) * .26], n: 8, m: 6 });
    k.pop();
  });
  spool(k, [-2.75, 0, z + .9], PAPER.sky, .8);
}
/* 마을사무소: 시계탑과 솔방울 깃발 */
function office(k) {
  body(k, { w: 5.6, d: 3.8, h: 2.6, rh: 1.6, wall: '#FBE9D2', side: '#EBCFA6', roof: '#E8685C', snow: ROOF_SNOW });
  const z = 1.92;
  k.box(2.5, .14, 1, '#D8DCE6', { p: [0, .07, z + .42] }).box(2.2, .14, .74, '#E8EBF2', { p: [0, .19, z + .32] });
  k.sheet(arch(1.45, 2.05), '#8C5E3C', { t: .1, p: [0, .22, z] }).sheet(arch(1.22, 1.86), PAPER.blue, { t: .1, p: [0, .22, z + .04] }).box(.05, 1.6, .04, '#2F6FB0', { p: [0, 1.05, z + .11] }); [-.14, .14].forEach((x) => k.ball(.05, PAPER.yellow, { p: [x, 1.02, z + .14], n: 6, m: 5 }));
  [-1.9, 1.9].forEach((x) => { windowPane(k, .95, 1, [x, 1.4, z], { bar: '#B33429' }); k.box(1.2, .22, .3, '#C97B3F', { p: [x, .66, z + .14], bucket: 'crayon' }); [-.4, -.13, .14, .41].forEach((q, i) => k.ball(.12, [PAPER.pink, PAPER.yellow, SNOW, PAPER.red][i], { p: [x + q, .84, z + .16], n: 7, m: 5 })); });
  k.sheet(rect(3, .8), '#C97B3F', { t: .1, p: [0, 2.5, z + .1], bucket: 'kraft' }).sheet(rect(2.8, .62), '#FFF8E6', { t: .05, p: [0, 2.59, z + .17] });
  /* 시계탑 */
  k.box(1.5, 1.9, 1.5, '#FFF4E2', { p: [0, 4.2, .1], bucket: 'crayon' }).cone(1.35, 1.25, '#E8685C', { p: [0, 5.1, .1], n: 4, tooth: 0, fold: 1, bucket: 'crayon' }).ring(.5, .08, '#8C5E3C', { p: [0, 4.42, .88], n: 20 }).sheet(circle(.47, 22), '#FFFDF6', { t: .06, p: [0, 4.42, .87] }).box(.05, .32, .03, '#3B2A1E', { p: [0, 4.55, .93] }).box(.26, .05, .03, '#3B2A1E', { p: [.11, 4.42, .93] });
  k.stick([0, 6.1, .1], [0, 7.2, .1], .04, PAPER.bark).sheet([[0, 0], [.95, .08], [.78, .3], [.95, .54], [0, .5]], PAPER.green, { t: .04, p: [0, 6.6, .1] });
  k.push([3.35, 0, z + .3]); k.cyl(.05, .06, 1, PAPER.bark, { p: [0, .5, 0], n: 7 }).box(.5, .4, .36, PAPER.red, { p: [0, 1.1, 0], bucket: 'crayon' }).box(.34, .05, .02, SNOW, { p: [0, 1.16, .19] }).pop();
}
export function tent(k, light = '#F9C46B', dark = '#F7B752') {
  const a = Math.atan2(1.15, 1.95);
  [1, -1].forEach((q) => k.push([0, 1.98, 0], [0, q > 0 ? HALF : -HALF, 0]).push([0, 0, 0], [-a, 0, 0]).sheet(rect(2.7, 2.3, 0, -2.3), q > 0 ? light : dark, { t: .07, bucket: 'crayon' }).sheet(rect(2.72, .16, 0, -2.28), PAPER.red, { t: .1 }).pop().pop());
  k.sheet([[-1.12, 0], [1.12, 0], [0, 1.95]], '#FBE3B4', { t: .06, p: [0, 0, -1.28] });
  k.sheet([[-.95, .02], [-.1, .02], [0, 1.75]], '#FBE3B4', { t: .05, p: [0, 0, 1.28], r: [0, -.5, 0] });
  k.stick([0, 0, 1.36], [0, 2.3, 1.36], .05, PAPER.bark).sheet([[0, 0], [.6, .18], [0, .36]], PAPER.red, { t: .04, p: [0, 1.95, 1.36] });
}
function mill(k) {
  k.cyl(1.05, 1.75, 4.2, '#FFF4E2', { p: [0, 2.1, 0], n: 16, bucket: 'crayon' }); k.cone(1.5, 1.6, '#D9603F', { p: [0, 4.05, 0], n: 11, tooth: .1, fold: .93, bucket: 'crayon' });
  k.ring(1.78, .12, '#E3B982', { p: [0, .12, 0], r: [HALF, 0, 0], n: 22 });
  k.sheet(arch(.95, 1.5), PAPER.blue, { p: [0, .02, 1.68], r: [-.16, 0, 0] });
  windowPane(k, .7, .7, [0, 2.75, 1.42], { round: true, bar: '#A8632E', r: [-.16, 0, 0] });
  k.cyl(.12, .12, .8, PAPER.bark, { p: [0, 3.75, 1.35], r: [HALF, 0, 0], n: 8 });
}
function blades() {
  const k = new Kit();
  for (let i = 0; i < 4; i++) { k.push([0, 0, 0], [0, 0, i * HALF + .3]); k.stick([0, 0, 0], [0, 2.5, 0], .05, PAPER.bark); k.sheet([[.05, .45], [.8, .5], [.72, 2.45], [.05, 2.4]], i % 2 ? PAPER.pink : '#FFF4E2', { t: .05, bucket: 'crayon' }); k.pop(); }
  k.ball(.24, PAPER.yellow, { n: 10, m: 8 });
  return k.build();
}
function post(k, p, dir, color, y = 1.5) {
  k.push(p); k.cyl(.08, .1, y + .5, PAPER.bark, { p: [0, (y + .5) / 2, 0], n: 8, bucket: 'kraft' });
  const pts = dir ? [[-.95, 0], [.75, 0], [1.1, .27], [.75, .54], [-.95, .54]].map(([x, yy]) => [x * dir, yy]) : rect(2, .62);
  k.sheet(pts, PAPER.kraft, { t: .08, p: [0, y - .3, .12], bucket: 'kraft' }).sheet(pts.map(([x, yy]) => [x * .93, .04 + yy * .86]), color, { t: .05, p: [0, y - .3, .18] }); k.pop();
}
function lamp(k, x, z) {
  k.push([x, 0, z]); k.cyl(.07, .1, 2.5, PAPER.navy, { p: [0, 1.25, 0], n: 8 }).cyl(.34, .24, .56, '#FFE27A', { p: [0, 2.74, 0], n: 6, bucket: 'glow' }).cyl(.04, .5, .36, PAPER.navy, { p: [0, 3.18, 0], n: 6 }).cyl(.26, .26, .08, PAPER.navy, { p: [0, 2.45, 0], n: 6 }); k.pop();
}
export function bench(k, x, z, a, color) {
  k.push([x, 0, z], [0, a, 0]); [.45, .62].forEach((y, i) => k.box(1.9, .09, .26, color, { p: [0, .5, -.15 + i * .3], bucket: 'crayon' }));
  k.box(1.9, .3, .08, color, { p: [0, .92, -.3], bucket: 'crayon' }); [-.75, .75].forEach((q) => k.box(.1, .5, .5, PAPER.bark, { p: [q, .25, 0] }).box(.1, .6, .08, PAPER.bark, { p: [q, .75, -.34] })); k.pop();
}
function hills(k) {
  const rnd = seeded(31);
  [[-33, .6, .8, pick('#A9DB8C', '#E4EEF9'), 0], [-39, 2.4, 1.5, pick('#8BC9A0', '#CBDDF1'), 2], [-47, 4.8, 2.4, pick('#93BFDD', '#B3CCE8'), 4.4]].forEach(([z, base, amp, color, ph]) => {
    const pts = [[-100, -6], [100, -6]];
    for (let x = 100; x >= -100; x -= 1.6) pts.push([x, base + Math.sin(x * .09 + ph) * amp + Math.sin(x * .23 + ph * 2) * amp * .35]);
    k.sheet(pts.map(([x, y], i) => [x, i < 2 ? y : y + .16 + rnd() * .16]), SNOW, { t: .2, p: [0, 0, z - .3], wobble: 0 }).sheet(pts, color, { t: .4, p: [0, 0, z], bucket: 'crayon', wobble: 0 });
  });
}

/* ---------- 다리: 놓기 전에는 공사장, 놓은 뒤에는 나무 다리 ---------- */
function bridgeDone() {
  const k = new Kit(), n = 11, w = BR.r - BR.l, y = (t) => .02 + Math.sin(t * Math.PI) * .55;
  for (let i = 0; i <= n; i++) { const t = i / n; k.box(w / n * .9, .13, 2.5, i % 2 ? '#D9AC73' : '#E3B982', { p: [BR.l + w * t, y(t), BR.z], r: [0, 0, Math.cos(t * Math.PI) * .23], bucket: 'kraft' }); }
  [-1.25, 1.25].forEach((q) => { let prev = null; for (let i = 0; i <= 6; i++) { const t = i / 6, p = [BR.l + w * t, y(t), BR.z + q]; k.cyl(.075, .075, .85, PAPER.red, { p: [p[0], p[1] + .42, p[2]], n: 7 }).ball(.1, PAPER.yellow, { p: [p[0], p[1] + .88, p[2]], n: 7, m: 5 }); const c = [p[0], p[1] + .68, p[2]]; if (prev) k.stick(prev, c, .045, SNOW); prev = c; } });
  return k.build();
}
function bridgeWork() {
  const k = new Kit(), x = BR.l - .1;
  [-1.3, 1.3].forEach((q) => k.cyl(.09, .11, 1.1, PAPER.bark, { p: [x, .55, BR.z + q], n: 8, bucket: 'kraft' }));
  k.sheet(rect(2.9, .32), '#FFCF33', { t: .08, p: [x, .62, BR.z], r: [0, HALF, 0] });
  for (let i = 0; i < 5; i++) k.sheet([[-.12, 0], [.1, 0], [.24, .32], [.02, .32]], '#3B2A1E', { t: .1, p: [x, .62, BR.z + 1.15 - i * .58], r: [0, HALF, 0] });
  [0, 1, 2].forEach((i) => k.box(1.8, .13, .3, i % 2 ? '#D9AC73' : '#E3B982', { p: [x - 1.6, .08 + i * .13, BR.z + 2.2], r: [0, .1 * i, 0], bucket: 'kraft' }));
  pencil(k, [x - 1.5, .1, BR.z - 2.4], PAPER.yellow, [HALF, 0, 1.2], 1.6);
  post(k, [x - .5, 0, BR.z - 1.9], 0, '#FFF8E6', 1.45);
  const g = k.build(), t = textPlane('다리 공사 중', 1.75, { w: 384, h: 110, size: 72, color: '#B33429', font: 'Gaegu', weight: 700 });
  t.position.set(x - .5, 1.45, BR.z - 1.9 + .23); g.add(t);
  return g;
}

/* ---------- 같은 모양이 많은 것들: 한 번에 그리고, 화면에 들어올 만한 것만 보내요 ---------- */
const INST = {};
const instMat = (name) => (INST[name] = INST[name] || MAT[name].clone());
export class Flock {
  constructor(scene, kit, items, { cast = true, reach = 1 } = {}) {
    this.items = items; this.reach = reach; this.o = new THREE.Object3D(); this.count = 0; this.cap = Math.max(1, items.length);
    this.matrix = this.room(this.cap);
    this.meshes = Object.entries(kit.buckets).map(([name, list]) => {
      const m = new THREE.InstancedMesh(mergeGeometries(list), instMat(name), this.cap);
      m.instanceMatrix = this.matrix; m.castShadow = cast && name !== 'glow'; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
      return m;
    });
  }
  room(n) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); a.setUsage(THREE.DynamicDrawUsage); return a; }
  /* 개수가 늘면 자리를 더 넓게 잡아요 */
  set(items) { this.items = items; if (items.length > this.cap) { this.cap = Math.ceil(items.length * 1.5) + 4; this.matrix = this.room(this.cap); this.meshes.forEach((m) => { m.instanceMatrix = this.matrix; }); } }
  /* view = { x, half, near, far } : 카메라가 보는 네모 */
  update(view) {
    let n = 0;
    this.items.forEach((t) => {
      if (t.hidden || Math.abs(t.x - view.x) > view.half * this.reach || t.z > view.near || t.z < view.far) return;
      this.o.position.set(t.x, t.y || 0, t.z); this.o.rotation.set(0, t.ry || 0, t.tilt || 0); this.o.scale.setScalar(t.s || 1); this.o.updateMatrix();
      this.o.matrix.toArray(this.matrix.array, n++ * 16);
    });
    this.count = n; this.matrix.needsUpdate = true;
    this.meshes.forEach((m) => { m.count = n; m.visible = n > 0; });
  }
}
export function leafyKit([a, b, c]) {
  const k = new Kit();
  k.cyl(.17, .25, 1.3, PAPER.bark, { p: [0, .65, 0], n: 8, bucket: 'kraft' });
  [[0, 2.15, 0, 1.22, a], [-.82, 1.82, .22, .8, b], [.84, 1.88, .16, .78, c], [.1, 2.95, -.05, .82, b], [.05, 1.75, .6, .68, a]].forEach(([x, y, z, r, col]) => k.ball(r, col, { p: [x, y, z], s: [1, .9, .95], n: 10, m: 7, bucket: 'snow' }));
  if (XMAS) [[0, 2.98, .06, .78], [-.86, 2.38, .3, .52], [.88, 2.42, .24, .5], [.1, 3.52, 0, .56]].forEach(([x, y, z, r]) => k.ball(r, SNOW, { p: [x, y, z], s: [1.05, .36, 1], n: 9, m: 6, bucket: 'snow' }));
  return k;
}
export function pineKit() {
  const k = new Kit(), g = ['#2F8A5B', '#3C9D6A', '#58B582'];
  k.cyl(.16, .2, .7, PAPER.bark, { p: [0, .35, 0], n: 8, bucket: 'kraft' });
  [[1.15, 1.35, .5, 9], [.9, 1.25, 1.2, 8], [.64, 1.2, 1.9, 7]].forEach(([r, h, y, n], i) => k.cone(r + .07, h, '#DDB27B', { p: [0, y - .07, 0], n, bucket: 'kraft' }).cone(r, h, g[i], { p: [0, y, 0], n, bucket: 'crayon' }));
  if (XMAS) {
    [[.5, .56, 1.34], [.42, .56, 1.95], [.36, .66, 2.52]].forEach(([r, h, y]) => k.cone(r, h, SNOW, { p: [0, y, 0], n: 8, bucket: 'snow' }));
    [[1.0, .68], [.77, 1.38], [.52, 2.08]].forEach(([r, y], i) => { for (let j = 0; j < 6 - i; j++) { const a = j / (6 - i) * TAU + i * .5; k.ball(.085, [PAPER.red, PAPER.yellow, PAPER.sky, PAPER.pink][(i + j) % 4], { p: [Math.sin(a) * r, y, Math.cos(a) * r], n: 6, m: 5, bucket: 'glow' }); } });
    k.sheet(starPts(.24), PAPER.yellow, { t: .08, p: [0, 3.2, 0], bucket: 'glow' });
  }
  return k;
}
export function fruitKit(color) {
  const k = new Kit();
  [[-.75, 1.72, 1.0], [.72, 2.1, .92], [.02, 2.62, .92], [.1, 1.45, 1.2], [-.6, 2.5, .8]].forEach(([x, y, z]) => k.ball(.2, color, { p: [x, y, z], n: 8, m: 6 }).stick([x, y + .16, z], [x + .05, y + .3, z], .025, PAPER.bark, { n: 4 }));
  return k;
}
function rockKit() {
  const k = new Kit();
  k.ball(.85, '#B4B9CB', { p: [0, .42, 0], s: [1.15, .85, .95], n: 8, m: 6, bucket: 'snow' }).ball(.5, '#C8CCDA', { p: [.62, .28, .35], s: [1.1, .8, 1], n: 7, m: 5, bucket: 'snow' }).ball(pick(.36, .52), pick('#8FCB6B', SNOW), { p: [-.2, 1.05, .1], s: [1.5, .35, 1.2], n: 8, m: 5, bucket: 'snow' });
  return k;
}
const tuftKit = () => { const k = new Kit(); [[-.13, .34, .35], [0, .46, 0], [.14, .32, -.35]].forEach(([x, h, r], i) => k.sheet([[-.07, 0], [.07, 0], [0, h]], pick(['#6FB553', '#7CC25E', '#62A84A'], ['#9CC7A8', '#B4D6BC', '#8FBF9F'])[i], { t: .03, p: [x, 0, 0], r: [0, 0, r], wobble: 0 })); return k; };
export const bloomKit = (c, s = 1) => { const k = new Kit(); k.push([0, 0, 0], [0, 0, 0], s); k.stick([0, 0, 0], [0, .36, 0], .02, '#5DAF55', { n: 4 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.sheet(circle(.085, 7, Math.cos(a) * .1, Math.sin(a) * .1), c, { t: .025, p: [0, .42, 0], r: [-.5, 0, 0], wobble: 0 }); } k.ball(.055, PAPER.yellow, { p: [0, .43, .03], n: 6, m: 5 }); return k; };

/* 겨울에는 들꽃 대신 호랑가시 열매와 눈 뭉치 */
const hollyKit = () => { const k = new Kit(); [-1, 1].forEach((q) => k.sheet([[0, 0], [.1 * q, .1], [.24 * q, .1], [.3 * q, .2], [.18 * q, .22], [.06 * q, .16]], '#3F9F62', { t: .03, p: [0, .1, 0], wobble: 0 })); [[-.06, .16], [.07, .17], [0, .27]].forEach(([x, y]) => k.ball(.065, PAPER.red, { p: [x, y, .05], n: 7, m: 5 })); return k; };
const driftKit = () => { const k = new Kit(); k.ball(.42, SNOW, { p: [0, 0, 0], s: [1.2, .5, .9], n: 9, m: 6, bucket: 'snow' }).ball(.26, '#F4F8FE', { p: [.4, 0, .1], s: [1.1, .55, .9], n: 8, m: 5, bucket: 'snow' }); return k; };

/* ---------- 바다: 물결 종이 한 장을 여러 줄로 복제해요 ---------- */
function sea(scene) {
  const k = new Kit(), pts = [[-62, -1.4], [62, -1.4]], STEP = Math.PI / .95, ROWS = 38;
  for (let x = 62; x >= -62; x -= .3307) pts.push([x, Math.pow(Math.abs(Math.sin(x * .95)), .7) * -.3 + .1]);
  k.sheet(pts, '#FFFFFF', { t: .1, wobble: 0, edge: '#FFFFFF', bucket: 'crayon' });
  const o = new THREE.Object3D(), tones = ['#7FB6EC', '#93C6F4', '#74ABE5', '#A5D2F8'].map((c) => new THREE.Color(c)), foam = new THREE.Color('#EAF5FF');
  const rows = Object.entries(k.buckets).map(([name, list]) => { const m = new THREE.InstancedMesh(mergeGeometries(list), instMat(name), ROWS); m.frustumCulled = false; m.receiveShadow = true; for (let i = 0; i < ROWS; i++) m.setColorAt(i, name === 'edge' ? foam : tones[i % 4]); scene.add(m); return m; });
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(190, 120, 1, 70), new THREE.MeshLambertMaterial({ color: '#6FA6E0' })); bed.rotation.x = -HALF; bed.position.y = -1.75; bed.frustumCulled = false; scene.add(bed);
  return {
    update(time, focus) {
      const cx = Math.round(focus.x / STEP) * STEP, first = Math.floor((focus.z - 52) / 8.4) * 4;
      for (let i = 0; i < ROWS; i++) {
        const n = first + i, z = n * 2.1;
        o.position.set(cx + (n * 1.05) % STEP + Math.sin(time * .55 + n * 1.7) * 1.1, -1.15 + Math.sin(time * .9 + n) * .05, z); o.updateMatrix();
        rows.forEach((m) => m.setMatrixAt(i, o.matrix));
      }
      rows.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
      bed.position.x = focus.x; bed.position.z = focus.z - 20;
    }
  };
}

/* ---------- 전체 조립 ---------- */
export function buildIsland(scene) {
  const colliders = [], round = (x, z, r) => colliders.push({ x, z, r }), boxed = (x, z, hx, hz, a = 0) => colliders.push({ x, z, hx, hz, a });
  const addAll = (g) => { g.traverse((o) => { o.frustumCulled = false; }); scene.add(g); return g; };
  const flat = new Kit(); ground(flat); addAll(flat.build({ cast: false }));
  const back = new Kit(); hills(back); addAll(back.build({ cast: false }));

  const k = new Kit(), P = PLACE, texts = [];
  const text = (t, w, x, y, z, ry = 0, o = {}) => { const m = textPlane(t, w, { w: 384, h: 110, size: 78, color: '#3B2A1E', font: 'Gaegu', weight: 700, ...o }); m.position.set(x, y, z); m.rotation.y = ry; texts.push(m); };
  k.push([P.shop.x, 0, P.shop.z], [0, .12, 0]); shop(k); k.pop(); boxed(P.shop.x, P.shop.z, 2.8, 2, .12); boxed(P.shop.x + 2.95, P.shop.z + 2.5, .75, .2, .12);
  text('곰실 상점', 2.4, P.shop.x + Math.sin(.12) * 2.08, 3.43, P.shop.z + Math.cos(.12) * 2.08, .12, { size: 84, color: '#B33429', font: '"Single Day"', weight: 400 });
  k.push([P.office.x, 0, P.office.z]); office(k); k.pop(); boxed(P.office.x, P.office.z, 2.9, 2);
  text('마을사무소', 2.4, P.office.x, 2.92, P.office.z + 2.13, 0, { size: 84, color: '#2F6FB0', font: '"Single Day"', weight: 400 });
  k.push([P.mill.x, 0, P.mill.z]); mill(k); k.pop(); round(P.mill.x, P.mill.z, 1.9);
  /* 길 안내판 */
  [[2.5, -1, PAPER.yellow, '← 과수원'], [1.86, 1, '#A5D981', '사무소 · 다리 →'], [1.22, -1, PAPER.pink, '← 치즈네 숲']].forEach(([y, dir, c, t], i) => { post(k, [P.sign.x, 0, P.sign.z], dir, c, y); text(t, 1.6, P.sign.x - .06 * dir, y - .03, P.sign.z + .23, 0, { size: 70 }); });
  /* 우체통, 안내판, 가로등처럼 가느다란 것은 그냥 지나갈 수 있어요 */
  const lamps = [[-3.6, 9.4], [6.6, .4], [-10.6, 2.9], [10.6, 5.4], [21.4, .6], [-3.4, -8.6]];
  lamps.forEach(([x, z]) => { lamp(k, x, z); });
  [[-4.6, 7.4, .5, PAPER.sky], [5, 7.2, -.5, PAPER.pink], [27, 3.6, -.25, PAPER.yellow]].forEach(([x, z, a, c]) => { bench(k, x, z, a, c); boxed(x, z, .85, .2, a); });
  /* 바닷가 파라솔과 모래성 */
  k.push([-9.5, -.14, 23.2]); k.stick([0, 0, 0], [.25, 2.4, 0], .05, PAPER.bark).cone(1.5, .75, PAPER.red, { p: [.25, 1.95, 0], n: 8, tooth: .12, fold: .97, bucket: 'crayon' }).ball(.09, PAPER.yellow, { p: [.25, 2.72, 0], n: 7, m: 5 }); k.sheet(rect(1.1, 2), PAPER.sky, { t: .04, p: [1.3, .03, 1], r: [-HALF, 0, .2] }); k.pop();
  k.push([8.6, -.14, 22.6]); [[0, 0, .55, .8], [-.55, .2, .3, .55], [.55, .22, .3, .55]].forEach(([x, z, r, h]) => k.cyl(r * .85, r, h, '#EBCB90', { p: [x, h / 2, z], n: 10, bucket: 'snow' }).cone(r * .8, .3, '#F3DCA6', { p: [x, h - .04, z], n: 8, bucket: 'snow' })); k.stick([0, .9, 0], [0, 1.5, 0], .025, PAPER.bark).sheet([[0, 0], [.34, .1], [0, .2]], PAPER.red, { t: .03, p: [0, 1.28, 0] }); k.pop(); round(8.6, 22.6, .7);
  addAll(k.build()); texts.forEach((m) => scene.add(m));

  const glows = lamps.map(([x, z]) => { const h = new THREE.Sprite(spriteMaterial(.8)); h.scale.setScalar(3.4); h.position.set(x, 2.74, z + .3); scene.add(h); return [h.material, .8]; });
  const sails = addAll(blades()); sails.position.set(P.mill.x, 3.75, P.mill.z + 1.8);
  const built = addAll(bridgeDone()), work = addAll(bridgeWork());
  const bridge = { built, work, on: false, set(on) { this.on = state.bridge = on; built.visible = on; work.visible = !on; } };

  /* 등불, 긴 의자, 파라솔 옆에는 아무것도 놓지 않아요 */
  state.props = [...lamps.map(([x, z]) => [x, z, .5, .5, '가로등이 있어요']), [-4.6, 7.4, 1.2, .9, '긴 의자가 있어요'], [5, 7.2, 1.2, .9, '긴 의자가 있어요'], [27, 3.6, 1.2, .9, '긴 의자가 있어요'], [-9, 23.6, 1.6, 1.4, '파라솔 자리예요'], [8.6, 22.6, 1.2, 1.1, '모래성이 있어요']];
  state.roads = ROADS.flatMap((r) => new THREE.CatmullRomCurve3(r.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(44));

  /* 나무: 여기 적은 자리는 처음 자리이고, 친구들이 옮겨 심을 수 있어요 (town.js) */
  const rnd = seeded(3), T = (kind, list) => list.map(([x, z, s = 1], i) => ({ kind, id: `${kind}${i}`, x, z, s, ry: kind === 'pine' ? rnd() * 6 : 0, shake: 0 }));
  const trees = [
    ...T('apple', [[-18, .4], [-22.4, -1.6], [-21, 8.6], [-26, 1]]), ...T('orange', [[-26.6, 8], [-30.4, 4], [-30, -2.2], [-17.6, 11.4]]), ...T('peach', [[-24, 12.6], [-33.6, .4], [-29, 11.4], [-34, 7.6]]),
    ...T('cherry', [[22, -5], [26, -12], [33.6, 1], [31, 8], [24, 11.4]]),
    ...T('pine', [[-31, -9, 1.25], [-28, -14.6, 1.1], [-33, -14, 1.15], [-26.4, -19.4, 1.25], [-21, -20, 1.1], [-15.6, -21.6, 1.3], [-10.4, -19.6, 1.15], [-4.6, -21.8, 1.3], [1, -19.4, 1.1], [6, -21.6, 1.25], [-12.4, -11.8, .95], [-2, -15.4, 1.05], [3.6, -13.6, 1], [8, -15.6, 1.15], [-34.6, -4.6, 1.05], [20.6, -20, 1.2], [26, -19.6, 1.1], [31.4, -15.6, 1.2], [35.6, -8, 1.05]])
  ];
  const flocks = [], grass = [], dry = (x, z) => trees.every((t) => Math.hypot(x - t.x, z - t.z) > .95);
  const rocks = [[-11.6, -15.4, 1.1], [-31.6, -5.6, 1], [5.6, -17.6, 1.05], [21.6, -11, 1.1], [34.4, -3.4, 1.15]].map(([x, z, s], i) => { round(x, z, .72 * s); return { id: `rock${i}`, x, z, s, ry: i * 1.4 }; });
  rocks.forEach((r) => state.props.push([r.x, r.z, 1.15 * r.s, .95 * r.s, '바위가 있어요']));
  flocks.push(new Flock(scene, rockKit(), rocks));
  const meadow = (kit, items) => { const f = new Flock(scene, kit, items, { cast: false }); flocks.push(f); grass.push(...items); };

  /* 풀과 작은 꽃 (장식) */
  const free = (x, z, pad = .5) => inside(GRASS, x, z) && dry(x, z) && !wet(x, z, .5) && ((x - P.plaza.x) / (P.plaza.rx + .6)) ** 2 + ((z - P.plaza.z) / (P.plaza.rz + .6)) ** 2 > 1 && colliders.every((c) => Math.hypot(x - c.x, z - c.z) > (c.r || 3.4) + pad) && !nearRoad(x, z);
  const roads = ROADS.map((r) => new THREE.CatmullRomCurve3(r.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(24));
  const nearRoad = (x, z) => roads.some((r) => r.some((p) => Math.hypot(p.x - x, p.z - z) < 1.7));
  const scatter = (n, test) => { const out = []; for (let i = 0; i < n * 30 && out.length < n; i++) { const x = (rnd() - .5) * 76, z = (rnd() - .5) * 50; if (test(x, z)) out.push({ x, z, s: .8 + rnd() * .6, ry: (rnd() - .5) * .8 }); } return out; };
  meadow(tuftKit(), scatter(pick(340, 130), (x, z) => free(x, z, .2)));
  pick([['#FFFDF6', 50], [PAPER.pink, 40], ['#B79AEF', 40]], [[hollyKit, 34], [driftKit, 44]]).forEach(([c, n]) => meadow(XMAS ? c() : bloomKit(c), [...scatter(n, (x, z) => free(x, z, .2) && z > -9), ...scatter(n, (x, z) => x > 18 && free(x, z, .2))]));

  /* 줍는 물건이 돋아날 자리 */
  const slots = (n, test) => scatter(n, test).map(({ x, z }) => ({ x, z }));
  const wild = {
    beach: slots(26, (x, z) => !inside(GRASS, x, z) && inside(outline(-1.1), x, z) && z > 8 && !wet(x, z, .6) && Math.abs(x) > 2.4 && colliders.every((c) => Math.hypot(x - c.x, z - c.z) > (c.r || 3) + .9)),
    forest: slots(24, (x, z) => x < 9 && z < -10.5 && free(x, z)), meadow: slots(24, (x, z) => x < 10 && z > -9 && free(x, z)), east: slots(24, (x, z) => x > 19 && free(x, z)),
    dig: slots(30, (x, z) => x < 10 && free(x, z, .7))
  };
  const heaven = sky(); scene.add(heaven.dome, heaven.group); heaven.sleigh.visible = false;
  return { lamps, colliders, glows, sails, bridge, trees, grass, rocks, flocks, wild, heaven, water: sea(scene) };
}

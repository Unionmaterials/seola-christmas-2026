/* 친구들이 섬에 놓은 모든 것: 집, 시설, 나무, 길, 울타리, 밭, 장식, 그리고 광장 게시판.
   놓을 수 있는 자리인지도 여기서 판단해요. 같은 모양은 한 번에 모아서 그려요 */
import * as THREE from 'three';
import { Kit, rect, textPlane } from '../../js/paper.js';
import { PAPER } from '../../js/config.js';
import { NOTE_COLORS, TOWN, CROPS, TREE_GROW, HOME, ITEMS, STARS, POINTS, sizeOf } from './data.js';
import { world, me, serverNow } from './net.js';
import { save } from './save.js';
import { Flock, PLACE, terrain, fruitKit } from './land.js';
import { house, sign, mailbox, facility, kitFor } from './decor.js';

const FRUIT = { apple: '#EC5448', orange: '#F9A13B', peach: '#FBB3A6', cherry: '#D9304A' };
const now = () => Date.now() / 1000;
/* 밭이 얼마나 자랐는지. 물을 주면 남은 시간이 절반이 돼요 */
export function cropOf(d) {
  if (!d.c) return null;
  const end = d.at + CROPS[d.c].sec, ready = d.w ? d.w + Math.max(0, end - d.w) / 2 : end, t = serverNow(), left = Math.max(0, ready - t);
  return { left, ripe: left <= 0, stage: left <= 0 ? 2 : (t - d.at) / (ready - d.at) > .45 ? 1 : 0 };
}
/* 섬 별점 */
export function stars() {
  let n = Object.keys(world.museum).length * POINTS.museum; world.things.forEach((t) => { if (t.k === 'site') { if (t.data.paid >= TOWN[t.data.f].cost) n += POINTS.site; } else if (!t.ref) n += POINTS[t.k] * (t.k === 'house' ? 1 + t.data.lv : 1); });
  const s = STARS.filter((p) => n >= p).length; return { n: Math.floor(n), stars: s, next: STARS[s] || 0 };
}

export function createTown({ scene, land, onHome, onSite, onField, onShake, onBoard, viewDirty }) {
  const drop = (g) => { scene.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); };
  /* 이름에는 어떤 글자든 올 수 있어서, 그 글자의 글꼴을 받은 다음에 써요 */
  const text = (g, t, w, p, o = {}) => { const f = { w: 384, h: 110, size: 74, color: '#3B2A1E', font: 'Gaegu', weight: 700, ...o }; document.fonts.load(`${f.weight} 60px ${f.font}`, t).catch(() => {}).then(() => { if (!g.parent) return; const m = textPlane(t, w, f); m.position.set(...p); m.userData.own = true; g.add(m); }); };

  /* ---------- 모아 그리기 ---------- */
  const flocks = new Map();
  function fill(groups) {
    groups.forEach((items, key) => { let f = flocks.get(key); if (!f) { const flat = /^(path|field|fruit)/.test(key); f = new Flock(scene, key.startsWith('fruit:') ? fruitKit(FRUIT[key.slice(6)]) : kitFor(key), [], { cast: !flat }); flocks.set(key, f); land.flocks.push(f); } f.set(items); });
    flocks.forEach((f, key) => { if (!groups.has(key) && f.items.length) f.set([]); }); viewDirty();
  }

  /* ---------- 나무: 처음 있던 나무는 옮긴 기록이 있으면 그 자리에, 새로 심은 나무는 자라면서 커져요 ---------- */
  const treeMap = new Map();
  function tree(id, o) {
    let t = treeMap.get(id);
    if (!t) { t = { id, shake: 0, tilt: 0, fruit: { hidden: false }, spot: { weak: true, h: 3, r: 2.2, run: () => onShake(t) } }; Object.defineProperty(t.spot, 'label', { get: () => (t.grown < 1 ? '묘목 살펴보기' : '나무 흔들기') }); treeMap.set(id, t); }
    Object.assign(t, o); t.spot.x = t.x; t.spot.z = t.z; return t;
  }
  function grow(t) {
    const q = t.at ? Math.min(1, (serverNow() - t.at) / TREE_GROW) : 1, was = t.stage; t.grown = q; t.s = t.full * (q >= 1 ? 1 : .45 + q * .45); t.stage = q >= 1 ? 2 : q > .3 ? 1 : 0;
    t.spot.h = 3 * t.s; t.spot.r = 2.1 + .25 * t.s; Object.assign(t.fruit, { x: t.x, z: t.z, s: t.s, tilt: t.tilt, hidden: q < 1 || (save.next[t.id] || 0) > now() }); return was !== t.stage;
  }

  /* ---------- 집과 시설 ---------- */
  const builds = new Map();
  function render(t) {
    const key = JSON.stringify([t.n, t.data, t.k === 'site' ? t.data.paid : 0, t.k]), old = builds.get(t.id); let b = old;
    if (!old || old.key !== key) {
      const size = t.k === 'house' ? t.data.lv + 1 : t.data.paid >= TOWN[t.data.f].cost ? 2 : 1, k = new Kit(), names = [];
      if (t.k === 'house') { k.push([0, 0, -.55]); house(k, t.data); k.pop(); sign(k, -1.45, 1.55, '#FFF8E6'); mailbox(k, 1.8, 1.5, HOME.roof[t.data.roof]); names.push([`${t.n}네`, 1.3, [-1.45, 1.07, 1.74]]); }
      else {
        const f = TOWN[t.data.f], open = size === 2; facility(k, t.data);
        if (open) { const cafe = t.data.f === 'cafe', y = { museum: 3.1, aquarium: 2.45, cafe: 2.42 }[t.data.f], z = cafe ? 1.02 : t.data.f === 'museum' ? 1.36 : 1.1; k.sheet(rect(cafe ? 2.6 : 2.3, .54), '#D3A56C', { t: .08, p: [0, y - .27, z], bucket: 'kraft' }).sheet(rect(cafe ? 2.46 : 2.16, .42), '#FFF8E6', { t: .05, p: [0, y - .21, z + .06] }); names.push([f.name, cafe ? 2.2 : 1.9, [0, y, z + .12], { size: 82, font: '"Single Day"', weight: 400, color: '#2F6FB0' }]); }
        else { k.push([0, 0, .5]); k.cyl(.07, .09, 1.5, PAPER.bark, { p: [-1.1, .75, 0], n: 7, bucket: 'kraft' }).cyl(.07, .09, 1.5, PAPER.bark, { p: [1.1, .75, 0], n: 7, bucket: 'kraft' }).sheet(rect(3.1, 1.15), PAPER.kraft, { t: .08, p: [0, 1.05, .1], bucket: 'kraft' }).sheet(rect(2.92, .98), '#FFF8E6', { t: .05, p: [0, 1.13, .16] }).pop(); names.push([`${f.name} 자리`, 2.4, [0, 1.84, .72], { color: '#B33429' }], [`${t.data.paid} / ${f.cost}`, 2.1, [0, 1.38, .72], { size: 64 }]); }
      }
      const g = k.build(); g.traverse((o) => { o.frustumCulled = false; }); scene.add(g); names.forEach((n) => text(g, ...n));
      b = { id: t.id, key, size, group: g, pop: old && old.size === size ? 0 : 1, fresh: !old || old.size !== size, spot: old ? old.spot : { r: 2.2 } }; if (old) drop(old.group); builds.set(t.id, b);
    } else b.fresh = b.x !== t.x || b.z !== t.z;
    b.t = t; b.x = t.x; b.z = t.z; b.group.position.set(t.x, 0, t.z);
    if (t.k === 'house') Object.assign(b.spot, { x: t.x, z: t.z + 1.35, h: 2.6, label: t.o === me.id ? '우리 집' : `${t.n}네 집`, run: () => onHome(b.t) });
    else { const open = b.size === 2; Object.assign(b.spot, { x: t.x, z: t.z + (open ? 1.8 : 2), h: open ? 3 : 2.4, r: open ? 2.3 : 2.8, label: open ? `${TOWN[t.data.f].name} 들어가기` : `${TOWN[t.data.f].name} 짓기 돕기`, run: () => onSite(b.t) }); }
    return b;
  }

  /* ---------- 전체 다시 놓기 ---------- */
  let trees = [], colliders = [], spots = [], areas = [], held = null;
  /* 옮기려고 집은 것은 미리보기만 보이게 숨겨요 */
  function hold(h) { const id = h ? h.id : null; if (id === held) return; held = id; sync(); }
  const block = (t, w, d, dz = 0) => colliders.push({ x: t.x, z: t.z + dz, hx: w, hz: d, a: 0 });
  function sync() {
    const groups = new Map(), add = (key, item) => { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(item); }, moved = new Map(), live = new Set(), alive = new Set(), fresh = [];
    colliders = []; spots = []; areas = []; trees = [];
    world.things.forEach((t) => { if (t.k === 'tree' && t.ref) moved.set(t.ref, t); });
    land.trees.forEach((b) => { const m = moved.get(b.id); trees.push(tree(b.id, { kind: b.kind, full: b.s, ry: b.ry, x: m ? m.x : b.x, z: m ? m.z : b.z, at: 0, thing: m || null, base: b, own: true })); live.add(b.id); });
    world.things.forEach((t) => {
      const [w, d, l] = sizeOf(t.k, t.data), odd = t.r % 2; if (t.k !== 'tree') areas.push({ x: t.x, z: t.z, w: odd ? d : w, d: odd ? w : d, l, t });
      const at = { x: t.x, z: t.z, y: 0, ry: -t.r * Math.PI / 2 }, gone = t.id === held;
      if (t.k === 'tree') { if (!t.ref) { const id = `w${t.id}`; live.add(id); trees.push(tree(id, { kind: t.data.k, full: 1, ry: 0, x: t.x, z: t.z, at: t.data.at, thing: t, base: null, own: t.o === me.id })); } return; }
      if (t.k === 'house' || t.k === 'site') { alive.add(t.id); const b = render(t); b.hide = gone; if (gone) return; if (b.fresh) fresh.push(b); spots.push(b.spot); if (t.k === 'house') { block(t, [1.15, 1.5, 1.7][t.data.lv], [1, 1.1, 1.15][t.data.lv], -.55); } else if (b.size === 2) block(t, t.data.f === 'cafe' ? 2.25 : 3.15, t.data.f === 'cafe' ? 1.45 : 1.8, -.9); else block(t, 1.4, .15, .5); return; }
      if (gone) return;
      if (t.k === 'path') { add(`path:${t.data.s}`, at); return; }
      if (t.k === 'flower') { add(`flower:${t.data.i}`, at); return; }
      if (t.k === 'field') {
        const c = cropOf(t.data); add(`field:${t.data.w ? 1 : 0}`, at); if (c) add(`crop:${t.data.c}:${c.stage}`, { ...at, y: .02 }); t.shown = c ? c.stage : -1;
        if (t.temp) return; const mine = t.o === me.id; spots.push({ x: t.x, z: t.z, h: c && c.stage ? 1.2 : .7, r: 1.35, label: c ? (c.ripe ? (mine ? `${ITEMS[t.data.c].name} 거두기` : '밭 구경하기') : t.data.w ? '밭 살펴보기' : '물 주기') : mine ? '씨앗 심기' : '빈 밭 보기', run: () => onField(world.things.get(t.id)) }); return;
      }
      if (t.k === 'fence') { add(`fence:${t.data.s}`, at); block(t, odd ? .05 : .5, odd ? .5 : .05); colliders[colliders.length - 1].wall = true; return; }
      const sand = terrain(t.x, t.z, 'tree') === '풀밭에만 놓을 수 있어요'; add(`decor:${t.data.i}`, { ...at, y: sand ? -.14 : 0 }); if (l) block(t, Math.max(.1, (odd ? d : w) / 2 - .26), Math.max(.1, (odd ? w : d) / 2 - .26));
    });
    treeMap.forEach((t, id) => { if (!live.has(id)) treeMap.delete(id); });
    trees.forEach((t) => { grow(t); if (t.id === held) { areas.push({ x: t.x, z: t.z, w: 1.5, d: 1.5, l: 1, tree: t }); return; } if (t.stage === 0) add('sapling', t); else add(t.kind === 'pine' ? 'pine' : `leafy:${t.kind}`, t); if (t.kind !== 'pine') add(`fruit:${t.kind}`, t.fruit); if (t.stage) colliders.push({ x: t.x, z: t.z, r: .26 * t.s }); areas.push({ x: t.x, z: t.z, w: 1.5, d: 1.5, l: 1, tree: t }); });
    builds.forEach((b, id) => { if (!alive.has(id)) { drop(b.group); builds.delete(id); } });
    /* 놓은 것 밑의 풀과 꽃은 숨겨요 */
    land.grass.forEach((g) => { g.hidden = areas.some((a) => !a.tree && Math.abs(g.x - a.x) < a.w / 2 + .1 && Math.abs(g.z - a.z) < a.d / 2 + .1); });
    fill(groups); renderBoard(); return fresh;
  }
  /* 시간이 지나 모양이 바뀐 밭이나 나무가 있으면 다시 놓아요 */
  function tick() {
    let change = false; trees.forEach((t) => { const h = t.fruit.hidden, a = t.grown; if (grow(t)) change = true; if (h !== t.fruit.hidden || a !== t.grown) viewDirty(); });
    world.things.forEach((t) => { if (t.k === 'field') { const c = cropOf(t.data); if ((c ? c.stage : -1) !== t.shown) change = true; } }); if (change) sync();
  }

  /* ---------- 놓아도 되는지: 칸마다 살펴보고, 안 되면 까닭도 알려줘요 ---------- */
  function test(kind, data, x, z, r, self) {
    const [w0, d0, l] = sizeOf(kind, data), w = r % 2 ? d0 : w0, d = r % 2 ? w0 : d0, cells = []; let why = '';
    const near = areas.filter((a) => !(self && (a.tree || a.t).id === self.id) && (a.l === l || a.l === 2 || l === 2) && Math.abs(a.x - x) < (a.w + w) / 2 - .05 && Math.abs(a.z - z) < (a.d + d) / 2 - .05);
    const nx = Math.max(1, Math.round(w / .5)), nz = Math.max(1, Math.round(d / .5)), sx = w / nx, sz = d / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cx = x - w / 2 + (i + .5) * sx, cz = z - d / 2 + (j + .5) * sz, bad = terrain(cx, cz, kind) || (near.some((a) => Math.abs(a.x - cx) < (a.w + sx) / 2 - .06 && Math.abs(a.z - cz) < (a.d + sz) / 2 - .06) ? '다른 것과 겹쳐요' : '');
      if (bad && !why) why = bad; cells.push([cx, cz, sx, sz, !bad]);
    }
    if (near.length && !why) { why = '다른 것과 겹쳐요'; cells.forEach((c) => { c[4] = false; }); }
    return { ok: !why, why, cells };
  }
  const at = (x, z) => areas.filter((a) => Math.abs(a.x - x) < Math.max(a.w, .7) / 2 + .1 && Math.abs(a.z - z) < Math.max(a.d, .7) / 2 + .1).sort((a, b) => b.l - a.l || a.w * a.d - b.w * b.d)[0];
  const covered = (x, z) => areas.some((a) => Math.abs(a.x - x) < a.w / 2 + .4 && Math.abs(a.z - z) < a.d / 2 + .4);

  /* ---------- 광장 게시판: 최근 글이 색종이로 붙어요 ---------- */
  const B = PLACE.board; let board = null, boardKey = '';
  land.colliders.push({ x: B.x, z: B.z, hx: 1.25, hz: .15, a: 0 });
  function renderBoard() {
    const key = world.posts.slice(0, 9).map((p) => `${p.id}.${p.color}`).join(); if (board && key === boardKey) return; boardKey = key; if (board) drop(board);
    const k = new Kit();
    [-1.2, 1.2].forEach((x) => k.cyl(.08, .1, 2.35, PAPER.bark, { p: [x, 1.17, 0], n: 8, bucket: 'kraft' }));
    k.sheet(rect(2.7, 1.5), '#A9764A', { t: .12, p: [0, .62, .02], bucket: 'kraft' }).sheet(rect(2.48, 1.28), '#E3B982', { t: .06, p: [0, .73, .09], bucket: 'kraft' });
    [1, -1].forEach((q) => k.push([0, 2.62, 0], [0, 0, q * -.24]).sheet(rect(1.7, .14, q * .8, -.1), PAPER.red, { t: .55, bucket: 'crayon' }).pop());
    world.posts.slice(0, 9).forEach((p, i) => { const x = -.88 + (i % 5) * .44 + (i > 4 ? .2 : 0), y = i > 4 ? .82 : 1.42; k.push([x, y, .14], [0, 0, ((i * 7) % 5 - 2) * .05]).sheet(rect(.36, .44), NOTE_COLORS[p.color], { t: .03 }); [.32, .24, .16].forEach((yy, n) => k.box(.22 - n * .04, .015, .01, '#A08F7E', { p: [-.02 * n, yy, .025] })); k.ball(.035, [PAPER.red, PAPER.blue, PAPER.green][i % 3], { p: [0, .41, .04], n: 6, m: 5 }).pop(); });
    k.sheet(rect(1.7, .46), '#D3A56C', { t: .08, p: [0, 2.16, .36], bucket: 'kraft' }).sheet(rect(1.58, .36), '#FFF8E6', { t: .04, p: [0, 2.21, .42] });
    board = k.build(); board.traverse((o) => { o.frustumCulled = false; }); board.position.set(B.x, 0, B.z); scene.add(board); text(board, '마을 게시판', 1.5, [0, 2.4, .45], { size: 70, color: '#B33429', font: '"Single Day"', weight: 400 });
  }
  const boardSpot = { x: B.x, z: B.z + .9, h: 3, r: 2.1, label: '게시판 보기', run: onBoard };

  return {
    sync, tick, test, at, covered, hold, get trees() { return trees; }, get colliders() { return colliders; }, get spots() { return [boardSpot, ...spots, ...trees.map((t) => t.spot)]; }, get areas() { return areas; },
    frame(dt, view) {
      builds.forEach((b) => { b.group.visible = !b.hide && Math.abs(b.x - view.x) < view.half + 4 && b.z < view.near && b.z > view.far; if (b.pop > 0) { b.pop = Math.max(0, b.pop - dt * 1.4); const t = 1 - b.pop; b.group.scale.y = Math.max(.05, 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)); } });
    }
  };
}

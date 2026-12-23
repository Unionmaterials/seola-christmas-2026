/* 꾸미기: 게임에서 건물 짓듯 자리를 고르고 놓아요. 초록 칸이면 놓을 수 있고, 빨간 칸이면 안 돼요.
   섬(town)과 집 안(room)이 같은 화면을 써요. 놓는 곳마다 다른 일은 place 가 맡아요 */
import * as THREE from 'three';
import { MAT } from '../../js/paper.js';
import { touchDevice } from '../../js/ui.js';
import { ITEMS, PATHS, FENCES, FIELD_COST, FLOWERS } from './data.js';
import { save, countOf } from './save.js';
import { preview } from './decor.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id);
const GHOST = {}; Object.entries(MAT).forEach(([n, m]) => { GHOST[n] = m.clone(); Object.assign(GHOST[n], { transparent: true, opacity: .78, depthWrite: true }); });
const GOOD = new THREE.Color('#C8F7C0'), BAD = new THREE.Color('#FF9A92'), CELL = [new THREE.Color('#FF4B3E'), new THREE.Color('#4BD65C')];
const TILE = ['path', 'field', 'flower', 'fence'];      /* 이어서 놓는 것들 */
/* 물건마다 칸에 맞추기: 짝수 칸은 선 위에, 홀수 칸은 칸 가운데에 */
const STEP = { path: 1, field: 1, flower: 1 };
const snap = (kind, v) => { const s = STEP[kind] || .5; return Math.round(v / s) * s; };

export function createBuild({ audio, tip, groundAt, onOpen, onClose }) {
  const bar = $('build'), tabsEl = $('buildTabs'), listEl = $('buildList'), whyEl = $('buildWhy'), btns = $('buildBtns');
  const cells = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 220);
  cells.frustumCulled = false; cells.renderOrder = 2; cells.setColorAt(0, CELL[0]); const o3 = new THREE.Object3D();
  let on = false, place = null, tab = '', tool = null, ghost = null, at = { x: 0, z: 0, r: 0 }, res = null, focus = { x: 0, z: 0, far: true }, pointer = null, painting = false, lastTile = '', busy = false;

  /* ---------- 고를 수 있는 것 ---------- */
  const has = (kind) => Object.keys(save.stash).filter((id) => ITEMS[id] && ITEMS[id].kind === kind);
  const LISTS = {
    move: () => [{ mode: 'move', icon: 'hand', name: '집어서 옮기기' }, { mode: 'erase', icon: 'broom', name: '치우기' }],
    home: () => place.houseTools(),
    tree: () => has('sapling').map((id) => ({ kind: 'tree', data: { k: ITEMS[id].tree, small: 1 }, item: id, icon: id, name: ITEMS[id].name.replace(' 묘목', ''), n: countOf(id) })),
    farm: () => [{ kind: 'field', data: {}, cost: FIELD_COST, icon: 'hoe', name: '밭 일구기' }, ...FLOWERS.filter((id) => countOf(id)).map((id) => ({ kind: 'flower', data: { i: id }, item: id, icon: id, name: `${ITEMS[id].name} 심기`, n: countOf(id) }))],
    path: () => PATHS.map((p, s) => ({ kind: 'path', data: { s }, cost: p.cost, icon: `path${s}`, name: p.name })),
    fence: () => FENCES.map((p, s) => ({ kind: 'fence', data: { s }, cost: p.cost, icon: `fence${s}`, name: p.name })),
    decor: () => has('decor').map((id) => ({ kind: 'decor', data: { i: id }, item: id, icon: id, name: ITEMS[id].name, n: countOf(id) }))
  };
  const TABS = { move: '옮기기', home: '집', tree: '나무', farm: '밭·꽃', path: '길', fence: '울타리', decor: '장식' };
  const EMPTY = { tree: '묘목이 없어요. 곰실 상점에서 살 수 있어요.', decor: '가진 가구와 장식이 없어요. 만들기에서 만들어 보세요!', home: '집을 놓으려면 먼저 마을사무소에 들러 주세요.' };
  function button(cls, ...kids) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.append(...kids); return b; }
  function draw() {
    tabsEl.replaceChildren(...place.tabs.map((t) => { const b = button(`tab${t === tab ? ' on' : ''}`, TABS[t]); b.setAttribute('aria-pressed', String(t === tab)); b.addEventListener('click', () => { audio.paper(); open(t); }); return b; }));
    const list = LISTS[tab]();
    listEl.replaceChildren(...(list.length ? list.map((t) => { const act = tool && ((t.mode && t.mode === tool.mode) || (t.kind && t.kind === tool.kind && !tool.from && JSON.stringify(t.data) === JSON.stringify(tool.data)));
      const b = button(`pill${act ? ' on' : ''}`, icon(t.icon, 38), `${t.name}${t.n ? ` ×${t.n}` : ''}`); b.setAttribute('aria-pressed', String(!!act)); if (t.cost) { const c = document.createElement('span'); c.className = 'price'; c.append(icon('coin', 18), String(t.cost)); b.append(c); } b.addEventListener('click', () => { audio.pop(); pick(t); }); return b; }) : [Object.assign(document.createElement('p'), { className: 'hint', textContent: EMPTY[tab] || '' })]));
    drawButtons();
  }
  function drawButtons() {
    const act = (label, cls, fn, off) => { const b = button(`btn ${cls}`, label); b.disabled = !!off; b.addEventListener('click', fn); return b; }, out = [];
    if (tool && tool.kind) {
      if (!['house', 'site', 'tree', 'path', 'field', 'flower'].includes(tool.kind)) out.push(act('돌리기', 'plain', turn));
      if (tool.from && place.canErase(tool.from)) out.push(act('치우기', 'plain', () => { const t = tool.from; drop(); erase(t); }));
      if (tool.from) out.push(act('그대로 두기', 'plain', () => { audio.paper(); drop(); }));
      out.push(act(tool.from ? '여기로 옮기기' : '여기에 놓기', 'green', put, !res || !res.ok || busy));
    }
    out.push(act('끝내기', tool && tool.kind ? 'plain' : 'green', close)); btns.replaceChildren(...out);
    whyEl.textContent = !tool ? '놓을 것을 골라 주세요.' : tool.mode === 'move' ? (place.inside ? '옮길 가구를 눌러 주세요.' : '옮길 나무, 집, 장식을 눌러 주세요. 나무는 누구나 옮길 수 있어요.') : tool.mode === 'erase' ? '치울 것을 누르거나 문질러 주세요.' : !res ? '' : res.ok ? `초록색이에요! ${touchDevice ? '놓기를 눌러 주세요.' : '눌러서 놓아 주세요.'}` : `빨간색이에요. ${res.why}.`;
    whyEl.className = `why${tool && tool.kind && res ? (res.ok ? ' good' : ' bad') : ''}`;
  }

  /* ---------- 미리보기 ---------- */
  function clearGhost() { if (ghost) { place.scene.remove(ghost); ghost.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); ghost = null; } cells.count = 0; }
  function makeGhost() {
    clearGhost(); if (!tool || !tool.kind) return;
    ghost = preview(tool.kind, tool.data).build({ receive: false }); ghost.traverse((m) => { if (m.isMesh) { const n = Object.keys(MAT).find((q) => MAT[q] === m.material); m.material = GHOST[n]; m.frustumCulled = false; m.renderOrder = 3; m.castShadow = false; } });
    place.scene.add(ghost, cells);
  }
  function check() {
    if (!tool || !tool.kind) { res = null; return; }
    res = place.test(tool.kind, tool.data, at.x, at.z, at.r, tool.from);
    res.cells.slice(0, 220).forEach(([x, z, w, d, ok], i) => { o3.position.set(x, .075, z); o3.scale.set(w * .92, 1, d * .92); o3.updateMatrix(); cells.setMatrixAt(i, o3.matrix); cells.setColorAt(i, CELL[ok ? 1 : 0]); });
    cells.count = Math.min(220, res.cells.length); cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
    Object.values(GHOST).forEach((m) => m.color.copy(res.ok ? GOOD : BAD)); ghost.position.set(at.x, 0, at.z); ghost.rotation.y = -at.r * Math.PI / 2; drawButtons();
  }
  function moveTo(x, z, force) { if (!tool || !tool.kind) return; const lim = place.limit, nx = snap(tool.kind, Math.max(-lim[0], Math.min(lim[0], x))), nz = snap(tool.kind, Math.max(-lim[1], Math.min(lim[1], z))); if (!force && nx === at.x && nz === at.z) return; at.x = nx; at.z = nz; check(); }

  /* ---------- 고르기 · 놓기 · 치우기 ---------- */
  function pick(t) {
    drop(true); tool = t.mode ? { mode: t.mode } : { kind: t.kind, data: t.data, item: t.item, cost: t.cost || 0, from: t.from || null, name: t.name }; lastTile = ''; if (tool.from && place.hold) place.hold(tool.from);
    if (tool.kind) { const s = t.start || focus; at = { x: 0, z: 0, r: t.r || 0 }; makeGhost(); moveTo(s.x, s.z, true); if (!t.start && !res.ok) findSpot(s); if (t.start || !place.inside && Math.hypot(at.x - focus.x, at.z - focus.z) > 4) { focus.x = at.x; focus.z = at.z; } } draw();
  }
  /* 처음에는 가까운 빈자리에서 시작해요 */
  function findSpot(s) { for (let r = 1; r < 30; r++) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = snap(tool.kind, s.x + Math.cos(a) * r), z = snap(tool.kind, s.z + Math.sin(a) * r); if (Math.abs(x) <= place.limit[0] && Math.abs(z) <= place.limit[1] && place.test(tool.kind, tool.data, x, z, at.r, tool.from).ok) { moveTo(x, z, true); return; } } }
  function drop(quiet) { clearGhost(); if (tool && tool.from && place.hold) place.hold(null); const was = tool; tool = null; res = null; if (!quiet) { if (was && was.from) { tool = { mode: 'move' }; tab = 'move'; } draw(); } }
  function turn() { if (!tool || !tool.kind || ['house', 'site', 'tree', 'path', 'field', 'flower'].includes(tool.kind)) return; at.r = (at.r + 1) % 4; audio.paper(); check(); }
  async function put() {
    if (!tool || !tool.kind || busy || !res) return; if (!res.ok) { audio.nibble(); return; }
    const t = tool, spot = { ...at };
    if (t.cost > save.coins) { audio.nibble(); tip(`솔방울이 ${t.cost - save.coins}개 모자라요`); return; } if (t.item && !countOf(t.item)) { drop(); return; }
    const tile = TILE.includes(t.kind); busy = !tile; const wait = place.put(t, spot.x, spot.z, spot.r); audio.knock();
    if (tile) { if (t.item && !countOf(t.item)) drop(); else { check(); draw(); } wait.then(() => { if (on && tool === t) check(); }); return; }
    const ok = await wait; busy = false; if (!on) return;
    if (!ok) { if (tool === t) check(); return; }
    if (t.from) { drop(); return; } if (t.kind === 'house' || t.kind === 'site') { drop(true); close(); return; }
    if (t.item && countOf(t.item)) { check(); draw(); } else drop();
  }
  function erase(t) { if (!t) return; if (!place.canErase(t)) { audio.nibble(); tip(place.whyNot(t)); return; } audio.paper(); place.erase(t); draw(); }
  function grab(t) { if (!t) return; if (!place.canMove(t)) { audio.nibble(); tip(place.whyNot(t)); return; } audio.pop(); pick(place.grab(t)); }

  /* ---------- 손가락과 마우스 ---------- */
  function ground(e) { return groundAt(e.clientX, e.clientY - (e.pointerType === 'touch' && tool && tool.kind ? 26 : 0)); }
  function down(e) {
    pointer = { id: e.pointerId, cx: e.clientX, cy: e.clientY, type: e.pointerType, down: true }; const g = ground(e); if (!g || !tool) return;
    if (tool.mode === 'move') { grab(place.at(g.x, g.z)); pointer.down = false; return; } if (tool.mode === 'erase') { painting = true; erase(place.at(g.x, g.z)); return; }
    const same = Math.abs(g.x - at.x) < 1.2 && Math.abs(g.z - at.z) < 1.2; moveTo(g.x, g.z);
    if (TILE.includes(tool.kind)) { if (e.pointerType === 'mouse' || same) { painting = true; paint(); } } else if (e.pointerType === 'mouse') put();
  }
  function paint() { const key = `${at.x}|${at.z}`; if (key === lastTile) return; lastTile = key; if (res && res.ok) put(); }
  function move(e) {
    if (!pointer || pointer.id !== e.pointerId) pointer = { id: e.pointerId, type: e.pointerType, down: false }; pointer.cx = e.clientX; pointer.cy = e.clientY; if (e.pointerType === 'touch' && !pointer.down) return; follow();
  }
  function follow() {
    const g = ground({ clientX: pointer.cx, clientY: pointer.cy, pointerType: pointer.type }); if (!g || !tool) return;
    if (tool.mode === 'erase') { if (painting) { const t = place.at(g.x, g.z); if (t && place.canErase(t) && TILE.includes(t.k)) erase(t); } return; }
    moveTo(g.x, g.z); if (painting) paint();
  }
  function up() { painting = false; lastTile = ''; if (pointer) { if (pointer.type === 'touch') pointer = null; else pointer.down = false; } }
  const KEY = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  function key(code, dir) {
    if (code === 'Escape') { if (tool && tool.kind) { audio.paper(); drop(); } else close(); return true; } if (code === 'KeyR') { turn(); return true; } if (['Space', 'Enter'].includes(code)) { put(); return true; }
    if (dir) { const s = STEP[tool && tool.kind] || .5, [dx, dz] = KEY[dir]; pointer = null; if (tool && tool.kind) moveTo(at.x + dx * s, at.z + dz * s); else { focus.x += dx; focus.z += dz; } return true; } return false;
  }

  /* 카메라: 놓을 것이 화면 가장자리로 가면 그쪽으로 따라가요 */
  function frame(dt, aspect) {
    if (!on) return; if (ghost) ghost.position.y = .02 + Math.abs(Math.sin(performance.now() / 420)) * .05;
    if (tool && tool.kind) { const mx = place.inside ? 2 : Math.max(1.6, 6.5 * Math.min(1.2, aspect)), mz = place.inside ? 9 : at.z > focus.z ? 1 : 4, dx = at.x - focus.x, dz = at.z - focus.z, k = Math.min(1, dt * 2.6); if (Math.abs(dx) > mx) focus.x += (dx - Math.sign(dx) * mx) * k; if (Math.abs(dz) > mz) focus.z += (dz - Math.sign(dz) * mz) * k; if (pointer && (pointer.type === 'mouse' || pointer.down) && (Math.abs(dx) > mx || Math.abs(dz) > mz)) follow(); }
  }

  function open(t, first) { tab = t || place.tabs[0]; drop(true); draw(); if (tab === 'move') pick({ mode: 'move' }); else if (first) { const g = LISTS[tab]().find(first); if (g) pick(g); } }
  function start(p, x, z, t, first) { place = p; on = true; focus = { x, z, far: true }; pointer = null; bar.hidden = false; document.body.classList.add('building'); onOpen(); open(t, first); }
  function close() { if (!on) return; drop(true); on = false; painting = false; bar.hidden = true; document.body.classList.remove('building'); if (cells.parent) cells.parent.remove(cells); onClose(); }
  return { get cover() { return bar.offsetHeight / innerHeight; }, get on() { return on; }, get focus() { return focus; }, get state() { return { tool, at, res, tab }; }, start, close, down, move, up, key, frame, redraw() { if (on) { if (tool && tool.kind) check(); draw(); } }, moveTo, put, turn };
}

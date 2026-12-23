/* 걷기: 부딪히면 옆으로 미끄러지고, 가까운 모서리는 저절로 비켜 가고, 눌러서 가는 길은 돌아가는 길을 찾아요.
   place() = { key, x0, z0, x1, z1, list: 부딪히는 것들, canWalk(x, z), home: [x, z] } */
export const BODY = .36;
const CELL = .4, EDGE = 1.15;

/* 부딪히는 것 하나에서 몸을 밀어내요. 상자 모서리는 둥글게 돌아가요. 닿았으면 true */
function push(p, c, R) {
  const dx = p.x - c.x, dz = p.z - c.z;
  if (c.r) { const d = Math.hypot(dx, dz), m = c.r + R; if (d >= m) return false; if (d < .001) { p.z += m; return true; } p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; return true; }
  const cs = Math.cos(c.a), sn = Math.sin(c.a), lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz)), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
  if (d >= R) return false;
  let nx = lx, nz = lz;
  if (d > .0001) { nx = qx + ex / d * R; nz = qz + ez / d * R; }
  else if (c.hx - Math.abs(lx) < c.hz - Math.abs(lz)) nx = Math.sign(lx || 1) * (c.hx + R); else nz = Math.sign(lz || 1) * (c.hz + R);
  p.x = c.x + nx * cs + nz * sn; p.z = c.z - nx * sn + nz * cs; return true;
}
/* 몸이 닿는지만 봐요 (길 찾기용) */
function touching(x, z, c, R) {
  const dx = x - c.x, dz = z - c.z; if (c.r) return Math.hypot(dx, dz) < c.r + R;
  const cs = Math.cos(c.a), sn = Math.sin(c.a); return Math.hypot(Math.max(0, Math.abs(dx * cs - dz * sn) - c.hx), Math.max(0, Math.abs(dx * sn + dz * cs) - c.hz)) < R;
}

export function createWalk(place) {
  const land = new Map();       /* 땅만 본 칸은 한 번만 계산해요 */
  let last = 1;                 /* 지난번에 비켜 간 쪽 (왔다 갔다 하지 않게) */

  /* ---------- 한 걸음 ---------- */
  function step(pos, vx, vz, dt, dirX, dirZ, power) {
    const w = place(), p = { x: pos.x + vx * dt, z: pos.z + vz * dt }; let hit = null;
    const solve = () => { for (let i = 0; i < 2; i++) w.list.forEach((c) => { if (!c.off && push(p, c, BODY)) hit = c; }); };
    solve();
    const want = Math.hypot(vx, vz) * dt;
    if (hit && power > .3 && want > .001 && !hit.wall) {
      const gone = ((p.x - pos.x) * dirX + (p.z - pos.z) * dirZ) / want;
      if (gone < .45) {
        /* 정면으로 막혔을 때: 가까운 모서리 쪽으로 슬쩍 비켜 가요 */
        const px = -dirZ, pz = dirX, side = (pos.x - hit.x) * px + (pos.z - hit.z) * pz, cs = Math.cos(hit.a || 0), sn = Math.sin(hit.a || 0);
        const reach = hit.r || Math.abs(px * cs - pz * sn) * hit.hx + Math.abs(px * sn + pz * cs) * hit.hz;
        if (reach + BODY - Math.abs(side) < EDGE) { const q = (side < 0 ? -1 : 1) * want * .8; p.x += px * q; p.z += pz * q; solve(); }
      }
    }
    if (w.canWalk(p.x, p.z)) return { x: p.x, z: p.z };
    /* 물가나 방 벽: 조금씩 방향을 틀어 보면서 가장자리를 따라가요 */
    const mx = p.x - pos.x, mz = p.z - pos.z;
    for (const a of [.35, .7, 1.05, 1.35]) for (const q of last < 0 ? [-1, 1] : [1, -1]) {
      const cs = Math.cos(a), sn = Math.sin(a) * q, t = { x: pos.x + (mx * cs - mz * sn) * cs, z: pos.z + (mx * sn + mz * cs) * cs };
      w.list.forEach((c) => { if (!c.off) push(t, c, BODY); }); if (w.canWalk(t.x, t.z)) { last = q; return { x: t.x, z: t.z, slid: true }; }
    }
    return { x: pos.x, z: pos.z, slid: true };
  }

  /* ---------- 길 찾기용 모눈 ---------- */
  function grid() {
    const w = place(), nx = Math.ceil((w.x1 - w.x0) / CELL), nz = Math.ceil((w.z1 - w.z0) / CELL); let base = land.get(w.key);
    if (!base || base.length !== nx * nz) { base = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) base[j * nx + i] = w.canWalk(w.x0 + (i + .5) * CELL, w.z0 + (j + .5) * CELL) ? 0 : 1; land.set(w.key, base); }
    const bad = base.slice();
    w.list.forEach((c) => {
      if (c.off) return; const far = (c.r || Math.hypot(c.hx, c.hz)) + BODY, i0 = Math.max(0, Math.floor((c.x - far - w.x0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((c.x + far - w.x0) / CELL)), j0 = Math.max(0, Math.floor((c.z - far - w.z0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((c.z + far - w.z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (touching(w.x0 + (i + .5) * CELL, w.z0 + (j + .5) * CELL, c, BODY - .03)) bad[j * nx + i] = 1;
    });
    const at = (x, z) => { const i = Math.floor((x - w.x0) / CELL), j = Math.floor((z - w.z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
    return { bad, nx, nz, at, x: (n) => w.x0 + (n % nx + .5) * CELL, z: (n) => w.z0 + (Math.floor(n / nx) + .5) * CELL, home: w.home };
  }
  const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.415], [1, -1, 1.415], [-1, 1, 1.415], [-1, -1, 1.415]];
  function around(g, n, fn) { const i = n % g.nx, j = Math.floor(n / g.nx); STEPS.forEach(([a, b, c]) => { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= g.nx || z >= g.nz) return; const m = z * g.nx + x; if (g.bad[m] || a && b && (g.bad[j * g.nx + x] || g.bad[z * g.nx + i])) return; fn(m, c); }); }
  /* 가장 가까운 빈칸 */
  function nearest(g, x, z, ok) { let best = -1, d = 1e9; for (let n = 0; n < g.bad.length; n++) { if (g.bad[n] || ok && !ok(n)) continue; const q = (g.x(n) - x) ** 2 + (g.z(n) - z) ** 2; if (q < d) { d = q; best = n; } } return best; }
  /* 몸을 부딪히지 않고 곧장 갈 수 있는지 */
  function clear(ax, az, bx, bz, w = place()) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2), list = w.list.filter((c) => !c.off && Math.hypot(c.x - (ax + bx) / 2, c.z - (az + bz) / 2) < d / 2 + (c.r || Math.hypot(c.hx, c.hz)) + BODY);
    for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!w.canWalk(x, z) || list.some((c) => touching(x, z, c, BODY - .05))) return false; }
    return true;
  }
  /* 돌아가는 길. 갈 수 없는 곳이면 가장 가까이 갈 수 있는 데까지 */
  function route(ax, az, bx, bz) {
    const g = grid(); let s = g.at(ax, az); if (s < 0 || g.bad[s]) s = nearest(g, ax, az); if (s < 0) return [];
    const cost = new Float32Array(g.bad.length).fill(1e9), from = new Int32Array(g.bad.length).fill(-1), heap = [], h = (n) => Math.hypot(g.x(n) - bx, g.z(n) - bz) / CELL;
    const add = (n, f) => { let i = heap.push([f, n]) - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const take = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; const l = i * 2 + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    cost[s] = 0; add(s, h(s)); let best = s, bh = h(s);
    while (heap.length) { const [f, n] = take(), hn = h(n); if (f > cost[n] + hn + .001) continue; if (hn < bh) { bh = hn; best = n; } if (hn < .75) break; around(g, n, (m, c) => { const q = cost[n] + c; if (q < cost[m] - .0001) { cost[m] = q; from[m] = n; add(m, q + h(m)); } }); }
    const cells = []; for (let n = best; n >= 0; n = from[n]) cells.push({ x: g.x(n), z: g.z(n) }); cells.reverse(); if (bh < .75) cells.push({ x: bx, z: bz });
    /* 곧장 갈 수 있는 칸은 건너뛰어서 자연스럽게 */
    const w = place(), out = []; let at = { x: ax, z: az }, i = 0;
    while (i < cells.length) { let j = i, top = Math.min(cells.length - 1, i + 60); while (top > j && !clear(at.x, at.z, cells[top].x, cells[top].z, w)) top = top - j > 8 ? top - 4 : top - 1; j = Math.max(j, top); out.push(cells[j]); at = cells[j]; i = j + 1; }
    return out;
  }
  /* 지나온 꺾임점은 빼요. 다음 점까지 곧장 갈 수 있을 때만 모서리를 질러가요 */
  function pass(p, path) { while (path.length > 1) { const d = Math.hypot(path[0].x - p.x, path[0].z - p.z); if (d < .06 || d < .4 && clear(p.x, p.z, path[1].x, path[1].z)) path.shift(); else break; } }
  /* 사방이 막힌 곳에 갇혔으면 밖의 가장 가까운 자리를, 아니면 null */
  function escape(x, z) {
    const g = grid(), seen = new Uint8Array(g.bad.length), start = nearest(g, ...g.home), todo = [start]; if (start < 0) return null; seen[start] = 1;
    while (todo.length) around(g, todo.pop(), (m) => { if (!seen[m]) { seen[m] = 1; todo.push(m); } });
    const n = g.at(x, z); if (n >= 0 && (seen[n] || STEPS.some(([a, b]) => seen[n + a + b * g.nx]))) return null;
    const to = nearest(g, x, z, (m) => seen[m]); return to < 0 ? null : { x: g.x(to), z: g.z(to) };
  }
  return { step, clear, route, pass, escape };
}

/* 함께 쓰는 마을: 섬에 놓은 것·기증품·게시판·다리(서버에 저장)와 접속한 친구들의 움직임(실시간 채널) */
import { SUPABASE, CAST } from '../../js/config.js';
import { HOME, ITEMS, NOTE_COLORS, TEXT, BRIDGE_COST, TOWN, TREES, CROPS, FLOWERS, PATHS, FENCES, sizeOf } from './data.js';
import { save, local } from './save.js';

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
/* 내 열쇠로 만든 이름표: 집과 글이 내 것인지 알아봐요 (서버의 island_owner와 같은 계산) */
export const me = { id: '', tab: hex(5) };
export async function whoAmI() {
  try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(save.key)); me.id = [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16); }
  catch { me.id = save.key.slice(-16); }
}
export const myName = () => save.name || CAST[save.who].name;

/* ---------- 받은 내용은 늘 한 번 걸러요 ---------- */
const int = (v, lo, hi, d = lo) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
export const line = (v, max) => (typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()].slice(0, max).join('') : '');
const who = (v) => (typeof v === 'string' && Object.hasOwn(CAST, v) ? v : 'seola');
const pick = (v, list) => (typeof v === 'string' && Object.hasOwn(list, v) ? v : null), num = (v, m) => (Number.isFinite(v) && Math.abs(v) <= m ? v : null);
const decor = (i) => { const id = pick(i, ITEMS); return id && ITEMS[id].kind === 'decor' ? id : null; };
export function tidyHome(h) {
  const o = h && typeof h === 'object' ? h : {}, c = (k) => int(o[k], 0, HOME[k].length - 1);
  /* items: 집 안 가구 [이름, x, z, 방향] */
  return { lv: int(o.lv, 0, HOME.levels.length - 1), roof: c('roof'), wall: c('wall'), door: c('door'), paper: c('paper'), floor: c('floor'),
    items: (Array.isArray(o.items) ? o.items : []).filter((q) => Array.isArray(q) && decor(q[0]) && num(q[1], 8) !== null && num(q[2], 8) !== null).slice(0, HOME.items).map((q) => [q[0], q[1], q[2], int(q[3], 0, 3)]) };
}
const TIDY = {
  house: tidyHome,
  site: (d) => (pick(d.f, TOWN) ? { f: d.f, paid: int(d.paid, 0, TOWN[d.f].cost) } : null),
  tree: (d) => (TREES.includes(d.k) ? { k: d.k, at: num(d.at, 1e11) || 0 } : null),
  decor: (d) => (decor(d.i) ? { i: d.i } : null), flower: (d) => (FLOWERS.includes(d.i) ? { i: d.i } : null),
  path: (d) => ({ s: int(d.s, 0, PATHS.length - 1) }), fence: (d) => ({ s: int(d.s, 0, FENCES.length - 1) }),
  field: (d) => (pick(d.c, CROPS) ? { c: d.c, at: num(d.at, 1e11) || 0, w: num(d.w, 1e11), b: line(d.b, TEXT.name) } : {})
};
function tidyThing(t) {
  const k = pick(t.k, TIDY), d = k && TIDY[k](t.data && typeof t.data === 'object' ? t.data : {}), x = num(t.x, 45), z = num(t.z, 32);
  return d && x !== null && z !== null ? { id: t.id, k, ref: typeof t.ref === 'string' ? t.ref : null, o: line(t.o, 16), n: line(t.n, TEXT.name) || '친구', v: who(t.v), x, z, r: int(t.r, 0, 3), data: d } : null;
}
function takeWorld(w) {
  const o = w && typeof w === 'object' ? w : {}, list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  world.bridge = int(o.bridge, 0, BRIDGE_COST); world.rev = num(o.rev, 1e15) || 0; if (num(o.now, 1e11)) world.skew = o.now - Date.now() / 1000;
  if (o.full) world.things = new Map([...world.things].filter(([, t]) => t.temp));
  list(o.things).forEach((t) => { const q = t.gone ? null : tidyThing(t); if (q) world.things.set(q.id, q); else world.things.delete(t.id); });
  world.museum = {}; list(o.museum).forEach((m) => { if (pick(m.i, ITEMS)) world.museum[m.i] = { n: line(m.n, TEXT.name) || '친구', v: who(m.v) }; });
  world.posts = list(o.posts).map((p) => ({ id: p.id, owner: line(p.owner, 16), who: who(p.who), name: line(p.name, TEXT.name) || '친구', body: line(p.body, TEXT.post), color: int(p.color, 0, NOTE_COLORS.length - 1), at: Date.parse(p.at) || 0 }));
}

/* ---------- 서버 ---------- */
export async function rpc(name, body = {}) {
  const res = await fetch(`${SUPABASE.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SUPABASE.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) { const e = new Error(`${name} failed: HTTP ${res.status}`); e.status = res.status; throw e; }
  const text = await res.text(); return text ? JSON.parse(text) : null;
}
/* 서버 준비 전(또는 내 컴퓨터 미리보기)에는 같은 일을 이 브라우저 안에서만 해요 */
const BOX = 'seola-island-world';
const overlap = (a, b) => (a.l === b.l || a.l === 2 || b.l === 2) && Math.abs(a.x - b.x) < (a.w + b.w) / 2 - .05 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - .05;
const device = {
  read() { const zero = { bridge: 0, next: 1, things: [], museum: [], posts: [] }; try { const w = JSON.parse(localStorage.getItem(BOX)); return w && Array.isArray(w.things) ? { ...zero, ...w } : zero; } catch { return zero; } },
  write(w) { localStorage.setItem(BOX, JSON.stringify(w)); },
  island_world() { return { ...this.read(), full: true, now: Date.now() / 1000 }; },
  /* 서버의 island_edit와 같은 규칙이에요 */
  island_edit(b) {
    const w = this.read(), at = Math.floor(Date.now() / 1000), clash = (t, id) => w.things.some((q) => q.id !== id && overlap(q, t));
    const out = b.p_ops.map((op) => {
      const t = w.things.find((q) => q.id === op.id), own = t && t.o === me.id;
      if (op.op === 'add') {
        if (clash(op, 0) || w.things.some((q) => (op.kind === 'house' && q.k === 'house' && q.o === me.id) || (op.kind === 'site' && q.k === 'site' && q.data.f === op.data.f) || (op.ref && q.ref === op.ref))) return 'taken';
        const data = op.kind === 'site' ? { f: op.data.f, paid: 0 } : op.kind === 'tree' && !op.ref ? { k: op.data.k, at } : op.kind === 'field' ? {} : op.data;
        w.things.push({ id: w.next++, k: op.kind, ref: op.ref, o: me.id, n: b.p_name, v: b.p_who, x: op.x, z: op.z, r: op.r, w: op.w, d: op.d, l: op.l, data }); return 'ok';
      }
      if (!t) return 'no';
      if (op.op === 'move' && (own || t.ref)) { const n = { ...t, x: op.x, z: op.z, r: op.r, w: op.w, d: op.d }; if (clash(n, t.id)) return 'taken'; Object.assign(t, n); return 'ok'; }
      if (op.op === 'set' && own && t.k === 'house') { t.data = op.data; t.n = b.p_name; t.v = b.p_who; return 'ok'; }
      if (op.op === 'del' && own && !t.ref && t.k !== 'house' && !(t.k === 'site' && t.data.paid)) { w.things = w.things.filter((q) => q !== t); return 'ok'; }
      if (op.op === 'sow' && own && t.k === 'field' && !t.data.c) { t.data = { c: op.c, at }; return 'ok'; }
      if (op.op === 'water' && t.k === 'field' && t.data.c && !t.data.w) { t.data.w = at; t.data.b = own ? '' : b.p_name; return 'ok'; }
      if (op.op === 'reap' && own && t.k === 'field' && t.data.c) { t.data = {}; return 'ok'; }
      return 'no';
    });
    this.write(w); return out;
  },
  island_donate(b) { const w = this.read(); if (w.museum.some((m) => m.i === b.p_item)) return 'taken'; w.museum.push({ i: b.p_item, n: b.p_name, v: b.p_who }); this.write(w); return 'ok'; },
  island_post(b) { const w = this.read(); w.posts = [{ id: Date.now(), owner: me.id, who: b.p_who, name: b.p_name, body: b.p_body, color: b.p_color, at: new Date().toISOString() }, ...w.posts].slice(0, 60); this.write(w); return 'ok'; },
  island_unpost(b) { const w = this.read(); w.posts = w.posts.filter((p) => p.id !== b.p_id || p.owner !== me.id); this.write(w); return 'ok'; },
  island_give(b) { const w = this.read(); let n; if (!b.p_id) n = w.bridge = Math.min(BRIDGE_COST, w.bridge + b.p_n); else { const t = w.things.find((q) => q.id === b.p_id && q.k === 'site'); if (!t) return null; n = t.data.paid = Math.min(TOWN[t.data.f].cost, t.data.paid + b.p_n); } this.write(w); return n; }
};
/* mode: 'shared' 모두 함께 · 'device' 이 기기에서만 · 'offline' 연결이 끊김 */
export const world = { mode: local ? 'device' : 'offline', bridge: 0, rev: 0, skew: 0, things: new Map(), museum: {}, posts: [] };
/* 밭과 나무가 자란 시간은 서버 시계로 재요 */
export const serverNow = () => Date.now() / 1000 + world.skew;
let onWorld = () => {}, loading = null, again = false;
export const watchWorld = (fn) => { onWorld = fn; };
const ask = async (name, body) => (world.mode === 'device' ? device[name](body || {}) : rpc(name, body));
export function loadWorld() {
  if (loading) { again = true; return loading; }
  loading = (async () => {
    await null;
    try {
      let w;
      if (local) w = device.island_world();
      else { try { w = await rpc('island_world', { p_rev: world.mode === 'shared' ? world.rev : 0 }); world.mode = 'shared'; } catch (e) { if (e.status !== 404) throw e; world.mode = 'device'; w = device.island_world(); } }
      takeWorld(w); onWorld();
    } catch (e) { console.warn('island world', e); if (world.mode !== 'shared') world.mode = 'offline'; }
    loading = null;
    if (again) { again = false; await loadWorld(); }
  })();
  return loading;
}
const all = () => [...world.things.values()];
export const houses = () => all().filter((t) => t.k === 'house');
export const houseOf = (o) => all().find((t) => t.k === 'house' && t.o === o);
export const myHouse = () => houseOf(me.id);
export const siteOf = (f) => all().find((t) => t.k === 'site' && t.data.f === f);
export const isOpen = (f) => { const s = siteOf(f); return !!s && s.data.paid >= TOWN[f].cost; };
export const bridgeBuilt = () => world.bridge >= BRIDGE_COST;
/* 바꾼 다음에는 다른 친구들 화면도 새로 고치게 알려요 */
async function change(name, body) {
  if (world.mode === 'offline') await loadWorld();
  if (world.mode === 'offline') return 'offline';
  let r; try { r = await ask(name, body); } catch (e) { console.warn(e); return 'offline'; }
  await loadWorld(); live.send('world'); return r;
}
/* ---------- 섬 고치기: 내 화면에는 바로 보여주고, 모아서 한꺼번에 보내요. 안 되면 되돌려요 ---------- */
const queue = []; let sending = false, temps = 0;
export function edit(op) {
  if (world.mode === 'offline') { loadWorld(); return Promise.resolve('offline'); }
  const t = world.things.get(op.id), job = { op, key: op.id, before: t ? { ...t } : null };
  if (op.op !== 'add' && (!t || t.temp)) return Promise.resolve('wait');
  if (op.op === 'add') { job.key = `t${++temps}`; world.things.set(job.key, { id: job.key, temp: true, k: op.kind, ref: op.ref || null, o: me.id, n: myName(), v: save.who, x: op.x, z: op.z, r: op.r, data: { ...op.data, ...(op.kind === 'tree' && !op.ref ? { at: serverNow() } : {}) } }); }
  if (op.op === 'move') Object.assign(t, { x: op.x, z: op.z, r: op.r });
  if (op.op === 'del') world.things.delete(op.id);
  if (op.op === 'set') t.data = tidyHome(op.data);
  if (op.op === 'sow') t.data = { c: op.c, at: serverNow(), w: null, b: '' }; if (op.op === 'water') t.data = { ...t.data, w: serverNow(), b: t.o === me.id ? '' : myName() }; if (op.op === 'reap') t.data = {};
  onWorld(); queue.push(job); const done = new Promise((r) => { job.done = r; });
  if (!sending) { sending = true; setTimeout(send, 120); }
  return done;
}
async function send() {
  const jobs = queue.splice(0, 40); let r = null;
  try { r = await ask('island_edit', { p_key: save.key, p_who: save.who, p_name: myName(), p_ops: jobs.map((j) => j.op) }); } catch (e) { console.warn(e); }
  jobs.forEach((j, i) => { j.res = Array.isArray(r) ? r[i] : 'offline'; if (j.res !== 'ok' && j.before) world.things.set(j.key, j.before); });
  await loadWorld(); let left = false; jobs.forEach((j) => { if (j.op.op === 'add') { world.things.delete(j.key); left = true; } }); if (left || jobs.some((j) => j.res !== 'ok')) onWorld();
  live.send('world'); jobs.forEach((j) => j.done(j.res));
  if (queue.length) send(); else sending = false;
}
const spotOf = (kind, data, x, z, r) => { const [w, d, l] = sizeOf(kind, data); return { x, z, r, w: r % 2 ? d : w, d: r % 2 ? w : d, l }; };
export const addThing = (kind, data, x, z, r = 0, ref) => edit({ op: 'add', kind, data, ...(ref ? { ref } : {}), ...spotOf(kind, data, x, z, r) });
export const moveThing = (t, x, z, r = 0) => edit({ op: 'move', id: t.id, ...spotOf(t.k, t.data, x, z, r) });
export const setHome = (data) => { const h = myHouse(); return h ? edit({ op: 'set', id: h.id, data }) : Promise.resolve('no'); };
export const donate = (id) => change('island_donate', { p_key: save.key, p_who: save.who, p_name: myName(), p_item: id });
export const giveSite = (t, n) => change('island_give', { p_id: t.id, p_n: n });
export const writePost = (body, color) => change('island_post', { p_key: save.key, p_who: save.who, p_name: myName(), p_body: body, p_color: color });
export const removePost = (id) => change('island_unpost', { p_key: save.key, p_id: id });
export const giveBridge = (n) => change('island_give', { p_id: 0, p_n: n });

/* ---------- 실시간 채널: 접속한 사람끼리만 주고받고, 어디에도 남지 않아요 ---------- */
export const live = { on: false, send() {}, listen() {} };
export function connect() {
  let hear = () => {};
  live.listen = (fn) => { hear = fn; };
  const got = (m) => { if (m && typeof m === 'object' && typeof m.id === 'string' && m.id.length <= 12 && m.id !== me.tab && (!m.to || m.to === me.tab)) hear(m); };
  if (local) {
    const c = new BroadcastChannel('seola-island'); c.onmessage = (e) => got(e.data); live.on = true;
    live.send = (t, data) => c.postMessage({ ...data, t, id: me.tab }); return;
  }
  const topic = `realtime:seola-island${['localhost', '127.0.0.1'].includes(location.hostname) ? '-test' : ''}`;
  let ws = null, ref = 1, retry = 0, beat = 0, asleep = false, heard = 0;
  const push = (event, payload, t = topic) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref), join_ref: '1' })); };
  function open() {
    clearTimeout(retry); if (asleep || (ws && ws.readyState < 2)) return;
    const s = ws = new WebSocket(`${SUPABASE.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE.anonKey)}&vsn=1.0.0`);
    s.onopen = () => { heard = Date.now(); s.send(JSON.stringify({ topic, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } }, ref: '1', join_ref: '1' })); };
    s.onmessage = (e) => {
      heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic === topic && m.event === 'phx_reply' && m.ref === '1') { live.on = m.payload.status === 'ok'; if (live.on) { wait = 1500; hear({ t: 'joined' }); } else s.close(); }
      else if (m.topic === topic && m.event === 'broadcast' && m.payload.event === 'm') got(m.payload.payload);
      else if (m.topic === topic && (m.event === 'phx_error' || m.event === 'phx_close')) s.close();
    };
    s.onclose = () => { if (ws !== s) return; ws = null; if (live.on) { live.on = false; hear({ t: 'lost' }); } if (!asleep) { retry = setTimeout(open, wait); wait = Math.min(30000, wait * 1.8); } };
    s.onerror = () => {};
  }
  let wait = 1500;
  clearInterval(beat); beat = setInterval(() => { if (!ws) return; if (Date.now() - heard > 65000) { ws.close(); return; } push('heartbeat', {}, 'phoenix'); }, 25000);
  live.send = (t, data) => { if (live.on) push('broadcast', { type: 'broadcast', event: 'm', payload: { ...data, t, id: me.tab } }); };
  /* 화면을 끄면 조용히 나갔다가, 돌아오면 다시 들어와요 */
  document.addEventListener('visibilitychange', () => { asleep = document.hidden; if (asleep) { clearTimeout(retry); setTimeout(() => { if (asleep && ws) ws.close(); }, 300); } else { wait = 1500; open(); } });
  addEventListener('online', open);
  open();
}

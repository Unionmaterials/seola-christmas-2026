/* 저장: 이 기기에 바로 저장하고, 이어하기 코드를 만들면 다른 기기에서도 불러올 수 있어요 */
import { BAG, ITEMS, inStash } from './data.js';

const params = new URLSearchParams(location.search), here = ['localhost', '127.0.0.1'].includes(location.hostname);
/* 내 컴퓨터에서는 실제 마을을 건드리지 않아요 (?live를 붙이면 진짜 서버). ?as=2 는 두 번째 사람으로 시험하기 */
export const local = here && !params.has('live');
const SUFFIX = here && /^\d$/.test(params.get('as') || '') ? `-as${params.get('as')}` : '';
const KEY = `seola-island-v1${SUFFIX}`, CODE_KEY = `seola-island-code${SUFFIX}`;
const newKey = () => [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join('');

/* key: 내 집·내 글을 알아보는 열쇠 · stash: 꾸미개·가구·씨앗·묘목 보관함 · wear: 지금 쓴 것 · kit: 입주 신고를 하고 삽과 물뿌리개를 받았는지 · star: 선물을 받은 섬 별점 · errand: 오늘 들어준 부탁 */
const fresh = () => ({ v: 1, key: newKey(), name: '', stash: {}, wear: { head: null, hand: null }, visit: {}, boost: 0, who: null, coins: 0, bag: [], cap: BAG.start, rod: 0, shoes: 0, seen: {}, next: {}, wild: {}, met: {}, goals: {}, count: {}, kit: 0, star: 1, errand: {}, pos: null, at: 0 });
/* 저장한 내용이 깨졌거나 옛 버전이어도 안전하게 읽어요 */
function clean(raw) {
  const s = fresh();
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return s;
  const num = (v, d, max = 1e7) => (Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), max) : d);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  s.who = ['seola', 'puppy', 'bird'].includes(raw.who) ? raw.who : null;
  s.coins = num(raw.coins, 0); s.cap = [BAG.start, 24, 36].includes(raw.cap) ? raw.cap : BAG.start;
  s.rod = num(raw.rod, 0, 2); s.shoes = num(raw.shoes, 0, 1);
  if (typeof raw.key === 'string' && /^[0-9a-f]{40}$/.test(raw.key)) s.key = raw.key;
  if (typeof raw.name === 'string') s.name = [...raw.name].slice(0, 8).join('');
  const own = (id) => typeof id === 'string' && Object.hasOwn(ITEMS, id) && inStash(id);
  Object.entries(obj(raw.stash)).forEach(([id, n]) => { if (own(id) && num(n, 0)) s.stash[id] = num(n, 0, 999); });
  ['head', 'hand'].forEach((k) => { const id = obj(raw.wear)[k]; if (own(id) && ITEMS[id].slot === k) s.wear[k] = id; });
  Object.entries(obj(raw.visit)).slice(-30).forEach(([k, v]) => { if (typeof v === 'string') s.visit[k] = v.slice(0, 10); });
  s.boost = num(raw.boost, 0, 1e14); s.kit = num(raw.kit, 0, 1); s.star = Math.max(1, num(raw.star, 1, 5)); if (typeof obj(raw.errand).day === 'string') s.errand = { day: raw.errand.day.slice(0, 8), done: (Array.isArray(raw.errand.done) ? raw.errand.done : []).filter((id) => typeof id === 'string').slice(0, 3) };
  s.bag = (Array.isArray(raw.bag) ? raw.bag : []).filter((b) => b && Object.hasOwn(ITEMS, b.id) && !inStash(b.id) && num(b.n, 0) > 0).slice(0, s.cap).map((b) => ({ id: b.id, n: num(b.n, 1, BAG.stack) }));
  Object.entries(obj(raw.seen)).forEach(([id, v]) => { if (Object.hasOwn(ITEMS, id)) s.seen[id] = { n: num(obj(v).n, 1), max: num(obj(v).max, 0, 999) }; });
  ['next', 'wild', 'met', 'goals', 'count'].forEach((k) => { s[k] = { ...obj(raw[k]) }; });
  if (Array.isArray(raw.pos) && raw.pos.length === 2 && raw.pos.every(Number.isFinite)) s.pos = raw.pos;
  s.at = num(raw.at, 0, 1e14);
  return s;
}
function read() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } }

export const save = read();
let timer = 0, blocked = false;
export function flush() {
  clearTimeout(timer); timer = 0;
  if (blocked) return true;
  save.at = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(save)); return true; } catch { return false; }
}
export function touch() { if (!timer) timer = setTimeout(flush, 400); }
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* ---------- 가방 ---------- */
export const roomFor = (id) => inStash(id) || save.bag.some((b) => b.id === id && b.n < BAG.stack) || save.bag.length < save.cap;
export function addItem(id) {
  if (inStash(id)) { save.stash[id] = (save.stash[id] || 0) + 1; touch(); return true; }
  const slot = save.bag.find((b) => b.id === id && b.n < BAG.stack);
  if (slot) slot.n++;
  else if (save.bag.length < save.cap) save.bag.push({ id, n: 1 });
  else return false;
  touch(); return true;
}
export function takeItems(index, n) {
  const slot = save.bag[index]; if (!slot) return 0;
  const k = Math.min(n, slot.n); slot.n -= k;
  if (!slot.n) save.bag.splice(index, 1);
  touch(); return k;
}

export const countOf = (id) => (inStash(id) ? save.stash[id] || 0 : save.bag.reduce((t, b) => t + (b.id === id ? b.n : 0), 0));
/* 종류로 빼기: 모자라면 하나도 빼지 않아요 */
export function spend(id, n = 1) {
  if (countOf(id) < n) return false;
  if (inStash(id)) { save.stash[id] -= n; if (!save.stash[id]) delete save.stash[id]; touch(); return true; }
  for (let i = save.bag.length - 1; i >= 0 && n > 0; i--) if (save.bag[i].id === id) n -= takeItems(i, n);
  return true;
}

/* ---------- 이어하기 코드 ---------- */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';     /* 헷갈리는 I, O, 0, 1은 빼요 */
export const readCode = () => { try { return localStorage.getItem(CODE_KEY) || ''; } catch { return ''; } };
const keepCode = (c) => { try { localStorage.setItem(CODE_KEY, c); } catch { /* 저장이 막힌 브라우저 */ } };
export const tidyCode = (t) => t.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const showCode = (c) => c.replace(/(.{4})(?=.)/g, '$1-');
async function rpc(name, body) {
  if (local) {      /* 내 컴퓨터에서 미리 볼 때는 실제 서버를 건드리지 않아요 */
    const box = JSON.parse(localStorage.getItem('seola-island-mock') || '{}');
    if (name === 'load_island') return box[body.p_code] || null;
    box[body.p_code] = body.p_data; localStorage.setItem('seola-island-mock', JSON.stringify(box)); return null;
  }
  return (await import('./net.js')).rpc(name, body);
}
export async function cloudSave() {
  let code = readCode();
  if (!code) { const r = crypto.getRandomValues(new Uint8Array(12)); code = [...r].map((n) => LETTERS[n % 32]).join(''); }
  flush();
  await rpc('save_island', { p_code: code, p_data: save });
  keepCode(code);
  return code;
}
export async function cloudLoad(text) {
  const code = tidyCode(text);
  if (code.length !== 12) return false;
  const data = await rpc('load_island', { p_code: code });
  if (!data || data.v !== 1) return false;
  localStorage.setItem(KEY, JSON.stringify(clean(data))); keepCode(code); blocked = true;    /* 다시 열릴 때까지 덮어쓰지 않아요 */
  return true;
}

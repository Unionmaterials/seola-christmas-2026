/* 꾸미기에서 놓는 곳마다 다른 일: 섬 위(townPlace)와 우리 집 안(homePlace). 값 치르기와 되돌려 받기도 여기서 해요 */
import { ITEMS, TOWN, HOME } from './data.js';
import { save, addItem, spend } from './save.js';
import { me, world, myHouse, siteOf, isOpen, addThing, moveThing, edit, setHome } from './net.js';
import { stars } from './town.js';

const FAIL = { taken: '방금 다른 친구가 먼저 자리를 잡았어요!', limit: '한 사람이 놓을 수 있는 만큼 다 놓았어요', wait: '아직 놓는 중이에요. 잠깐만요!', offline: '지금은 연결이 안 돼요. 잠시 뒤에 다시 해 주세요', no: '지금은 할 수 없어요' };
export const failText = (r) => FAIL[r] || FAIL.offline;
export const newHome = () => ({ lv: 0, roof: Math.floor(Math.random() * HOME.roof.length), wall: 0, door: 0, paper: 0, floor: 0, items: [] });
/* 시설은 섬 별이 늘수록 하나씩 더 열 수 있어요 */
export const canFound = (f) => stars().stars >= (TOWN[f].stars || 1);

export function createPlaces({ scene, town, tip, coins, audio, goalStep, onHouse, onSite, onWork, getRoom }) {
  const pay = (t, sign) => { if (t.cost) coins(sign * t.cost); if (t.item) { if (sign < 0) spend(t.item); else addItem(t.item); } };
  const townPlace = {
    inside: false, scene, limit: [38, 25], tabs: ['move', 'tree', 'farm', 'path', 'fence', 'decor', 'home'], test: town.test, hold: (h) => town.hold(h),
    at(x, z) { const a = town.at(x, z); return a ? a.tree || a.t : null; },
    canMove: (h) => (h.spot ? h.own && !(h.thing && h.thing.temp) : h.o === me.id && !h.temp && ['house', 'site', 'decor', 'fence'].includes(h.k)),
    canErase: (h) => (h.spot ? !h.base && h.own && !h.thing.temp : h.o === me.id && !h.temp && h.k !== 'house' && !(h.k === 'site' && h.data.paid)),
    whyNot(h) { const o = h.spot ? h.thing && h.thing.o : h.o, n = h.spot ? h.thing && h.thing.n : h.n; if (o && o !== me.id && !(h.spot && h.base)) return `${n}님이 놓은 거라 주인만 바꿀 수 있어요`; if ((h.spot ? h.thing : h).temp) return FAIL.wait; if (h.spot) return '처음부터 있던 나무는 치울 수 없고 옮길 수만 있어요'; if (h.k === 'house') return '집은 치울 수 없고 옮길 수만 있어요'; if (h.k === 'site') return '솔방울이 모인 시설은 치울 수 없어요'; return '이건 치우고 다시 놓아 주세요'; },
    grab: (h) => (h.spot ? { kind: 'tree', data: { k: h.kind, small: h.stage === 0 }, from: h, start: { x: h.x, z: h.z } } : { kind: h.k, data: h.data, from: h, start: { x: h.x, z: h.z }, r: h.r }),
    houseTools() {
      const mine = myHouse(), out = []; if (save.kit) out.push({ kind: 'house', data: mine ? mine.data : { ...newHome(), roof: 3 }, from: mine || null, icon: 'tent', name: mine ? '우리 집 옮기기' : '텐트 치기', start: mine ? { x: mine.x, z: mine.z } : null });
      Object.keys(TOWN).forEach((f) => { const s = siteOf(f); if (save.kit && !s && canFound(f)) out.push({ kind: 'site', data: { f, paid: 0 }, icon: f, name: `${TOWN[f].name} 자리` }); else if (s && s.o === me.id) out.push({ kind: 'site', data: s.data, from: s, icon: f, name: `${TOWN[f].name} 옮기기`, start: { x: s.x, z: s.z } }); }); return out;
    },
    async put(t, x, z, r) {
      const h = t.from;
      if (h) {
        const thing = h.spot ? h.thing && world.things.get(h.thing.id) : world.things.get(h.id), res = await (h.spot && !thing ? addThing('tree', { k: h.kind }, x, z, 0, h.id) : moveThing(thing, x, z, r));
        if (res !== 'ok') { tip(failText(res)); audio.nibble(); return false; } audio.pick(); if (h.spot) goalStep('move'); if (t.kind === 'house') onHouse(false); return true;
      }
      pay(t, -1); const data = t.kind === 'tree' ? { k: t.data.k } : t.data, res = await addThing(t.kind, data, x, z, r);
      if (res !== 'ok') { pay(t, 1); tip(failText(res)); audio.nibble(); return false; }
      if (t.kind === 'house') onHouse(true); else if (t.kind === 'site') onSite(t.data.f); else onWork(t.kind); return true;
    },
    erase(h) {
      const thing = h.spot ? h.thing : h, back = h.spot ? `t-${h.kind}` : h.k === 'decor' || h.k === 'flower' ? h.data.i : null; if (back && !addItem(back)) { tip('가방이 꽉 차서 치울 수 없어요'); return; }
      edit({ op: 'del', id: thing.id }).then((r) => { if (r !== 'ok') { if (back) spend(back); tip(failText(r)); } });
    }
  };
  /* 집 안: 가구 목록을 통째로 바꿔 저장해요 */
  const handle = (q) => ({ id: q.join(), k: 'decor', data: { i: q[0] }, x: q[1], z: q[2], r: q[3] });
  const items = () => (myHouse() ? myHouse().data.items : []), store = (list) => setHome({ ...myHouse().data, items: list });
  const homePlace = {
    inside: true, get scene() { return getRoom().scene; }, get limit() { const r = getRoom(); return [r.w / 2, r.d / 2]; }, tabs: ['decor', 'move'], test: (...a) => getRoom().test(...a), hold(h) { const r = getRoom(); if (r) { r.held = h ? h.id : ''; r.refresh(); } },
    at(x, z) { const l = items().map(handle).filter((h) => { const i = ITEMS[h.data.i], w = (h.r % 2 ? i.d : i.w) || 1, d = (h.r % 2 ? i.w : i.d) || 1; return Math.abs(h.x - x) < w / 2 + .15 && Math.abs(h.z - z) < d / 2 + .25; }); return l.sort((a, b) => (ITEMS[a.data.i].flat || 0) - (ITEMS[b.data.i].flat || 0))[0] || null; },
    canMove: () => true, canErase: () => true, whyNot: () => FAIL.no, houseTools: () => [],
    grab: (h) => ({ kind: 'decor', data: h.data, from: h, start: { x: h.x, z: h.z }, r: h.r }),
    async put(t, x, z, r) { const next = [t.data.i, x, z, r]; pay(t, -1); const res = await store([...items().filter((q) => !t.from || q.join() !== t.from.id), next]); if (res !== 'ok') { pay(t, 1); tip(failText(res)); return false; } audio.pick(); return true; },
    erase(h) { addItem(h.data.i); store(items().filter((q) => q.join() !== h.id)).then((r) => { if (r !== 'ok') { spend(h.data.i); tip(failText(r)); } }); }
  };
  return { townPlace, homePlace };
}

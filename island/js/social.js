/* 접속한 친구들: 움직임, 이름표, 말풍선, 인사·하이파이브·가위바위보·선물 */
import * as THREE from 'three';
import { CAST, PAPER } from '../../js/config.js';
import { Sticker } from '../../js/actors.js';
import { ITEMS, EMOTES, TEXT } from './data.js';
import { iconMaterial } from './icons.js';
import { save, addItem, spend, roomFor, touch } from './save.js';
import { live, me, myName, line, loadWorld } from './net.js';
import { josa } from './panels.js';

const $ = (id) => document.getElementById(id);
/* 그림마다 머리 꼭대기와 손 자리가 달라요 (그림 크기에 대한 비율) */
const ANCHOR = { seola: { head: [.5, .15], hand: [.93, .62] }, puppy: { head: [.5, .18], hand: [.84, .66] }, bird: { head: [.4, .11], hand: [.78, .6] },
  /* 섬 친구들 (크리스마스에 산타 모자를 써요) */
  bunny: { head: [.5, .4] }, bear: { head: [.5, .37] }, cat: { head: [.5, .39] }, penguin: { head: [.5, .35] }, sheep: { head: [.5, .33] }, squirrel: { head: [.5, .39] }, turtle: { head: [.5, .36] }, turtle2: { head: [.5, .37] }, hedgehog: { head: [.5, .4] } };
const wearGeo = new THREE.PlaneGeometry(1, 1);
/* .068: 그림(.05)보다 앞, 건물 뒤 실루엣(.08)보다 뒤. 더 앞에 두면 실루엣이 모자 위에 비쳐요 */
/* 꾸미개는 원래 그림 위에 스티커처럼 덧붙여요 (그림은 고치지 않아요) */
export function dress(sticker, art, wear) {
  const key = `${wear.head}|${wear.hand}`; if (sticker.dressed === key) return; sticker.dressed = key;
  (sticker.wearing || []).forEach((m) => sticker.body.remove(m)); sticker.wearing = [];
  const h = sticker.info.height, w = h * art.ratio;
  ['head', 'hand'].forEach((slot) => {
    const id = wear[slot], it = id && ITEMS[id]; if (!it) return;
    const [ax, ay] = ANCHOR[sticker.id][slot], m = new THREE.Mesh(wearGeo, iconMaterial(id)), s = it.size * h / 1.9;
    m.scale.setScalar(s); m.position.set((ax - .5) * w + (it.dx || 0) * h / 1.9, h * (1 - ay) - h * .025 + (slot === 'head' ? (it.dy || 0) * h / 1.9 + s * .12 : s * .18), .068); m.renderOrder = 2; m.frustumCulled = false; m.castShadow = slot === 'hand';
    sticker.body.add(m); sticker.wearing.push(m);
  });
}

export function createSocial({ scene, art, cast, pos, vel, project, audio, bits, tip, talk, scene_, coins, note, panels, getPlayer, getRoom, isPlaying, isBusy, groundY, onCount }) {
  const peers = new Map(), layer = $('people'), MAX = 24;
  let clock = 0, sentAt = -9, lastSent = '', helloAt = -9, chatAt = -9, mine = null, deal = null, game = null;
  const div = (cls, text) => { const e = document.createElement('div'); e.className = cls; if (text) e.textContent = text; layer.append(e); return e; };
  /* 건물마다 방이 따로 있어서, 같은 곳에 있는 친구만 보여요 ('' 은 바깥) */
  const roomId = () => { const r = getRoom(); return r ? r.id : ''; }, near = (p) => p.room === roomId();
  const num = (v, d = 0, m = 60) => (Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : d);

  /* ---------- 내 소식 보내기: 움직일 때는 1초에 네 번, 서 있으면 가끔 ---------- */
  function tell(force) {
    if (!isPlaying() || document.hidden) return;
    const s = { o: me.id, w: save.who, n: myName(), r: roomId(), x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), vx: +vel.x.toFixed(1), vz: +vel.z.toFixed(1), h: save.wear.head, g: save.wear.hand }, key = JSON.stringify(s);
    const moved = key !== lastSent, gap = !peers.size ? 5 : moved ? .25 : 4;
    if (!force && clock - sentAt < gap) return;
    sentAt = clock; lastSent = key; live.send('s', s);
  }

  /* ---------- 말풍선 ---------- */
  function bubble(p, text, ms = 4200) {
    if (p.bubble) p.bubble.remove(); clearTimeout(p.bubbleTimer);
    p.bubble = div('say', text); p.bubbleTimer = setTimeout(() => { if (p.bubble) p.bubble.remove(); p.bubble = null; }, ms);
  }
  const self = { bubble: null };
  function emote(p, sticker, at, id) {
    const e = EMOTES.find((x) => x[0] === id); if (!e) return;
    bubble(p, id === 'dance' ? `♪ ${e[1]} ♪` : e[1], 2600);
    if (p !== self && !near(p)) return;
    if (id === 'like') bits.burst([at.x, 2.3, at.z], 16, [PAPER.pink, PAPER.red], { speed: 2, life: 1.2 });
    if (id === 'party') { bits.burst([at.x, 2.6, at.z], 44, [PAPER.red, PAPER.yellow, PAPER.blue, PAPER.green, PAPER.pink], { speed: 3.8, life: 1.7 }); audio.pick(); } else audio.pop();
    if (id === 'dance') [0, 620, 1240].forEach((t) => setTimeout(() => sticker.hop(.5, true), t)); else if (id === 'haha') [0, 580].forEach((t) => setTimeout(() => sticker.hop(.45), t)); else sticker.hop(.7);
  }

  /* ---------- 친구 나타나기 · 사라지기 ---------- */
  function arrive(m) {
    if (peers.size >= MAX) return null;
    const who = Object.hasOwn(CAST, m.w) ? m.w : 'seola', s = new Sticker(who, art[who]); cast.push(s);
    const p = { id: m.id, who, sticker: s, x: num(m.x), z: num(m.z), tx: num(m.x), tz: num(m.z), vx: 0, vz: 0, y: 0, room: line(m.r, 24), heard: clock, name: '', tag: div('tag'), bubble: null, said: -9, gave: -9 };
    p.spot = { x: p.x, z: p.z, h: s.info.height + .75, r: 2.1, peer: true, get label() { return `${josa(p.name, '과', '와')} 놀기`; }, run: () => meet(p) };
    p.sticker.root.visible = near(p); (getRoom() ? getRoom().scene : scene).add(s.root); peers.set(m.id, p); if (near(p)) bits.burst([p.x, 1.2, p.z], 18, ['#FFFDF6', PAPER.yellow, PAPER.sky], { speed: 2.6, life: 1.1 }); onCount(peers.size); return p;
  }
  function leave(id, quiet) {
    const p = peers.get(id); if (!p) return; peers.delete(id); p.sticker.root.removeFromParent(); p.sticker.root.traverse((o) => { if (o.geometry && o.geometry !== wearGeo) o.geometry.dispose(); }); p.sticker.face.dispose(); p.sticker.kraft.dispose();
    const i = cast.indexOf(p.sticker); if (i >= 0) cast.splice(i, 1); p.tag.remove(); if (p.bubble) p.bubble.remove(); onCount(peers.size);
    if (!quiet) tip(`${josa(p.name, '이', '가')} 섬을 떠났어요`, 2400);
    if (game && game.p === p) endGame(`${josa(p.name, '이', '가')} 섬을 떠나서 가위바위보가 끝났어요`);
  }

  /* ---------- 카드로 물어보기 (걷는 중에도 답할 수 있게 창을 막지 않아요) ---------- */
  let askTimer = 0, answer = null;
  function askCard(text) {
    if (answer) return Promise.resolve(null);
    $('askText').textContent = text; $('ask').hidden = false; audio.paper();
    return new Promise((r) => { answer = r; askTimer = setTimeout(() => reply(null), 12000); });
  }
  function reply(v) { if (!answer) return; clearTimeout(askTimer); $('ask').hidden = true; const r = answer; answer = null; r(v); }
  $('askYes').addEventListener('click', () => reply(true)); $('askNo').addEventListener('click', () => reply(false));

  /* ---------- 하이파이브 ---------- */
  function five(p) {
    const me_ = getPlayer(), x = (pos.x + p.x) / 2, z = (pos.z + p.z) / 2; me_.hop(.9); p.sticker.hop(.9);
    setTimeout(() => { audio.knock(); audio.pick(); bits.burst([x, 2.4, z + .3], 30, [PAPER.yellow, PAPER.pink, '#FFFDF6'], { speed: 3.4, life: 1.2 }); }, 230);
  }

  /* ---------- 가위바위보: 둘 다 고른 다음에 한꺼번에 보여요 ---------- */
  const HAND = { s: '가위', r: '바위', p: '보' }, BEATS = { s: 'p', r: 's', p: 'r' };
  function endGame(text) { if (!game) return; clearTimeout(game.timer); game = null; if (text) tip(text); }
  async function playGame(p) {
    const g = game; if (!g) return; clearTimeout(g.timer); g.timer = setTimeout(() => { if (game === g) endGame(`${p.name}에게서 답이 없어요. 다음에 다시 해요`); }, 30000);
    let picked = null;
    await scene_({ x: (pos.x + p.x) / 2, z: (pos.z + p.z) / 2 }, async () => { picked = await talk.say(p.name, ['안 내면 진다, 가위바위...'], [['s', '가위'], ['r', '바위'], ['p', '보']]); });
    if (game !== g) return;
    if (!picked) { live.send('rps-no', { to: p.id }); endGame(); return; }
    g.mine = picked; live.send('rps-pick', { to: p.id, v: picked }); if (!g.theirs) tip(`${josa(p.name, '이', '가')} 고르는 중...`, 6000); settle();
  }
  function settle() {
    const g = game; if (!g || !g.mine || !g.theirs) return; const { p, mine: a, theirs: b } = g; endGame();
    bubble(self, HAND[a], 3600); bubble(p, HAND[b], 3600);
    if (a === b) { audio.nibble(); getPlayer().hop(.4); p.sticker.hop(.4); tip('비겼어요! 한 판 더?'); }
    else if (BEATS[a] === b) { audio.fanfare(); getPlayer().hop(1, true); bits.burst([pos.x, 2.6, pos.z], 40, [PAPER.red, PAPER.yellow, PAPER.blue, PAPER.pink], { speed: 3.6, life: 1.6 }); coins(20); tip('이겼어요! 솔방울 20개를 받았어요'); }
    else { audio.bite(); p.sticker.hop(1, true); tip(`${josa(p.name, '이', '가')} 이겼어요. 다음엔 꼭!`); }
  }

  /* ---------- 선물: 상대가 받았다고 답할 때만 진짜로 건너가요 ---------- */
  function give(p, id) {
    if (deal) { tip('아직 다른 선물을 건네는 중이에요'); return; }
    if (!peers.has(p.id) || !spend(id)) return;
    const key = Math.random().toString(36).slice(2, 10), back = (text) => { if (!deal || deal.key !== key) return; clearTimeout(deal.timer); deal = null; if (!addItem(id)) tip('선물이 돌아왔는데 가방이 꽉 찼어요'); else tip(text); };
    deal = { key, id, p, back, timer: setTimeout(() => back('선물이 전해지지 않아서 되돌려 받았어요'), 7000) };
    audio.paper(); live.send('gift', { to: p.id, k: key, i: id });
  }

  /* ---------- 친구에게 말 걸기 ---------- */
  async function meet(p) {
    let pick = null; p.sticker.hop(.5);
    await scene_({ x: (pos.x + p.x) / 2, z: (pos.z + p.z) / 2 }, async () => { pick = await talk.say(p.name, [`${josa(p.name, '과', '와')} 무엇을 할까요?`], [['hi', '인사하기'], ['five', '하이파이브'], ['gift', '선물하기'], ['rps', '가위바위보'], ['bye', '다음에']]); });
    if (!pick || pick === 'bye') return; if (!peers.has(p.id)) { tip(`${josa(p.name, '이', '가')} 방금 섬을 떠났어요`); return; }
    if (pick === 'hi') say(null, 'hi'); if (pick === 'five') { five(p); live.send('five', { to: p.id }); }
    if (pick === 'gift') panels.show('gift', { name: p.name, send: (id) => give(p, id) });
    if (pick === 'rps') { if (game) return; game = { p, asked: true, timer: setTimeout(() => endGame(`${p.name}에게서 답이 없어요`), 15000) }; live.send('rps-ask', { to: p.id }); tip(`${p.name}에게 가위바위보를 신청했어요!`, 5000); }
  }

  /* ---------- 받은 소식 ---------- */
  function hear(m) {
    if (m.t === 'joined') { sentAt = -9; tell(true); loadWorld(); onCount(peers.size); return; }
    if (m.t === 'lost') { [...peers.keys()].forEach((id) => leave(id, true)); onCount(0); return; }
    if (m.t === 'world') { clearTimeout(hear.timer); hear.timer = setTimeout(loadWorld, 250); return; }
    if (m.t === 'bye') { leave(m.id); return; }
    let p = peers.get(m.id);
    if (m.t === 's') {
      const isNew = !p; if (!p) { p = arrive(m); if (!p) return; }
      const x = num(m.x), z = num(m.z), r = line(m.r, 24); if (r !== p.room || Math.hypot(x - p.tx, z - p.tz) > 9) { p.x = x; p.z = z; p.room = r; }
      Object.assign(p, { tx: x, tz: z, vx: num(m.vx, 0, 12), vz: num(m.vz, 0, 12), at: clock, heard: clock, owner: line(m.o, 16) });
      const name = line(m.n, TEXT.name) || CAST[p.who].name; if (name !== p.name) { p.name = name; p.tag.textContent = name; }
      const own = (id, slot) => (typeof id === 'string' && Object.hasOwn(ITEMS, id) && ITEMS[id].slot === slot ? id : null); dress(p.sticker, art[p.who], { head: own(m.h, 'head'), hand: own(m.g, 'hand') });
      if (isNew) { if (clock > 3) tip(`${josa(p.name, '이', '가')} 섬에 왔어요!`, 3000); audio.pick(); if (clock - helloAt > .4) { helloAt = clock; tell(true); } }
      return;
    }
    if (!p) return; p.heard = clock;
    if (m.t === 'say') { if (clock - p.said < .6) return; p.said = clock; if (!near(p)) return; if (typeof m.e === 'string') { emote(p, p.sticker, p, m.e); return; } const text = line(m.v, TEXT.chat); if (text) { bubble(p, text, 3200 + text.length * 110); p.sticker.talking = Math.min(2, text.length * .09); for (let i = 0; i < Math.min(5, text.length); i++) setTimeout(() => audio.blip(CAST[p.who].pitch), i * 90); } return; }
    if (m.to !== me.tab) return;
    if (m.t === 'five') { five(p); tip(`${josa(p.name, '이', '가')} 하이파이브!`, 2200); }
    if (m.t === 'gift') {
      const id = typeof m.i === 'string' && Object.hasOwn(ITEMS, m.i) ? m.i : null, k = line(m.k, 12);
      if (!id || clock - p.gave < 1 || !roomFor(id) || !addItem(id)) { live.send('gift-no', { to: p.id, k }); if (id && !roomFor(id)) tip(`${josa(p.name, '이', '가')} 선물을 주려는데 가방이 꽉 찼어요!`); return; }
      p.gave = clock; const seen = save.seen[id] = save.seen[id] || { n: 0, max: 0 }; seen.n++; touch(); live.send('gift-ok', { to: p.id, k }); audio.fanfare(); getPlayer().hop(.8, true); note(id, `${josa(p.name, '이', '가')} ${josa(ITEMS[id].name, '을', '를')} 줬어요!`);
      bits.burst([pos.x, 2.4, pos.z], 30, [PAPER.pink, PAPER.yellow, '#FFFDF6'], { speed: 3, life: 1.4 });
    }
    if (m.t === 'gift-ok' && deal && deal.key === m.k && deal.p === p) { clearTimeout(deal.timer); const id = deal.id; deal = null; audio.pick(); p.sticker.hop(.8, true); tip(`${p.name}에게 ${josa(ITEMS[id].name, '을', '를')} 선물했어요!`); }
    if (m.t === 'gift-no' && deal && deal.key === m.k && deal.p === p) deal.back(`${josa(p.name, '이', '가')} 지금은 받을 수 없대요. 가방이 꽉 찼나 봐요`);
    if (m.t === 'rps-ask') {
      if (game || isBusy() || answer) { live.send('rps-no', { to: p.id }); return; }
      askCard(`${josa(p.name, '이', '가')} 가위바위보 하재요!`).then((ok) => { if (!ok || game || isBusy() || !peers.has(p.id)) { live.send('rps-no', { to: p.id }); return; } game = { p }; live.send('rps-ok', { to: p.id }); playGame(p); });
    }
    if (m.t === 'rps-ok' && game && game.p === p && game.asked && !game.mine) { game.asked = false; if (isBusy()) { live.send('rps-no', { to: p.id }); endGame(); } else playGame(p); }
    if (m.t === 'rps-no' && game && game.p === p) endGame(`${josa(p.name, '은', '는')} 지금 바쁘대요. 다음에 해요!`);
    if (m.t === 'rps-pick' && game && game.p === p && Object.hasOwn(HAND, m.v) && !game.theirs) { game.theirs = m.v; settle(); }
  }
  live.listen(hear);

  /* ---------- 말하기 ---------- */
  function say(text, id) {
    if (clock - chatAt < .7) return false; chatAt = clock;
    if (id) { emote(self, getPlayer(), pos, id); live.send('say', { e: id }); return true; }
    const v = line(text, TEXT.chat); if (!v) return false;
    bubble(self, v, 3200 + v.length * 110); getPlayer().talking = Math.min(2, v.length * .09); live.send('say', { v }); return true;
  }
  const bar = $('chat'), input = $('chatInput');
  $('emotes').append(...EMOTES.map(([id, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'emote'; b.textContent = t; b.addEventListener('click', () => { if (!isBusy()) say(null, id); }); return b; }));
  input.maxLength = TEXT.chat;
  const lift = () => { const v = window.visualViewport; bar.style.setProperty('--kb', `${v ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0}px`); };
  if (window.visualViewport) { visualViewport.addEventListener('resize', lift); visualViewport.addEventListener('scroll', lift); }
  function toggle(on = bar.hidden) { bar.hidden = !on; $('chatBtn').setAttribute('aria-expanded', String(on)); document.body.classList.toggle('chatting', on); lift(); if (on && matchMedia('(pointer: fine)').matches) input.focus(); if (!on) $('view').focus({ preventScroll: true }); }
  $('chatBtn').addEventListener('click', () => toggle());
  $('chatClose').addEventListener('click', () => toggle(false));
  bar.addEventListener('submit', (e) => { e.preventDefault(); if (say(input.value)) input.value = ''; });
  bar.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });

  const bye = () => live.send('bye', {});
  addEventListener('pagehide', bye);
  document.addEventListener('visibilitychange', () => { if (document.hidden) bye(); else { lastSent = ''; sentAt = -9; } });

  /* ---------- 매 프레임 ---------- */
  /* 말풍선은 이름표 위에 두고, 서로 겹치면 위로 비켜요 */
  const taken = [];
  function float(e, x, y, z, up) {
    const q = project(x, y, z), w = e.w || (e.w = e.offsetWidth), h = e.h || (e.h = e.offsetHeight), half = w / 2 + 6; if (!q.ahead || q.x < -60 || q.x > innerWidth + 60) { e.style.visibility = 'hidden'; return; } e.style.visibility = '';
    const cx = Math.max(half, Math.min(innerWidth - half, q.x)); let bottom = q.y - up;
    for (let i = 0; i < 4; i++) { const hit = taken.find((t) => Math.abs(t.x - cx) < t.half + w / 2 + 4 && bottom > t.top - 5 && bottom - h < t.bottom + 5); if (!hit) break; bottom = hit.top - 6; }
    taken.push({ x: cx, half: w / 2, top: bottom - h, bottom }); e.style.transform = `translate(${cx.toFixed(1)}px, ${bottom.toFixed(1)}px) translate(-50%, -100%)`;
  }
  function place(e, x, y, z) { const q = project(x, y, z), show = q.ahead && q.x > -80 && q.x < innerWidth + 80 && q.y > -40 && q.y < innerHeight + 60; e.style.visibility = show ? '' : 'hidden'; if (show) e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`; }
  function update(dt, time) {
    clock += dt; if (mine !== getPlayer()) mine = getPlayer(); if (mine) dress(mine, art[save.who], save.wear);
    tell(false); taken.length = 0;
    if (self.bubble && mine) float(self.bubble, pos.x, mine.info.height + (save.wear.head ? .85 : .4), pos.z, 0);
    peers.forEach((p) => {
      if (clock - p.heard > 14) { leave(p.id); return; }
      const r = getRoom(), home = r ? r.scene : scene; if (!near(p)) { p.sticker.root.visible = false; p.tag.style.visibility = 'hidden'; if (p.bubble) { p.bubble.remove(); p.bubble = null; } p.x = p.tx; p.z = p.tz; return; }
      if (p.sticker.root.parent !== home) home.add(p.sticker.root); p.sticker.root.visible = true;
      const lead = Math.min(.3, clock - p.at), gx = p.tx + p.vx * lead, gz = p.tz + p.vz * lead, k = 1 - Math.exp(-dt * 9), bx = p.x, bz = p.z;
      p.x += (gx - p.x) * k; p.z += (gz - p.z) * k; const dx = (p.x - bx) / Math.max(dt, .001), sp = Math.hypot(dx, (p.z - bz) / Math.max(dt, .001));
      p.y += (groundY(p.x, p.z) - p.y) * Math.min(1, dt * 14); p.sticker.update(dt, sp > .5 ? sp : 0, dx / 5, time); p.sticker.root.position.set(p.x, p.y, p.z); p.spot.x = p.x; p.spot.z = p.z;
      const top = p.sticker.info.height + (p.sticker.wearing && p.sticker.wearing.length ? .75 : .35); place(p.tag, p.x, top, p.z); if (p.bubble) float(p.bubble, p.x, top, p.z, 30);
    });

  }
  return { update, peers, toggle, say, get spots() { return [...peers.values()].filter(near).map((p) => p.spot); }, get list() { return [...peers.values()].map((p) => ({ name: p.name, who: p.who, x: p.x, z: p.z, room: p.room })); }, moved() { sentAt = -9; if (game) endGame(); reply(null); }, refresh() { lastSent = ''; tell(true); } };
}

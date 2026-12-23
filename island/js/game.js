/* 종이섬 진행: 조작, 채집, 낚시, 주민, 비행기 */
import '../../js/uiscale.js';
import * as THREE from 'three';
import { PAPER, CAST, VILLAGERS } from '../../js/config.js';
import { villagerArt } from '../../js/villagers.js';
import { Kit, bendDrop, SEE } from '../../js/paper.js';
import { loadCast, Sticker, Bits, Footprints } from '../../js/actors.js';
import { seaplane } from '../../js/props.js';
import { createAudio, CAROL } from '../../js/audio.js';
import { createTalk, touchDevice } from '../../js/ui.js';
import { createWalk } from './walk.js';
import { XMAS, DAY, XMAS_TALK, XMAS_TUNE, TREE_GIFT } from './season.js';
import { decorate } from './xmas.js';
import { WATER, takeOff, followPlane, openCurtain, landingRoute, flyAlong, spray } from '../../js/travel.js';
import { ISLAND, EVENT_ISLAND, ITEMS, CATCH, WILD, DIG, REGROW, BRIDGE_COST, GOALS, RESIDENTS, KEEPERS, MOVE_IN, MEAL, TEA, TOWN, BOOK, today } from './data.js';
import { save, touch, flush, addItem, roomFor, countOf, spend } from './save.js';
import { world, watchWorld, loadWorld, whoAmI, connect, myHouse, isOpen, bridgeBuilt, giveBridge, giveSite, edit, me } from './net.js';
import { createTown, cropOf, stars } from './town.js';
import { createRoom } from './rooms.js';
import { createBuild } from './build.js';
import { createPlaces, failText } from './places.js';
import { createSocial, dress } from './social.js';
import { iconURL, iconMaterial, iconMats, icon } from './icons.js';
import { createPanels, won, josa } from './panels.js';
import { buildIsland, walkable, groundY, onSand, PLACE, DOORS, POND, SAND, riverX, inside } from './land.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (t) => { const q = clamp(t, 0, 1); return q * q * (3 - 2 * q); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const any = (list) => list[Math.floor(Math.random() * list.length)];
const weigh = (list) => { let r = Math.random() * list.reduce((t, x) => t + x[1], 0); for (const x of list) { r -= x[1]; if (r <= 0) return x[0]; } return list[0][0]; };
if (touchDevice) document.body.classList.add('touch');
Object.assign(VILLAGERS, KEEPERS);      /* 말풍선과 스티커가 이름과 목소리를 여기서 찾아요 */

/* 잔잔한 섬 노래 (직접 지은 가락) */
const TUNE = `E4+C3:1 G4:.5 A4:.5 C5+E3:1 A4:.5 G4:.5 A4+F3:1 G4:.5 E4:.5 D4+G3:2
  E4+C3:1 G4:.5 A4:.5 C5+E3:1 D5:.5 C5:.5 A4+F3:1 C5:.5 A4:.5 G4+G3:2
  A4+F3:1 A4:.5 C5:.5 B4+G3:1 G4:1 G4+E3:1 E4:.5 G4:.5 A4+A3:2
  F4+D3:1 A4:.5 F4:.5 E4+G3:1 D4:.5 E4:.5 C4+C3:2 R:2
  G4+E3:.5 E4:.5 G4:1 A4+F3:.5 F4:.5 A4:1 C5+A3:.5 B4:.5 A4:.5 G4:.5 E4+C3:2
  F4+D3:.5 A4:.5 D5:1 C5+G3:.5 B4:.5 G4:1 A4+F3:.5 G4:.5 D4+G3:1 C4+C3+E4:2 R:3`;

async function start() {
  /* 막은 닫힌 채로 시작해요 */
  const raise = openCurtain('종이섬으로 가는 중...');
  const fonts = [['400 60px "Single Day"', '곰실 상점 마을사무소 박물관 수족관 솔방울 찻집 종이섬 별점 설아호 광장 과수원 치즈네 숲 연못 내 집 터 다리 공사 중 꽃들판 바닷가 비행기'], ['700 60px Gaegu', '← 과수원 사무소 · 다리 → 치즈네 숲 내 집 터 다리 공사 중'], ['400 60px Jua', '31']];
  await Promise.race([Promise.all(fonts.map(([f, t]) => document.fonts.load(f, t).catch(() => null))), wait(4000)]);
  Object.values(CAST).forEach((c) => { if (!c.src.startsWith('../')) c.src = `../${c.src}`; });
  const art = await loadCast(); await whoAmI(); connect();
  await Promise.race([loadWorld(), wait(4000)]);

  /* ---------- 화면 ---------- */
  const canvasEl = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(devicePixelRatio || 1, touchDevice ? 1.75 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#DDEBF5', 30, 78);
  const camera = new THREE.PerspectiveCamera(40, 1, .6, 460);
  const hemi = new THREE.HemisphereLight('#fff', '#ccc', 2), sun = new THREE.DirectionalLight('#fff', 1.8);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(touchDevice ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -16, near: 1, far: 74 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  scene.add(hemi, sun, sun.target);

  const land = buildIsland(scene), xmas = XMAS ? decorate(scene, land, { lamps: land.lamps, few: touchDevice }) : null;
  document.body.classList.toggle('xmas', XMAS);
  land.bridge.set(bridgeBuilt());
  const plane = seaplane(), DOCK = [PLACE.plane.x, WATER, PLACE.plane.z]; scene.add(plane.root);
  const bits = new Bits(scene, 400), prints = new Footprints(scene);
  const CONFETTI = [PAPER.red, PAPER.yellow, PAPER.blue, PAPER.green, PAPER.pink, PAPER.orange, '#FFFDF6'];

  /* ---------- 낮 / 저녁 ---------- */
  const MOODS = {
    dusk: { top: '#5F6CB4', mid: '#A592CB', low: '#F7C3A2', fog: '#D3B5C2', sky: '#D6D3FA', ground: '#B9A893', hemi: 2.0, sunColor: '#FFD2A6', sun: 1.5, glow: 1, paper: '#F2E8F0' },
    day: { top: '#6FB9EA', mid: '#B4DEF7', low: '#FFF6E0', fog: '#D8ECF6', sky: '#FFFFFF', ground: '#DDE3C2', hemi: 2.3, sunColor: '#FFF3DC', sun: 1.8, glow: .15, paper: '#FFFFFF' }
  };
  if (XMAS) { Object.assign(MOODS.day, { ground: '#C6D6F2', sky: '#F4F8FF', sunColor: '#FFF9EE', hemi: 2.1, sun: 1.75, low: '#FBF3EA', fog: '#DCE9F6' }); Object.assign(MOODS.dusk, { ground: '#A9A6CC', fog: '#C3B4D3' }); }
  const hour = new Date().getHours();
  let moodName = params.has('day') || (!params.has('dusk') && hour >= 6 && hour < 18) ? 'day' : 'dusk';
  const mood = {}; Object.entries(MOODS[moodName]).forEach(([k, v]) => { mood[k] = typeof v === 'string' ? new THREE.Color(v) : v; });
  const tmpColor = new THREE.Color(), cast = [];
  function applyMood(q) {
    Object.entries(MOODS[moodName]).forEach(([k, v]) => { if (typeof v === 'string') mood[k].lerp(tmpColor.set(v), q); else mood[k] += (v - mood[k]) * q; });
    const u = land.heaven.uniforms; u.top.value.copy(mood.top); u.mid.value.copy(mood.mid); u.low.value.copy(mood.low);
    scene.fog.color.copy(mood.fog); hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.ground); hemi.intensity = mood.hemi; sun.color.copy(mood.sunColor); sun.intensity = mood.sun;
    land.glows.forEach(([m, base]) => { m.opacity = base * mood.glow; });
    land.heaven.halo.material.opacity = .15 + .4 * mood.glow; land.heaven.stars.visible = mood.glow > .5;
    Object.entries(land.heaven.mats).forEach(([n, m]) => { if (n !== 'glow') m.color.copy(mood.paper); });
    cast.forEach((s) => { s.face.color.copy(mood.paper); s.kraft.color.copy(mood.paper); });
    Object.values(iconMats).forEach((m) => m.color.copy(mood.paper));
  }
  document.body.classList.toggle('day', moodName === 'day');

  /* ---------- 상태 ---------- */
  const npcs = {}, pos = { ...PLACE.dock }, vel = { x: 0, z: 0 };
  let player = null, clock = 0, mode = 'pick', busy = false, focusOn = null, leaving = false;
  /* 건물 안에 있으면 room, 밖에서 서 있던 자리는 out */
  let room = null; const out = { x: 0, z: 0 }, here = () => (room ? out : pos), canWalk = (x, z) => (room ? Math.abs(x) < room.w / 2 - .4 && Math.abs(z) < room.d / 2 - .22 : walkable(x, z)), floorY = (x, z) => (room ? 0 : groundY(x, z));
  const now = () => Date.now() / 1000;

  /* ---------- 소리 · 말풍선 · 창 ---------- */
  const audio = createAudio((on) => { const b = $('musicBtn'); b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); }, XMAS ? `${CAROL} ${XMAS_TUNE}` : TUNE);
  const talk = createTalk({ onBlip: (p) => audio.blip(p) });
  let tipTimer = 0;
  function tip(text, ms = 3600) { const t = $('tip'); t.textContent = text; t.classList.remove('hidden'); clearTimeout(tipTimer); tipTimer = setTimeout(() => t.classList.add('hidden'), ms); }
  async function scene_(at, fn) {
    if (busy) return;
    busy = true; focusOn = at; release();
    try { await fn(); } catch (e) { console.error(e); } finally { busy = false; focusOn = null; }
  }

  /* ---------- 솔방울(코인) · 할 일 ---------- */
  let shownCoins = save.coins;
  function coins(n) {
    save.coins = Math.max(0, save.coins + n); touch();
    const c = $('coinCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  function drawCoins(dt) { if (shownCoins === save.coins) return; const d = save.coins - shownCoins; shownCoins = Math.abs(d) < 2 ? save.coins : shownCoins + d * Math.min(1, dt * 9); $('coinText').textContent = won(Math.round(shownCoins)); }
  $('coinText').textContent = won(save.coins); $('coinCount').prepend(icon('coin', 28));
  function drawGoal() {
    const g = GOALS.find((x) => !save.goals[x.id]), box = $('goal');
    if (!g) { const all = BOOK.length, n = BOOK.filter((id) => save.seen[id]).length; box.lastElementChild.textContent = n < all ? `도감 채우기 ${n} / ${all}` : '도감을 다 채웠어요!'; return; }
    box.lastElementChild.textContent = g.id === 'bridge' && world.bridge ? `${g.text} ${won(world.bridge)} / ${won(BRIDGE_COST)}` : g.need ? `${g.text} ${Math.min(save.count[g.id] || 0, g.need)} / ${g.need}` : g.text;
  }
  function goalStep(id) {
    const g = GOALS.find((x) => x.id === id);
    if (!g || save.goals[id]) return;
    save.count[id] = (save.count[id] || 0) + 1;
    if (save.count[id] >= (g.need || 1)) {
      save.goals[id] = 1; coins(g.reward); audio.pick();
      setTimeout(() => tip(`할 일 완료! ${ISLAND.coin} ${g.reward}개를 받았어요`, 3800), 700);
      const b = $('goal'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    }
    touch(); drawGoal();
  }
  let social = null;
  const panels = createPanels({ audio, tip, where: here, onMove: startMove, onSite: startSite, onGive: giveTo, onRescue: rescue, onBuild: (tab, id) => openBuild(tab, (t) => t.item === id), treesOf: () => town.trees, onCoins: coins, onGoal: goalStep,
    onLook() { if (social) social.refresh(); },
    onCraft(id) { const fresh = !save.seen[id], s = save.seen[id] = save.seen[id] || { n: 0, max: 0 }; s.n++; touch(); audio.fanfare(); goalStep('craft'); drawGoal(); return fresh; },
    friends: () => (social ? social.list.map((p) => ({ ...p, near: p.room === (room ? room.id : ''), go() { goal = { x: p.x, z: p.z + 1.4 }; } })) : []), onOpen() { audio.paper(); release(); }, onClose() { canvasEl.focus({ preventScroll: true }); } });

  /* ---------- 아이템 얻기 ---------- */
  function gain(id, size = 0) {
    if (!addItem(id)) return null;
    const fresh = !save.seen[id], s = save.seen[id] = save.seen[id] || { n: 0, max: 0 }; s.n++; s.max = Math.max(s.max, size);
    if (ITEMS[id].kind === 'fruit' && !size) goalStep('fruit');
    drawGoal(); touch();
    return { fresh };
  }
  /* 주운 것을 화면 아래 쪽지로 알려줘요 */
  const notes = $('notes');
  const drop = (e) => { e.classList.add('bye'); setTimeout(() => e.remove(), 350); };
  function note(id, text) {
    const old = [...notes.children].find((n) => n.dataset.id === id && !n.classList.contains('bye'));
    if (old && !text) { old.n++; old.lastElementChild.textContent = `${ITEMS[id].name} ×${old.n}`; clearTimeout(old.t); old.t = setTimeout(() => drop(old), 2200); return; }
    const n = document.createElement('div'), b = document.createElement('span'); n.className = 'note'; n.dataset.id = id; n.n = 1; b.textContent = text || ITEMS[id].name; n.append(icon(id, 34), b); notes.append(n);
    n.t = setTimeout(() => drop(n), 2200); while (notes.children.length > 4) notes.firstChild.remove();
  }
  let fullAt = -9;
  function bagFull() { if (clock - fullAt > 4) { fullAt = clock; tip('가방이 꽉 찼어요! 곰실 상점에서 팔고 오세요'); audio.nibble(); } }
  function collect(id) {
    const g = gain(id); if (!g) { bagFull(); return false; }
    audio.pop(); note(id, g.fresh ? `${ITEMS[id].name} 새로 발견!` : null);
    if (g.fresh) { audio.pick(); bits.burst([pos.x, 2.2, pos.z], 14, [PAPER.yellow, '#FFFDF6'], { speed: 2.5, life: 1 }); }
    return true;
  }

  /* ---------- 땅에 놓인 물건 ---------- */
  const things = new Set(), thingGeo = new THREE.PlaneGeometry(1, 1); thingGeo.translate(0, .42, 0);
  function placeThing(id, x, z, o = {}) {
    const m = new THREE.Mesh(thingGeo, iconMaterial(id)); m.castShadow = true; m.frustumCulled = false; m.scale.setScalar(o.size || .85); m.position.set(x, groundY(x, z), z); m.rotation.x = -.25; scene.add(m);
    const t = { id, x, z, h: 1.1, r: 1.7, mesh: m, born: clock, ph: Math.random() * 6, label: `${ITEMS[id] ? ITEMS[id].name : ''} 줍기`, ...o };
    if (id === 'sparkle') t.label = '반짝이는 땅 파기';
    t.run = () => {
      if (!things.has(t)) return;
      if (id === 'sparkle') { if (!save.kit) { tip('삽이 필요해요! 마을사무소에서 입주 신고를 하면 받을 수 있어요'); return; } const f = weigh(DIG); if (!roomFor(f)) { bagFull(); return; } audio.knock(); bits.burst([x, .4, z], 26, ['#B07B4F', '#D9B27A', '#8FCB6B'], { speed: 3.2, up: 3, life: 1 }); collect(f); audio.fanfare(); player.hop(.9, true); }
      else { if (!collect(id)) return; player.hop(.35); }
      removeThing(t); if (t.zone) { const w = zoneOf(t.zone); w.n--; w.at = now(); touch(); }
    };
    things.add(t); return t;
  }
  function removeThing(t) { things.delete(t); scene.remove(t.mesh); }
  /* 나무에서 떨어지는 열매는 가까이 가면 저절로 주워요 */
  function dropFrom(t, id, n) {
    for (let i = 0; i < n; i++) {
      let x = t.x, z = t.z;
      for (let k = 0; k < 12; k++) { const a = (i / n) * 2.4 + .35 + Math.random() * .6, r = 1.35 + Math.random() * .7; x = t.x + Math.cos(a) * r; z = t.z + Math.sin(a) * r; if (walkable(x, z)) break; }
      setTimeout(() => placeThing(id, x, z, { size: .72, auto: true, fall: 2.3, on: () => false }), i * 110);
    }
  }
  const zoneOf = (zone) => (save.wild[zone] && Number.isFinite(save.wild[zone].n) ? save.wild[zone] : (save.wild[zone] = { n: WILD[zone].max, at: now() }));
  function sprout(zone) {
    const used = [...things].filter((t) => t.zone === zone), free = land.wild[zone].filter((p) => used.every((t) => Math.hypot(t.x - p.x, t.z - p.z) > .5) && Math.hypot(p.x - here().x, p.z - here().z) > 3 && !town.covered(p.x, p.z));
    if (!free.length) return false;
    const p = any(free); placeThing(weigh(WILD[zone].pick), p.x, p.z, { zone }); return true;
  }
  const sproutAll = () => Object.entries(WILD).forEach(([zone, w]) => { const s = zoneOf(zone); s.n = clamp(Math.floor(s.n + (now() - s.at) / w.every), 0, w.max); s.at = now(); for (let i = 0; i < s.n; i++) sprout(zone); });
  let growAt = 0;
  function grow() {
    if (clock < growAt) return; growAt = clock + 2;
    Object.entries(WILD).forEach(([zone, w]) => { const s = zoneOf(zone); if (s.n < w.max && now() - s.at > w.every && sprout(zone)) { s.n++; s.at = now(); touch(); } });
    town.tick();
  }

  /* ---------- 나무 · 바위 ---------- */
  let shaking = 0;
  function shakeTree(t) {
    if (t.grown < 1) { t.shake = .6; shaking = clock + 1; audio.rustle(); const left = Math.ceil((1 - t.grown) * 3); tip(`쑥쑥 자라는 중이에요. ${left}분쯤 뒤면 다 커요`); return; }
    t.shake = 1; shaking = clock + 1.2; audio.rustle(); player.hop(.3);
    const leaf = t.kind === 'pine' ? ['#3C9D6A', '#58B582'] : t.kind === 'cherry' ? ['#F9C0D4', '#F4A9C4'] : ['#62BC62', '#90CE6C'];
    for (let i = 0; i < 12; i++) bits.add([t.x + (Math.random() - .5) * 1.8, 1.6 + Math.random() * 1.4, t.z + Math.random() * .9], [(Math.random() - .5) * 1.5, .6, Math.random()], leaf[i % 2], { life: 1.7, size: 1, gravity: 2.4 });
    if ((save.next[t.id] || 0) > now()) { if (t.kind !== 'pine') tip(`아직 열매가 없어요. ${Math.ceil((save.next[t.id] - now()) / 60)}분쯤 뒤에 다시 열려요`); return; }
    save.next[t.id] = now() + (t.kind === 'pine' ? REGROW.pine : REGROW.tree); touch();
    if (t.kind !== 'pine') { t.fruit.hidden = true; viewDirty = true; dropFrom(t, t.kind, 3); return; }
    const luck = Math.random();
    if (luck < .4) dropFrom(t, 'branch', 1); else if (luck < .65) dropFrom(t, 'acorn', 2);
    else if (luck < .9) { const n = 10 + Math.floor(Math.random() * 5) * 5; setTimeout(() => { coins(n); audio.coin(); note('coin', `${ISLAND.coin} ${n}개`); bits.burst([t.x, 1.4, t.z + 1], 12, ['#B97B47', '#EFC48C'], { speed: 2, life: 1 }); }, 380); }
  }
  function hitRock(r) {
    if ((save.next[r.id] || 0) > now()) { audio.knock(); player.hop(.3); tip(`조금 쉬게 해 주세요. ${Math.ceil((save.next[r.id] - now()) / 60)}분쯤 뒤에 다시 나와요`); return; }
    r.hits = (r.hits || 0) + 1; r.bounce = 1; shaking = clock + .5; audio.knock(); player.hop(.4);
    bits.burst([r.x, .8, r.z + .7], 12, ['#C8CCDA', '#B4B9CB', '#FFFDF6'], { speed: 2.6, up: 2, life: .8 });
    const luck = Math.random(), rare = r.x > 15 ? .1 : .04;
    if (luck < rare) dropFrom(r, 'crystal', 1); else if (luck < .3) { coins(20); audio.coin(); note('coin', `${ISLAND.coin} 20개`); } else dropFrom(r, 'stone', 1);
    if (r.hits >= 4) { r.hits = 0; save.next[r.id] = now() + REGROW.rock; touch(); }
  }

  /* ---------- 낚시 ---------- */
  const fishShape = new THREE.ShapeGeometry(new THREE.Shape([[-.62, 0], [-.3, .17], [.1, .2], [.4, .06], [.66, .2], [.6, 0], [.66, -.2], [.4, -.06], [.1, -.2], [-.3, -.17]].map(([x, y]) => new THREE.Vector2(x, y)))); fishShape.rotateX(-Math.PI / 2);
  const schools = [];
  const coast = SAND.filter(([x, z]) => z > 19 && Math.abs(x - riverX(z)) > 5 && Math.abs(x) > 6 && Math.abs(x) < 33);
  function home(f) {
    if (f.water === 'river') { const z = f.lo + Math.random() * (f.hi - f.lo); return [riverX(z), z]; }
    if (f.water === 'pond') { const a = Math.random() * 6.28, r = Math.random() * .5; return [POND.x + Math.cos(a) * POND.rx * r, POND.z + Math.sin(a) * POND.rz * r]; }
    const mine = coast.filter(([x]) => x > f.lo && x < f.hi), [x, z] = any(mine.length ? mine : coast); return [x, z + 1.9];
  }
  function newFish(water, lo = 0, hi = 0) {
    const mesh = new THREE.Mesh(fishShape, new THREE.MeshBasicMaterial({ color: '#2F5F8E', transparent: true, opacity: 0, depthWrite: false })); mesh.renderOrder = 1; mesh.frustumCulled = false; scene.add(mesh);
    const f = { water, lo, hi, mesh, alive: false, back: Math.random() * 3, h: 1, r: 4.9, label: '낚싯대 던지기', on: () => f.alive && !fishing };
    f.run = () => { if (save.rod) cast_(f); else tip('낚싯대가 필요해요! 강가의 뒤뚱을 찾아가 보세요'); };
    schools.push(f);
  }
  [[-22, -14], [-12, -4], [6, 14], [14, 23]].forEach(([a, b]) => newFish('river', a, b)); newFish('pond'); newFish('pond'); [[-33, -20], [-20, -6], [5, 12], [18, 33]].forEach(([a, b]) => newFish('sea', a, b));
  function updateFish(dt) {
    schools.forEach((f) => {
      const o = f.mesh.material;
      if (!f.alive) { o.opacity = Math.max(0, o.opacity - dt * 2); f.mesh.visible = o.opacity > 0; if (clock > f.back) { [f.hx, f.hz] = home(f); f.x = f.hx; f.z = f.hz; f.a = Math.random() * 6; f.size = .8 + Math.random() * .7; f.alive = true; f.mesh.visible = true; } return; }
      o.opacity = Math.min(.55, o.opacity + dt * .6);
      const hooked = fishing && fishing.fish === f;
      if (hooked) { const dx = fishing.x - f.x, dz = fishing.z - f.z, d = Math.hypot(dx, dz); if (d > .75) { f.x += dx / d * dt * 1.1; f.z += dz / d * dt * 1.1; } f.a = Math.atan2(dz, -dx); }
      else { const w = f.water === 'river' ? .7 : 1.1; f.x = f.hx + Math.sin(clock * .5 + f.size * 9) * w; f.z = f.hz + Math.sin(clock * .37 + f.size * 5) * .7; f.a = Math.atan2(Math.cos(clock * .37 + f.size * 5) * .26, -Math.cos(clock * .5 + f.size * 9) * .5 * w); }
      f.mesh.position.set(f.x, f.water === 'sea' ? -.98 : -.29, f.z); f.mesh.rotation.y = f.a + Math.sin(clock * 6 + f.size) * .12; f.mesh.scale.setScalar(f.size * 1.15);
    });
  }
  const bobber = new Kit().ball(.17, PAPER.red, { p: [0, .08, 0], n: 10, m: 8 }).ball(.172, '#FFFDF6', { p: [0, .03, 0], s: [1, .75, 1], n: 10, m: 8 }).stick([0, .2, 0], [0, .42, 0], .025, PAPER.bark).build({ receive: false }); bobber.visible = false; scene.add(bobber);
  const rod = new Kit().stick([0, 0, 0], [0, 2.1, 0], .045, '#D9A15E').stick([0, .1, 0], [0, .5, 0], .075, PAPER.red).build({ receive: false }); rod.visible = false; scene.add(rod);
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 3), 3));
  const lineMesh = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .9 })); lineMesh.frustumCulled = false; lineMesh.visible = false; scene.add(lineMesh);
  let fishing = null;
  /* 찌 던지기 → 톡톡(가짜 입질) → 쑥!(이때 당기기) */
  function cast_(f) {
    if (!roomFor('minnow') && save.bag.length >= save.cap) { bagFull(); return; }
    scene_({ x: (pos.x * 2 + f.x) / 3, z: (pos.z * 2 + f.z) / 3, far: true }, async () => {
      const d = Math.hypot(f.x - pos.x, f.z - pos.z) || 1, k = (d - .7) / d, y0 = f.water === 'sea' ? -1 : -.3;
      const it = fishing = { fish: f, x: pos.x + (f.x - pos.x) * k, z: pos.z + (f.z - pos.z) * k, y: y0, dip: 0, phase: 'cast', side: f.x < pos.x ? -1 : 1 };
      player.lookX = it.side * .5; rod.visible = lineMesh.visible = bobber.visible = true; actLabel('기다리기...', true); audio.paper();
      const from = [pos.x, 2.6, pos.z];
      await tween(reduceMotion ? .1 : .6, (t) => { it.fly = [from[0] + (it.x - from[0]) * t, from[1] + (y0 - from[1]) * t + Math.sin(t * Math.PI) * 1.4, from[2] + (it.z - from[2]) * t]; });
      it.fly = null; audio.nibble(); bits.burst([it.x, y0 + .1, it.z], 8, ['#FFFFFF', '#DCEBFF'], { speed: 1.4, up: 1.6, life: .6 });
      it.phase = 'wait'; let pulled = false; it.pull = () => { pulled = true; if (it.wake) it.wake(); };
      const rest = (s) => new Promise((r) => { const t = setTimeout(r, s * 1000); it.wake = () => { clearTimeout(t); r(); }; });
      const nibbles = Math.floor(Math.random() * 4);
      await rest(1.1 + Math.random() * 1.3);
      for (let i = 0; i < nibbles && !pulled; i++) { it.dip = .55; audio.nibble(); await rest(.75 + Math.random() * 1.1); }
      let got = null;
      if (!pulled) {
        it.phase = 'bite'; it.sink = 1; audio.bite(); actLabel('당기기!', false, true); $('bang').hidden = false; bits.burst([it.x, y0 + .1, it.z], 16, ['#FFFFFF', '#B2D0F7'], { speed: 2, up: 2.4, life: .7 });
        await rest(save.rod >= 2 ? 1.5 : 1.05);
        if (pulled) got = weigh(CATCH[f.water].map(([id, w, rare]) => [id, rare && save.rod >= 2 ? w * 2.2 : w]));
        else it.late = true;
      }
      it.phase = 'done'; $('bang').hidden = true; f.alive = false; f.back = clock + 7 + Math.random() * 12;
      if (got) {
        audio.splash(); const info = ITEMS[got], size = info.size ? Math.round((info.size[0] + (info.size[1] - info.size[0]) * Math.pow(Math.random(), 1.4)) * 10) / 10 : 0, best = save.seen[got] ? save.seen[got].max : 0;
        const fly = placeThing(got, it.x, it.z, { on: () => false, held: true, size: 1.15 });
        bobber.visible = false; rod.visible = lineMesh.visible = false;
        await tween(reduceMotion ? .1 : .65, (t) => { fly.mesh.position.set(it.x + (pos.x - it.x) * t, y0 + (2.15 - y0) * t + Math.sin(t * Math.PI) * 1.7, it.z + (pos.z + .1 - it.z) * t); fly.mesh.rotation.z = (1 - t) * 5; });
        const g = gain(got, Math.floor(size)); player.lookX = 0; player.hop(.9, true); audio[info.price >= 300 ? 'fanfare' : 'pick'](); bits.burst([pos.x, 2.8, pos.z], info.price >= 300 ? 60 : 24, CONFETTI, { speed: 3.4, life: 1.5 });
        goalStep('fish'); actLabel(null);
        await showCatch(got, size, g && g.fresh, best && size > best); removeThing(fly);
      } else { audio.splash(); tip(it.late ? '앗, 놓쳤어요! 쑥 들어갈 때 바로 당겨 보세요' : '너무 빨랐어요! 찌가 쑥 들어갈 때까지 참아 보세요'); }
      fishing = null; rod.visible = lineMesh.visible = bobber.visible = false; player.lookX = 0; actLabel(null); near = null; drawPrompt();
    });
  }
  function updateRod(dt) {
    if (!fishing || !rod.visible) return;
    const it = fishing, tilt = it.phase === 'bite' ? .55 : .95, base = player.root.position;
    rod.position.set(base.x + it.side * .35, base.y + .75, base.z + .22); rod.rotation.set((it.z - pos.z > 0 ? .5 : -.5) * Math.min(1, Math.abs(it.z - pos.z) / 3), 0, -it.side * tilt + Math.sin(clock * 20) * (it.phase === 'bite' ? .05 : 0));
    rod.updateMatrixWorld(); const top = v3.set(0, 2.1, 0).applyMatrix4(rod.matrixWorld);
    it.dip = Math.max(0, it.dip - dt * 1.8);
    if (it.fly) bobber.position.set(...it.fly); else bobber.position.set(it.x, it.y + Math.sin(clock * 2.6) * .03 - Math.sin(it.dip / .55 * Math.PI) * .16 - (it.sink ? .3 + Math.sin(clock * 24) * .05 : 0), it.z);
    const a = lineGeo.attributes.position, b = bobber.position;
    for (let i = 0; i <= 12; i++) { const t = i / 12; a.setXYZ(i, top.x + (b.x - top.x) * t, top.y + (b.y + .4 - top.y) * t - Math.sin(t * Math.PI) * (it.phase === 'bite' ? .05 : .5), top.z + (b.z - top.z) * t); }
    a.needsUpdate = true;
  }
  let endCatch = null;
  async function showCatch(id, size, fresh, record) {
    const box = $('catch'), info = ITEMS[id]; box.replaceChildren();
    const img = new Image(); img.src = iconURL(id); img.alt = '';
    const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; box.append(e); return e; };
    if (fresh || record) add('em', '', fresh ? '새로 발견!' : '최고 기록!');
    box.append(img); add('b', '', `${josa(info.name, '을', '를')} 낚았다!`); add('span', '', `${size ? `${size}cm · ` : ''}${info.note}`);
    box.hidden = false; await wait(350);
    await Promise.race([new Promise((r) => { endCatch = r; }), wait(4200)]);
    endCatch = null; box.hidden = true;
  }
  $('catch').addEventListener('click', () => { if (endCatch) endCatch(); });

  /* ---------- 건물 드나들기 ---------- */
  const rooms = new Map(), keepers = {}; let guestArt = null;
  const shade = (on) => new Promise((r) => { const s = $('shade'); s.classList.toggle('on', on); setTimeout(r, reduceMotion ? 60 : 380); });
  function tidyRoom() { if (!room) return; room.refresh(); room.spots.forEach((s) => { s.run = () => roomSpot(s); }); }
  /* 화면이 동그랗게 닫혔다 열리는 동안 방을 바꿔요 */
  async function goRoom(id, then) {
    if (busy || (id && room && room.id === id)) return; busy = true; release(); near = null; audio.paper(); await shade(true);
    if (id && !room) { out.x = pos.x; out.z = pos.z; }
    if (id) { if (!rooms.has(id)) rooms.set(id, createRoom(id)); room = rooms.get(id); tidyRoom(); pos.x = 0; pos.z = room.d / 2 - 1.1; } else { room = null; pos.x = out.x; pos.z = out.z; viewDirty = true; }
    vel.x = vel.z = 0; footY = floorY(pos.x, pos.z); (room ? room.scene : scene).add(player.root, bits.mesh); player.root.position.set(pos.x, footY, pos.z); document.body.classList.toggle('indoors', !!room); if (social) { social.moved(); social.refresh(); }
    if (room && room.keeper && !keepers[room.keeper]) { const key = room.keeper, s = keepers[key] = new Sticker(key, guestArt[key]), [x, z] = room.at || RESIDENTS[key].at; cast.push(s); room.scene.add(s.root); s.root.position.set(x, key === 'turtle' ? 0 : .5, z);     /* 계산대 뒤에서는 발판 위에 서요 */ if (XMAS) dress(s, guestArt[key], { head: TREE_GIFT.hat }); s.spot = { x, z: z + 1.3, h: s.info.height + .5, r: 1.5, label: `${s.info.name}에게 말 걸기`, run: () => talkTo(key) }; }
    moveCamera(0); eye.copy(wantEye); look.copy(wantLook); moveCamera(0); renderer.render(room ? room.scene : scene, camera); busy = false; await shade(false); if (then) then();
  }
  const leaveRoom = (then) => goRoom(null, then);
  function enterHome(t) {
    goRoom(`home:${t.o}`, () => {
      if (t.o === me.id) { if (!t.data.items.length) tip('꾸미기를 누르면 가구를 놓을 수 있어요', 4200); return; }
      const day = today(); if (save.visit[t.o] === day) { tip(`${t.n}네 집이에요`); return; } save.visit[t.o] = day; coins(30); audio.coin(); note('coin', `${ISLAND.coin} 30개`); tip(`${t.n}네 집이에요. "놀러 와 줘서 고마워!" 쪽지와 ${ISLAND.coin} 30개가 있어요`, 4600);
    });
  }
  const TANK_NAME = { river: '강', pond: '연못', sea: '바다' };
  function roomSpot(s) {
    if (s.exit) { leaveRoom(); return; }
    if (s === room.board) { panels.show('town'); return; } if (s === room.shelfSpot || s === room.shelf2) { panels.show('buy'); return; }
    if (s.item) { const m = world.museum[s.item], it = ITEMS[s.item]; scene_({ x: s.x, z: s.z }, () => talk.say(m ? it.name : '빈 진열대', m ? [it.note, `${m.n}님이 기증했어요.`] : ['아직 비어 있어요. 어떤 것이 들어올까요?'])); return; }
    if (s.tank) { const all = Object.keys(ITEMS).filter((id) => ITEMS[id].kind === s.tank), have = all.filter((id) => world.museum[id]); scene_({ x: s.x, z: s.z }, () => talk.say(`${TANK_NAME[s.tank]} 수조`, have.length ? have.map((id) => `${ITEMS[id].name}: ${world.museum[id].n}님이 데려왔어요.`) : [`물만 찰랑찰랑. 아직 아무도 없어요.`])); }
  }

  /* ---------- 주민 ---------- */
  /* 크리스마스에는 크리스마스 얘기를 더 자주 해요 */
  const chatOf = (id) => any(XMAS && Math.random() < .7 ? XMAS_TALK[id] : RESIDENTS[id].chat);
  /* 광장 트리 밑 선물: 하루에 한 번 */
  const giftKey = `xmas-${DAY}`;
  function treeGift() {
    const { coins: n, hat } = TREE_GIFT; player.hop(.6);
    if (save.met[giftKey]) { audio.pop(); bits.burst([pos.x, 2.6, pos.z], 18, [PAPER.yellow, '#FFFDF6'], { speed: 2, life: 1.2 }); tip(DAY < '2026-12-26' ? '메리 크리스마스! 오늘 선물은 열었어요. 내일 또 와 보세요' : '메리 크리스마스! 오늘 선물은 열었어요'); return; }
    const first = !save.stash[hat]; save.met[giftKey] = 1; if (first) { addItem(hat); save.seen[hat] = save.seen[hat] || { n: 1, max: 0 }; if (!save.wear.head) save.wear.head = hat; note(hat, '산타 모자를 받았어요!'); }
    coins(n); touch(); audio.fanfare(); player.hop(.9, true); bits.burst([pos.x, 2.6, pos.z], 50, CONFETTI, { speed: 3.6, life: 1.7 }); tip(`메리 크리스마스! 선물 상자에서 ${ISLAND.coin} ${n}개가 나왔어요`, 4600);
  }

  async function talkTo(id) {
    const r = RESIDENTS[id], n = npcs[id] || keepers[id], first = !save.met[id];
    if (id === 'squirrel') { n.hop(.6); await officeTalk(n); return; }
    n.hop(.6); await scene_({ x: (n.spot.x + pos.x) / 2, z: (n.spot.z + pos.z) / 2 }, async () => {
      if (first) {
        await talk.say(id, r.first); save.met[id] = 1; touch();
        if (id === 'sheep') goalStep('sheep');
      }
      if (id === 'penguin' && !save.rod) { save.rod = 1; touch(); audio.fanfare(); player.hop(.9, true); note('rod', '낚싯대를 받았어요!'); goalStep('rod'); return; }
      if (id === 'bear') {
        const pick = await talk.say('bear', [first ? '그래서, 뭘 도와줄까?' : '어서 와! 뭘 도와줄까?'], [['sell', '팔래요'], ['buy', '살래요'], ['chat', '얘기하자'], ['bye', '다음에']]);
        if (pick === 'sell' || pick === 'buy') { panels.show(pick); return; }
        if (pick === 'chat') await talk.say('bear', chatOf(id)); return;
      }
      if (id === 'turtle' || id === 'turtle2') {
        const pick = await talk.say(id, [first ? '자, 무엇을 할까?' : id === 'turtle' ? '어서 오게나. 천천히 둘러보게.' : '왔구나! 물고기들도 반가워해.'], [['give', '기증할래요'], ['chat', '얘기하자'], ['bye', '둘러볼게요']]); if (pick === 'give') panels.show('donate', r.room); if (pick === 'chat') await talk.say(id, chatOf(id)); return;
      }
      if (id === 'hedgehog') {
        const pick = await talk.say(id, [`...솔방울 차 한 잔에 ${TEA.price}개야.`], [['tea', '차 주세요'], ['chat', '얘기하자'], ['bye', '다음에']]); if (pick === 'chat') await talk.say(id, chatOf(id)); if (pick !== 'tea') return;
        if (save.coins < TEA.price) { audio.nibble(); await talk.say(id, ['...솔방울이 모자라네. 다음에 외상 말고 와.']); return; }
        coins(-TEA.price); save.boost = Date.now() + TEA.sec * 1000; touch(); audio.fanfare(); player.hop(.8, true); bits.burst([pos.x, 2.3, pos.z], 20, ['#FFFDF6', PAPER.yellow], { speed: 2, life: 1.2 }); await talk.say(id, [`...호로록. ${TEA.sec / 60}분 동안 걸음이 빨라질 거야.`]); return;
      }
      if (!first || XMAS) await talk.say(id, first ? any(XMAS_TALK[id]) : chatOf(id));
    });
  }

  /* ---------- 마을사무소 ---------- */
  async function officeTalk(n) {
    let next = null;
    await scene_({ x: n.spot.x, z: n.spot.z - .8 }, async () => {
      if (!save.kit) {
        await talk.say('squirrel', MOVE_IN); save.kit = 1; save.met.squirrel = 1; touch(); audio.fanfare(); player.hop(.9, true); note('tent', '텐트를 받았어요!'); setTimeout(() => note('shovel', '삽을 받았어요!'), 350); setTimeout(() => note('can', '물뿌리개를 받았어요!'), 700); goalStep('office');
        next = await talk.say('squirrel', ['바로 텐트 자리를 골라 볼까요?'], [['house', '지금 고를래요'], ['bye', '둘러보고 올게요']]); if (next === 'bye') await talk.say('squirrel', ['화면의 꾸미기에서 언제든 텐트를 칠 수 있어요!']); return;
      }
      const s = stars(); if (s.stars > save.star) { const got = s.stars * 150; await talk.say('squirrel', [`축하해요! 섬 별점이 ${s.stars}개가 됐어요! 콩콩!`, `섬을 가꿔 준 선물로 ${ISLAND.coin} ${got}개를 드릴게요.`]); save.star = s.stars; coins(got); audio.fanfare(); note('coin', `${ISLAND.coin} ${got}개`); player.hop(.9, true); }
      next = await talk.say('squirrel', ['어서 오세요! 무엇을 도와드릴까요?'], [['house', myHouse() ? '이사할래요' : '텐트 칠래요'], ['town', '마을 사업'], ['errand', '오늘의 부탁'], ['chat', '얘기하자'], ['bye', '다음에']]);
      if (next === 'chat') await talk.say('squirrel', chatOf('squirrel'));
    });
    if (next === 'house') startMove(); if (next === 'town' || next === 'errand') panels.show(next);
  }
  /* 집 자리 고르기, 시설 자리 고르기: 밖으로 나가서 바로 시작해요 */
  const outdoors = (fn) => { panels.close(); if (!save.kit) { audio.nibble(); tip('먼저 다람에게 말을 걸어 입주 신고를 해 주세요'); return; } if (room) leaveRoom(fn); else fn(); };
  function startMove() { outdoors(() => { const h = myHouse(); build.start(places.townPlace, h ? h.x : pos.x, h ? h.z : pos.z + 2, 'home', (t) => t.kind === 'house'); }); }
  function startSite(f) { outdoors(() => build.start(places.townPlace, pos.x, pos.z + 2, 'home', (t) => t.kind === 'site' && t.data.f === f)); }
  /* 갇히거나 길을 잃었을 때: 마을사무소 앞으로 */
  function rescue() { panels.close(); const go = () => { goal = null; pos.x = DOORS.office.x; pos.z = DOORS.office.z + .6; audio.pop(); player.hop(.6); }; if (room) { out.x = DOORS.office.x; out.z = DOORS.office.z + .6; leaveRoom(); } else go(); }

  /* ---------- 시설: 솔방울 보태기 · 들어가기 ---------- */
  async function giveTo(t, n) { const r = t ? await giveSite(t, n) : await giveBridge(n); if (r === 'offline' || r === null) { tip(failText('offline')); return false; } coins(-n); audio.coin(); goalStep('town'); return true; }
  async function siteTalk(t) {
    const f = TOWN[t.data.f]; if (t.data.paid >= f.cost) { goRoom(t.data.f); return; }
    await scene_({ x: t.x, z: t.z + 1 }, async () => {
      const left = f.cost - t.data.paid, give = Math.min(left, save.coins), lines = [`${f.name}이 들어설 자리예요. ${f.note}`, `${ISLAND.coin} ${won(f.cost)}개 가운데 ${won(t.data.paid)}개를 모았어요.`]; if (!give) { await talk.say('공사장', [...lines, `${ISLAND.coin}을 모아서 다시 와 주세요!`]); return; }
      const pick = await talk.say('공사장', lines, [['all', `${won(give)}개 내기`], ...(give > 200 ? [['some', '100개만 내기']] : []), ['no', '다음에']]); if (pick === 'no') return; const n = pick === 'all' ? give : 100; if (await giveTo(t, n) && !isOpen(t.data.f)) tip(`고마워요! 이제 ${won(left - n)}개 남았어요`);
    });
  }

  /* ---------- 밭 ---------- */
  let lastSeed = '';
  async function fieldWork(t) {
    if (!t) return; const c = cropOf(t.data), mine = t.o === me.id, at = [t.x, .6, t.z];
    if (!c) {
      if (!mine) { tip(`${t.n}님의 밭이에요`); return; } const bag = Object.keys(save.stash).filter((id) => ITEMS[id] && ITEMS[id].kind === 'seed'); if (!bag.length) { audio.nibble(); tip('씨앗이 없어요! 곰실 상점에서 사 오세요'); return; }
      let seed = bag.length === 1 ? bag[0] : ''; bag.sort((a, b) => (b === lastSeed) - (a === lastSeed)); if (!seed) { await scene_({ x: t.x, z: t.z }, async () => { seed = await talk.say('밭', ['어떤 씨앗을 심을까요?'], [...bag.map((id) => [id, `${ITEMS[id].name.replace(' 씨앗', '')} (${countOf(id)})`]), ['no', '다음에']]); }); if (!seed || seed === 'no') return; }
      lastSeed = seed; if (!spend(seed)) return; audio.pop(); player.hop(.35); bits.burst(at, 10, ['#B07B4F', '#7CCB6A'], { speed: 1.6, life: .8 }); const r = await edit({ op: 'sow', id: t.id, c: ITEMS[seed].crop }); if (r === 'ok') goalStep('farm'); else { addItem(seed); tip(failText(r)); } return;
    }
    if (c.ripe) {
      if (!mine) { tip(`${t.n}님의 ${josa(ITEMS[t.data.c].name, '이', '가')} 다 익었어요`); return; } const id = t.data.c, n = t.data.b ? 3 : 2, by = t.data.b; if (!roomFor(id)) { bagFull(); return; }
      const r = await edit({ op: 'reap', id: t.id }); if (r !== 'ok') { tip(failText(r)); return; } for (let i = 0; i < n; i++) collect(id); player.hop(.6); bits.burst(at, 18, [PAPER.yellow, '#7CCB6A', '#FFFDF6'], { speed: 2.4, life: 1.1 }); if (by) tip(`${josa(by, '이', '가')} 물을 줘서 하나 더 열렸어요!`); return;
    }
    if (!t.data.w) {
      if (!save.kit) { tip('물뿌리개가 필요해요! 마을사무소에서 입주 신고를 하면 받을 수 있어요'); return; } audio.splash(); player.hop(.3); for (let i = 0; i < 18; i++) bits.add([t.x + (Math.random() - .5) * .9, 1.5, t.z + (Math.random() - .5) * .7], [(Math.random() - .5) * .6, 0, 0], ['#8ACBF1', '#DDF2FC'][i % 2], { life: .8, size: .9, gravity: 6 });
      const r = await edit({ op: 'water', id: t.id }); if (r !== 'ok') { tip(failText(r)); return; } if (!mine) { coins(10); note('coin', `${ISLAND.coin} 10개`); tip(`${t.n}님의 밭에 물을 줬어요. 고마워할 거예요!`); return; }
    }
    const k = cropOf((world.things.get(t.id) || t).data); if (k) tip(`${ITEMS[t.data.c].name} 자라는 중! ${k.left > 60 ? `${Math.ceil(k.left / 60)}분` : `${Math.ceil(k.left)}초`} 남았어요`);
  }

  /* ---------- 우리 집 · 놀러 가기 ---------- */
  async function homeTalk(t) {
    if (t.o !== me.id) { enterHome(t); return; } let pick = null;
    await scene_({ x: t.x, z: t.z + 1 }, async () => { pick = await talk.say('우리 집', ['무엇을 할까요?'], [['in', '들어가기'], ['home', '집 고치기'], ['move', '이사하기'], ['no', '다음에']]); });
    if (pick === 'in') enterHome(t); if (pick === 'home') panels.show('home'); if (pick === 'move') startMove();
  }
  /* 집을 놓으면 그 앞에 서요 */
  function onHouse(first) {
    const h = myHouse(); if (!h) return; for (const [dx, dz] of [[0, 2.5], [2.6, 1.8], [-2.6, 1.8], [0, 3.4], [0, -2.6]]) { const p = { x: h.x + dx, z: h.z + dz }; if (walkable(p.x, p.z)) { pos.x = p.x; pos.z = p.z; break; } }
    audio.fanfare(); player.hop(1, true); goalStep('home'); setTimeout(() => tip(first ? '텐트를 쳤어요! 이제 안에 들어가고, 색도 바꿀 수 있어요' : '이사 완료! 새 자리가 마음에 드나요?', 4600), first ? 4600 : 300);
  }

  /* ---------- 다리 놓기 ---------- */
  let opening = false;
  const bridgeTalk = () => scene_({ x: PLACE.bridge.x - 2.5, z: 3 }, async () => {
    const left = BRIDGE_COST - world.bridge, give = Math.min(left, save.coins);
    const lines = [`섬 친구들이 다 같이 ${ISLAND.coin} ${won(BRIDGE_COST)}개를 모으면 다리가 놓여요. 지금까지 ${won(world.bridge)}개 모았어요.`];
    if (!give) { await talk.say('다리 공사장', [...lines, `${ISLAND.coin}을 모아서 다시 와 주세요!`]); return; }
    const pick = await talk.say('다리 공사장', lines, [['all', `${won(give)}개 내기`], ...(give > 200 ? [['some', '100개만 내기']] : []), ['no', '다음에']]);
    if (pick === 'no') return;
    const n = pick === 'all' ? give : 100; opening = true; const r = await giveBridge(n); if (r === 'offline') { opening = false; tip('지금은 연결이 안 돼요. 잠시 뒤에 다시 해 주세요'); return; }
    coins(-n); audio.coin(); goalStep('town'); drawGoal();
    if (!bridgeBuilt()) { opening = false; tip(`고마워요! 이제 ${won(BRIDGE_COST - world.bridge)}개 남았어요`); return; }
    focusOn = { x: PLACE.bridge.x, z: 4, far: true };
    await wait(500); land.bridge.set(true); opening = false; const b = land.bridge.built; audio.fanfare();
    for (let i = 0; i < 4; i++) setTimeout(() => { audio.knock(); bits.burst([PLACE.bridge.x - 2.5 + i * 1.7, 1, 3], 26, CONFETTI, { speed: 4, life: 1.8 }); }, i * 180);
    await tween(reduceMotion ? .05 : .9, (t) => { b.scale.y = Math.max(.02, 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)); }); b.scale.y = 1; player.hop(1, true);
    await talk.say('다리 공사장', ['짜잔! 동쪽 다리가 놓였어요!', '이제 꽃들판으로 건너갈 수 있어요.']); goalStep('bridge');
  });

  /* ---------- 비행기: 이벤트 섬(생일 마을)으로 ---------- */
  const planeTalk = () => scene_({ x: 2.4, z: 28 }, async () => {
    const go = await talk.say('설아호', [`${EVENT_ISLAND.name}(${EVENT_ISLAND.note})로 날아갈까요?`], [['go', '출발!'], ['no', '아직이요']]);
    if (go !== 'go') return;
    leaving = true; save.pos = null; flush(); document.body.classList.add('on-cover');
    focusOn = followPlane(plane, 27.5);
    await takeOff({ plane, player, tween, audio, bits, text: `${EVENT_ISLAND.name}로 가는 중...`, url: `${EVENT_ISLAND.url}&who=${save.who}` });
  });

  const town = createTown({ scene, land, onHome: homeTalk, onSite: siteTalk, onField: fieldWork, onShake: shakeTree, onBoard: () => panels.show('board'), viewDirty() { viewDirty = true; } });
  const places = createPlaces({ scene, town, tip, coins, audio, goalStep, onHouse, getRoom: () => room, onSite(f) { audio.fanfare(); tip(`${TOWN[f].name} 자리를 정했어요! 다 같이 ${ISLAND.coin}을 모으면 문을 열어요`, 5000); }, onWork() { drawGoal(); } });
  const build = createBuild({ audio, tip, groundAt, onOpen() { release(); near = null; drawPrompt(); }, onClose() { drawPrompt(); canvasEl.focus({ preventScroll: true }); } });
  function openBuild(tab, first) {
    if (!save.kit) { audio.nibble(); tip('먼저 마을사무소에 들어가 입주 신고를 해 주세요'); return; }
    if (room) { if (room.homeOwner !== me.id) { audio.nibble(); tip('꾸미기는 밖이나 우리 집 안에서 할 수 있어요'); return; } if (tab === 'tree') { audio.nibble(); tip('나무는 밖에서 심을 수 있어요'); return; } audio.paper(); build.start(places.homePlace, 0, 0, 'decor', first); return; }
    audio.paper(); build.start(places.townPlace, pos.x, pos.z, tab || (myHouse() ? 'move' : 'home'), first || (myHouse() ? null : (t) => t.kind === 'house'));
  }
  function toggleBuild() { if (build.on) build.close(); else if (free()) openBuild(); }
  const worldChanged = () => {
    const fresh = town.sync(); tidyRoom();
    things.forEach((t) => { if (t.zone && town.covered(t.x, t.z)) { removeThing(t); const w = zoneOf(t.zone); w.n = Math.max(0, w.n - 1); w.at = now(); } });
    if (!firstWorld) fresh.forEach((b) => { if (!room && Math.abs(b.x - pos.x) < 40) bits.burst([b.x, 2.2, b.z], 50, CONFETTI, { speed: 4.2, life: 1.8 }); if (b.t.k === 'site' && b.size === 2 && b.pop) { audio.fanfare(); setTimeout(() => tip(`짜잔! ${josa(TOWN[b.t.data.f].name, '이', '가')} 문을 열었어요!`, 5000), 1500); } });
    if (bridgeBuilt() && !opening) { if (!land.bridge.on) { land.bridge.set(true); if (!firstWorld) { audio.fanfare(); tip('짜잔! 다 같이 모은 솔방울로 동쪽 다리가 놓였어요!'); } } if (!save.goals.bridge && save.goals.office) { if (firstWorld) { save.goals.bridge = 1; touch(); } else goalStep('bridge'); } }
    firstWorld = false; drawGoal(); panels.refresh(); build.redraw();
  };
  watchWorld(worldChanged);
  let firstWorld = true;
  setInterval(() => { if (!document.hidden && world.mode !== 'device') loadWorld(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadWorld(); });

  const spots = [
    { ...PLACE.plane, h: 3.2, r: 5, label: '비행기 타기', weak: true, run: planeTalk },
    { x: PLACE.bridge.x - 3.3, z: 3, h: 2.6, r: 2.6, label: '다리 공사 돕기', on: () => !bridgeBuilt(), run: bridgeTalk },
    { ...DOORS.shop, h: 2.7, r: 1.7, label: '곰실 상점 들어가기', run: () => goRoom('shop') }, { ...DOORS.office, h: 3.1, r: 1.9, label: '마을사무소 들어가기', run: () => goRoom('office') },
    ...land.rocks.map((r) => ({ x: r.x, z: r.z, h: 1.7, r: 2.2, label: '바위 두드리기', run: () => hitRock(r) })),
    ...(xmas ? [{ ...xmas.tree, h: 3.4, r: 3.2, weak: true, get label() { return save.met[giftKey] ? '트리 구경하기' : '선물 열어 보기'; }, run: treeGift }] : []),
    ...schools
  ];

  /* ---------- 애니메이션 도우미 ---------- */
  const tweens = new Set();
  const tween = (sec, fn) => new Promise((done) => tweens.add({ t: 0, sec, fn, done }));

  /* ---------- 조작 (생일 마을과 같아요) ---------- */
  const keys = new Set();
  const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  let goal = null, near = null, press = null, zoom = 1, zoomGoal = 1, pinch = null;
  const stick = { on: false, x: 0, y: 0 }, touches = new Map(), ZOOM = { min: .58, max: 2.2 };
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  function release() { keys.clear(); goal = null; press = null; stick.on = false; stick.x = stick.y = 0; $('stick').classList.remove('on'); }
  const free = () => mode === 'play' && !busy && !panels.open && !build.on;
  /* 낚시 중이거나 물고기를 보고 있을 때는 어디를 눌러도 돼요 */
  function reel() {
    if (endCatch) { endCatch(); return true; }
    if (fishing && (fishing.phase === 'wait' || fishing.phase === 'bite') && fishing.pull) { fishing.pull(); return true; }
    return !!fishing;
  }
  function act() {
    if (mode === 'fly') { skipFlight(); return; }
    if (reel()) return;
    if (talk.open) { talk.next(); return; }
    if (!free()) return;
    if (near) { const s = near; goal = null; s.run(); } else if (player.hop(1)) audio.pop();
  }
  addEventListener('keydown', (e) => {
    if (build.on && !panels.open && !(e.target.closest && e.target.closest('input, textarea')) && !(['Space', 'Enter'].includes(e.code) && e.target.closest('button'))) { if (build.key(e.code, KEYMAP[e.code])) e.preventDefault(); return; }
    if (free() && !e.repeat && e.code === 'KeyT' && !e.target.closest('input, textarea')) { e.preventDefault(); social.toggle(true); return; }
    if (panels.open || (e.target.closest && e.target.closest('input, textarea, button'))) return;
    if (KEYMAP[e.code]) { if (free()) { keys.add(KEYMAP[e.code]); goal = null; } e.preventDefault(); }
    else if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) act(); }
    else if (free() && !e.repeat && e.code === 'KeyB') panels.show('bag');
    else if (free() && !e.repeat && e.code === 'KeyC') panels.show('craft');
    else if (free() && !e.repeat && e.code === 'KeyM') panels.show('map');
    else if (free() && !e.repeat && e.code === 'KeyF') toggleBuild();
  });
  addEventListener('keyup', (e) => keys.delete(KEYMAP[e.code])); addEventListener('blur', release);

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
  function groundAt(cx, cy) {
    v2.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2); ray.setFromCamera(v2, camera);
    const { origin: o, direction: d } = ray.ray; if (d.y > -.02) return null;
    let y = 0, t = 0; for (let i = 0; i < 6; i++) { t = (y - o.y) / d.y; y = -bendDrop(o.z + d.z * t, camera.position.z); }
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }
  function project(x, y, z) { v3.set(x, y - bendDrop(z, camera.position.z), z).project(camera); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, ahead: v3.z < 1 }; }
  const allSpots = () => (room ? [...room.spots, ...(room.keeper && keepers[room.keeper] ? [keepers[room.keeper].spot] : []), ...(social ? social.spots : [])] : [...Object.values(npcs).map((n) => n.spot), ...spots, ...town.spots, ...(social ? social.spots : []), ...things]).filter((s) => (!s.on || s.on()) && Math.abs(s.x - pos.x) < 40);
  function spotAt(cx, cy) {
    let best = null, score = 1;
    allSpots().forEach((s) => {
      const low = project(s.x, 0, s.z), top = project(s.x, s.h * .8, s.z), tall = low.y - top.y; if (!low.ahead || tall < 8) return;
      const dy = cy < top.y ? top.y - cy : cy > low.y ? cy - low.y : 0, d = Math.hypot(Math.abs(cx - low.x) / (tall * .55), dy / (tall * .3)) + (s.weak ? .15 : 0);
      if (d < score) { score = d; best = s; }
    });
    return best;
  }
  const aim = (e) => { const s = spotAt(e.clientX, e.clientY); return s ? { spot: s, x: s.x, z: s.z } : groundAt(e.clientX, e.clientY); };
  canvasEl.addEventListener('pointerdown', (e) => {
    canvasEl.focus({ preventScroll: true });
    if (mode === 'fly') { skipFlight(); return; }
    if (e.pointerType === 'touch') {
      if (e.isPrimary) { touches.clear(); pinch = null; } touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2 && (free() || build.on)) { build.up(); release(); pinch = { d: spread(), z: zoom }; zoomGoal = zoom; return; } if (touches.size > 1) return;
    }
    if (reel()) return;
    if (talk.open) { talk.next(); return; }
    if (build.on && !panels.open) { try { canvasEl.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } if (e.button === 2) build.turn(); else build.down(e); return; }
    if (!free() || press) return;
    try { canvasEl.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', moved: false };
    if (!press.touch) { goal = aim(e); press.drag = !(goal && goal.spot); }
  });
  canvasEl.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) { if (touches.size === 2) zoomGoal = clamp(pinch.z * pinch.d / spread(), ZOOM.min, ZOOM.max); return; }
    if (build.on) { build.move(e); return; }
    if (!press || e.pointerId !== press.id) { if (free() && e.pointerType === 'mouse') canvasEl.style.cursor = spotAt(e.clientX, e.clientY) ? 'pointer' : ''; return; }
    if (press.touch) {
      const dx = e.clientX - press.x, dy = e.clientY - press.y, d = Math.hypot(dx, dy); if (!press.moved && d < 9) return;
      press.moved = true; goal = null; const k = Math.min(1, d / 48), s = $('stick'); stick.on = true; stick.x = dx / d * k; stick.y = dy / d * k;
      s.classList.add('on'); s.style.left = `${press.x}px`; s.style.top = `${press.y}px`; s.firstElementChild.style.transform = `translate(${stick.x * 40}px, ${stick.y * 40}px)`;
    } else if (press.drag) { const g = groundAt(e.clientX, e.clientY); if (g) goal = g; }
  });
  const lift = (e) => {
    touches.delete(e.pointerId); if (pinch) { if (!touches.size) pinch = null; return; }
    if (build.on) { build.up(); return; }
    if (!press || e.pointerId !== press.id) return;
    if (press.touch && !press.moved && e.type === 'pointerup') goal = aim(e);
    press = null; stick.on = false; stick.x = stick.y = 0; $('stick').classList.remove('on');
  };
  canvasEl.addEventListener('pointerup', lift); canvasEl.addEventListener('pointercancel', lift);
  canvasEl.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'play') zoomGoal = clamp(zoomGoal * (1 + Math.sign(e.deltaY) * .09), ZOOM.min, ZOOM.max); }, { passive: false });
  ['gesturestart', 'gesturechange'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
  $('actBtn').addEventListener('click', act); $('prompt').addEventListener('click', act);
  $('musicBtn').addEventListener('click', () => audio.toggle());
  $('skyBtn').addEventListener('click', () => { moodName = moodName === 'day' ? 'dusk' : 'day'; document.body.classList.toggle('day', moodName === 'day'); $('skyBtn').setAttribute('aria-label', moodName === 'day' ? '저녁으로 바꾸기' : '낮으로 바꾸기'); });
  canvasEl.addEventListener('contextmenu', (e) => e.preventDefault()); $('buildBtn').addEventListener('click', toggleBuild);
  $('dock').addEventListener('click', (e) => { const b = e.target.closest('[data-panel]'); if (b && free()) panels.show(b.dataset.panel); });
  $('goal').addEventListener('click', () => { if (free()) panels.show('map'); });

  /* ---------- 움직임 ---------- */
  let stuck = 0, trapped = 0, routedAt = -9;
  /* 걸어 다닐 수 있는 곳과 부딪히는 것들. 걷기와 길 찾기는 walk.js에 있어요 */
  const walk = createWalk(() => {
    if (room) { const k = room.keeper && keepers[room.keeper]; return { key: room.id + room.w, x0: -room.w / 2, x1: room.w / 2, z0: -room.d / 2, z1: room.d / 2, list: k ? [...room.colliders, { x: k.root.position.x, z: k.root.position.z, r: .4 }] : room.colliders, canWalk, home: [0, room.d / 2 - .8] }; }
    return { key: `out${land.bridge.on ? 1 : 0}`, x0: -41, x1: 41, z0: -28, z1: 32.4, list: [...land.colliders, ...town.colliders, ...Object.values(npcs).map((n) => ({ x: n.spot.x, z: n.spot.z, r: .36 }))], canWalk, home: [DOORS.office.x, DOORS.office.z + .6] };
  });
  /* 눌러서 가기: 곧장 갈 수 있으면 곧장, 막혔으면 돌아가는 길로 */
  function steer() {
    const moved = goal.to && Math.hypot(goal.to.x - goal.x, goal.to.z - goal.z) > .8;
    if (!goal.path || moved) {
      if (walk.clear(pos.x, pos.z, goal.x, goal.z)) { goal.path = [{ x: goal.x, z: goal.z }]; goal.to = { x: goal.x, z: goal.z }; }
      else if (clock - routedAt > .2) { routedAt = clock; goal.path = walk.route(pos.x, pos.z, goal.x, goal.z); goal.to = { x: goal.x, z: goal.z }; }
      else return goal.path && goal.path[0] || goal;
    }
    walk.pass(pos, goal.path);
    return goal.path[0] || null;
  }
  let footY = 0;
  function movePlayer(dt) {
    let ix = 0, iz = 0;
    if (free()) {
      if (stick.on) { ix = stick.x; iz = stick.y; }
      else if (keys.size) { ix = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); iz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0); const l = Math.hypot(ix, iz) || 1; ix /= l; iz /= l; }
      else if (goal) {
        if (goal.spot && goal.spot.on && !goal.spot.on() && !goal.spot.auto) goal = null;
        else {
          if (goal.spot) { goal.x = goal.spot.x; goal.z = goal.spot.z; }
          const d = Math.hypot(goal.x - pos.x, goal.z - pos.z);
          if (goal.spot && d < goal.spot.r * .92) { const s = goal.spot; goal = null; vel.x *= .2; vel.z *= .2; s.run(); }
          else if (d < .25) goal = null;
          else { const t = steer(), dx = t ? t.x - pos.x : 0, dz = t ? t.z - pos.z : 0, q = Math.hypot(dx, dz); if (!t || goal.path && goal.path.length < 2 && q < .25) goal = null; else { const k = goal.path && goal.path.length > 1 ? 1 : Math.min(1, q / .9); ix = dx / q * k; iz = dz / q * k; } }
        }
      }
    }
    const grip = 1 - Math.exp(-dt * 13), top = (save.shoes ? 7.4 : 5.8) * (save.boost > Date.now() ? MEAL.speed : 1);
    vel.x += (ix * top - vel.x) * grip; vel.z += (iz * top - vel.z) * grip;
    const power = Math.hypot(ix, iz), bx = pos.x, bz = pos.z, p = walk.step(pos, vel.x, vel.z, dt, power ? ix / power : 0, power ? iz / power : 0, power);
    pos.x = p.x; pos.z = p.z;
    const gone = Math.hypot(pos.x - bx, pos.z - bz) / Math.max(dt, .001), speed = Math.min(Math.hypot(vel.x, vel.z), gone * 1.2);
    /* 사방이 막혀 갇혔으면 밖으로 폴짝 */
    trapped = power > .3 && gone < .4 ? trapped + dt : 0;
    if (trapped > .9) { trapped = 0; const out = walk.escape(pos.x, pos.z); if (out) { pos.x = out.x; pos.z = out.z; goal = null; vel.x = vel.z = 0; player.hop(1); audio.pop(); tip('길이 막혀 있어서 폴짝 뛰어나왔어요'); } }
    if (goal && !press) { stuck = gone < 1 ? stuck + dt : 0; if (stuck > .5) { const s = goal.spot; if (s && Math.hypot(s.x - pos.x, s.z - pos.z) < s.r) { goal = null; s.run(); } goal = null; stuck = 0; } }
    if (room && !busy && vel.z > 1.5 && Math.abs(pos.x) < .9 && pos.z > room.d / 2 - .42) { leaveRoom(); return; }
    const stepped = player.update(dt, speed, vel.x / 5, clock); footY += (floorY(pos.x, pos.z) - footY) * Math.min(1, dt * 14); player.root.position.set(pos.x, footY, pos.z);
    if (stepped) { audio.step(false); if (!room && (onSand(pos.x, pos.z) || XMAS && Math.abs(pos.x) > 1.4 && Math.hypot(pos.x / 7.2, (pos.z - 4) / 4.8) > 1) && pos.z < 26) prints.add(pos.x, pos.z, vel.x, vel.z); }
  }
  function updateThings(dt) {
    things.forEach((t) => {
      if (t.held) return;
      const age = clock - t.born, m = t.mesh;
      if (t.fall && age < .75) { const q = age / .45; m.position.y = groundY(t.x, t.z) + (q < 1 ? t.fall * (1 - q * q) : Math.sin((q - 1) / .67 * Math.PI) * .3); m.rotation.z = (1 - Math.min(1, q)) * 2; return; }
      m.position.y = groundY(t.x, t.z); m.rotation.z = Math.sin(clock * 1.6 + t.ph) * .05; const s = (t.size || .85) * (t.zone && age < .5 ? smooth(age / .5) : 1); m.scale.setScalar(Math.max(.01, s)); m.visible = Math.abs(t.x - look.x) < view.half && t.z > view.far;
      if (t.auto && mode === 'play' && !room && Math.hypot(t.x - pos.x, t.z - pos.z) < 1.15) { if (roomFor(t.id)) { collect(t.id); removeThing(t); } else bagFull(); }
    });
  }

  function findNear() {
    near = null; if (!free()) return;
    let best = 9; allSpots().forEach((s) => { const far = Math.hypot(s.x - pos.x, s.z - pos.z) / s.r; if (far >= 1) return; const d = far + (s.weak ? .25 : 0); if (d < best) { best = d; near = s; } });
  }
  const promptEl = $('prompt'), actEl = $('actBtn');
  let shownLabel = null, forced = null;
  function actLabel(text, idle, hot) { forced = text; actEl.classList.toggle('hot', !!hot); if (text) { actEl.firstElementChild.textContent = text; actEl.classList.toggle('idle', !!idle); } else shownLabel = undefined; }
  function drawPrompt() {
    const label = near ? near.label : null;
    if (label !== shownLabel) {
      shownLabel = label; promptEl.hidden = !label; promptEl.replaceChildren(); if (label) { const k = document.createElement('kbd'); k.textContent = 'Space'; promptEl.append(k, label); }
      if (!forced) { actEl.firstElementChild.textContent = label ? (label.length > 5 ? label.split(' ').slice(-2).join(' ') : label) : '점프'; actEl.classList.toggle('idle', !label); }
    }
    if (!$('bang').hidden) { const p = project(pos.x, 2.5, pos.z); $('bang').style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`; }
    if (!label) return;
    const p = project(near.x, near.h, near.z), w = promptEl.offsetWidth / 2 + 8;
    promptEl.style.transform = `translate(${clamp(p.x, w, innerWidth - w).toFixed(1)}px, ${clamp(p.y - 14, innerHeight < 480 ? 84 : 128, innerHeight - 60).toFixed(1)}px) translate(-50%, -100%)`;
  }

  /* ---------- 카메라 ---------- */
  const look = new THREE.Vector3(0, 2, 26), eye = new THREE.Vector3(0, 7, 43), wantLook = new THREE.Vector3(), wantEye = new THREE.Vector3();
  let aspect = 1, camSpeed = 7;
  const view = { x: 0, half: 30, near: 50, far: -50 }; let viewDirty = true, viewX = 999, viewZ = 999;
  function resize() { aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = aspect; camera.fov = aspect < .8 ? 50 : 40; camera.updateProjectionMatrix(); viewDirty = true; }
  addEventListener('resize', resize);
  function cameraFor(t, z, far) {
    if (room) { const q = clamp(z, .62, 1.35) * (aspect < .8 ? 1.12 : 1), wide = Math.tan(camera.fov * Math.PI / 360) * 10.8 * q * aspect, lim = Math.max(0, room.w / 2 - wide + .5); wantLook.set(clamp(t.x, -lim, lim), build.on ? .2 : 1.2, build.on ? .9 : -.5 + t.z * .22); wantEye.set(wantLook.x, wantLook.y + 4.4 * q, wantLook.z + 10 * q); return; }
    const tall = aspect < .8 ? 1.12 : 1, x = clamp(t.x, -33, 33);
    wantLook.set(x, 1.75 + (far ? .2 : focusOn ? -.6 : 0) + (t.up || 0), t.z - 1); wantEye.set(x, 2.6 + 5.2 * z * tall + (z > 1.4 ? (z - 1.4) * 5 : 0), t.z + 14 * z * tall);
  }
  function moveCamera(dt) {
    if (mode === 'fly') {
      const p = plane.root.position, q = smooth((flyT - .5) / .5); cameraFor(PLACE.dock, 1);
      const hx = wantLook.x, hy = wantLook.y, hz = wantLook.z; wantLook.set(p.x * .75, 2 + (p.y + 1.3) * .55, clamp(p.z, 4, 34)).lerp(v3.set(hx, hy, hz), q * .8);
      wantEye.lerp(v3.set(p.x * .35, 10, 50), 1 - q); const k = 1 - Math.exp(-dt * 3.2); eye.lerp(wantEye, k); look.lerp(wantLook, k);
    } else {
      camSpeed += ((focusOn ? 4 : 7) - camSpeed) * Math.min(1, dt * .8); zoom += (zoomGoal - zoom) * Math.min(1, dt * 4);
      if (build.on) { const f = build.focus, q = Math.max(zoom, .95); cameraFor(room ? f : { x: f.x, z: f.z + 2.6 + clamp(build.cover - .25, 0, .2) * 30 }, room ? zoom : q, true); if (!room) wantEye.y += 4.2 * q; const e = 1 - Math.exp(-dt * 7); eye.lerp(wantEye, e); look.lerp(wantLook, e); }
      else { cameraFor(focusOn || pos, focusOn ? (focusOn.far ? Math.max(.95, Math.min(zoom, 1.25)) : .8) : zoom, focusOn && focusOn.far); const q = 1 - Math.exp(-dt * camSpeed); eye.lerp(wantEye, q); look.lerp(wantLook, q); }
    }
    camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld(); if (room) return;
    const H = land.heaven, pitch = Math.atan2(look.y - eye.y, eye.z - look.z); H.group.position.set(eye.x * .94, eye.y, eye.z); H.group.rotation.x = clamp(pitch + .285, -.5, .04);
    H.uniforms.shift.value = Math.max(0, pitch + .285 - .04) / (camera.fov * Math.PI / 180); H.uniforms.slide.value = eye.x * .012; H.uniforms.aspect.value = aspect;
    const narrow = clamp(aspect / 1.6, .3, 1.1); H.moon.position.x = H.halo.position.x = 15.5 * narrow; H.moon.position.y = H.halo.position.y = aspect < .8 ? -2.5 : 1.4;
    const dist = clamp(Math.abs(wantEye.z - wantLook.z) - 1, 7, 40); scene.fog.near += ((mode === 'fly' ? 44 : dist * 2.11) - scene.fog.near) * Math.min(1, dt * 5); scene.fog.far = scene.fog.near + 48;
    sun.target.position.set(look.x, 0, look.z - 3); sun.position.set(look.x - 11, 22, look.z + 13);
    /* 화면에 들어올 만한 나무와 꽃만 골라 그려요 */
    view.half = (eye.z - look.z + 34) * Math.tan(camera.fov * Math.PI / 360) * Math.max(aspect, .7) + 5; view.x = look.x; view.near = eye.z + 3; view.far = eye.z - 62;
    if (viewDirty || Math.abs(viewX - look.x) > 2 || Math.abs(viewZ - eye.z) > 2 || clock < shaking) { viewDirty = false; viewX = look.x; viewZ = eye.z; land.flocks.forEach((f) => f.update(view)); }
  }

  /* 캐릭터 앞을 가린 집이나 나무는 캐릭터 둘레만 비쳐 보이게 (paper.js의 SEE) */
  function seeThrough() {
    if (!player || mode !== 'play' || build.on || leaving) { SEE.w = 0; return; }
    camera.updateMatrixWorld(); const y = player.root.position.y, drop = room ? 0 : bendDrop(pos.z, camera.position.z), h = renderer.domElement.height, w = renderer.domElement.width;
    v3.set(pos.x, y + 1 - drop, pos.z).applyMatrix4(camera.matrixWorldInverse); const far = -v3.z; if (far < 1) { SEE.w = 0; return; }
    v3.applyMatrix4(camera.projectionMatrix); SEE.set((v3.x + 1) / 2 * w, (v3.y + 1) / 2 * h, far + (y + 1) * camera.matrixWorldInverse.elements[6] - .2, 1.75 / far / Math.tan(camera.fov * Math.PI / 360) * h / 2);
  }

  /* ---------- 비행기로 도착 ---------- */
  const route = landingRoute(DOCK), fly = { yaw: 1.2, roll: 0 }, FLY = 6.2;
  let flyT = 0, splashed = false, landed = true, offing = false;
  function restPlane() { const p = plane.root.position; p.set(DOCK[0], WATER + Math.sin(clock * 1.5) * .07, DOCK[2]); plane.root.rotation.set(Math.sin(clock * 1.1) * .015, Math.PI, Math.sin(clock * 1.3 + 1) * .025); }
  function updatePlane(dt) {
    if (leaving) return;
    if (landed) { restPlane(); return; }
    flyT = Math.min(1, flyT + dt / FLY); const w = flyAlong(plane, route, 1 - Math.pow(1 - flyT, 1.7), dt, fly); plane.prop.rotation.z += dt * (34 - 24 * flyT);
    if (w && !splashed) { splashed = true; audio.splash(); [-1.4, 1.4].forEach((q) => bits.burst([plane.root.position.x + q, WATER + .5, plane.root.position.z], 34, ['#FFFFFF', '#DCEBFF', '#B2D0F7'], { speed: 6, up: 5, life: 1.4 })); }
    if (w && flyT < .95) spray(bits, plane, fly.yaw, dt, (1 - flyT) * 3);
    if (flyT >= 1) { landed = true; stepOff(); }
  }
  const seatAt = () => { plane.root.updateMatrixWorld(); return v3.copy(plane.seat).applyMatrix4(plane.root.matrixWorld); };
  async function stepOff() {
    if (offing) return; offing = true; $('skipBtn').hidden = true; restPlane(); const from = seatAt().clone(); audio.pop();
    await tween(.75, (t) => { const q = smooth(t); player.root.position.set(from.x + (pos.x - from.x) * q, from.y * (1 - q) + .02 + Math.sin(t * Math.PI) * 1.9, from.z + (pos.z - from.z) * q); player.body.rotation.y = t * 6.283; });
    audio.step(false); bits.burst([pos.x, .3, pos.z], 24, ['#FFFDF6', PAPER.yellow, PAPER.pink], { speed: 2.6, life: 1 }); mode = 'play'; offing = false; camSpeed = 1.8; player.hop(.6); document.body.classList.remove('on-cover'); welcome();
  }
  function skipFlight() { if (mode !== 'fly' || landed) return; audio.planeStop(); landed = true; flyT = 1; cameraFor(PLACE.dock, 1); eye.copy(wantEye); look.copy(wantLook); stepOff(); }
  $('skipBtn').addEventListener('click', skipFlight);
  function welcome() {
    if (Object.keys(save.goals).length) { tip(XMAS ? '메리 크리스마스! 종이섬에 돌아왔어요' : '종이섬에 돌아왔어요!'); return; }
    tip(`${XMAS ? '메리 크리스마스! ' : ''}${ISLAND.name}에 온 걸 환영해요!`, 3600);
    setTimeout(() => { if (free()) tip(touchDevice ? '화면을 밀어서 걷고, 궁금한 걸 톡 눌러 보세요' : '방향키나 마우스로 걷고, 스페이스로 말을 걸어 보세요', 5000); }, 3900);
  }

  /* ---------- 매 프레임 ---------- */
  let last = performance.now(), slow = 0, frames = 0, posAt = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const raw = (t - last) / 1000; last = t; const dt = Math.min(raw, mode === 'play' && !leaving ? .05 : .12); clock += dt;
    tweens.forEach((w) => { w.t = Math.min(1, w.t + dt / w.sec); w.fn(w.t); if (w.t >= 1) { tweens.delete(w); w.done(); } });
    applyMood(Math.min(1, dt * 2.5)); if (xmas && !room) xmas.update(dt, clock, look, mood.glow); land.water.update(clock, look); land.sails.rotation.z = -clock * .6;
    town.trees.forEach((q) => { if (q.shake > 0) { q.shake = Math.max(0, q.shake - dt * 1.4); q.tilt = Math.sin(q.shake * 26) * .12 * q.shake; q.fruit.tilt = q.tilt; } });
    land.rocks.forEach((r) => { if (r.bounce > 0) { r.base = r.base || r.s; r.bounce = Math.max(0, r.bounce - dt * 4); r.s = r.base * (1 - Math.sin(r.bounce * Math.PI) * .12); } });
    land.heaven.clouds.forEach((c, i) => { c.position.x = c.userData.x + Math.sin(clock * .05 + i * 2) * 2.5; c.rotation.z = Math.sin(clock * .4 + i) * .015; });
    updatePlane(dt); updateFish(dt); town.frame(dt, view); build.frame(dt, aspect); if (player) player.root.visible = !(room && build.on); if (room) room.update(dt, clock); if (social) social.update(dt, clock);
    if (player) {
      if (leaving) { /* 비행기가 데려가요 */ } else if (mode === 'fly') { if (!offing) { player.update(dt, 0, 0, clock); if (player.ghost) player.ghost.visible = false; player.root.position.copy(seatAt()); player.body.rotation.z += fly.roll * .5; } } else movePlayer(dt);
      [...Object.values(npcs), ...Object.values(keepers)].forEach((n) => { if (talk.open && $('talkName').textContent === n.info.name && $('talkNext').hidden) n.talking = .1; n.update(dt, 0, 0, clock); if (!busy && Math.random() < dt * .06) n.hop(.4); });
      grow(); updateThings(dt); findNear(); drawPrompt(); prints.update(dt); updateRod(dt); drawCoins(dt);
      if (mode === 'play' && !leaving && clock > posAt) { posAt = clock + 3; const p = here(); if (!save.pos || Math.hypot(save.pos[0] - p.x, save.pos[1] - p.z) > .5) { save.pos = [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]; touch(); } }
    }
    moveCamera(dt); bits.update(dt); seeThrough(); renderer.render(room ? room.scene : scene, camera);
    if (mode === 'play' && !document.hidden) { if (raw > .2) return; slow += raw > .031 ? 1 : 0; if (++frames >= 90) { if (slow > 55 && pixelRatio <= 1) sun.castShadow = false; if (slow > 55 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - .35); renderer.setPixelRatio(pixelRatio); resize(); } slow = frames = 0; } }
  }

  /* ---------- 시작 ---------- */
  function enter(id, arrive) {
    save.who = id; touch(); player = new Sticker(id, art[id], true); player.ghost.material.opacity = .85; cast.push(player); scene.add(player.root);
    const guests = guestArt = villagerArt(Object.keys(RESIDENTS), { hats: false });
    Object.keys(RESIDENTS).filter((key) => !RESIDENTS[key].room).forEach((key) => {
      const s = new Sticker(key, guests[key]), { x, z } = PLACE[key]; cast.push(s); scene.add(s.root); s.root.position.set(x, 0, z); npcs[key] = s;
      if (XMAS) dress(s, guests[key], { head: TREE_GIFT.hat }); s.spot = { x, z, h: s.info.height + .5, r: 2.4, label: `${s.info.name}에게 말 걸기`, run: () => talkTo(key) };
    });
    social = createSocial({ scene, art, cast, pos, vel, project, audio, bits, tip, talk, scene_, coins, note, panels, groundY: floorY, getRoom: () => room, getPlayer: () => player, isPlaying: () => mode === 'play' && !leaving, isBusy: () => busy || panels.open || build.on || mode !== 'play', onCount(n) { $('crowdText').textContent = `${n + 1}명`; } });
    $('picker').hidden = true; canvasEl.focus({ preventScroll: true }); drawGoal();
    if (arrive && !reduceMotion) { mode = 'fly'; landed = false; flyT = 0; eye.set(-6, 10, 52); look.set(-16, 9, 10); audio.plane(FLY); setTimeout(() => { if (mode === 'fly' && !landed) $('skipBtn').hidden = false; }, 1200); return; }
    if (!arrive && save.pos && walkable(...save.pos)) [pos.x, pos.z] = save.pos;
    mode = 'play'; document.body.classList.remove('on-cover'); cameraFor(pos, 1); eye.copy(wantEye); look.copy(wantLook); footY = groundY(pos.x, pos.z); welcome();
  }
  resize(); restPlane(); applyMood(1); worldChanged(); sproutAll(); window.villageReady = true;
  requestAnimationFrame((t) => { last = t; frame(t); });
  const asked = params.get('who'), known = CAST[asked] ? asked : save.who;
  /* 새로고침해도 비행기가 또 뜨지 않게 주소를 정리해요 */
  const fromVillage = params.get('from') === 'village';
  if (fromVillage) history.replaceState(null, '', location.pathname);
  await wait(250); raise();
  document.addEventListener('pointerdown', () => audio.autoStart(), { once: true }); document.addEventListener('keydown', () => audio.autoStart(), { once: true });
  if (known) enter(known, fromVillage || !save.goals.office && !save.pos);
  else {
    ['bird', 'puppy', 'seola'].forEach((id) => {
      const b = document.createElement('button'), img = new Image(), name = document.createElement('b'), n = document.createElement('span'); b.type = 'button'; b.className = 'pick'; img.src = CAST[id].src; img.alt = ''; name.textContent = CAST[id].name; n.textContent = '이 친구로 살기';
      b.append(img, name, n); b.addEventListener('click', () => { audio.autoStart(); enter(id, true); }, { once: true }); $('picks').append(b);
    });
    $('picker').hidden = false;
  }
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.island = { world, me, walk, canWalk, get goal() { return goal; }, set goal(g) { goal = g; }, town, build, places, goRoom, leaveRoom, get room() { return room; }, bits, talk, get social() { return social; }, pos, save, land, things, schools, npcs, scene, camera, renderer, panels, view, coins, get state() { return { mode, busy, near: shownLabel, fishing: fishing && fishing.phase, pixelRatio, zoom, goal }; }, go(x, z) { pos.x = x; pos.z = z; cameraFor(pos, zoom); eye.copy(wantEye); look.copy(wantLook); }, zoomTo(z) { zoom = zoomGoal = z; }, act };
}
start().catch((e) => { console.error(e); window.showFallback(); });

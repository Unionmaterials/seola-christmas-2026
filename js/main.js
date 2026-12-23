/* 마을 진행: 카메라, 조작, 이벤트 */
import './uiscale.js';
import * as THREE from 'three';
import { PAPER, CAST, LINES, STAR_HINTS, STAR_TOTAL, ATTEND, GAMES, CAKE, BIRTHDAY, BDAY_HINT, VILLAGERS, BDAY_LINES, BDAY_WELCOME } from './config.js';
import { villagerArt } from './villagers.js';
import { MAT, bendDrop } from './paper.js';
import { buildWorld, walkable, onIce, PLACE, WISH_COLORS } from './world.js';
import { loadCast, Sticker, makeStarPiece, Bits, Fireworks, Snowfall, Footprints } from './actors.js';
import { createCard, SEA_FIT, CARD_FRONT } from './card.js';
import { seaplane } from './props.js';
import { createAudio } from './audio.js';
import { setupCover } from './cover.js';
import { createTalk, createModals, createWishViewer, guestbook, ddayLabel, touchDevice } from './ui.js';
import { takeOff, followPlane, openCurtain } from './travel.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (touchDevice) document.body.classList.add('touch');
/* 한국 시간 기준 오늘이 설아 생일(12월 23일)이면 생일 잔치 마을이 열려요. ?bday로 미리 볼 수 있어요 */
const kstToday = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const BDAY = params.has('bday') || kstToday === BIRTHDAY.date;
const BEFORE_BDAY = !BDAY && kstToday < BIRTHDAY.date;

/* 종이 위 글자는 글꼴이 준비된 다음에 그려야 해요 */
async function fontsReady() {
  const jobs = [['400 92px Jua', '설아 31'], ['400 60px "Single Day"', '방명록 MENU? 붕어빵 설아호 염설아 생일파티 고충토로위원회모임 2차 회동'], ['700 60px Gaegu', 'HAPPY BIRTHDAY & MERRY CHRISTMAS 12.16 WED PM 6:30 D-0123456789 설아야 생일 축하해! 결과 보고 생신모임 대성공 냠냠 그날의 앨범 보기 → 연포탕 최고 결재를 바랍니다 1차 고토위 업무고충토로 · 2026.11 회동'], ['400 60px Jua', '31 극비']];
  await Promise.race([Promise.all(jobs.map(([f, t]) => document.fonts.load(f, t).catch(() => null))), wait(4000)]);
}

async function start() {
  /* 종이섬에서 비행기로 돌아온 길이면 종이 막이 열리면서 시작해요 */
  const fromIsland = params.get('from') === 'island', raise = fromIsland ? openCurtain('생일 마을로 가는 중...') : null;
  await fontsReady();
  const art = await loadCast();

  /* ---------- 화면 ---------- */
  const canvasEl = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(devicePixelRatio || 1, touchDevice ? 1.75 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#D9B3BD', 30, 78);
  const camera = new THREE.PerspectiveCamera(40, 1, .6, 460);
  const hemi = new THREE.HemisphereLight('#fff', '#ccc', 2);
  const sun = new THREE.DirectionalLight('#fff', 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touchDevice ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  scene.add(hemi, sun, sun.target);

  /* 마을 조각은 stage에 모아서, 카드가 열릴 때 한꺼번에 일으켜 세워요 */
  const stage = new THREE.Group(); scene.add(stage);
  const world = buildWorld(stage, { dday: ddayLabel(), bday: BDAY });
  scene.add(world.heaven.dome, world.heaven.group);
  const card = createCard(scene, $('coverCard'));
  const plane = seaplane(); scene.add(plane.root);
  const bits = new Bits(scene), snow = new Snowfall(scene, touchDevice ? 170 : 300), prints = new Footprints(scene);
  const sparks = new Fireworks(scene, touchDevice ? 1800 : 2600);
  const CONFETTI = [PAPER.red, PAPER.yellow, PAPER.blue, PAPER.green, PAPER.pink, PAPER.orange, '#FFFDF6'];

  /* ---------- 노을 / 낮 ---------- */
  const MOODS = {
    dusk: { top: '#656EB2', mid: '#9C93C9', low: '#F2C2AC', fog: '#CDB0C6', sky: '#D6D3FA', ground: '#C4A3AE', hemi: 2.15, sunColor: '#FFDDB8', sun: 1.45, glow: 1, paper: '#F4EBF3', snow: .9 },
    night: { top: '#262C63', mid: '#474A8C', low: '#A9809F', fog: '#75689B', sky: '#A9ACE8', ground: '#7F6C8E', hemi: 1.5, sunColor: '#B9C2FF', sun: .85, glow: 1.25, paper: '#D9D3EC', snow: .9 },
    day: { top: '#83BFEA', mid: '#BDE0F5', low: '#FFF3DF', fog: '#DDEBF5', sky: '#FFFFFF', ground: '#E6DCCB', hemi: 2.35, sunColor: '#FFF3DC', sun: 1.75, glow: .25, paper: '#FFFFFF', snow: .95 }
  };
  const mood = {}; Object.entries(MOODS.dusk).forEach(([k, v]) => { mood[k] = typeof v === 'string' ? new THREE.Color(v) : v; });
  let moodName = params.has('day') ? 'day' : 'dusk', lit = false, litLevel = 0;
  const tmpColor = new THREE.Color();
  function applyMood(q) {
    Object.entries(MOODS[clock < showEnd + 2 ? 'night' : moodName]).forEach(([k, v]) => { if (typeof v === 'string') mood[k].lerp(tmpColor.set(v), q); else mood[k] += (v - mood[k]) * q; });
    const u = world.heaven.uniforms;
    u.top.value.copy(mood.top); u.mid.value.copy(mood.mid); u.low.value.copy(mood.low);
    scene.fog.color.copy(mood.fog);
    hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.ground); hemi.intensity = mood.hemi + sparks.flash * .35;
    sun.color.copy(mood.sunColor); sun.intensity = mood.sun;
    world.glows.forEach(([m, base]) => { m.opacity = base * mood.glow; });
    world.heaven.halo.material.opacity = .5 * mood.glow;
    world.fire.light.intensity = 6 + 10 * mood.glow;
    Object.values(world.heaven.mats).forEach((m) => { if (m !== world.heaven.mats.glow) m.color.copy(mood.paper); });
    cast.forEach((s) => { s.face.color.copy(mood.paper); s.kraft.color.copy(mood.paper); });
  }
  document.body.classList.toggle('day', moodName === 'day');

  /* ---------- 캐릭터 ---------- */
  const SPOTS = Object.fromEntries(['seola', 'puppy', 'bird'].map((id) => [id, [PLACE[id].x, PLACE[id].z]]));
  const GUESTS = BDAY ? Object.keys(VILLAGERS) : [];
  GUESTS.forEach((id) => { SPOTS[id] = VILLAGERS[id].home; });
  const cast = [];
  let player = null;
  const npcs = {};
  const pos = { ...PLACE.dock }, vel = { x: 0, z: 0 };

  /* ---------- 별 조각 ---------- */
  const stars = {};
  const starSpots = { pine: null, ice: [-11.6, 6.6], snowman: null };
  let found = 0, told = false, wished = false;
  const met = {};
  Object.entries(starSpots).forEach(([id, p]) => {
    const s = { id, taken: false, mesh: null };
    if (p) { s.mesh = makeStarPiece(); s.mesh.position.set(p[0], .95, p[1]); s.mesh.visible = false; scene.add(s.mesh); s.x = p[0]; s.z = p[1]; }
    stars[id] = s;
  });
  function dropStar(id, x, z) {
    const s = stars[id];
    s.mesh = makeStarPiece(); s.x = x; s.z = z; s.born = clock;
    s.mesh.position.set(x, 3, z); scene.add(s.mesh);
  }
  function takeStar(s) {
    s.taken = true; scene.remove(s.mesh); found++;
    audio.pick(); bits.burst([s.x, 1.2, s.z], 26, [PAPER.yellow, '#FFE9B0', '#FFFDF6'], { speed: 3, life: 1.2 });
    player.hop(.7, true);
    const el = $('starCount'); el.querySelector('span').textContent = `${found} / ${STAR_TOTAL}`;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    tip(found === STAR_TOTAL ? '별 조각을 다 모았어요! 트리에 달아 주세요' : `별 조각을 찾았어요! 이제 ${STAR_TOTAL - found}개 남았어요`);
  }
  const hint = () => { const left = Object.values(stars).find((s) => !s.taken); return left ? STAR_HINTS[left.id] : ''; };

  /* ---------- 소리 · 말풍선 · 창 ---------- */
  const audio = createAudio((on) => { const b = $('musicBtn'); b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); });
  const talk = createTalk({ onBlip: (p) => audio.blip(p) });
  let letters = [];
  const modals = createModals({
    onOpen() { audio.paper(); release(); },
    onClose() { canvasEl.focus({ preventScroll: true }); },
    onLetters(list) { letters = list; world.setGifts(list.length); },
    onSent() { audio.pick(); bits.burst([PLACE.mail.x, 2.4, PLACE.mail.z], 60, CONFETTI, { speed: 4.5 }); setTimeout(() => tip('트리에 소원카드가 하나 더 매달렸어요!', 4500), 600); }
  });
  guestbook.list().then((list) => { letters = list; world.setGifts(list.length); }).catch((e) => console.warn('편지를 못 불러왔어요', e));

  let tipTimer = 0;
  function tip(text, ms = 4200) { const el = $('tip'); el.textContent = text; el.classList.remove('hidden'); clearTimeout(tipTimer); tipTimer = setTimeout(() => el.classList.add('hidden'), ms); }

  /* ---------- 말 걸기 · 살펴보기 ---------- */
  let busy = false, focusOn = null;
  async function scene_(at, fn) {   /* 카메라가 다가가고, 끝나면 조작을 돌려줘요 */
    if (busy) return;
    busy = true; focusOn = at; release();
    try { await fn(); } catch (e) { console.error(e); } finally { busy = false; focusOn = null; }
  }
  const isSeola = () => player.id === 'seola';
  async function npcTalk(id) {
    const npc = npcs[id], L = LINES[id], G = GAMES[id];
    const face = () => { npc.lookX = clamp((pos.x - npc.root.position.x) * .3, -.5, .5); player.lookX = clamp((npc.root.position.x - pos.x) * .3, -.5, .5); };
    face(); npc.hop(.45);
    let chase = false;
    await scene_({ x: (pos.x + npc.root.position.x) / 2, z: (pos.z + npc.root.position.z) / 2 }, async () => {
      let lines;
      const B = BDAY_LINES[id];
      if (BDAY) lines = wished ? B.party : isSeola() && B.toSeola ? B.toSeola : B.first;
      else if (wished) lines = id === 'bird' && BEFORE_BDAY ? [...L.party, '...그리고 12월 23일에 다시 와 봐. 뭔가 있을지도.'] : L.party;
      else if (lit) lines = L.lit;
      else if (found === STAR_TOTAL) lines = L.ready;
      else if (!met[id]) {
        lines = isSeola() && L.toSeola ? [...L.toSeola] : [...L.first];
        if (isSeola() && !told) lines.push('그런데 트리 꼭대기 별이 세 조각으로 흩어졌어.', '마을을 돌면서 같이 찾아보자!');
      } else lines = [...L.hint, hint()];
      met[id] = true;
      if (id === 'seola' || isSeola()) told = true;
      /* 이야기 끝에, 할 줄 아는 게임 중 하나를 골라 놀자고 해요. '다른 게임!'을 누르면 다른 걸로 바꿔요 */
      const choices = (g) => [['play', G[g].go], ['other', '다른 게임!'], ['', '다음에']];
      let game = pickGame(id), p = await talk.say(id, [...lines, G[game].ask], choices(game));
      while (p === 'other') { game = pickGame(id); npc.hop(.45); p = await talk.say(id, [G[game].ask], choices(game)); }
      if (p === 'play') {
        if (game === 'tag') chase = true;
        else if (await PLAY[game](npc, face)) await gameWon(id, game); else await gameLost(id, game);
      }
      npc.lookX = 0; player.lookX = 0;
    });
    if (chase) startTag(npc);
  }

  /* 생일 당일 손님: 축하 한마디하고 폴짝 */
  function guestTalk(id) {
    const n = npcs[id], V = VILLAGERS[id];
    n.lookX = clamp((pos.x - n.root.position.x) * .3, -.5, .5); player.lookX = clamp((n.root.position.x - pos.x) * .3, -.5, .5); n.hop(.6, true);
    return scene_({ x: (pos.x + n.root.position.x) / 2, z: (pos.z + n.root.position.z) / 2 }, async () => {
      await talk.say(id, isSeola() ? V.toSeola : wished ? [V.lines[0], '촛불 끌 때 정말 멋있었어!'] : V.lines);
      n.hop(.8, true); bits.burst([n.root.position.x, 2.2, n.root.position.z], 22, CONFETTI, { speed: 3, life: 1.3 }); audio.pop();
      n.lookX = 0; player.lookX = 0;
    });
  }
  /* ---------- 친구들과 미니게임 ---------- */
  /* 친구마다 할 줄 아는 게임 중 하나를 골라요. 방금 한 게임은 웬만하면 빼요 */
  const lastGame = {};
  let forceGame = null;                /* 확인용(localhost): window.village.forceGame('cups') */
  function pickGame(id) {
    const all = Object.keys(GAMES[id]);
    if (forceGame && all.includes(forceGame)) return (lastGame[id] = forceGame);
    const keys = all.length > 1 ? all.filter((k) => k !== lastGame[id]) : all;
    return (lastGame[id] = keys[Math.floor(Math.random() * keys.length)]);
  }
  async function gameWon(id, game) {
    audio.fanfare(); player.hop(1.1, true);
    bits.burst([pos.x, 2, pos.z], 80, CONFETTI, { speed: 5, up: 3, life: 2 });
    await wait(500); await talk.say(id, GAMES[id][game].win);
  }
  async function gameLost(id, game) {
    const n = npcs[id]; if (n) { n.hop(1.1, true); bits.burst([n.root.position.x, 2, n.root.position.z], 30, CONFETTI, { speed: 3, life: 1.4 }); }
    audio.pop(); await wait(400); await talk.say(id, GAMES[id][game].lose);
  }
  const point = () => bits.burst([pos.x, 2.2, pos.z], 16, [PAPER.yellow, '#FFFDF6'], { speed: 2.5, life: 1 });
  const voice = (npc, s) => (npc.id === 'bird' ? '...' + s : s);       /* 주노니는 말끝을 흐려요 */
  const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? a : b);   /* 받침 있으면 a(을/이/은), 없으면 b */
  /* 설아: 가위바위보, 두 판 먼저 */
  async function playRps(npc, face) {
    const HAND = { s: '✌️ 가위', r: '✊ 바위', p: '🖐️ 보' }, BEATS = { r: 's', s: 'p', p: 'r' };
    let me = 0, you = 0;
    while (me < 2 && you < 2) {
      face();
      const mine = await talk.say(npc.id, [me + you ? `${me} : ${you}! 다음 판, 가위... 바위...` : '가위... 바위...'], [['s', HAND.s], ['r', HAND.r], ['p', HAND.p]]);
      const theirs = 'srp'[Math.floor(Math.random() * 3)];
      npc.hop(.55); player.hop(.55); audio.pop();
      let said;
      if (mine === theirs) said = `보! 나도 ${HAND[theirs]}! 비겼다, 다시!`;
      else if (BEATS[mine] === theirs) { me++; said = `보! 나는 ${HAND[theirs]}... 네가 이겼어!`; bits.burst([pos.x, 2.2, pos.z], 16, [PAPER.yellow, '#FFFDF6'], { speed: 2.5, life: 1 }); }
      else { you++; said = `보! 나는 ${HAND[theirs]}! 내가 이겼다~`; npc.hop(.8, true); }
      await talk.say(npc.id, [said]);
    }
    return me > you;
  }
  /* 주노니: 참참참. 번갈아 가리키고 고개를 돌려요, 두 점 먼저 */
  async function playCham(npc, face) {
    const SIDE = { l: '왼쪽', r: '오른쪽' };
    let me = 0, you = 0;
    for (let round = 0; me < 2 && you < 2 && round < 10; round++) {
      face();
      const attack = round % 2 === 1, score = `(${me} : ${you})`;
      const mine = await talk.say(npc.id, [attack ? `...이번엔 네가 가리켜. ${score} 참, 참...` : `...내가 가리킬게. ${score} 참, 참...`],
        attack ? [['l', '👈 왼쪽 가리키기'], ['r', '오른쪽 가리키기 👉']] : [['l', '👈 왼쪽 보기'], ['r', '오른쪽 보기 👉']]);
      const theirs = Math.random() < .5 ? 'l' : 'r';
      npc.lookX = theirs === 'l' ? -.9 : .9; player.lookX = mine === 'l' ? -.9 : .9; audio.pop();
      let said;
      if (mine !== theirs) said = attack ? `참! ...나는 ${SIDE[theirs]}을 봤어. 피했다.` : `참! ...${SIDE[theirs]}을 가리켰는데. 피했네.`;
      else if (attack) { me++; said = `참! ...${SIDE[theirs]}... 걸렸다.`; bits.burst([pos.x, 2.2, pos.z], 16, [PAPER.yellow, '#FFFDF6'], { speed: 2.5, life: 1 }); }
      else { you++; said = `참! ...${SIDE[theirs]}. 잡았다.`; npc.hop(.8, true); }
      await talk.say(npc.id, [said]);
    }
    return me > you;
  }
  /* 홀짝: 손에 쥔 구슬 개수가 홀일까 짝일까, 두 번 먼저 맞히면 이겨요 */
  async function playOddEven(npc, face) {
    const thing = GAMES[npc.id].oddeven.thing;
    let me = 0, you = 0;
    while (me < 2 && you < 2) {
      face(); npc.hop(.4);
      const pick = await talk.say(npc.id, [voice(npc, `${me + you ? `(${me} : ${you}) ` : ''}${thing}${josa(thing, '을', '를')} 몇 개 쥐었게? 홀? 짝?`)], [['odd', '홀!'], ['even', '짝!']]);
      const n = 1 + Math.floor(Math.random() * 9), odd = n % 2 === 1;
      npc.hop(.55); player.hop(.55); audio.pop();
      let said;
      if ((pick === 'odd') === odd) { me++; said = `짜잔, ${n}개! ${odd ? '홀' : '짝'}이야. 맞혔다!`; point(); }
      else { you++; said = `짜잔, ${n}개! ${odd ? '홀' : '짝'}이었어~`; npc.hop(.8, true); }
      await talk.say(npc.id, [voice(npc, said)]);
    }
    return me > you;
  }
  /* 컵 찾기: 컵 세 개 중 하나에 숨긴 걸 두 번 안에 찾으면 이겨요 (두 번째엔 고른 컵을 빼요) */
  async function playCups(npc, face) {
    const thing = GAMES[npc.id].cups.thing, SIDE = ['왼쪽', '가운데', '오른쪽'];
    face(); npc.hop(.5);
    await talk.say(npc.id, [voice(npc, `${thing}${josa(thing, '을', '를')} 컵 하나에 쏙 넣고...`)]);
    for (let i = 0; i < 4; i++) setTimeout(() => { npc.hop(.35); npc.lookX = i % 2 ? .6 : -.6; audio.paper(); }, i * 240);
    await talk.say(npc.id, [voice(npc, '슥슥 슥슥~ 섞었다!')]);
    const at = Math.floor(Math.random() * 3);
    let left = [0, 1, 2];
    for (let t = 0; t < 2; t++) {
      face();
      const pick = Number(await talk.say(npc.id, [voice(npc, t ? '한 번 더! 이번엔 어느 컵일까?' : '자, 어느 컵에 있을까?')], left.map((k) => [String(k), `${SIDE[k]} 컵`])));
      npc.hop(.55); audio.pop();
      if (pick === at) { point(); await talk.say(npc.id, [voice(npc, `딩동댕! ${SIDE[at]} 컵에 ${thing}${josa(thing, '이', '가')} 있었어!`)]); return true; }
      left = left.filter((k) => k !== pick);
      await talk.say(npc.id, [voice(npc, t ? `땡! ${thing}${josa(thing, '은', '는')} ${SIDE[at]} 컵에 있었어~` : '땡! 거긴 비었어.')]);
    }
    return false;
  }
  /* 하이로우: 다음 숫자 카드가 클지 작을지, 세 번 맞히면 이기고 두 번 틀리면 져요 */
  async function playHilo(npc, face) {
    const draw = (not) => { let n; do n = 1 + Math.floor(Math.random() * 9); while (n === not); return n; };
    let card = draw(), right = 0, wrong = 0;
    while (right < 3 && wrong < 2) {
      face();
      const pick = await talk.say(npc.id, [voice(npc, `${right + wrong ? `(맞힘 ${right} · 틀림 ${wrong}) ` : ''}지금 카드는 ${card}! 다음 카드는?`)], [['hi', '⬆ 더 크다'], ['lo', '⬇ 더 작다']]);
      const next = draw(card), ok = (pick === 'hi') === (next > card);
      npc.hop(.55); audio.pop();
      if (ok) { right++; point(); } else { wrong++; npc.hop(.8, true); }
      await talk.say(npc.id, [voice(npc, `짜잔, ${next}! ${ok ? '맞혔다!' : next > card ? '더 컸어!' : '더 작았어!'}`)]);
      card = next;
    }
    return right >= 3;
  }
  const PLAY = { rps: playRps, cham: playCham, oddeven: playOddEven, cups: playCups, hilo: playHilo };
  /* 긔미연희: 술래잡기. 20초 안에 붙잡으면 이겨요 */
  const TAG_SEC = 20;
  let tag = null;
  function startTag(npc) {
    tag = { npc, left: TAG_SEC, ready: 1.6, vx: 0, vz: 0, wander: Math.random() * 6.3, home: false };
    $('gameBar').hidden = false; npc.hop(.9, true); audio.pop();
    tip('긔미연희를 붙잡아요! 가까이 가면 잡혀요', 3200);
  }
  const clearAt = (x, z) => walkable(x, z) && z < 9.4 && world.colliders.every((c) => (c.r ? Math.hypot(x - c.x, z - c.z) > c.r + .5 : Math.hypot(x - c.x, z - c.z) > Math.max(c.hx, c.hz) + .45));
  /* 16방향을 둘러보고, 가고 싶은 쪽이면서 앞이 넓게 트인 길을 골라요 */
  function runTo(n, ax, az, speed, dt, m = tag) {
    const p = n.root.position;
    let best = null, bestScore = -9;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      let open = 0;
      for (let s = .5; s <= 4; s += .5) { if (!clearAt(p.x + dx * s, p.z + dz * s)) break; open = s; }
      if (open < .5) continue;
      const score = dx * ax + dz * az + open / 4 * 1.3;
      if (score > bestScore) { bestScore = score; best = [dx, dz]; }
    }
    const [dx, dz] = best || [ax, az], q = Math.min(1, dt * 7);
    m.vx += (dx * speed - m.vx) * q; m.vz += (dz * speed - m.vz) * q;
    const nx = p.x + m.vx * dt, nz = p.z + m.vz * dt;
    if (walkable(nx, nz)) { p.x = nx; p.z = nz; } else { m.vx *= .3; m.vz *= .3; }
    n.speed = Math.hypot(m.vx, m.vz); n.dirX = m.vx / 5;
  }
  /* ---------- 친구들이 걸어서 모이고 흩어져요 ---------- */
  const walkers = new Map();
  let march = null;                    /* 플레이어도 이야기 중에 정해진 자리로 걸어가요 */
  function walkTo(n, x, z, speed = 3.4) {
    return new Promise((done) => { const old = walkers.get(n); if (old) old.done(); walkers.set(n, { x, z, speed, vx: 0, vz: 0, t: 0, done }); });
  }
  const marchTo = (x, z) => new Promise((done) => { if (march) march.done(); march = { x, z, t: 0, done }; });
  function updateWalkers(dt) {
    walkers.forEach((m, n) => {
      const p = n.root.position, dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz);
      m.t += dt;
      if (d < .08 || m.t > 9) {
        if (d >= .08) { p.x = m.x; p.z = m.z; n.hop(.5); }
        n.speed = 0; n.dirX = 0; walkers.delete(n); m.done(); return;
      }
      if (d < 1.8) { const step = Math.min(d, m.speed * dt); p.x += dx / d * step; p.z += dz / d * step; n.speed = m.speed; n.dirX = dx / d * .5; }
      else runTo(n, dx / d, dz / d, m.speed, dt, m);
    });
  }
  /* 케이크 앞 자리: 첫 자리는 가운데(설아), 나머지는 양옆으로 */
  const PARTY = [[0, 4.35], [-1.85, 3.95], [1.85, 3.95], [-3.5, 3.2], [3.5, 3.2], [-4.75, 1.8], [4.75, 1.8], [-2.9, 5.4], [2.9, 5.4]];
  const crew = () => {
    const star = isSeola() ? player : npcs.seola;
    return [star, ...[player, ...Object.values(npcs)].filter((c) => c && c !== star)];
  };
  async function gather() {
    if (tag) { tag = null; const bar = $('gameBar'); bar.hidden = true; bar.classList.remove('hurry'); }
    const jobs = crew().slice(0, PARTY.length).map((c, i) => {
      const [x, z] = PARTY[i];
      if (c !== player) return walkTo(c, x, z);
      /* 케이크 뒤쪽에 있으면 옆으로 돌아서 와요 */
      const around = pos.z < PLACE.cake.z + 1.2 ? marchTo((pos.x < 0 ? -1 : 1) * 2.6, PLACE.cake.z + .9) : Promise.resolve();
      return around.then(() => marchTo(x, z));
    });
    await Promise.all(jobs);
    [player, ...Object.values(npcs)].forEach((c) => { c.lookX = clamp(-c.root.position.x * .12, -.4, .4); });
  }
  function scatter() {
    Object.values(npcs).forEach((n) => { n.lookX = 0; const [x, z] = SPOTS[n.id]; walkTo(n, x, z, 2.6); });
    player.lookX = 0;
  }
  /* 촛불 연타: 누를 때마다 바람이 불고, 정해진 횟수마다 하나씩 꺼져요. 숫자 초 3·1은 맨 마지막 */
  let blowing = null, cakeWind = 0;
  const TAPS = 18;
  function blowGame(star) {
    const flames = world.cake.flames, bar = $('gameBar'), btn = $('blowBtn'), at = new THREE.Vector3();
    const small = flames.slice(0, -2).map((f) => [Math.random(), f]).sort((a, b) => a[0] - b[0]).map(([, f]) => f), order = [...small, ...flames.slice(-2)];
    let taps = 0, out = 0;
    const show = () => { bar.textContent = `🎂 남은 촛불 ${flames.length - out}개 · 연타!`; };
    show(); bar.hidden = false; btn.hidden = false;
    return new Promise((done) => {
      blowing = () => {
        taps++; cakeWind = 1; audio.puff(); star.talking = .25;
        const s = star.root.position;
        for (let i = 0; i < 5; i++) bits.add([s.x + (Math.random() - .5) * .5, 1.45, s.z - .3], [(Math.random() - .5) * 1.4, .5 + Math.random() * .5, -3.2 - Math.random()], '#FFFFFF', { life: .55, size: .7, gravity: 0, drag: .4 });
        while (out < Math.min(flames.length, Math.floor(taps / TAPS * flames.length + 1e-6))) {
          const f = order[out++]; f.visible = false; f.getWorldPosition(at); audio.pop();
          for (let i = 0; i < 7; i++) bits.add([at.x, at.y + .15, at.z], [(Math.random() - .5) * .5, .8 + Math.random() * .6, (Math.random() - .5) * .5], i % 2 ? '#D8D4DE' : '#F4F1F6', { life: 1.3, size: .8, gravity: -.4, drag: 1.2 });
        }
        show(); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
        if (out >= flames.length) { blowing = null; bar.hidden = true; btn.hidden = true; done(); }
      };
    });
  }
  $('blowBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (blowing) blowing(); });
  $('blowBtn').addEventListener('click', (e) => { if (e.detail === 0 && blowing) blowing(); });   /* 키보드로 누른 경우 */
  function updateTag(dt) {
    if (!tag) return;
    const n = tag.npc, p = n.root.position, bar = $('gameBar');
    if (tag.home) {
      const [hx, hz] = SPOTS[n.id], dx = hx - p.x, dz = hz - p.z, d = Math.hypot(dx, dz);
      if (busy) { n.speed = 0; return; }
      if (d < .1) { p.x = hx; p.z = hz; n.speed = 0; tag = null; return; }
      /* 집 근처에서는 곧장, 멀면 물건을 피해 돌아가요 */
      if (d < 1.6) { const step = Math.min(d, 2.4 * dt); p.x += dx / d * step; p.z += dz / d * step; n.speed = 2.4; n.dirX = dx / d * .5; }
      else runTo(n, dx / d, dz / d, 2.8, dt);
      return;
    }
    if (!free()) { n.speed = 0; return; }
    const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz) || .01;
    /* 처음 1.6초는 긔미연희가 먼저 도망가요 */
    if (tag.ready > 0) { tag.ready -= dt; bar.textContent = tag.ready > .8 ? '🐶 준비...' : '🐶 시작!'; }
    else {
      tag.left -= dt;
      bar.textContent = `🐶 긔미연희 잡기 · ${Math.max(0, Math.ceil(tag.left))}초`;
      bar.classList.toggle('hurry', tag.left < 5);
      if (d < 1.2 || tag.left <= 0) { endTag(d < 1.2); return; }
    }
    let ax, az, speed;
    if (tag.ready > 0) { const c = Math.hypot(p.x, p.z + 1) || 1; ax = dx / d * .4 - p.x / c; az = dz / d * .4 - (p.z + 1) / c; speed = 5.4; }
    else if (d < 7.5) {
      /* 트리 둘레를 빙빙 돌면서 도망가요. 돌던 방향을 웬만하면 유지해요 */
      const cx = p.x, cz = p.z + 1, cl = Math.hypot(cx, cz) || 1, tx = -cz / cl, tz = cx / cl;
      if (!tag.spin || (tx * dx + tz * dz) * tag.spin < -.6 * d) tag.spin = tx * dx + tz * dz >= 0 ? 1 : -1;
      ax = dx / d * .55 + tx * tag.spin * .85; az = dz / d * .55 + tz * tag.spin * .85; speed = d < 2.6 ? 5.35 : 4.85;
    }
    else { tag.wander += (Math.random() - .5) * dt * 4; ax = Math.cos(tag.wander); az = Math.sin(tag.wander); speed = 2; }
    /* 구석에 몰리지 않게 광장 쪽으로 조금씩 끌어당겨요 */
    ax -= p.x / 14; az -= (p.z + 1) / 9;
    const l = Math.hypot(ax, az) || 1;
    runTo(n, ax / l, az / l, speed, dt);
    if (Math.random() < dt * .8) n.hop(.35);
  }
  function endTag(won) {
    const n = tag.npc;
    tag.home = true; n.speed = 0;
    const bar = $('gameBar'); bar.hidden = true; bar.classList.remove('hurry');
    release();
    const mid = { x: (pos.x + n.root.position.x) / 2, z: (pos.z + n.root.position.z) / 2 };
    n.lookX = clamp((pos.x - n.root.position.x) * .3, -.5, .5);
    scene_(mid, () => (won ? gameWon(n.id, 'tag') : gameLost(n.id, 'tag'))).then(() => { n.lookX = 0; });
  }
  /* 소원카드 넘겨 보기. 편지는 최신순이고, 트리 카드는 먼저 온 편지부터 달려 있어요 */
  const treeCard = (k) => { const n = letters.length, kids = world.cards.children; return kids.length ? kids[(n - 1 - k) % kids.length] : null; };
  const wish = createWishViewer({
    onFlip: () => audio.paper(),
    onShow(k) {
      const card = treeCard(k); if (!card) return;
      card.userData.kick = 1; audio.pop();
      const p = card.userData.slot.p;
      bits.burst([world.cards.position.x + p[0], p[1] - .3, world.cards.position.z + p[2] + .2], 16, [PAPER.yellow, '#FFE9B0', '#FFFDF6'], { speed: 2, life: 1.1 });
    }
  });
  /* 트리를 누르면 매달린 소원카드(방명록 편지)를 화면에 띄워 읽어요 */
  function treeAction() {
    return scene_({ x: 0, z: PLACE.tree.z + 4, far: true }, async () => {
      if (!lit && found === STAR_TOTAL) { await lightTree(); return; }
      const n = letters.length, cardsSay = n ? `가지마다 소원카드가 ${n}장 매달려 있어요.` : '아직 매달린 소원카드가 없어요.';
      const lines = lit ? [...LINES.tree.lit, cardsSay] : [...LINES.tree.empty, cardsSay, `별 조각을 ${STAR_TOTAL - found}개 더 찾으면 꼭대기에 달 수 있어요.`];
      if (!n) { await talk.say('', [...lines, '우체통에 편지를 넣으면 첫 번째 소원카드가 달려요!']); return; }
      const pick = await talk.say('', lines, [['read', '소원카드 읽기'], ['bye', '그만 보기']]);
      if (pick !== 'read') return;
      audio.paper();
      await wish.open(letters.slice(), (k) => WISH_COLORS[(n - 1 - k) % WISH_COLORS.length]);
    });
  }
  async function lightTree() {
    await talk.say('', ['흩어진 별 조각 세 개를 하나로 모아서... 트리 꼭대기에 달았어요!']);
    audio.fanfare();
    const s = world.tree.star; s.visible = true; world.tree.halo.visible = true;
    await tween(1.5, (t) => { const q = ease(t); s.position.set(pos.x * (1 - q), 1.5 + (7.85 - 1.5) * q + Math.sin(q * Math.PI) * 1.6, (pos.z - PLACE.tree.z) * (1 - q)); s.rotation.y = t * Math.PI * 6; s.scale.setScalar(.35 + .65 * q); });
    s.rotation.y = 0; lit = true;
    bits.burst([0, 8, PLACE.tree.z + .4], 90, [PAPER.yellow, '#FFE9B0', '#FFFDF6'], { speed: 6, life: 2.4 });
    everyone((c) => c.hop(1, true));
    await wait(700); for (let i = 0; i < 4; i++) setTimeout(launchOne, i * 380);
    await wait(1300);
    popUp(world.cakeHolder, 0); audio.pop();
    world.colliders.push({ ...PLACE.cake, r: 1.45 });
    if (Math.hypot(pos.x, pos.z - PLACE.cake.z) < 2) { pos.x = 0; pos.z = PLACE.cake.z + 2; vel.x = vel.z = 0; }
    await wait(900);
    await talk.say(npcs.seola ? 'seola' : 'puppy', ['트리에 불이 들어왔어!', '어? 케이크도 나타났다. 얼른 촛불 끄러 가자!']);
  }
  function cakeAction() {
    return scene_({ x: 0, z: PLACE.cake.z + 1.7, far: true }, async () => {
      const flames = world.cake.flames;
      if (wished) { const p = await talk.say('', ['31번째 생일 케이크예요. 촛불을 다시 켤까요?'], [['yes', '다시 켜기'], ['', '그냥 두기']]); if (!p) return; flames.forEach((f) => { f.visible = true; }); audio.pop(); wished = false; return; }
      const p = await talk.say('', CAKE.ask(flames.length), [['yes', CAKE.call], ['', '조금 이따가']]);
      if (!p) return;
      audio.pick(); await gather();
      const star = crew()[0];
      star.hop(.9, true); bits.burst([star.root.position.x, 2.4, star.root.position.z], 24, [PAPER.yellow, '#FFE9B0', '#FFFDF6'], { speed: 2.5, life: 1.2 });
      await wait(450);
      if (isSeola()) await talk.say(npcs.puppy ? 'puppy' : 'bird', CAKE.toSeola); else await talk.say('seola', CAKE.seola);
      tip(CAKE.tip, 3800);
      await blowGame(star);
      wished = true; audio.birthday();
      bits.burst([0, 3, PLACE.cake.z + .2], 160, CONFETTI, { speed: 6.5, up: 4, life: 3.2 });
      everyone((c) => c.hop(1.1, true));
      await wait(1300);
      if (isSeola()) await talk.say(npcs.puppy ? 'puppy' : 'bird', CAKE.cheer); else await talk.say('seola', CAKE.thanks);
      await watchSky();
      everyone((c) => c.hop(1, true));
      scatter();
      if (BEFORE_BDAY) setTimeout(() => tip(BDAY_HINT, 6000), 1800);
    });
  }

  /* ---------- 불꽃놀이 ---------- */
  const SHOW_SEC = 60;                 /* 마을로 돌아온 뒤에도 불꽃놀이가 이어지는 시간(초) */
  const SHAPES = ['ball', 'n31', 'ball', 'heart', 'ring', 'name', 'ball', 'star'];
  let showEnd = -99, showNext = 0, shown = 0, skyView = false, leaveSky = null, skyAt = 0, camSpeed = 7;
  function launchOne() {
    const shape = SHAPES[shown++ % SHAPES.length], bright = ['#FF3B2E', '#FFB81F', '#2FB9FF', '#4BE05A', '#FF5FA8', '#FF8A2B', '#A06BFF'];
    const c = shape === 'heart' ? '#FF4F86' : shape === 'star' ? '#FFC02E' : bright[Math.floor(Math.random() * 7)], special = shape === 'name' || shape === 'n31', narrow = clamp(aspect / 1.6, .3, 1);
    sparks.scale = clamp(aspect * .95, .46, 1);      /* 세로 화면에서는 글자가 잘리지 않게 작게 */
    /* 하늘을 볼 때는 높이, 마을로 돌아오면 지붕 너머로 낮게 터져요 */
    const x = look.x + (Math.random() - .5) * (special ? (aspect < .8 ? 3 : 14) : 44) * narrow;
    if (skyView) sparks.launch(x, 21 + Math.random() * 13, -34, [special ? '#FFE27A' : c, '#FFF6DC'], shape);
    else sparks.launch(x, 7.5 + Math.random() * 4, -30, [special ? '#FFE27A' : c, '#FFF6DC'], shape);
  }
  function runShow() {
    if (skyView) showEnd = clock + SHOW_SEC;
    if (clock > showEnd || clock < showNext) return;
    launchOne();
    showNext = clock + (skyView ? .3 + Math.random() * .42 : .85 + Math.random() * 1);
  }
  /* 화면이 하늘로 올라가고, 누르면 화면만 돌아와요. 불꽃은 계속돼요 */
  async function watchSky() {
    showEnd = clock + SHOW_SEC; showNext = clock + .5; shown = 0;
    skyView = true; skyAt = performance.now(); camSpeed = 1.5;
    document.body.classList.add('sky-view'); $('skyNote').hidden = false;
    await new Promise((r) => { leaveSky = () => { if (performance.now() - skyAt > 1800) r(); }; });
    leaveSky = null; skyView = false; camSpeed = 1.6;
    document.body.classList.remove('sky-view'); $('skyNote').hidden = true;
  }
  $('skyNote').addEventListener('click', () => { if (leaveSky) leaveSky(); });
  function snowmanAction() {
    return scene_({ x: PLACE.man.x - .4, z: PLACE.man.z + .8 }, async () => {
      if (stars.snowman.taken || stars.snowman.mesh) { await talk.say('눈사람', LINES.snowman.after); return; }
      await talk.say('눈사람', LINES.snowman.gift);
      dropStar('snowman', PLACE.man.x - 1.5, PLACE.man.z + 1.5); audio.pop();
    });
  }
  const stallAction = () => scene_({ x: PLACE.stall.x - .8, z: PLACE.stall.z + .8 }, async () => {
    const L = LINES.stall, p = await talk.say('붕어빵 가게', L.ask, [['bean', '팥 붕어빵'], ['cream', '슈크림 붕어빵']]);
    audio.pick(); player.hop(.8, true); bits.burst([pos.x, 1.8, pos.z], 22, ['#D9913F', '#F2C078', '#FFF1DC'], { speed: 3, life: 1.3 });
    await talk.say('붕어빵 가게', L[p]);
  });
  const iglooAction = () => scene_({ x: PLACE.igloo.x + 1.4, z: PLACE.igloo.z + .8 }, () => talk.say('이글루', LINES.igloo));
  function shakePine(p) {
    p.shake = 1; audio.rustle(); player.hop(.35);
    for (let i = 0; i < 16; i++) bits.add([p.x + (Math.random() - .5) * 1.8, 1.6 + Math.random() * 1.6, p.z + Math.random() * .9], [(Math.random() - .5) * 1.5, 1, Math.random()], '#FFFFFF', { life: 1.5, size: 1.2, gravity: 5 });
    if (p === world.pines[0] && !stars.pine.mesh && !stars.pine.taken) setTimeout(() => { dropStar('pine', p.x + 1.7, p.z + .7); audio.pop(); }, 420);
  }
  const everyone = (fn) => [player, ...Object.values(npcs)].forEach((c, i) => setTimeout(() => fn(c), i * 130));

  /* 선착장 비행기: 별도로 만든 종이섬(island/)으로 날아가요 */
  let leaving = false;
  const planeAction = () => scene_({ x: 2, z: 16.4 }, async () => {
    const go = await talk.say('설아호', ['종이섬으로 날아갈까요? 과일도 줍고 낚시도 할 수 있는 섬이에요!'], [['go', '출발!'], ['no', '아직이요']]);
    if (go !== 'go') return;
    leaving = true; document.body.classList.add('on-cover'); focusOn = followPlane(plane, 16);
    await takeOff({ plane, player, tween, audio, bits, text: '종이섬으로 가는 중...', url: `island/?from=village&who=${player.id}` });
  });

  const spots = [
    { x: 4.75, z: 17.6, h: 3.2, r: 5, label: '비행기 타기', weak: true, run: planeAction },
    { ...PLACE.mail, h: 2.9, r: 2.1, label: '편지 쓰기', run: () => modals.mail() },
    { ...PLACE.sign, h: 3.7, r: 2.1, label: '모임 기록 보기', run: () => modals.info() },
    { ...PLACE.board, h: 3.6, r: 3, label: '결과 보고 · 앨범', run: () => modals.report() },
    { ...PLACE.binder, h: 2.6, r: 2.7, label: '1차 고토위 기록', run: () => modals.first() },
    { ...PLACE.fire, h: 3.5, r: 2.7, label: '솥 들여다보기', run: () => modals.menu() },
    { ...PLACE.stall, h: 4, r: 2.8, label: '붕어빵 사기', run: stallAction },
    { ...PLACE.igloo, h: 2.6, r: 2.9, label: '이글루 엿듣기', run: iglooAction },
    { ...PLACE.man, h: 3.1, r: 2.2, label: '눈사람에게 말 걸기', run: snowmanAction },
    { ...PLACE.tree, h: 3.6, get r() { return this.hot() ? 5.4 : 4.4; }, label: () => (!lit && found === STAR_TOTAL ? '별 달기!' : letters.length ? '소원카드 읽기' : '트리 보기'), hot: () => !lit && found === STAR_TOTAL, run: treeAction },
    { ...PLACE.cake, h: 3.5, r: 2.9, label: () => (wished ? '케이크 보기' : '촛불 끄기'), on: () => world.cakeHolder.visible, run: cakeAction },
    ...world.pines.filter((p) => walkable(p.x, p.z + 1)).map((p) => ({ x: p.x, z: p.z, h: 3 * p.s, r: p === world.pines[0] ? 2.5 : 1.6 + .3 * p.s, label: '나무 흔들기', weak: true, run: () => shakePine(p) }))
  ];

  /* ---------- 애니메이션 도우미 ---------- */
  const tweens = new Set();
  const tween = (sec, fn) => new Promise((done) => tweens.add({ t: 0, sec, fn, done }));
  function popUp(obj, delay) {
    obj.visible = false;
    setTimeout(() => { obj.visible = true; tween(.75, (t) => { const q = backOut(t); obj.rotation.x = -1.35 * (1 - q); obj.scale.setScalar(Math.max(.01, .3 + .7 * q)); }).then(() => { obj.rotation.x = 0; obj.scale.setScalar(1); }); }, delay);
  }

  /* ---------- 조작 ---------- */
  const keys = new Set();
  const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  let mode = 'card', goal = null, near = null, press = null, zoom = 1, zoomGoal = 1, wide = false;
  const stick = { on: false, x: 0, y: 0 };
  const touches = new Map();
  let pinch = null;
  const ZOOM = { min: .58, max: 2.3 };
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  function release() { keys.clear(); goal = null; press = null; stick.on = false; stick.x = stick.y = 0; $('stick').classList.remove('on'); }
  const free = () => mode === 'play' && !busy && !modals.open;
  function act() {
    if (blowing) { blowing(); return; }
    if (mode === 'fly') { skipFlight(); return; }
    if (leaveSky) { leaveSky(); return; }
    if (talk.open) { talk.next(); return; }
    if (!free()) return;
    if (near) { const s = near; goal = null; s.run(); } else if (player.hop(1)) audio.pop();
  }
  addEventListener('keydown', (e) => {
    if (modals.open || e.target.closest && e.target.closest('input, textarea, button')) return;
    if (KEYMAP[e.code]) { if (free()) { keys.add(KEYMAP[e.code]); goal = null; } e.preventDefault(); }
    else if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) act(); }
  });
  addEventListener('keyup', (e) => keys.delete(KEYMAP[e.code]));
  addEventListener('blur', release);

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
  function groundAt(cx, cy) {
    v2.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2); ray.setFromCamera(v2, camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y > -.02) return null;
    let y = 0, t = 0;
    for (let i = 0; i < 6; i++) { t = (y - o.y) / d.y; y = -bendDrop(o.z + d.z * t, camera.position.z); }
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }
  function project(x, y, z) {
    v3.set(x, y - bendDrop(z, camera.position.z), z).project(camera);
    return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, ahead: v3.z < 1 };
  }
  const allSpots = () => [...Object.values(npcs).map((n) => n.spot), ...spots].filter((s) => !s.on || s.on());
  function spotAt(cx, cy) {
    let best = null, score = 1;
    allSpots().forEach((s) => {
      const low = project(s.x, 0, s.z), top = project(s.x, s.h * .8, s.z), tall = low.y - top.y;
      if (!low.ahead || tall < 8) return;
      const dy = cy < top.y ? top.y - cy : cy > low.y ? cy - low.y : 0, d = Math.hypot(Math.abs(cx - low.x) / (tall * .55), dy / (tall * .3)) + (s.weak ? .15 : 0);
      if (d < score) { score = d; best = s; }
    });
    return best;
  }
  canvasEl.addEventListener('pointerdown', (e) => {
    canvasEl.focus({ preventScroll: true });
    if (blowing) { blowing(); return; }
    if (mode === 'fly') { skipFlight(); return; }
    if (leaveSky) { leaveSky(); return; }
    /* 두 손가락이면 걷기를 멈추고 확대·축소 */
    if (e.pointerType === 'touch') {
      if (e.isPrimary) { touches.clear(); pinch = null; }      /* 첫 손가락이면 남은 기록을 지워요 */
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2 && free()) { release(); pinch = { d: spread(), z: zoom }; wide = false; zoomGoal = zoom; return; }
      if (touches.size > 1) return;
    }
    if (talk.open) { talk.next(); return; }
    if (!free() || press) return;
    try { canvasEl.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== 'mouse', moved: false };
    if (!press.touch) { const s = spotAt(e.clientX, e.clientY); goal = s ? { spot: s, x: s.x, z: s.z } : groundAt(e.clientX, e.clientY); press.drag = !s; }
  });
  canvasEl.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) { if (touches.size === 2) zoomGoal = clamp(pinch.z * pinch.d / spread(), ZOOM.min, ZOOM.max); return; }
    if (!press || e.pointerId !== press.id) { if (free() && e.pointerType === 'mouse') canvasEl.style.cursor = spotAt(e.clientX, e.clientY) ? 'pointer' : ''; return; }
    if (press.touch) {
      const dx = e.clientX - press.x, dy = e.clientY - press.y, d = Math.hypot(dx, dy);
      if (!press.moved && d < 9) return;
      press.moved = true; goal = null;
      const k = Math.min(1, d / 48), el = $('stick');
      stick.on = true; stick.x = dx / d * k; stick.y = dy / d * k;
      el.classList.add('on'); el.style.left = press.x + 'px'; el.style.top = press.y + 'px';
      el.firstElementChild.style.transform = `translate(${stick.x * 40}px, ${stick.y * 40}px)`;
    } else if (press.drag) { const g = groundAt(e.clientX, e.clientY); if (g) goal = g; }
  });
  const lift = (e) => {
    touches.delete(e.pointerId);
    if (pinch) { if (!touches.size) pinch = null; return; }
    if (!press || e.pointerId !== press.id) return;
    if (press.touch && !press.moved && e.type === 'pointerup') { const s = spotAt(e.clientX, e.clientY); goal = s ? { spot: s, x: s.x, z: s.z } : groundAt(e.clientX, e.clientY); }
    press = null; stick.on = false; stick.x = stick.y = 0; $('stick').classList.remove('on');
  };
  canvasEl.addEventListener('pointerup', lift); canvasEl.addEventListener('pointercancel', lift);
  canvasEl.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'play') { zoomGoal = clamp(zoomGoal * (1 + Math.sign(e.deltaY) * .09), ZOOM.min, ZOOM.max); wide = false; } }, { passive: false });
  ['gesturestart', 'gesturechange'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
  $('actBtn').addEventListener('click', act);
  $('prompt').addEventListener('click', act);
  $('musicBtn').addEventListener('click', () => audio.toggle());
  $('skyBtn').addEventListener('click', () => { moodName = moodName === 'day' ? 'dusk' : 'day'; document.body.classList.toggle('day', moodName === 'day'); $('skyBtn').setAttribute('aria-label', moodName === 'day' ? '저녁으로 바꾸기' : '낮으로 바꾸기'); });
  $('zoomBtn').addEventListener('click', () => { wide = !wide; $('zoomBtn').setAttribute('aria-label', wide ? '가까이 보기' : '마을 전체 보기'); });
  $('dock').addEventListener('click', (e) => { const b = e.target.closest('[data-action]'); if (b && free()) modals[b.dataset.action](); });

  /* ---------- 움직임 ---------- */
  let stuck = 0, stepCount = 0;
  function collide(p) {
    const R = .45;
    /* 이벤트 장면(모여서 촛불 끄기 등)에서는 친구들끼리 밀어내지 않아요 */
    world.colliders.concat(busy ? [] : Object.values(npcs).map((n) => ({ x: n.root.position.x, z: n.root.position.z, r: .55 }))).forEach((c) => {
      const dx = p.x - c.x, dz = p.z - c.z;
      if (c.r) { const d = Math.hypot(dx, dz), m = c.r + R; if (d < m && d > .001) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } return; }
      const cs = Math.cos(c.a), sn = Math.sin(c.a), lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, ox = c.hx + R - Math.abs(lx), oz = c.hz + R - Math.abs(lz);
      if (ox <= 0 || oz <= 0) return;
      let nx = lx, nz = lz;
      if (ox < oz) nx = Math.sign(lx || 1) * (c.hx + R); else nz = Math.sign(lz || 1) * (c.hz + R);
      p.x = c.x + nx * cs + nz * sn; p.z = c.z - nx * sn + nz * cs;
    });
  }
  function movePlayer(dt) {
    if (leaving) return;
    let ix = 0, iz = 0;
    if (march) {
      const dx = march.x - pos.x, dz = march.z - pos.z, d = Math.hypot(dx, dz);
      march.t += dt;
      if (d < .12 || march.t > 6) { if (d >= .12) { pos.x = march.x; pos.z = march.z; } vel.x = vel.z = 0; const m = march; march = null; m.done(); }
      else { const k = Math.min(1, d / .9) * .7; ix = dx / d * k; iz = dz / d * k; }
    } else if (free() && !(tag && tag.ready > 0)) {
      if (stick.on) { ix = stick.x; iz = stick.y; }
      else if (keys.size) { ix = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); iz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0); const l = Math.hypot(ix, iz) || 1; ix /= l; iz /= l; }
      else if (goal) {
        const dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz);
        if (goal.spot && d < goal.spot.r * .96) { const s = goal.spot; goal = null; vel.x *= .2; vel.z *= .2; s.run(); }
        else if (d < .25) goal = null;
        else { const k = Math.min(1, d / .9); ix = dx / d * k; iz = dz / d * k; }
      }
    }
    const ice = onIce(pos.x, pos.z), grip = 1 - Math.exp(-dt * (ice ? 1.5 : 13)), top = ice ? 7.4 : 5.6;
    vel.x += (ix * top - vel.x) * grip; vel.z += (iz * top - vel.z) * grip;
    const before = { x: pos.x, z: pos.z }, p = { x: pos.x + vel.x * dt, z: pos.z + vel.z * dt };
    collide(p); collide(p);
    if (walkable(p.x, p.z)) { pos.x = p.x; pos.z = p.z; }
    else if (walkable(p.x, pos.z)) { pos.x = p.x; vel.z *= .5; }
    else if (walkable(pos.x, p.z)) { pos.z = p.z; vel.x *= .5; }
    else { vel.x *= .5; vel.z *= .5; }
    const gone = Math.hypot(pos.x - before.x, pos.z - before.z) / Math.max(dt, .001), speed = Math.min(Math.hypot(vel.x, vel.z), gone * 1.2);
    if (goal && !press) { stuck = gone < 1 ? stuck + dt : 0; if (stuck > .5) { goal = null; stuck = 0; } }
    const want = Math.hypot(ix, iz) > .05;
    const stepped = player.update(dt, want || !ice ? speed : .2, vel.x / 5, clock);
    player.root.position.set(pos.x, ice ? .06 : 0, pos.z);
    if (stepped) { audio.step(ice); if (!ice && !(Math.abs(pos.x) < 1.4 && pos.z > 5)) prints.add(pos.x, pos.z, vel.x, vel.z); stepCount++; }
  }

  function findNear() {
    near = null;
    if (!free()) return;
    let best = 9;
    allSpots().forEach((s) => { const far = Math.hypot(s.x - pos.x, s.z - pos.z) / s.r; if (far >= 1) return; const d = far + (s.weak ? .25 : 0) - (s.hot && s.hot() ? 1 : 0); if (d < best) { best = d; near = s; } });
  }
  const promptEl = $('prompt'), actEl = $('actBtn');
  let shownLabel = null;
  function drawPrompt() {
    const label = near ? (typeof near.label === 'function' ? near.label() : near.label) : null;
    if (label !== shownLabel) {
      shownLabel = label;
      promptEl.hidden = !label;
      promptEl.replaceChildren();
      if (label) { const k = document.createElement('kbd'); k.textContent = 'Space'; promptEl.append(k, label); }
      actEl.firstElementChild.textContent = label ? (label.length > 5 ? label.split(' ').slice(-2).join(' ') : label) : '점프';
      actEl.classList.toggle('idle', !label);
    }
    if (!label) return;
    const p = project(near.x, near.h, near.z), w = promptEl.offsetWidth / 2 + 8;
    promptEl.style.transform = `translate(${clamp(p.x, w, innerWidth - w).toFixed(1)}px, ${clamp(p.y - 14, 120, innerHeight - 60).toFixed(1)}px) translate(-50%, -100%)`;
  }

  /* ---------- 카메라 ---------- */
  const look = new THREE.Vector3(0, 2, 8), eye = new THREE.Vector3(0, 13, 34), wantLook = new THREE.Vector3(), wantEye = new THREE.Vector3();
  let aspect = 1, introT = 0;
  function resize() {
    aspect = innerWidth / innerHeight;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = aspect; camera.fov = aspect < .8 ? 50 : 40; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  function cameraFor(target, z, far) {
    const tall = aspect < .8 ? 1.12 : 1, d = 14.2 * z * tall, x = clamp(target.x, -13.5, 13.5);
    /* 불꽃놀이가 이어지는 동안에는 하늘이 조금 더 보이게 고개를 들어요 */
    wantLook.set(x, 2.15 + (far ? .7 : focusOn ? -1.1 : clock < showEnd ? 1.5 : 0) + (target.up || 0), target.z - 1);
    wantEye.set(x, 2.1 + 4.5 * z * tall + (z > 1.4 ? (z - 1.4) * 5 : 0), target.z + d);
  }
  function moveCamera(dt) {
    if (mode === 'card') { pickQ += ((picking ? 1 : 0) - pickQ) * Math.min(1, dt * 2.4); cardPose(eye, look); }
    else if (mode === 'fly') {
      /* 카드 속으로 들어간 다음, 비행기를 눈으로 쫓아가요 */
      introT = Math.min(1, introT + dt / 2.8);
      const p = plane.root.position, near = ease(clamp((flyT - .55) / .45, 0, 1));
      cameraFor(PLACE.dock, 1);
      const home = v4.copy(wantLook);
      const tallScreen = aspect < .8;
      wantEye.lerpVectors(v3.set(p.x * (tallScreen ? .45 : .22), 9, tallScreen ? 53 : 45), v5.copy(wantEye), near);
      wantLook.set(p.x * (tallScreen ? .92 : .6), 2.5 + (p.y - 3) * .36, clamp(p.z, -6, 20)).lerp(home, near * .85);
      const q = 1 - Math.exp(-dt * 3);
      flyEye.lerp(wantEye, q); flyLook.lerp(wantLook, q);
      const d = ease(introT);
      eye.lerpVectors(introEye, flyEye, d); look.lerpVectors(introLook, flyLook, d);
      reveal(d);
    } else if (skyView) {
      camSpeed += (3 - camSpeed) * Math.min(1, dt * .4);
      cameraFor({ x: 0, z: PLACE.cake.z }, 1);
      wantLook.set(wantEye.x, wantEye.y + (aspect < .8 ? 10.5 : 11.5), wantEye.z - 34);
      const q = 1 - Math.exp(-dt * camSpeed), far = v3.copy(look).sub(eye).setLength(36);
      look.copy(eye).add(far); eye.lerp(wantEye, q); look.lerp(wantLook, q);
    } else {
      camSpeed += ((focusOn ? 4 : 7) - camSpeed) * Math.min(1, dt * .7);
      zoom += ((wide ? 2.15 : tag && !tag.home ? Math.max(zoomGoal, aspect < .8 ? 1.75 : 1.45) : zoomGoal) - zoom) * Math.min(1, dt * 4);
      const t = focusOn || pos;
      cameraFor(wide && !focusOn ? { x: pos.x * .35, z: clamp(pos.z, -2, 10) } : t, focusOn ? (focusOn.far ? 1.12 : .82) : zoom, focusOn && focusOn.far);
      const q = 1 - Math.exp(-dt * camSpeed); eye.lerp(wantEye, q); look.lerp(wantLook, q);
    }
    camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
    if (mode === 'card' && !$('coverWrap').hidden) card.pinFront(camera);
    world.heaven.group.position.set(eye.x * .94, eye.y + heavenUp, eye.z);
    /* 화면 위쪽에 달이 걸리도록 하늘 조각을 카메라 기울기에 맞춰요 */
    const pitch = Math.atan2(look.y - eye.y, eye.z - look.z);
    world.heaven.group.rotation.x = clamp(pitch + .285, -.5, .04);
    const sky = world.heaven.uniforms;
    sky.shift.value = Math.max(0, pitch + .285 - .04) / (camera.fov * Math.PI / 180); sky.slide.value = eye.x * .012; sky.aspect.value = aspect;
    /* 확대·축소해도 안개와 '가까운 물건 비치기'가 카메라 거리에 맞게 따라가요 */
    if (mode === 'card') { scene.fog.near = eye.distanceTo(look) * 1.5; fogSpan = 500; }
    else {
      const dist = clamp(Math.abs(wantEye.z - wantLook.z) - 1, 7, 40), k = Math.min(1, dt * (mode === 'fly' ? 1.6 : 5));
      scene.fog.near += ((skyView ? 30 : mode === 'fly' ? 46 : dist * 2.11) - scene.fog.near) * k; fogSpan += (48 - fogSpan) * k;
    }
    scene.fog.far = scene.fog.near + fogSpan;
    const narrow = clamp(aspect / 1.6, .3, 1.1);
    world.heaven.moon.position.x = world.heaven.halo.position.x = 15.5 * narrow; world.heaven.moon.position.y = world.heaven.halo.position.y = aspect < .8 ? -2.5 : 1.4;
    const cx = clamp(look.x, -10, 10), cz = look.z;
    sun.target.position.set(cx, 0, cz - 2); sun.position.set(cx - 11, 22, cz + 14);
  }
  const introEye = new THREE.Vector3(), introLook = new THREE.Vector3(), flyEye = new THREE.Vector3(), flyLook = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3();
  let fogSpan = 48, heavenUp = 0;

  /* ---------- 종이카드: 닫힘(0) → 펼쳐짐(1) ---------- */
  const OPEN_ANGLE = 1.78, smooth = (t) => { const q = clamp(t, 0, 1); return q * q * (3 - 2 * q); }, mix = (a, b, t) => a + (b - a) * t;
  let cardOpen = 0, pickQ = 0, picking = false;
  function cardPose(e, l) {
    const q = smooth(cardOpen), tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * aspect, slim = clamp((aspect - .46) / 1.2, 0, 1);
    const d = mix(mix(34, 50, slim) / tanH, mix(Math.max(mix(27, 40, slim) / tanH, 39 / tanV), Math.max(mix(22, 34, slim) / tanH, 25 / tanV), pickQ), q), el = mix(.95, mix(.6, .7, pickQ), q), az = mix(-.13, 0, q) + Math.sin(clock * .35) * .035;
    /* 고르는 창이 아래에 뜨면, 마을이 위쪽에 크게 보이도록 다가가요 */
    l.set(0, mix(-3, mix(7, 0, pickQ), q), mix(2, mix(3, aspect < .8 ? 22 : 15, pickQ), q));
    e.set(l.x + Math.sin(az) * Math.cos(el) * d, l.y + Math.sin(el) * d, l.z + Math.cos(az) * Math.cos(el) * d);
  }
  function setCard(t) {
    cardOpen = t;
    const a = smooth(t / .78), rise = Math.max(.015, smooth((t - .22) / .5));
    card.setAngle(OPEN_ANGLE * a + Math.sin(clamp((t - .7) / .3, 0, 1) * Math.PI) * .05);
    stage.visible = t > .03; stage.scale.y = rise; stage.position.y = card.hingeY * (1 - rise);
  }
  /* 카드 속으로 들어가는 동안(0→1) 바다가 넓어지고 먼 마을과 하늘 장식이 나타나요 */
  function reveal(q) {
    world.water.group.scale.x = mix(SEA_FIT, 1, smooth(q * 1.4));
    world.water.rows.forEach((r) => { r.visible = q > .12 || r.position.z < CARD_FRONT - 1.5; });
    world.water.bed.visible = q > .12;
    world.far.visible = q > .25; world.far.scale.y = Math.max(.02, backOut(clamp((q - .25) / .7, 0, 1)));
    world.hung.forEach((h, i) => { h.visible = q > .3; h.position.y = 26 + 24 * (1 - smooth((q - .3 - (i % 5) * .04) / .54)); });
    world.heaven.group.visible = q > .3; heavenUp = 34 * (1 - smooth((q - .3) / .7));
    card.group.visible = q < .95; card.base.position.y = -7 * smooth(q * 2.2); card.setAngle(OPEN_ANGLE + (Math.PI - OPEN_ANGLE) * smooth(q * 1.5));
  }

  /* ---------- 수상비행기 ---------- */
  const FLY_SEC = 8, WATER = -1.3, DOCK = [4.75, WATER, 17.6];
  const route = new THREE.CatmullRomCurve3([[-40, 27, -20], [-19, 18.5, -4], [5, 13, 9], [22, 8.6, 16], [23.5, 2.6, 26], [14.5, WATER, 28.5], [7.4, WATER, 26], DOCK].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  let flyT = 0, lastYaw = 0, roll = 0, splashed = false, landed = false, propSpeed = 0;
  function dockPlane() { plane.root.position.set(...DOCK); plane.root.rotation.set(0, Math.PI, 0); flyT = 1; }
  function updatePlane(dt) {
    if (leaving) return;
    const p = plane.root.position;
    if (mode !== 'fly' || landed) {
      propSpeed += (0 - propSpeed) * Math.min(1, dt * 1.2); plane.prop.rotation.z += propSpeed * dt;
      p.y = WATER + Math.sin(clock * 1.5) * .07; plane.root.rotation.set(Math.sin(clock * 1.1) * .015, Math.PI, Math.sin(clock * 1.3 + 1) * .025);
      return;
    }
    flyT = Math.min(1, flyT + dt / FLY_SEC);
    const u = 1 - Math.pow(1 - flyT, 1.75), t = route.getTangentAt(u);
    route.getPointAt(u, p);
    if (p.y < WATER) p.y = WATER;
    const yaw = Math.atan2(t.x, t.z), turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)); lastYaw = yaw;
    const wet = p.y < WATER + .25;
    roll += (clamp(-turn / Math.max(dt, .001) * (wet ? .12 : .8), -.6, .6) - roll) * Math.min(1, dt * 4);
    plane.root.rotation.set(-Math.asin(clamp(t.y, -1, 1)) * .6, yaw, roll);
    propSpeed = mix(34, 10, flyT); plane.prop.rotation.z += propSpeed * dt;
    const colors = ['#FFFFFF', '#DCEBFF', '#B2D0F7'];
    if (wet && !splashed) { splashed = true; audio.splash(); [-1.4, 1.4].forEach((q) => bits.burst([p.x + q, WATER + .5, p.z], 45, colors, { speed: 6, up: 5, life: 1.5 })); }
    if (wet && flyT < .97 && Math.random() < dt * 60) [-1.4, 1.4].forEach((q) => bits.add([p.x + Math.cos(yaw) * q - t.x * 1.8, WATER + .5, p.z - Math.sin(yaw) * q - t.z * 1.8], [(Math.random() - .5) * 3 - t.x, 2 + Math.random() * 2.5 * (1 - flyT) * 3, (Math.random() - .5) * 3 - t.z], colors[Math.floor(Math.random() * 3)], { life: .9, size: 1.2, gravity: 7 }));
    if (flyT >= 1) { landed = true; stepOff(); }
  }
  function seatPlayer(dt) {
    player.update(dt, 0, 0, clock); if (player.ghost) player.ghost.visible = false;
    plane.root.updateMatrixWorld(); player.root.position.copy(plane.seat).applyMatrix4(plane.root.matrixWorld);
    player.body.rotation.z += roll * .5;
  }
  let offing = false;
  async function stepOff() {
    $('skipBtn').hidden = true;
    await tween(.45, () => {});
    const from = player.root.position.clone(); offing = true; audio.pop();
    await tween(.75, (t) => { const q = smooth(t); player.root.position.set(mix(from.x, pos.x, q), mix(from.y, 0, q) + Math.sin(t * Math.PI) * 1.9, mix(from.z, pos.z, q)); player.body.rotation.y = t * Math.PI * 2; });
    audio.step(); bits.burst([pos.x, .3, pos.z], 24, ['#FFFDF6', PAPER.yellow, PAPER.pink], { speed: 2.6, life: 1 });
    offing = false; introT = 1; reveal(1); mode = 'play'; camSpeed = 1.6; player.hop(.6);
    document.body.classList.remove('on-cover'); welcome();
  }
  function skipFlight() {
    if (mode !== 'fly' || landed || introT < .25) return;
    audio.planeStop(); introT = 1; landed = true; splashed = true; dockPlane();
    cameraFor(PLACE.dock, 1); flyEye.copy(wantEye); flyLook.copy(wantLook);
    plane.root.updateMatrixWorld(); player.root.position.copy(plane.seat).applyMatrix4(plane.root.matrixWorld);
    stepOff();
  }

  /* ---------- 매 프레임 ---------- */
  let clock = 0, gateLift = 0, last = performance.now(), slow = 0, frames = 0, lag = .016;
  function animateWorld(dt) {
    world.train.update(clock);
    world.hung.forEach((h, i) => { h.rotation.z = Math.sin(clock * .7 + i * 1.9) * .016 * h.userData.sway; h.rotation.y = Math.sin(clock * .35 + i * 1.3) * .5 * h.userData.sway; });
    /* 문을 지나 광장에 들어서면 가랜드가 무대 막처럼 올라가요 */
    gateLift += ((mode === 'play' && zoom < 1.75 && pos.z < 8.6 ? 1 : 0) - gateLift) * Math.min(1, dt * 3.2);
    world.water.rows.forEach((r, i) => { r.position.x = Math.sin(clock * .55 + i * 1.7) * 1.1; r.position.y = -1.15 + Math.sin(clock * .9 + i) * .05; });
    world.gate.rows.forEach((r, i) => { r.rotation.x = Math.sin(clock * 1.3 + i) * .07; r.rotation.z = Math.sin(clock * .8 + i * 2) * .006; r.position.y = [6.35, 5.15][i] + gateLift * 5.5; r.visible = gateLift < .97; });
    world.fire.flames.forEach((f, i) => { const s = Math.sin(clock * (9 + i * 1.7) + i * 2); f.scale.set(1 - s * .06, 1 + s * .13, 1); });
    cakeWind = Math.max(0, cakeWind - dt * 3.5);
    world.cake.flames.forEach((f, i) => { const b = f.userData.base; f.scale.set(b * (1 + cakeWind * .3), b * (1 + Math.sin(clock * 11 + i * 2) * .14 - cakeWind * .45), b); f.rotation.z = cakeWind * .5 * Math.sin(clock * 31 + i); });
    litLevel += ((lit ? 1 : 0) - litLevel) * Math.min(1, dt * 2);
    world.tree.lights.forEach((m, i) => { const tw = .5 + .5 * Math.sin(clock * 3 + i * 2.1), v = .38 + litLevel * (.45 + tw * .75); m.color.setRGB(v, v, v); });
    world.tree.halo.material.opacity = lit ? .75 + Math.sin(clock * 2.4) * .2 : .4;
    /* 소원카드: 바람에 살랑, 새로 달리면 톡 튀어나오고, 읽을 때는 크게 흔들려요 */
    const now = performance.now();
    world.cards.children.forEach((c, i) => {
      const u = c.userData, grow = u.born ? Math.min(1, (now - u.born) / 650) : 1;
      u.kick = Math.max(0, u.kick - dt * .9);
      c.scale.setScalar(u.slot.s * (grow < 1 ? Math.max(.01, backOut(grow)) : 1 + Math.sin(u.kick * 12) * .12 * u.kick));
      c.rotation.z = Math.sin(clock * 1.4 + i * 1.7) * .07 + Math.sin(u.kick * 16) * .45 * u.kick;
      c.rotation.x = Math.sin(clock * 1.1 + i) * .05;
    });
    world.heaven.clouds.forEach((c, i) => { c.position.x = c.userData.x + Math.sin(clock * .05 + i * 2) * 2.5; c.rotation.z = Math.sin(clock * .4 + i) * .015; });
    const st = (clock + 9) % 30 / 15;
    world.heaven.sleigh.position.set(-44 + st * 70, 1.2 + Math.sin(st * 2.2) * 3, -60); world.heaven.sleigh.rotation.z = .1 - st * .06;
    world.pines.forEach((p, i) => {
      if (p.shake > 0) { p.shake = Math.max(0, p.shake - dt * 1.4); p.obj.rotation.z = Math.sin(p.shake * 26) * .13 * p.shake; }
      else if (i === 0 && !stars.pine.mesh && !stars.pine.taken && clock % 3 < .5) { p.obj.rotation.z = Math.sin(clock * 34) * .025; if (Math.random() < dt * 14) bits.add([p.x + (Math.random() - .5), 1.4 + Math.random() * 1.6, p.z + .9], [0, 1, .3], PAPER.yellow, { life: .8, size: .8, gravity: 1 }); }
      else p.obj.rotation.z = 0;
    });
    if (mode === 'play' && !stars.snowman.mesh && !stars.snowman.taken && clock % 2.4 < .6 && Math.random() < dt * 16) bits.add([PLACE.man.x + (Math.random() - .5) * .9, 2.8 + Math.random() * .4, PLACE.man.z + .3], [(Math.random() - .5) * .8, 1.6, .3], PAPER.yellow, { life: .9, size: .9, gravity: 1.2 });
    Object.values(stars).forEach((s, i) => {
      if (!s.mesh || s.taken || !player) return;
      const rest = .95 + Math.sin(clock * 2.4 + i) * .13, age = s.born ? clock - s.born : 9;
      s.mesh.position.y = age < 1 ? rest + (1 - age) * Math.abs(Math.cos(age * 7)) * 2 : rest;
      s.mesh.userData.inner.rotation.y = clock * 1.8 + i;
      if (mode === 'play' && age > .6 && !busy && Math.hypot(pos.x - s.x, pos.z - s.z) < 1) takeStar(s);
    });
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now;
    /* 계속 느린 기기라면, 카드와 비행기 장면이 늘어지지 않게 시간을 맞춰 건너뛰어요 */
    lag += (Math.min(raw, .6) - lag) * .15;
    const dt = Math.min(raw, mode === 'play' ? .05 : clamp(lag, .05, .4)); clock += dt;
    tweens.forEach((t) => { t.t = Math.min(1, t.t + dt / t.sec); t.fn(t.t); if (t.t >= 1) { tweens.delete(t); t.done(); } });
    applyMood(Math.min(1, dt * 2.5));
    animateWorld(dt);
    updatePlane(dt);
    if (player) {
      if (mode !== 'fly') movePlayer(dt); else if (offing) player.update(0, 0, 0, clock); else seatPlayer(dt);
      updateTag(dt); updateWalkers(dt);
      Object.values(npcs).forEach((n) => { if (talk.open && $('talkName').textContent === n.info.name && $('talkNext').hidden) n.talking = .1; n.update(dt, n.speed || 0, n.dirX || 0, clock); if (!busy && Math.random() < dt * .07) n.hop(.4); });
      findNear(); drawPrompt();
      prints.update(dt);
    }
    moveCamera(dt);
    runShow(); sparks.update(dt, () => audio.boom());
    bits.update(dt); snow.update(dt, clock, { x: look.x, z: look.z + 3 });
    renderer.render(scene, camera);
    /* 느린 기기에서는 해상도를 조금 낮춰요 */
    if (mode === 'play' && !document.hidden) { if (raw > .2) return; slow += raw > .031 ? 1 : 0; if (++frames >= 90) { if (slow > 55 && pixelRatio <= 1) sun.castShadow = false; if (slow > 55 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - .35); renderer.setPixelRatio(pixelRatio); resize(); } slow = frames = 0; } }
  }

  /* ---------- 시작 흐름: 닫힌 카드 → 카드가 펼쳐지며 마을이 일어남 → 캐릭터 고르기 → 수상비행기로 도착 ---------- */
  world.tree.star.visible = world.tree.halo.visible = false;
  function enter(id, quick) {
    Object.keys(CAST).forEach((key) => {
      const s = new Sticker(key, art[key], key === id);
      cast.push(s); scene.add(s.root);
      if (key === id) { player = s; return; }
      const [x, z] = SPOTS[key];
      s.root.position.set(x, 0, z); npcs[key] = s;
      s.spot = { x, z, h: s.info.height + .5, r: 2.6, label: `${s.info.name}에게 말 걸기`, on: () => !tag || tag.npc !== s, run: () => npcTalk(key) };
    });
    if (GUESTS.length) {
      const guestArt = villagerArt(GUESTS);
      GUESTS.forEach((key) => {
        const s = new Sticker(key, guestArt[key]), [x, z] = SPOTS[key];
        cast.push(s); scene.add(s.root); s.root.position.set(x, 0, z); npcs[key] = s;
        s.spot = { x, z, h: s.info.height + .5, r: 2.2, label: `${s.info.name}에게 말 걸기`, run: () => guestTalk(key) };
      });
      partyReady();
    }
    $('picker').hidden = true; $('coverWrap').hidden = true;
    Object.values(stars).forEach((s) => { if (s.mesh) s.mesh.visible = true; });
    canvasEl.focus({ preventScroll: true });
    plane.root.visible = true;
    if (quick || reduceMotion) {
      document.body.classList.remove('on-cover'); mode = 'play'; setCard(1); reveal(1); dockPlane();
      world.pops.forEach((o) => { o.visible = true; }); cameraFor(pos, 1); eye.copy(wantEye); look.copy(wantLook); if (!quick) welcome(); return;
    }
    introEye.copy(eye); introLook.copy(look); introT = 0; mode = 'fly';
    flyT = 0; lastYaw = Math.atan2(32, 24); flyEye.set(-8, 9, aspect < .8 ? 53 : 45); flyLook.set(-20, 9, -6);
    audio.paper(); audio.plane(FLY_SEC);
    Object.values(npcs).forEach((n, i) => popUp(n.root, 1500 + i * 250));
    setTimeout(() => { if (mode === 'fly' && !landed) $('skipBtn').hidden = false; }, 1500);
  }
  $('skipBtn').addEventListener('click', skipFlight);
  /* 카드가 펼쳐지면서 마을 조각이 앞에서부터 하나씩 일어서요 */
  async function openCard() {
    world.pops.slice().sort((a, b) => b.position.z - a.position.z).forEach((o, i) => popUp(o, 1150 + i * 38));
    popUp(world.gifts, 2400);
    await tween(reduceMotion ? .01 : 3.4, setCard);
    await wait(reduceMotion ? 0 : 900);
    picking = true; $('picker').hidden = false;
  }
  const welcome = () => {
    if (BDAY) {
      tip(BDAY_WELCOME[0], 6000); audio.birthday();
      everyone((c) => c.hop(1, true));
      for (let i = 0; i < 6; i++) setTimeout(launchOne, 900 + i * 420);
      setTimeout(() => { if (mode === 'play' && !busy) tip(BDAY_WELCOME[1], 5500); }, 6600);
      return;
    }
    tip(touchDevice ? '화면을 밀어서 걷고, 궁금한 걸 톡 눌러 보세요!' : '방향키나 마우스로 걷고, 스페이스로 말을 걸어 보세요!', 6500);
    setTimeout(() => { if (mode === 'play' && !busy) tip('선착장 옆 게시판에 16일 모임 사진이 붙어 있어요!', 5500); }, 7000);
    if (BEFORE_BDAY) setTimeout(() => { if (mode === 'play' && !busy) tip(BDAY_HINT, 6000); }, 14000);
  };
  /* 생일 당일에는 별 찾기 없이 트리와 케이크가 처음부터 준비돼 있어요 */
  function partyReady() {
    if (lit) return;
    found = STAR_TOTAL; lit = true; world.tree.star.visible = world.tree.halo.visible = world.cakeHolder.visible = true;
    world.colliders.push({ ...PLACE.cake, r: 1.45 });
    Object.values(stars).forEach((s) => { s.taken = true; if (s.mesh) { scene.remove(s.mesh); s.mesh = null; } });
    $('starCount').querySelector('span').textContent = `${STAR_TOTAL} / ${STAR_TOTAL}`;
  }
  const order = ['bird', 'puppy', 'seola'];
  order.forEach((id) => {
    const b = document.createElement('button'), img = new Image(), name = document.createElement('b'), note = document.createElement('span');
    b.type = 'button'; b.className = 'pick'; img.src = CAST[id].src; img.alt = ''; name.textContent = CAST[id].name; note.textContent = CAST[id].note;
    b.append(img, name, note); b.addEventListener('click', () => enter(id), { once: true });
    $('picks').append(b);
  });

  resize(); applyMood(1);
  window.villageReady = true;
  if (params.has('open') || params.has('og')) {
    enter(CAST[params.get('who')] ? params.get('who') : 'bird', true);
    const at = (params.get('at') || '').split(',').map(Number);
    if (at.length === 2 && at.every(Number.isFinite)) { pos.x = at[0]; pos.z = at[1]; }
    if (params.has('lit')) partyReady();
    cameraFor(pos, 1); eye.copy(wantEye); look.copy(wantLook);
    if (params.has('og')) document.body.classList.add('on-cover');
    if (raise) { raise(); audio.autoStart(); setTimeout(() => tip('생일 마을에 돌아왔어요!'), 900); }
  } else {
    mode = 'card'; world.pops.forEach((o) => { o.visible = false; }); world.gifts.visible = false;
    plane.root.visible = false; reveal(0); setCard(0);
    $('loading').classList.add('hidden');
    const cover = setupCover($('cover'), { reduceMotion, onReady: () => $('openBtn').classList.remove('hidden') });
    setTimeout(() => cover.start(), 350);
    $('coverWrap').addEventListener('click', (e) => { if (cover.running && e.target.id !== 'openBtn') cover.finish(); });
    $('openBtn').addEventListener('click', () => {
      audio.autoStart(); audio.paper();
      $('openBtn').classList.add('hidden'); $('coverWrap').classList.add('leaving'); openCard();
    }, { once: true });
  }
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.village = { forceGame: (g) => { forceGame = g; }, get tag() { return tag; }, startTag: (id) => startTag(npcs[id]), pos, stars, world, camera, renderer, scene, spots, npcs, watchSky, plane, card, setCard, get state() { return { mode, found, lit, wished, busy, near: shownLabel, goal, pixelRatio, skyView, zoom, showLeft: showEnd - clock }; } };
  requestAnimationFrame((t) => { last = t; frame(t); });
}

start().catch((e) => { console.error(e); window.showFallback(); });

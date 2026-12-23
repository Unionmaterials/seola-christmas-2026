/* 창: 가방, 상점, 도감, 지도, 이어하기 */
import { CAST, VILLAGERS } from '../../js/config.js';
import { ITEMS, KINDS, SHOP, SEEDS, GOALS, ISLAND, BRIDGE_COST, RECIPES, HOME, MEAL, NOTE_COLORS, TEXT, TOWN, DONATE_REWARD, BOOK, RESIDENTS, KEEPERS, inStash, hot, priceOf, errands, today } from './data.js';
import { icon } from './icons.js';
import { save, touch, takeItems, addItem, countOf, spend, cloudSave, cloudLoad, readCode, showCode } from './save.js';
import { SAND, GRASS, POND, PLACE, ROADS, riverX, riverHalf } from './land.js';
import { world, me, houses, myHouse, myName, setHome, siteOf, isOpen, donate as sendDonation, writePost, removePost, bridgeBuilt, live, line } from './net.js';
import { stars } from './town.js';
import { canFound } from './places.js';
import { pick } from './season.js';

const $ = (id) => document.getElementById(id);
export const won = (n) => n.toLocaleString('ko-KR');
export function el(tag, cls, ...kids) {
  const e = document.createElement(tag); if (cls) e.className = cls;
  kids.flat().forEach((k) => { if (k !== null && k !== undefined && k !== false) e.append(k); });
  return e;
}
const btn = (label, cls, fn) => { const b = el('button', `btn ${cls || ''}`, label); b.type = 'button'; b.addEventListener('click', fn); return b; };
const price = (n) => el('span', 'price', icon('coin', 22), won(n));
const head = (title, sub) => { const h = el('h2', '', title); h.id = 'modalTitle'; return [h, sub ? el('p', 'sub', sub) : null]; };
/* 받침 있는 말 뒤에는 '을', 없으면 '를' */
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c % 28 ? a : b); };

const nameOf = (key) => (KEEPERS[key] || VILLAGERS[key]).name;

export function createPanels({ audio, onOpen, onClose, onCoins, onGoal, onCraft, onLook, onBuild, onMove, onSite, onGive, onRescue, treesOf, friends, tip, where }) {
  const modal = $('modal'), bodyEl = $('modalBody'), letter = modal.querySelector('.letter');
  let lastFocus = null;
  function show(...kids) { bodyEl.replaceChildren(...kids.flat().filter(Boolean)); }
  let page = '';
  function open(render, name) {
    if (modal.hidden) { lastFocus = document.activeElement; onOpen(); } page = name;
    modal.hidden = false; render(); letter.scrollTop = 0; letter.focus({ preventScroll: true });
  }
  function close() { if (modal.hidden) return; modal.hidden = true; page = ''; bodyEl.replaceChildren(); onClose(); if (lastFocus && lastFocus.isConnected && lastFocus.closest('.dock')) lastFocus.focus({ preventScroll: true }); }
  $('modalClose').addEventListener('click', close);
  let downOnBack = false;
  modal.addEventListener('pointerdown', (e) => { downOnBack = e.target === modal; });
  modal.addEventListener('click', (e) => { if (e.target === modal && downOnBack) close(); });
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...letter.querySelectorAll('button, input, textarea')].filter((x) => !x.disabled && x.offsetParent); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === letter)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  function cell(b, i, on, pick) {
    const c = el('button', `cell${on ? ' on' : ''}`, b ? [icon(b.id, 52), b.n > 1 ? el('i', '', String(b.n)) : null] : null);
    c.type = 'button';
    if (!b) { c.disabled = true; c.setAttribute('aria-label', '빈 칸'); } else { c.setAttribute('aria-label', `${ITEMS[b.id].name} ${b.n}개`); c.addEventListener('click', () => pick(i)); }
    return c;
  }
  const grid = (sel, pick) => el('div', 'bag-grid', Array.from({ length: save.cap }, (_, i) => cell(save.bag[i], i, i === sel, pick)));
  const refocus = (sel) => { const c = bodyEl.querySelectorAll('.cell')[sel]; if (c && !c.disabled) c.focus({ preventScroll: true }); };

  /* ---------- 가방 ---------- */
  function eat(sel) { const id = save.bag[sel].id; takeItems(sel, 1); save.boost = Date.now() + MEAL.sec * 1000; touch(); audio.pick(); close(); tip(`${josa(ITEMS[id].name, '을', '를')} 냠냠! ${MEAL.sec}초 동안 걸음이 빨라져요`); }
  /* 보관함: 꾸미개는 눌러서 쓰고 벗고, 가구·씨앗·묘목은 꾸미기에서 놓아요 */
  function stash() {
    const ids = Object.keys(save.stash).filter((id) => ITEMS[id]); if (!ids.length) return el('p', 'hint', '꾸미개와 가구, 씨앗과 묘목은 여기에 모여요.');
    return el('div', 'stash', el('span', 'lbl', '보관함'), el('div', 'row-wrap', ids.map((id) => {
      const it = ITEMS[id], on = it.kind === 'wear' && save.wear[it.slot] === id, c = el('button', `pill${on ? ' on' : ''}`, icon(id, 38), `${it.name}${save.stash[id] > 1 ? ` ×${save.stash[id]}` : ''}`); c.type = 'button';
      if (it.kind === 'wear') { c.setAttribute('aria-pressed', String(on)); c.addEventListener('click', () => { wear(id); bag(); }); } else c.addEventListener('click', () => { if (it.kind === 'seed') { audio.pop(); close(); tip('꾸미기에서 밭을 일군 다음, 밭 앞에서 심어 보세요'); } else { close(); onBuild(it.kind === 'sapling' ? 'tree' : 'decor', id); } }); return c;
    })), el('p', 'hint', '꾸미개를 누르면 쓰거나 벗고, 가구와 묘목을 누르면 놓을 자리를 골라요.'));
  }
  function wear(id) { const s = ITEMS[id].slot; save.wear[s] = save.wear[s] === id ? null : id; touch(); audio.paper(); onLook(); }
  function bag(sel = -1) {
    const b = save.bag[sel], info = b && ITEMS[b.id];
    show(...head('가방', `${save.bag.length} / ${save.cap}칸`), grid(sel, (i) => { audio.pop(); bag(i); refocus(i); }),
      b ? el('div', 'detail', icon(b.id, 64), el('div', '', el('b', '', info.name), el('p', '', info.note), price(info.price)),
        info.kind === 'food' ? btn('먹기', 'green', () => eat(sel)) : null, btn('하나 버리기', 'plain', () => { takeItems(sel, 1); audio.paper(); bag(save.bag[sel] && save.bag[sel].id === b.id ? sel : -1); })) : el('p', 'hint', save.bag.length ? '아이템을 누르면 설명을 볼 수 있어요.' : '아직 비어 있어요. 나무를 흔들거나 바닷가를 걸어 보세요!'),
      tools(), stash());
  }
  function tools() {
    const own = [save.kit && ['shovel', '삽'], save.kit && ['can', '물뿌리개'], save.rod === 1 && ['rod', '낚싯대'], save.rod === 2 && ['rod2', '좋은 낚싯대'], save.shoes && ['shoes', '골판지 운동화']].filter(Boolean);
    return own.length ? el('div', 'tools', el('span', 'lbl', '내 도구'), own.map(([id, n]) => el('span', 'tool', icon(id, 30), n))) : null;
  }

  /* ---------- 상점: 팔기 ---------- */
  function sell(sel = -1, said) {
    const b = save.bag[sel], total = save.bag.reduce((t, x) => t + priceOf(x.id) * x.n, 0);
    const trade = (list) => { let sum = 0, n = 0; list.forEach(([i, k]) => { const id = save.bag[i].id, got = takeItems(i, k); sum += got * priceOf(id); n += got; }); if (!n) return; onCoins(sum); audio.coin(); onGoal('sell'); return `${n}개를 팔고 ${ISLAND.coin} ${won(sum)}개를 받았어요!`; };
    show(...head('무엇을 팔까요?', said || '물건을 고르거나 한꺼번에 팔 수 있어요.'), purse(), el('div', 'hot', icon(hot(), 34), el('span', '', `오늘은 ${josa(ITEMS[hot()].name, '을', '를')} 두 배로 사요!`)), grid(sel, (i) => { audio.pop(); sell(i); refocus(i); }),
      b ? el('div', 'detail', icon(b.id, 64), el('div', '', el('b', '', ITEMS[b.id].name), price(priceOf(b.id))),
        el('div', 'btns', btn('하나 팔기', 'green', () => { const id = b.id, m = trade([[sel, 1]]); sell(save.bag[sel] && save.bag[sel].id === id ? sel : -1, m); }), b.n > 1 ? btn(`${b.n}개 다 팔기`, 'green', () => { const m = trade([[sel, b.n]]); sell(-1, m); }) : null)) : null,
      save.bag.length ? el('div', 'foot', btn(`전부 팔기 (${won(total)})`, '', () => { const m = trade(save.bag.map((x, i) => [i, x.n]).reverse()); sell(-1, m); })) : el('p', 'hint', '팔 물건이 없어요. 섬을 돌며 모아 오세요!'));
  }
  const purse = () => el('div', 'purse', '내 솔방울', price(save.coins));

  /* ---------- 상점: 사기 ---------- */
  function buy(said) {
    show(...head('곰실 상점', said || '섬살이에 도움이 되는 물건이에요.'), purse(), el('div', 'shop-list', SHOP.map((g) => {
      const has = g.has(save), locked = !has && g.need && !g.need(save), poor = save.coins < g.price;
      const b = btn(has ? '샀어요' : locked ? '아직' : '사기', has || locked || poor ? 'plain' : 'green', () => { if (save.coins < g.price) { audio.nibble(); buy(`${ISLAND.coin}이 ${won(g.price - save.coins)}개 모자라요.`); return; } onCoins(-g.price); g.buy(save); touch(); audio.fanfare(); buy(`${josa(g.name, '을', '를')} 샀어요!`); });
      b.disabled = !!(has || locked);
      return el('div', `good${has ? ' has' : ''}`, icon(g.id, 60), el('div', '', el('b', '', g.name), el('p', '', locked ? (g.id === 'rod2' ? '먼저 뒤뚱에게 낚싯대를 받아야 해요.' : '먼저 가방 주머니를 사야 해요.') : g.note), price(g.price)), b);
    })), el('span', 'lbl top', '씨앗과 묘목'), el('div', 'shop-list two', Object.entries(SEEDS).map(([id, cost]) => {
      const has = countOf(id), b = btn('사기', save.coins < cost ? 'plain' : 'green', () => { const y = letter.scrollTop; if (save.coins < cost) { audio.nibble(); buy(`${ISLAND.coin}이 ${won(cost - save.coins)}개 모자라요.`); return; } onCoins(-cost); addItem(id); audio.pick(); buy(`${josa(ITEMS[id].name, '을', '를')} 샀어요! ${ITEMS[id].kind === 'seed' ? '밭 앞에서 심어 보세요.' : '꾸미기의 나무에서 심어 보세요.'}`); letter.scrollTop = y; });
      b.setAttribute('aria-label', `${ITEMS[id].name} 사기`); return el('div', 'good', icon(id, 50), el('div', '', el('b', '', ITEMS[id].name, has ? el('small', '', ` ${has}개`) : null), price(cost)), b);
    })), el('p', 'hint', '꾸미개와 가구는 만들기에서 직접 만들 수 있어요!'));
  }

  /* ---------- 만들기 ---------- */
  let tab = 'wear';
  function craft(said) {
    const tabs = el('div', 'tabs', ['wear', 'decor', 'food'].map((k) => { const b = el('button', `tab${tab === k ? ' on' : ''}`, KINDS[k]); b.type = 'button'; b.setAttribute('aria-pressed', String(tab === k)); b.addEventListener('click', () => { tab = k; audio.paper(); craft(); letter.scrollTop = 0; }); return b; }));
    const ids = Object.keys(RECIPES).filter((id) => ITEMS[id].kind === tab), able = (id) => Object.entries(RECIPES[id]).every(([x, n]) => countOf(x) >= n);
    show(...head('만들기', said || { wear: '재료를 모아 쓰고 들 꾸미개를 만들어요.', decor: '마을과 집 안에 놓을 가구와 장식을 만들어요.', food: '팔면 재료보다 비싸고, 먹으면 걸음이 빨라져요.' }[tab]), tabs, el('div', 'shop-list', ids.sort((a, b) => able(b) - able(a)).map((id) => {
      const ok = able(id), it = ITEMS[id], has = countOf(id);
      const b = btn('만들기', ok ? 'green' : 'plain', () => {
        if (!able(id)) return; Object.entries(RECIPES[id]).forEach(([x, n]) => spend(x, n)); addItem(id); const first = onCraft(id);
        if (it.kind === 'wear' && !save.wear[it.slot]) { save.wear[it.slot] = id; onLook(); craft(`${josa(it.name, '을', '를')} 만들어서 바로 써 봤어요!`); } else craft(`${josa(it.name, '을', '를')} 만들었어요!${first ? ' 도감에도 적었어요.' : ''}`);
      }); b.disabled = !ok;
      return el('div', `good${ok ? ' has' : ''}`, icon(id, 60), el('div', '', el('b', '', it.name, has ? el('small', '', ` ${has}개 있음`) : null), el('div', 'needs', Object.entries(RECIPES[id]).map(([x, n]) => el('span', countOf(x) >= n ? 'ok' : '', icon(x, 24), `${ITEMS[x].name} ${Math.min(countOf(x), n)}/${n}`))), it.price ? price(it.price) : null), b);
    })));
  }

  /* ---------- 우리 집 꾸미기 ---------- */
  let working = false;
  const FAIL = { taken: '아쉽게도 다른 친구가 먼저 자리를 잡았어요.', offline: '지금은 연결이 안 돼요. 잠시 뒤에 다시 해 주세요.' };
  async function change(next, done, pay = 0) {
    const h = myHouse(); if (!h || working) return; working = true; letter.classList.add('waiting');
    const r = await setHome(next); working = false; letter.classList.remove('waiting');
    if (r === 'ok') { if (pay) onCoins(-pay); if (done) done(); } else audio.nibble();
    if (page === 'home') home(r === 'ok' ? '' : FAIL[r] || FAIL.offline); else if (r !== 'ok') tip(FAIL[r] || FAIL.offline);
  }
  function home(said) {
    const h = myHouse(); if (!h) { show(...head('우리 집', '아직 집이 없어요. 꾸미기에서 텐트를 쳐 보세요!')); return; }
    const c = h.data, up = HOME.levels[c.lv + 1], poor = up && save.coins < up.cost, set = (o) => ({ ...c, ...o });
    const paint = (label, key) => el('div', 'paint', el('span', 'lbl', label), HOME[key].map((color, i) => { const b = el('button', `dab${c[key] === i ? ' on' : ''}`); b.type = 'button'; b.style.background = color; b.setAttribute('aria-label', `${label} 색 ${i + 1}`); b.setAttribute('aria-pressed', String(c[key] === i)); b.addEventListener('click', () => { if (c[key] !== i) { audio.pop(); change(set({ [key]: i })); } }); return b; }));

    show(...head(`${h.n}네 ${HOME.levels[c.lv].name}`, said || '바꾼 모습은 섬의 모든 친구에게 보여요.'), shareNote(),
      up ? el('div', 'good', icon('coin', 52), el('div', '', el('b', '', `${josa(up.name, '으로', '로')} 키우기`), price(up.cost)), btn(poor ? '모자라요' : '키우기', poor ? 'plain' : 'green', () => { if (save.coins < up.cost) { audio.nibble(); home(`${ISLAND.coin}이 ${won(up.cost - save.coins)}개 모자라요.`); return; } change(set({ lv: c.lv + 1 }), () => { audio.fanfare(); tip(`${josa(up.name, '이', '가')} 됐어요!`); }, up.cost); })) : null,
      paint('지붕', 'roof'), c.lv ? [paint('벽', 'wall'), paint('문', 'door')] : null,
      el('span', 'lbl top', '집 안'), paint('벽지', 'paper'), paint('바닥', 'floor'), el('p', 'hint', `가구 ${c.items.length} / ${HOME.items}개. 집에 들어가 꾸미기를 누르면 가구를 놓을 수 있어요.`),
      el('div', 'foot', btn('이사하기', 'plain', () => { close(); onMove(); })));
  }
  const shareNote = () => (world.mode === 'shared' ? null : el('p', 'hint warn', world.mode === 'device' ? '지금은 이 기기에만 저장돼요. 마을 저장소를 켜면 모두에게 보여요.' : '마을에 연결하지 못했어요. 잠시 뒤에 다시 열어 주세요.'));

  /* ---------- 게시판 ---------- */
  let color = 0, draft = '';
  const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }); };
  function board(said) {
    const t = el('textarea'); t.maxLength = TEXT.post; t.rows = 2; t.placeholder = '오늘 섬에서 있었던 일을 적어 보세요'; t.value = draft; t.setAttribute('aria-label', '게시판에 남길 글'); t.addEventListener('input', () => { draft = t.value; });
    const dabs = el('div', 'paint', NOTE_COLORS.map((c, i) => { const b = el('button', `dab${i === color ? ' on' : ''}`); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', `쪽지 색 ${i + 1}`); b.addEventListener('click', () => { color = i; board(); }); return b; }));
    const send = btn('붙이기', 'green', async () => {
      const text = line(draft, TEXT.post); if (!text) { audio.nibble(); board('한 글자라도 적어 주세요!'); return; }
      send.disabled = true; const r = await writePost(text, color); if (r === 'ok') { draft = ''; audio.pick(); onGoal('post'); } else audio.nibble();
      if (page === 'board') board(r === 'ok' ? '쪽지를 붙였어요!' : r === 'slow' ? '조금만 쉬었다가 다시 써 주세요.' : FAIL.offline);
    });
    show(...head('마을 게시판', said || '누구나 볼 수 있어요. 전화번호 같은 개인 정보는 적지 마세요.'), shareNote(), el('div', 'write', t, el('div', 'btns', dabs, send)),
      world.posts.length ? el('div', 'posts', world.posts.map((p) => { const n = el('article', 'post', el('header', '', Object.assign(new Image(34, 34), { src: CAST[p.who].src, alt: '' }), el('b', '', p.name), el('span', '', ago(p.at)), p.owner === me.id ? btn('떼기', 'plain mini', async (e) => { e.currentTarget.disabled = true; const r = await removePost(p.id); audio.paper(); if (page === 'board') board(r === 'ok' ? '쪽지를 뗐어요.' : FAIL.offline); }) : null), el('p', '', p.body)); n.style.background = NOTE_COLORS[p.color]; return n; })) : el('p', 'hint', '아직 쪽지가 없어요. 첫 번째로 남겨 보세요!'));
  }

  /* ---------- 친구들 ---------- */
  function people(said) {
    const list = friends(), input = el('input'); input.type = 'text'; input.maxLength = TEXT.name; input.value = myName(); input.autocomplete = 'nickname'; input.setAttribute('aria-label', '내 이름');
    const rename = async () => { const n = line(input.value, TEXT.name); if (!n) { audio.nibble(); return; } save.name = n; touch(); onLook(); audio.pop(); const h = myHouse(); if (h && h.n !== n) await setHome(h.data); if (page === 'people') people(`이제 ${josa(n, '이라고', '라고')} 불러요!`); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); rename(); } });
    show(...head('친구들', said || (live.on ? `지금 섬에 ${list.length + 1}명이 있어요.` : '다른 친구들과 연결하는 중이에요...')), el('div', 'rename', el('span', 'lbl', '내 이름'), input, btn('바꾸기', 'green', rename)),
      el('div', 'shop-list', list.map((p) => el('div', 'good', Object.assign(new Image(48, 48), { src: CAST[p.who].src, alt: '', className: 'face' }), el('div', '', el('b', '', p.name), p.near ? null : el('p', '', p.room ? '건물 안에 있어요' : '바깥에 있어요')), p.near ? btn('만나러 가기', 'green', () => { close(); p.go(); }) : null))),
      el('p', 'hint', list.length ? '가까이 가면 하이파이브, 선물, 가위바위보를 할 수 있어요.' : '같은 주소로 친구를 불러 보세요. 들어오면 섬에서 바로 보여요!'));
  }
  function gift({ name, send }) {
    const all = [...save.bag.map((b) => [b.id, b.n]), ...Object.entries(save.stash)].filter(([id, n]) => ITEMS[id] && (!inStash(id) || n > (save.wear[ITEMS[id].slot] === id ? 1 : 0)));
    show(...head(`${name}에게 선물하기`, '고르면 하나를 바로 건네요.'), all.length ? el('div', 'row-wrap', all.map(([id, n]) => { const b = el('button', 'pill', icon(id, 38), `${ITEMS[id].name} ×${n}`); b.type = 'button'; b.addEventListener('click', () => { close(); send(id); }); return b; })) : el('p', 'hint', '줄 만한 것이 없어요. 섬을 돌며 모아 오세요!'));
  }

  /* ---------- 도감 ---------- */
  function book() {
    const ids = BOOK, n = ids.filter((id) => save.seen[id]).length;
    show(...head('도감', `${ids.length}가지 중 ${n}가지를 찾았어요.`), Object.entries(KINDS).filter(([kind]) => ids.some((id) => ITEMS[id].kind === kind)).map(([kind, label]) => el('section', 'book', el('h3', '', label), el('div', 'book-grid', ids.filter((id) => ITEMS[id].kind === kind).map((id) => {
      const s = save.seen[id];
      return el('div', `page${s ? '' : ' unknown'}`, icon(id, 58), el('b', '', s ? ITEMS[id].name : '???'), el('span', '', s ? (s.max ? `최고 ${s.max}cm` : `${s.n}개`) : ''));
    })))));
  }

  /* ---------- 지도 ---------- */
  function map() {
    const c = document.createElement('canvas'), W = 1040, H = 760, q = 12, g = c.getContext('2d'); c.width = W; c.height = H; c.className = 'map'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '종이섬 지도');
    const X = (x) => W / 2 + x * q, Z = (z) => H / 2 - 12 + z * q, path = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); };
    g.fillStyle = '#A9D4F2'; g.fillRect(0, 0, W, H);
    g.lineJoin = 'round'; path(SAND); g.closePath(); g.fillStyle = '#F6DFAE'; g.strokeStyle = '#FFFDF6'; g.lineWidth = 12; g.stroke(); g.fill(); path(GRASS); g.closePath(); g.fillStyle = pick('#9BD477', '#EAF2FB'); g.fill();
    ROADS.forEach((r) => { path(r); g.strokeStyle = '#F0D9A8'; g.lineWidth = 24; g.lineCap = 'round'; g.stroke(); });
    g.save(); path(SAND); g.closePath(); g.clip(); g.beginPath(); for (let z = -30; z <= 30; z++) g[z > -30 ? 'lineTo' : 'moveTo'](X(riverX(z) - riverHalf(z)), Z(z)); for (let z = 30; z >= -30; z--) g.lineTo(X(riverX(z) + riverHalf(z)), Z(z)); g.closePath(); g.fillStyle = '#6FB9E8'; g.fill(); g.restore();
    g.beginPath(); g.ellipse(X(POND.x), Z(POND.z), POND.rx * q, POND.rz * q, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(X(PLACE.plaza.x), Z(PLACE.plaza.z), PLACE.plaza.rx * q, PLACE.plaza.rz * q, 0, 0, 7); g.fillStyle = '#FFF6E4'; g.fill();
    g.fillStyle = '#D9AC73'; g.fillRect(X(-1.2), Z(24), 2.4 * q, 8 * q); g.strokeStyle = '#B33429';
    const PATHC = ['#E9CE9A', '#C99A62', '#C9CED9', '#E0A585'];
    world.things.forEach((t) => { if (t.k === 'path' || t.k === 'field') { g.fillStyle = t.k === 'field' ? '#A8764E' : PATHC[t.data.s]; g.fillRect(X(t.x - .5), Z(t.z - .5), q, q); } });
    treesOf().forEach((t) => { g.beginPath(); g.arc(X(t.x), Z(t.z), 8, 0, 7); g.fillStyle = { pine: '#3C9D6A', cherry: '#F5A9C4' }[t.kind] || '#5DB56B'; g.fill(); });
    const cabin = (px, pz, wall, roof, s = 1) => { const x = X(px), y = Z(pz); g.fillStyle = wall; g.strokeStyle = '#5B4636'; g.lineWidth = 4; g.beginPath(); g.rect(x - 20 * s, y - 8 * s, 40 * s, 30 * s); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 29 * s, y - 6 * s); g.lineTo(x, y - 32 * s); g.lineTo(x + 29 * s, y - 6 * s); g.closePath(); g.fillStyle = roof; g.fill(); g.stroke(); };
    cabin(PLACE.shop.x, PLACE.shop.z, '#FFF4E2', '#4FB38A', 1.25); cabin(PLACE.office.x, PLACE.office.z, '#FFF4E2', '#E8685C', 1.25);
    houses().forEach((h) => cabin(h.x, h.z, HOME.wall[h.data.wall], HOME.roof[h.data.roof])); const sites = Object.keys(TOWN).map(siteOf).filter(Boolean); sites.forEach((s) => { if (isOpen(s.data.f)) cabin(s.x, s.z, '#E8EBF2', '#7E8FC4', 1.3); else { g.setLineDash([8, 7]); g.lineWidth = 4; g.strokeStyle = '#B98A55'; g.strokeRect(X(s.x) - 36, Z(s.z) - 24, 72, 48); g.setLineDash([]); } });
    if (bridgeBuilt()) { g.fillStyle = '#C97B3F'; g.fillRect(X(PLACE.bridge.x - 3.4), Z(1.8), 6.8 * q, 2.4 * q); }
    const small = innerWidth < 600, label = (t, x, z, color = '#5B4636') => { g.font = `400 ${small ? 50 : 36}px "Single Day", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = '#FFFDF6'; g.strokeText(t, X(x), Z(z)); g.fillStyle = color; g.fillText(t, X(x), Z(z)); };
    label('과수원', -26, 6); label('치즈네 숲', -13, -20); label('연못', POND.x, POND.z); label('상점', PLACE.shop.x, PLACE.shop.z, '#B33429'); label('사무소', PLACE.office.x, PLACE.office.z, '#B33429'); label('광장', 0, 4); houses().forEach((h) => label(h.o === me.id ? '우리 집' : h.n, h.x, h.z + 3, h.o === me.id ? '#B33429' : '#5B4636')); sites.forEach((s) => label(TOWN[s.data.f].name, s.x, s.z + 3.4, '#2F6FB0')); label(bridgeBuilt() ? '다리' : '공사 중', PLACE.bridge.x, 3); label('꽃들판', 29, -2); label('바닷가', -20, 21.6); label('비행기', 5.6, 28);
    friends().filter((p) => !p.room).forEach((p) => { g.beginPath(); g.arc(X(p.x), Z(p.z), 12, 0, 7); g.fillStyle = '#3D8FD6'; g.strokeStyle = '#FFFDF6'; g.lineWidth = 6; g.stroke(); g.fill(); });
    const at = where(); g.beginPath(); g.arc(X(at.x), Z(at.z), 15, 0, 7); g.fillStyle = '#E8483C'; g.strokeStyle = '#FFFDF6'; g.lineWidth = 7; g.stroke(); g.fill();
    show(...head('섬 지도', '빨간 점이 나, 파란 점이 친구예요.'), c, el('div', 'row-wrap mapline', el('span', 'hint', '길이 막혔거나 갇혔나요?'), btn('사무소 앞으로 가기', 'plain', onRescue)), goalList(), cloud());
  }
  function goalList() {
    return el('div', 'goals', el('span', 'lbl', '할 일'), GOALS.map((g) => el('div', save.goals[g.id] ? 'done' : '', el('i', '', save.goals[g.id] ? '✓' : ''), g.id === 'bridge' && !save.goals.bridge && world.bridge ? `${g.text} (${won(world.bridge)} / ${won(BRIDGE_COST)})` : g.text)));
  }

  /* ---------- 마을사무소: 마을 사업 ---------- */
  const bar = (n, all) => { const i = el('i'); i.style.width = `${Math.min(100, n / all * 100)}%`; const b = el('div', 'bar', i, el('span', '', `${won(n)} / ${won(all)}`)); return b; };
  const giveBtns = (left, fn) => { const max = Math.min(left, save.coins); return el('div', 'btns', [100, max].filter((n, i, a) => n > 0 && n <= max && a.indexOf(n) === i).map((n) => btn(`${won(n)}개 보태기`, 'green', async () => { if (working) return; working = true; letter.classList.add('waiting'); const ok = await fn(n); working = false; letter.classList.remove('waiting'); if (page === 'town') town(ok ? '고마워요! 섬이 조금씩 자라고 있어요.' : FAIL.offline); })), max <= 0 ? el('span', 'hint', `${ISLAND.coin}이 없어요`) : null); };
  function town(said) {
    const s = stars(), line_ = s.next ? `섬 점수 ${s.n}점. ${s.next}점이 되면 별이 하나 늘어요.` : `섬 점수 ${s.n}점. 별 다섯 개, 최고의 섬이에요!`;
    show(...head('마을 사업', said || '자리를 정하고 다 같이 솔방울을 모으면 문을 열어요.'), shareNote(), el('div', 'rank', el('b', '', '★'.repeat(s.stars) + '☆'.repeat(5 - s.stars)), el('p', '', line_), el('p', 'hint', '집을 키우고, 나무와 꽃을 심고, 길을 깔고, 기증하면 점수가 올라요.')), purse(),
      el('div', 'shop-list', Object.entries(TOWN).map(([f, t]) => {
        const site = siteOf(f), open = isOpen(f), can = canFound(f), body = el('div', '', el('b', '', t.name), el('p', '', t.note)); let side = null;
        if (open) side = el('span', 'done-tag', '문 열었어요'); else if (site) body.append(bar(site.data.paid, t.cost), giveBtns(t.cost - site.data.paid, (n) => onGive(site, n))); else if (!can) { body.append(el('p', 'hint', `섬 별점이 ${t.stars}개가 되면 지을 수 있어요.`)); side = el('span', 'done-tag off', '아직'); } else side = btn('자리 고르기', 'green', () => { close(); onSite(f); });
        return el('div', `good${open ? ' has' : ''}`, icon(f, 60), body, side);
      }), el('div', `good${bridgeBuilt() ? ' has' : ''}`, icon('path1', 60), (() => { const b = el('div', '', el('b', '', '동쪽 다리'), el('p', '', '체리와 코스모스가 피는 꽃들판으로 건너가요.')); if (!bridgeBuilt()) b.append(bar(world.bridge, BRIDGE_COST), giveBtns(BRIDGE_COST - world.bridge, (n) => onGive(null, n))); return b; })(), bridgeBuilt() ? el('span', 'done-tag', '놓였어요') : null)));
  }

  /* ---------- 마을사무소: 오늘의 부탁 (날마다 세 가지) ---------- */
  function errand(said) {
    if (save.errand.day !== today()) { save.errand = { day: today(), done: [] }; touch(); }
    show(...head('오늘의 부탁', said || '날마다 세 가지 부탁이 새로 올라와요.'), el('div', 'shop-list', errands().map(([id, n, pay, who]) => {
      const done = save.errand.done.includes(id), have = countOf(id), ok = have >= n, b = btn(done ? '들어줬어요' : '건네기', ok && !done ? 'green' : 'plain', () => { if (save.errand.done.includes(id) || !spend(id, n)) return; save.errand.done.push(id); touch(); onCoins(pay); audio.fanfare(); errand(`${josa(nameOf(who), '이', '가')} 고맙대요! ${ISLAND.coin} ${won(pay)}개를 받았어요.`); }); b.disabled = done || !ok;
      return el('div', `good${done ? ' has' : ''}`, icon(id, 60), el('div', '', el('b', '', `${nameOf(who)}의 부탁`), el('div', 'needs', el('span', ok || done ? 'ok' : '', `${ITEMS[id].name} ${done ? n : Math.min(have, n)}/${n}`)), price(pay)), b);
    })), el('p', 'hint', `보통 가게에 파는 것보다 ${ISLAND.coin}을 더 많이 줘요.`));
  }

  /* ---------- 기증하기 ---------- */
  function donate(f, said) {
    const t = TOWN[f], all = Object.keys(ITEMS).filter((id) => t.takes.includes(ITEMS[id].kind)), done = all.filter((id) => world.museum[id]).length, can = all.filter((id) => !world.museum[id] && countOf(id)), old = all.filter((id) => world.museum[id] && countOf(id));
    show(...head(`${t.name}에 기증하기`, said || `${all.length}가지 중 ${done}가지가 모였어요. 하나 기증하면 ${ISLAND.coin} ${DONATE_REWARD}개를 드려요.`), shareNote(), can.length ? el('div', 'shop-list', can.map((id) => {
      const b = btn('기증하기', 'green', async () => { if (working || !spend(id)) return; working = true; letter.classList.add('waiting'); const r = await sendDonation(id); working = false; letter.classList.remove('waiting');
        if (r === 'ok') { onCoins(DONATE_REWARD); onGoal('donate'); audio.fanfare(); } else { addItem(id); audio.nibble(); } if (page === 'donate') donate(f, r === 'ok' ? `${josa(ITEMS[id].name, '을', '를')} 기증했어요! 이름표에 내 이름이 적혀요.` : r === 'taken' ? '방금 다른 친구가 먼저 기증했어요.' : FAIL.offline); });
      return el('div', 'good', icon(id, 56), el('div', '', el('b', '', ITEMS[id].name), el('p', '', ITEMS[id].note)), b);
    })) : el('p', 'hint', old.length ? '가방에 있는 건 벌써 모두 전시되어 있어요. 새로운 걸 찾아 와 주세요!' : f === 'museum' ? '기증할 것이 없어요. 반짝이는 땅을 파거나 바닷가와 숲을 돌아보세요!' : '기증할 물고기가 없어요. 낚시하고 다시 와 주세요!'));
  }

  /* ---------- 이어하기 코드 ---------- */
  function cloud() {
    if (world.mode !== 'shared') return el('p', 'hint', '섬은 이 기기에 저절로 저장돼요.');
    const note = el('p', 'hint', readCode() ? `내 코드: ${showCode(readCode())}` : '코드를 만들면 다른 기기에서도 이어 할 수 있어요.');
    const input = el('input'); input.type = 'text'; input.maxLength = 16; input.placeholder = 'ABCD-EFGH-JKLM'; input.autocomplete = 'off'; input.setAttribute('aria-label', '이어하기 코드');
    return el('div', 'cloud', el('span', 'lbl', '이어하기'), note, el('div', 'btns', btn(readCode() ? '지금 섬 저장하기' : '코드 만들기', 'green', async (e) => { const b = e.currentTarget; b.disabled = true; try { note.textContent = `저장했어요! 내 코드: ${showCode(await cloudSave())}`; audio.pick(); } catch (err) { console.error(err); note.textContent = '저장하지 못했어요. 잠시 뒤에 다시 해 주세요.'; } b.disabled = false; }),
      input, btn('불러오기', 'plain', async () => { try { if (await cloudLoad(input.value)) location.reload(); else note.textContent = '그 코드로 저장된 섬이 없어요. 글자를 다시 확인해 주세요.'; } catch (err) { console.error(err); note.textContent = '불러오지 못했어요. 잠시 뒤에 다시 해 주세요.'; } })), el('p', 'hint', '불러오면 이 기기의 섬이 그 섬으로 바뀌어요.'));
  }

  const pages = { bag, sell, buy, book, map, craft, home, board, people, gift, town, errand, donate };
  /* 열려 있는 창의 내용이 서버에서 바뀌면 다시 그려요 (글을 쓰는 중이면 그대로 둬요) */
  function refresh() { if ((page === 'board' && !draft) || (['home', 'town'].includes(page) && !working)) { const y = letter.scrollTop; pages[page](); letter.scrollTop = y; } }
  return { get open() { return !modal.hidden; }, close, refresh, show: (name, arg) => open(() => pages[name](arg), name) };
}

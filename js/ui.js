/* 말풍선, 편지 창(방명록·메뉴·일정), 방명록 저장 */
import { EVENT, ATTEND, LIMITS, SUPABASE, CAST, VILLAGERS, PLACE_INFO, REPORT, FIRST_MEETING } from './config.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
export const touchDevice = matchMedia('(pointer: coarse)').matches;

export function ddayLabel() {
  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const d = Math.round((Date.parse(EVENT.dateKst) - Date.parse(today)) / 86400000);
  return d > 0 ? `D-${d}` : d === 0 ? 'D-DAY' : `D+${-d}`;
}

/* ---------- 말풍선 ---------- */
export function createTalk({ onBlip }) {
  const box = $('talk'), nameEl = $('talkName'), textEl = $('talkText'), choicesEl = $('talkChoices'), nextEl = $('talkNext');
  let advance = null;
  const bump = () => { if (advance) advance(); };
  box.addEventListener('click', (e) => { if (!e.target.closest('.talk-choices')) bump(); });
  async function line(text, pitch, last) {
    textEl.textContent = ''; nextEl.hidden = true;
    const chars = [...text];
    let skip = false;
    advance = () => { skip = true; };
    for (let i = 0; i < chars.length; i++) {
      textEl.textContent += chars[i];
      if (skip) { textEl.textContent = text; break; }
      if (pitch && i % 2 === 0 && /[가-힣a-z0-9]/i.test(chars[i])) onBlip(pitch);
      await new Promise((r) => setTimeout(r, /[.,!?]/.test(chars[i]) ? 110 : 34));
    }
    if (last) { advance = null; return; }
    nextEl.hidden = false;
    await new Promise((r) => { advance = r; });
    advance = null;
  }
  return {
    get open() { return !box.hidden; },
    next: bump,
    /* choices: [[값, 글자], ...] 를 주면 고른 값을 돌려줘요 */
    async say(who, lines, choices) {
      const info = CAST[who] || VILLAGERS[who] || { name: who, pitch: who === '눈사람' ? 340 : 0 };
      document.body.classList.add('talking');
      nameEl.textContent = info.name; nameEl.hidden = !info.name;
      choicesEl.replaceChildren(); box.hidden = false;
      let picked = null;
      for (let i = 0; i < lines.length; i++) await line(lines[i], info.pitch, choices && i === lines.length - 1);
      if (choices) {
        nextEl.hidden = true;
        picked = await new Promise((r) => {
          choices.forEach(([value, label]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => r(value)); choicesEl.append(b); });
          if (!touchDevice) choicesEl.firstChild.focus();
        });
      }
      box.hidden = true; document.body.classList.remove('talking'); $('view').focus({ preventScroll: true });
      return picked;
    }
  };
}

/* ---------- 방명록 저장소 ---------- */
const STORE_KEY = 'seola-guestbook-v1';
const localStore = {
  shared: false,
  async list() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (err) {
      console.warn('guestbook read failed', err);
      return [];
    }
  },
  async add(entry) {
    const all = await this.list();
    const saved = { ...entry, created_at: new Date().toISOString() };
    localStorage.setItem(STORE_KEY, JSON.stringify([saved, ...all]));
    return saved;
  }
};

function createSupabaseStore({ url, anonKey }) {
  const endpoint = `${url.replace(/\/+$/, '')}/rest/v1/guestbook`;
  const headers = { apikey: anonKey };
  return {
    shared: true,
    async list() {
      const res = await fetch(`${endpoint}?select=name,attend,message,created_at&order=created_at.desc&limit=300`, { headers });
      if (!res.ok) throw new Error(`guestbook list failed: HTTP ${res.status}`);
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    },
    async add({ name, attend, message }) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ name, attend, message })
      });
      if (!res.ok) throw new Error(`guestbook insert failed: HTTP ${res.status} ${await res.text()}`);
    }
  };
}
/* 내 컴퓨터에서 미리 볼 때는 실제 방명록을 건드리지 않아요. 주소 뒤에 ?live를 붙이면 실제 방명록을 써요. */
const isPreview = ['localhost', '127.0.0.1'].includes(location.hostname) && !params.has('live');
const connected = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE.url) && SUPABASE.anonKey.length > 20;
export const guestbook = isPreview || !connected ? localStore : createSupabaseStore(SUPABASE);

/* ---------- 편지 창 ---------- */
export function createModals({ onSent, onLetters, onOpen, onClose }) {
  const modal = $('modal'), modalBody = $('modalBody');
  let lastFocus = null, lastSentAt = 0;
  const SEND_COOLDOWN_MS = 20000;
  function openModal(build) {
    lastFocus = document.activeElement;
    modalBody.replaceChildren();
    build(modalBody);
    modal.hidden = false;
    syncViewport();
    onOpen();
    /* on phones, focusing a field would pop the keyboard immediately — focus the letter instead */
    const first = touchDevice ? null : modal.querySelector('input, textarea, a, button:not(.close)');
    (first || modal.querySelector('.letter')).focus({ preventScroll: true });
  }
  function syncViewport() {
    const vv = window.visualViewport;
    const height = vv ? vv.height : window.innerHeight;
    const top = vv ? vv.offsetTop : 0;
    const root = document.documentElement.style;
    root.setProperty('--vv-h', Math.round(height) + 'px');
    root.setProperty('--vv-top', Math.round(top) + 'px');
    modal.classList.toggle('kb', touchDevice && height < window.screen.height * .6);
  }
  if (window.visualViewport) {
    visualViewport.addEventListener('resize', syncViewport);
    visualViewport.addEventListener('scroll', syncViewport);
  }
  window.addEventListener('resize', syncViewport);
  modal.addEventListener('focusin', (e) => {
    if (!e.target.matches('input[type=text], textarea')) return;
    setTimeout(() => { syncViewport(); e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 320);
  });
  syncViewport();
  /* 바깥 링크(네이버 지도, 1차 고토위)는 항상 새 창(새 탭)으로 열어요. 막히면 같은 창에서라도 열어요 */
  function outLink(text, url, cls = 'btn green') {
    const a = el('a', { class: cls, href: url, target: '_blank', rel: 'noopener noreferrer', text });
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch { /* 다른 창이면 무시 */ } } else location.href = url;
    });
    return a;
  }
  const mapLink = (text) => outLink(text, PLACE_INFO.mapUrl);
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    });
    children.forEach((c) => node.append(c));
    return node;
  }
  function renderLetters(listEl, entries) {
    listEl.replaceChildren();
    if (!entries.length) {
      listEl.append(el('p', { class: 'sub', text: '아직 도착한 편지가 없어요. 첫 번째 편지를 넣어주세요!' }));
      return;
    }
    entries.forEach((entry, i) => {
      const note = el('div', { class: 'note', style: `--r:${(i % 3 - 1) * .6}deg` });
      const head = el('div');
      head.append(el('b', { text: entry.name }), el('span', { class: 'badge', text: ATTEND[entry.attend] || '' }));
      note.append(head, el('p', { text: entry.message }));
      listEl.append(note);
    });
  }
  function closeModal() {
    modal.hidden = true;
    if (lastFocus && !touchDevice) lastFocus.focus({ preventScroll: true });
    onClose();
  }
  $('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key !== 'Tab') return;
    const items = [...modal.querySelectorAll('button, a[href], input:not([tabindex="-1"]), textarea')].filter((n) => !n.disabled);
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function showGuestbook() {
    openModal(async (root) => {
      root.append(el('h2', { id: 'modalTitle', text: '설아네 우체통' }), el('p', { class: 'sub', text: '생일 축하 편지를 쏙 넣어주세요' }));
      if (guestbook === localStore) root.append(el("p", { class: "preview-note", text: "미리보기라서 편지가 이 브라우저에만 저장돼요." }));
      const form = el('form', { novalidate: '' });
      form.innerHTML = `
        <div class="field"><label for="gbName">이름</label>
          <input type="text" id="gbName" name="name" maxlength="${LIMITS.name}" autocomplete="nickname" placeholder="예: 산타클로스"></div>
        <div class="field"><span class="lbl">16일 모임에 함께했나요?</span>
          <div class="pills" role="radiogroup" aria-label="모임 참석">
            <input type="radio" name="attend" id="at-yes" value="yes"><label for="at-yes">${ATTEND.yes}</label>
            <input type="radio" name="attend" id="at-no" value="no"><label for="at-no">${ATTEND.no}</label>
          </div></div>
        <div class="field"><label for="gbMsg">축하 메시지</label>
          <textarea id="gbMsg" name="message" maxlength="${LIMITS.message}" placeholder="설아야 생일 축하해!"></textarea>
          <div class="count"><span id="gbCount">0</span> / ${LIMITS.message}</div></div>
        <p class="err" id="gbErr" role="alert"></p>
        <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute; left:-9999px; width:1px; height:1px">
        <button class="btn" type="submit">편지 넣기</button>`;
      const lettersWrap = el('div', { class: 'letters' });
      const title = el('h3', { text: '도착한 편지' });
      const list = el('div');
      lettersWrap.append(title, list);
      root.append(form, lettersWrap);

      const msg = form.querySelector('#gbMsg');
      const err = form.querySelector('#gbErr');
      const count = form.querySelector('#gbCount');
      const clearErr = () => { err.textContent = ''; };
      msg.addEventListener('input', () => { count.textContent = msg.value.length; clearErr(); });
      form.querySelector('#gbName').addEventListener('input', clearErr);
      form.addEventListener('change', clearErr);

      const refresh = async () => {
        try {
          const entries = await guestbook.list();
          onLetters(entries);
          title.textContent = `도착한 편지 ${entries.length}통`;
          renderLetters(list, entries);
        } catch (error) {
          console.error(error);
          title.textContent = '도착한 편지';
          list.replaceChildren(el('p', { class: 'sub', text: '편지함을 불러오지 못했어요. 잠시 후 다시 열어주세요.' }));
        }
      };
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = form.name.value.trim();
        const message = msg.value.trim();
        const attend = (form.querySelector('input[name=attend]:checked') || {}).value;
        if (form.website.value) return;
        if (!name) { err.textContent = '이름을 적어주세요.'; form.name.focus(); return; }
        if (!ATTEND[attend]) { err.textContent = '함께했는지 하나 골라주세요.'; return; }
        if (!message) { err.textContent = '축하 메시지를 한 줄이라도 남겨주세요.'; msg.focus(); return; }
        if (Date.now() - lastSentAt < SEND_COOLDOWN_MS) { err.textContent = '편지가 방금 들어갔어요. 잠깐 뒤에 다시 보내주세요.'; return; }
        const submitBtn = form.querySelector('button[type=submit]');
        submitBtn.disabled = true;
        try {
          await guestbook.add({ name: name.slice(0, LIMITS.name), attend, message: message.slice(0, LIMITS.message) });
          lastSentAt = Date.now();
          form.reset();
          count.textContent = '0';
          await refresh();
          title.textContent += ' · 편지가 쏙 들어갔어요!';
          onSent();
        } catch (error) {
          console.error('guestbook save failed', error);
          err.textContent = '편지를 넣지 못했어요. 잠시 후 다시 시도해주세요.';
        } finally {
          submitBtn.disabled = false;
        }
      });
      await refresh();
    });
  }

  function showMenu() {
    openModal((root) => {
      root.append(el('h2', { id: 'modalTitle', text: '보글보글~ 오늘의 솥 요리' }), el('p', { class: 'sub', text: '모닥불 위에서 맛있게 끓고 있어요' }));
      const grid = el('div', { class: 'menu-grid one' });
      grid.innerHTML = `
        <div class="dish" style="--r:-1.5deg"><svg viewBox="0 0 100 70" aria-hidden="true"><path d="M8 26 H92 Q90 64 50 66 Q10 64 8 26Z" fill="#3D4A7A"/><ellipse cx="50" cy="26" rx="42" ry="9" fill="#F6C38A"/><path d="M30 24 q10 -12 20 0 q10 -12 20 0" stroke="#F08A7A" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M36 14 q-4 -6 0 -12 M64 14 q-4 -6 0 -12" stroke="#BFD3EE" stroke-width="3" fill="none"/></svg>
          <strong>연포탕</strong><span>낙지 쏙~ 시원한 맑은 탕</span></div>`;
      const actions = el('div', { class: 'actions' });
      actions.append(mapLink('가게 위치 (네이버 지도)'));
      root.append(grid, el('p', { text: `16일에 ${PLACE_INFO.name}에서 진짜 연포탕을 먹었어요. 국물까지 싹싹, 정말 맛있었어요!` }), actions);
    });
  }

  /* 선착장 옆 게시판: 16일 모임 결과 보고 + 그날의 앨범 */
  const album = createAlbumViewer(REPORT.album);
  function showReport() {
    openModal((root) => {
      root.append(el('h2', { id: 'modalTitle', text: REPORT.title }), el('p', { class: 'sub', text: REPORT.sub }));
      const head = el('div', { class: 'report-head' }), rows = el('div');
      REPORT.rows.forEach(([k, v]) => { const row = el('div', { class: 'info-row' }); row.append(el('b', { text: k }), el('span', { text: v })); rows.append(row); });
      head.append(rows, el('div', { class: 'stamp', 'aria-hidden': 'true', text: '대성공' }));
      const reviews = el('div', { class: 'reviews' });
      REPORT.reviews.forEach(([title, text], i) => {
        const card = el('div', { class: 'review', style: `--r:${i ? 1.3 : -1.6}deg` });
        card.append(el('b', { text: title }), el('span', { class: 'stars', 'aria-label': '별 다섯 개', text: '★★★★★' }), el('p', { text }));
        reviews.append(card);
      });
      const photos = REPORT.album.filter(([f]) => !/\.mp4$/.test(f)).length, videos = REPORT.album.length - photos;
      const grid = el('div', { class: 'album-grid' });
      REPORT.album.forEach(([file, caption, thumb], k) => {
        const video = /\.mp4$/.test(file);
        const tile = el('button', { type: 'button', class: video ? 'album-tile video' : 'album-tile', 'aria-label': `${caption}${video ? ' (영상)' : ''} 크게 보기`, style: `--r:${((k * 37) % 7 - 3) * .7}deg` });
        tile.append(el('img', { src: `album/thumbs/${thumb || file}`, alt: '', loading: 'lazy', decoding: 'async' }));
        if (video) tile.append(el('span', { class: 'play', 'aria-hidden': 'true', text: '▶' }));
        tile.addEventListener('click', () => album.open(k));
        grid.append(tile);
      });
      const actions = el('div', { class: 'actions' }), all = el('button', { class: 'btn', type: 'button', text: '앨범 처음부터 보기' });
      all.addEventListener('click', () => album.open(0));
      actions.append(all, mapLink('가게 위치 (네이버 지도)'));
      /* 지난 회동: 1차 고토위 기안문으로 */
      const past = el('div', { class: 'past-meeting' });
      past.append(el('span', { class: 'folder', 'aria-hidden': 'true' }), el('div', {}, [el('b', { text: '지난 회동 · 1차 고토위' }), el('span', { text: '2026년 11월 · 업무고충토로 회동' })]), outLink('보러 가기 ↗', FIRST_MEETING.url, 'btn dark'));
      root.append(head, reviews, el('h3', { class: 'album-title', text: `그날의 앨범 · 사진 ${photos}장${videos ? ` · 영상 ${videos}개` : ''}` }), grid, actions, past);
    });
  }

  /* 선착장 결재판: 1차 고토위 기록 */
  function showFirst() {
    openModal((root) => {
      root.append(el('h2', { id: 'modalTitle', text: FIRST_MEETING.title }), el('p', { class: 'sub', text: FIRST_MEETING.sub }));
      const head = el('div', { class: 'report-head' }), rows = el('div');
      FIRST_MEETING.rows.forEach(([k, v]) => { const row = el('div', { class: 'info-row' }); row.append(el('b', { text: k }), el('span', { text: v })); rows.append(row); });
      head.append(rows, el('div', { class: 'stamp', 'aria-hidden': 'true', text: '결재' }));
      const actions = el('div', { class: 'actions' }), next = el('button', { class: 'btn', type: 'button', text: '2차 결과 보고 보기' });
      next.addEventListener('click', showReport);
      actions.append(outLink(FIRST_MEETING.open, FIRST_MEETING.url, 'btn dark'), next);
      root.append(head, el('p', { class: 'note-small', text: '1차 기안문은 새 창으로 열려요.' }), actions);
    });
  }

  /* 표지판: 지난 모임 한눈에 보기 */
  function showInfo() {
    openModal((root) => {
      root.append(el('h2', { id: 'modalTitle', text: '생신모임, 잘 마쳤어요!' }), el('p', { class: 'sub', text: '와 주고 축하해 준 모두 고마워요' }), el('div', { class: 'dday', text: ddayLabel() }));
      [['날짜', EVENT.dateLabel], ['장소', PLACE_INFO.name], ['주인공', '염설아 (31번째 생일 · 12월 23일)'], ['먹은 것', '연포탕 · 낙지초무침'], ['한줄평', '재미있었다! 맛있었다!']].forEach(([k, v]) => {
        const row = el('div', { class: 'info-row' });
        row.append(el('b', { text: k }), el('span', { text: v }));
        root.append(row);
      });
      const actions = el('div', { class: 'actions' }), go = el('button', { class: 'btn', type: 'button', text: '결과 보고 · 앨범 보기' });
      go.addEventListener('click', showReport);
      actions.append(go, mapLink('가게 위치 (네이버 지도)'));
      root.append(actions);
    });
  }
  return { get open() { return !modal.hidden; }, get viewing() { return album.shown; }, mail: showGuestbook, menu: showMenu, info: showInfo, report: showReport, first: showFirst, album: (k = 0) => album.open(k), close: closeModal };
}

/* ---------- 앨범 크게 보기: 사진·영상을 한 장씩, 옆으로 밀거나 버튼으로 넘겨요 ---------- */
function createAlbumViewer(items) {
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const root = make('div', 'album-view'), stage = make('div', 'album-stage'), nav = make('div', 'album-nav');
  const prev = make('button', '', '‹'), next = make('button', '', '›'), count = make('span'), close = make('button', 'album-close', '×'), help = make('p', 'album-help', '옆으로 밀거나 ‹ › 버튼으로 넘겨요');
  root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '그날의 앨범');
  [prev, next, close].forEach((b) => { b.type = 'button'; });
  prev.setAttribute('aria-label', '이전'); next.setAttribute('aria-label', '다음'); close.setAttribute('aria-label', '앨범 닫기'); count.setAttribute('aria-live', 'polite');
  nav.append(prev, count, next); root.append(close, stage, nav, help);
  document.body.append(root);
  let at = 0, frame = null, back = null, drag = null;
  const src = (k) => `album/${items[k][0]}`;
  const isVideo = (k) => /\.mp4$/.test(items[k][0]);
  function preload(k) { if (k >= 0 && k < items.length && !isVideo(k)) { const i = new Image(); i.src = src(k); } }
  function show(k, dir = 0) {
    at = (k + items.length) % items.length;
    const old = frame;
    if (old) { old.querySelectorAll('video').forEach((v) => v.pause()); old.classList.add(dir < 0 ? 'out-right' : 'out-left'); setTimeout(() => old.remove(), 320); }
    frame = make('figure', 'album-photo' + (dir ? (dir < 0 ? ' in-left' : ' in-right') : ''));
    frame.style.setProperty('--r', `${((at * 37) % 7 - 3) * .5}deg`);
    let media;
    if (isVideo(at)) {
      media = make('video'); media.src = src(at); media.controls = true; media.playsInline = true; media.preload = 'metadata';
      if (items[at][2]) media.poster = `album/thumbs/${items[at][2]}`;
    } else { media = make('img'); media.src = src(at); media.alt = items[at][1]; media.draggable = false; }
    frame.append(media, make('figcaption', '', items[at][1]));
    stage.append(frame);
    count.textContent = `${at + 1} / ${items.length}`;
    preload(at + 1); preload(at - 1);
  }
  const flip = (d) => show(at + d, d);
  prev.addEventListener('click', () => flip(-1));
  next.addEventListener('click', () => flip(1));
  close.addEventListener('click', () => hide());
  /* 바깥 빈 곳을 '눌렀다 뗀' 경우에만 닫아요. 밀어서 넘긴 뒤에 따라오는 클릭은 무시해요 */
  let downOnBack = false;
  root.addEventListener('pointerdown', (e) => { downOnBack = e.target === root || e.target === stage; });
  root.addEventListener('click', (e) => { if (downOnBack && !drag && (e.target === root || e.target === stage)) hide(); downOnBack = false; });
  /* 손가락으로 옆으로 밀기 (영상 조작 막대 위는 빼고) */
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('video') && e.offsetY > e.target.clientHeight - 60) return; drag = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { downOnBack = false; flip(dx < 0 ? 1 : -1); }
  });
  stage.addEventListener('pointercancel', () => { drag = null; });
  /* 편지 창보다 먼저 키를 받아요: Esc는 앨범만 닫고, Tab은 앨범 안에서만 돌아요 */
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') hide();
    else if (e.key === 'ArrowLeft') flip(-1);
    else if (e.key === 'ArrowRight') flip(1);
    else if (e.key === 'Tab') {
      const list = [close, ...stage.querySelectorAll('video'), prev, next], i = list.indexOf(document.activeElement);
      list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
    } else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  function hide() {
    if (root.hidden) return;
    stage.querySelectorAll('video').forEach((v) => v.pause());
    root.hidden = true; stage.replaceChildren(); frame = null;
    if (back) back.focus({ preventScroll: true });
  }
  return {
    get shown() { return !root.hidden; },
    open(k = 0) { back = document.activeElement; root.hidden = false; stage.replaceChildren(); frame = null; show(k); next.focus({ preventScroll: true }); }
  };
}

/* ---------- 소원카드 넘겨 보기: 화면에 카드 한 장을 띄우고 옆으로 밀어서 넘겨요 ---------- */
export function createWishViewer({ onShow, onFlip }) {
  const root = $('wish'), stage = $('wishStage'), count = $('wishCount');
  let list = [], at = 0, current = null, colorOf = () => '#FFFDF6', closeNow = null, drag = null;
  const tilt = (k) => `${((k * 37) % 7 - 3) * .8}deg`;
  function makeCard(k) {
    const l = list[k], el = document.createElement('article');
    el.className = 'wish-card'; el.style.setProperty('--c', colorOf(k)); el.style.setProperty('--r', tilt(k));
    const hole = document.createElement('span'); hole.className = 'hole';
    const badge = document.createElement('span'); badge.className = `badge ${l.attend || ''}`; badge.textContent = ATTEND[l.attend] || '편지';
    const msg = document.createElement('p'); msg.textContent = l.message;
    const from = document.createElement('b'); from.className = 'from'; from.textContent = `from. ${l.name}`;
    el.append(hole, badge, msg, from);
    return el;
  }
  function show(k, dir = 0) {
    at = (k + list.length) % list.length;
    const next = makeCard(at), old = current;
    if (dir) {
      next.style.transform = `translateX(${dir * 115}%) rotate(${dir * 14}deg)`; next.style.opacity = '0';
      stage.append(next); void next.offsetWidth;
      next.style.transform = ''; next.style.opacity = '';
    } else stage.append(next);
    if (old) {
      old.classList.remove('dragging');
      old.style.transform = dir ? `translateX(${-dir * 125}%) rotate(${-dir * 16}deg)` : 'scale(.9)'; old.style.opacity = '0';
      setTimeout(() => old.remove(), 380);
    }
    current = next;
    count.textContent = `${at + 1} / ${list.length}`;
    $('wishPrev').hidden = $('wishNext').hidden = list.length < 2;
    onShow(at);
  }
  const go = (d) => { if (list.length > 1) { onFlip(); show(at + d, d); } };
  const close = () => { if (closeNow) closeNow(); };
  $('wishPrev').addEventListener('click', () => go(-1));
  $('wishNext').addEventListener('click', () => go(1));
  $('wishClose').addEventListener('click', close);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'Escape') { e.preventDefault(); close(); }
  }, true);
  /* 손가락이나 마우스로 카드를 끌어서 넘겨요 */
  stage.addEventListener('pointerdown', (e) => {
    if (!current) return;
    drag = { id: e.pointerId, x: e.clientX, dx: 0 }; current.classList.add('dragging');
    try { stage.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    current.style.transform = `translateX(${drag.dx}px) rotate(calc(var(--r) + ${drag.dx * .05}deg))`;
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx } = drag; drag = null;
    if (Math.abs(dx) > 55 && list.length > 1) go(dx < 0 ? 1 : -1);
    else { current.classList.remove('dragging'); current.style.transform = ''; }
  };
  stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
  return {
    get open() { return !root.hidden; },
    /* letters: 최신순 편지, color(k): 카드 색. 닫으면 끝나요 */
    open(letters, color) {
      list = letters; colorOf = color; stage.replaceChildren(); current = null;
      $('wishHelp').textContent = touchDevice ? '옆으로 밀어서 넘겨요' : '← → 키나 끌어서 넘겨요';
      root.hidden = false; document.body.classList.add('wish-open');
      show(0);
      if (!touchDevice) $('wishNext').focus({ preventScroll: true });
      return new Promise((done) => {
        closeNow = () => { closeNow = null; root.hidden = true; document.body.classList.remove('wish-open'); stage.replaceChildren(); current = null; $('view').focus({ preventScroll: true }); done(); };
      });
    }
  };
}

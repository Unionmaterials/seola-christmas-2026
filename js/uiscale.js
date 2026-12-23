/* 화면 크기에 맞춰 버튼과 글씨 크기를 저절로 바꿔요. 짧은 쪽이 760px 이상이면 원래 크기, 휴대폰(375px)이면 약 76%.
   --ui: 메뉴와 버튼 · --ui2: 오래 읽는 창과 말풍선 (덜 줄여요) */
export function uiScale() {
  const short = Math.min(innerWidth, innerHeight), ui = Math.max(.7, Math.min(1, .76 + (short - 375) / 385 * .24)), s = document.documentElement.style;
  s.setProperty('--ui', ui.toFixed(3)); s.setProperty('--ui2', (1 - (1 - ui) * .55).toFixed(3)); return ui;
}
uiScale(); addEventListener('resize', uiScale);

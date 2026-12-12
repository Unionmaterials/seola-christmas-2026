/* 행사 정보 · 대사 · 방명록 설정. 내용만 바꿀 때는 이 파일만 고치면 돼요. */
export const EVENT = {
  title: '설아의 31번째 생신모임',
  startUtc: '2026-12-16T09:30:00Z', endUtc: '2026-12-16T12:30:00Z', dateKst: '2026-12-16',
  dateLabel: '2026년 12월 16일 (수)', timeLabel: '오후 6시 30분',
  placeUrl: 'https://naver.me/5imGK9yr'
};
export const ATTEND = { yes: '참석해요', no: '못 가요', maybe: '아직 몰라요' };
export const LIMITS = { name: 20, message: 200 };

/* 기존 초대장(site/index.html)과 같은 방명록이에요. 공개용(publishable) 키만 넣으세요. 읽기·쓰기만 되고 수정·삭제는 테이블 정책이 막아요.
   비워 두면 편지가 쓴 사람의 브라우저에만 저장돼요. */
export const SUPABASE = { url: 'https://dsvhdthrgpeztdiobshe.supabase.co', anonKey: 'sb_publishable_mNrTWzm1s3YCAGwircm7kw_U3Tfsjjn' };

export const PAPER = {
  red: '#E8483C', green: '#3FAE5A', lime: '#7CCB6A', yellow: '#FFCF33', blue: '#3D8FD6', sky: '#6FB7E8',
  pink: '#F58FB0', orange: '#F7894A', purple: '#8E6BD0', white: '#FFFDF6', navy: '#3D4A7A', kraft: '#D3A56C', bark: '#B98A55'
};

/* pitch: 말소리 높이 */
export const CAST = {
  seola: { name: '설아', src: 'chars/seola.png', height: 2.0, pitch: 620, note: '오늘의 주인공' },
  puppy: { name: '긔미연희', src: 'chars/puppy.png', height: 1.9, pitch: 780, note: '솥 담당' },
  bird: { name: '주노니', src: 'chars/bird.png', height: 1.7, pitch: 440, note: '우체통 담당' }
};

export const STAR_TOTAL = 3;
export const STAR_HINTS = {
  pine: '마을 입구 왼쪽에 자꾸 반짝이는 나무가 있어. 한번 흔들어 봐.',
  ice: '왼쪽 얼음 연못 위에서 뭐가 반짝거려. 미끄러우니까 조심!',
  snowman: '오른쪽 눈사람 모자가 수상해. 말을 걸어 봐.'
};

/* 각 줄이 말풍선 하나예요. seola로 놀러 온 경우에는 toSeola 대사를 써요. */
export const LINES = {
  seola: {
    first: ['어, 왔다! 추운데 오느라 고생했어.', '내 31번째 생신모임 마을에 온 걸 환영해!', '근데 큰일이야... 트리 꼭대기 별이 세 조각으로 흩어졌어.', '마을 어딘가에 있을 텐데, 같이 찾아줄래?'],
    hint: ['별 조각 찾는 중이야?'],
    ready: ['세 조각 다 모았구나! 얼른 트리에 달아 줘!'],
    lit: ['트리에 불 들어왔다! 예쁘다...', '어? 트리 앞에 케이크도 생겼네. 촛불 같이 끄자!'],
    party: ['불꽃놀이 진짜 예쁘다!', '와 줘서 고마워. 진짜로.', '12월 16일 저녁 6시 반! 잊지 않았지?']
  },
  puppy: {
    first: ['킁킁... 냄새 좋지?', '오늘의 솥 요리는 연포탕 아니면 조개찜이래.', '솥을 들여다보면 메뉴를 볼 수 있어!'],
    hint: ['국물은 내가 지키고 있을게.'],
    ready: ['별을 다 모았네! 트리로 가자!'],
    lit: ['번쩍번쩍해! 케이크 냄새도 난다!'],
    party: ['배고프다... 12월 16일까지 어떻게 기다리지?'],
    toSeola: ['설아다! 생일 축하해!', '연포탕이랑 조개찜 중에 뭐가 좋아? 나는 둘 다!']
  },
  bird: {
    first: ['...안녕.', '저 빨간 우체통에 축하 편지를 넣을 수 있어.', '편지가 한 통 올 때마다 트리 아래 선물이 하나씩 늘어나.'],
    hint: ['...별 조각?'],
    ready: ['...세 개. 다 모았네. 트리에 달아 봐.'],
    lit: ['...눈부셔. (좋다는 뜻)'],
    party: ['...편지 썼어? 안 썼으면 쓰고 가.'],
    toSeola: ['...설아. 생일 축하해.', '편지가 와 있을 거야. 트리 아래 선물을 열어 봐.']
  },
  snowman: {
    gift: ['...나는 그냥 눈사람이야. 아무것도 안 숨겼어.', '...알았어, 알았다고. 모자 속에 있던 거 줄게.'],
    after: ['...이제 진짜 없어. 모자 벗기지 마.']
  },
  stall: {
    ask: ['따끈따끈 붕어빵 나왔습니다! 어떤 걸로 드릴까요?'],
    bean: ['팥은 역시 근본이죠. 머리부터 앙!'],
    cream: ['슈크림을 고르다니, 맛잘알이시네요. 꼬리부터 앙!']
  },
  igloo: ['이글루 안에서 소곤소곤 소리가 들려요.', '"...생일 축하 노래 연습 한 번만 더 하자." "...펭!"'],
  tree: {
    empty: ['커다란 크리스마스 트리예요. 꼭대기가 비어서 조금 허전해요.'],
    lit: ['별이 반짝반짝! 트리 아래에 편지 선물이 쌓여 있어요.']
  }
};

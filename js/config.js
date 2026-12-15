/* 행사 정보 · 대사 · 방명록 설정. 내용만 바꿀 때는 이 파일만 고치면 돼요. */
export const EVENT = {
  title: '설아의 31번째 생신모임',
  startUtc: '2026-12-16T09:30:00Z', endUtc: '2026-12-16T12:30:00Z', dateKst: '2026-12-16',
  dateLabel: '2026년 12월 16일 (수)', timeLabel: '오후 6시 30분',
  menu: '연포탕'
};
/* 약속 장소. 지도 링크는 네이버 지도에서 가게 이름으로 검색한 화면이 열려요 */
export const PLACE_INFO = {
  name: '무교동유정낙지 본점',
  address: '서울 중구 세종대로21길 22',
  mapUrl: `https://map.naver.com/p/search/${encodeURIComponent('무교동유정낙지 본점')}`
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

/* 친구들과 하는 미니게임. 설아는 가위바위보, 긔미연희는 술래잡기, 주노니는 참참참 */
export const GAMES = {
  seola: {
    ask: '심심한데 가위바위보 할래? 두 판 먼저 이기면 승리!', go: '좋아, 하자!',
    win: ['으앙, 졌다! 생일인데 좀 봐주지...', '그래도 재밌었다. 또 하자!'],
    lose: ['내가 이겼다~ 오늘은 주인공 운이 좋은 날이야!']
  },
  puppy: {
    ask: '나 잡아 봐라~ 20초 안에 잡으면 네가 이기는 거야!', go: '잡으러 간다!',
    win: ['헥헥... 잡혔다! 너 진짜 빠르다.', '연포탕 먹고 힘내서 다음엔 더 잘 도망갈 거야.'],
    lose: ['메롱~ 못 잡았지!', '숨 좀 돌리고 또 도전해!']
  },
  bird: {
    ask: '...참참참 할래? 손가락 가리키는 쪽으로 고개를 돌리면 지는 거야. 두 점 먼저!', go: '해 보자',
    win: ['...졌다. 너 눈치 빠르네.', '...한 판 더 해도 돼.'],
    lose: ['...이겼다. (뿌듯)', '...다음엔 봐줄게. 아마도.']
  }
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
    party: ['불꽃놀이 진짜 예쁘다!', '와 줘서 고마워. 진짜로.', '12월 16일 저녁 6시 반, 무교동유정낙지 본점! 잊지 않았지?']
  },
  puppy: {
    first: ['킁킁... 냄새 좋지?', '오늘 솥에서 끓는 건 연포탕! 낙지가 통째로 들어갔어.', '모임 날엔 무교동유정낙지 본점에서 진짜 연포탕을 먹는대.', '찾아가는 길은 선착장 옆 게시판에 붙어 있어!'],
    hint: ['국물은 내가 지키고 있을게.'],
    ready: ['별을 다 모았네! 트리로 가자!'],
    lit: ['번쩍번쩍해! 케이크 냄새도 난다!'],
    party: ['배고프다... 무교동 가서 연포탕 먹을 날만 기다려!'],
    toSeola: ['설아다! 생일 축하해!', '생일엔 역시 연포탕이지! 낙지 먹고 31살도 힘차게!']
  },
  bird: {
    first: ['...안녕.', '저 빨간 우체통에 축하 편지를 넣을 수 있어.', '편지를 넣으면 트리에 소원카드로 매달려. 트리를 누르면 읽을 수 있어.'],
    hint: ['...별 조각?'],
    ready: ['...세 개. 다 모았네. 트리에 달아 봐.'],
    lit: ['...눈부셔. (좋다는 뜻)'],
    party: ['...편지 썼어? 안 썼으면 쓰고 가.'],
    toSeola: ['...설아. 생일 축하해.', '트리에 소원카드가 달려 있을 거야. 하나씩 읽어 봐.']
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
    lit: ['별이 반짝반짝! 트리가 환해졌어요.']
  }
};

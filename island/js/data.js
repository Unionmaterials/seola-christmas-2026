/* 종이섬 내용: 아이템, 주민, 할 일, 상점 물건. 여기만 고치면 섬 내용이 바뀌어요 */

export const ISLAND = { name: '종이섬', coin: '솔방울' };
export const EVENT_ISLAND = { url: '../?open&from=island', name: '설아네 생일 마을', note: '이벤트 섬' };

/* price: 상점에 파는 값 · kind: 도감 묶음 */
export const KINDS = { fruit: '과일', forest: '숲', beach: '바닷가', flower: '꽃', rock: '바위', river: '강 물고기', pond: '연못', sea: '바다 물고기', etc: '그 밖', fossil: '화석', crop: '농작물', food: '요리', wear: '꾸미개', decor: '가구·장식', seed: '씨앗', sapling: '묘목' };
export const ITEMS = {
  apple: { name: '사과', kind: 'fruit', price: 40, note: '과수원 나무를 흔들면 떨어져요.' },
  orange: { name: '귤', kind: 'fruit', price: 40, note: '까먹다 보면 손이 노래져요.' },
  peach: { name: '복숭아', kind: 'fruit', price: 60, note: '말랑말랑 달콤해요.' },
  cherry: { name: '체리', kind: 'fruit', price: 120, note: '다리 건너 꽃들판에서만 열려요.' },

  acorn: { name: '도토리', kind: 'forest', price: 30, note: '소나무 밑에 왜 도토리가 있을까요?' },
  branch: { name: '나뭇가지', kind: 'forest', price: 15, note: '소나무를 흔들면 가끔 떨어져요.' },
  mushroom: { name: '버섯', kind: 'forest', price: 60, note: '숲 그늘에서 자라요.' },

  shell: { name: '조개', kind: 'beach', price: 45, note: '귀에 대면 종이 넘기는 소리가 나요.' },
  conch: { name: '소라', kind: 'beach', price: 90, note: '파도가 놓고 간 선물이에요.' },
  starfish: { name: '불가사리', kind: 'beach', price: 140, note: '바다에 떨어진 별이래요.' },

  tulip: { name: '튤립', kind: 'flower', price: 35, note: '색종이로 접은 듯한 꽃잎이에요.' },
  daisy: { name: '데이지', kind: 'flower', price: 35, note: '좋아한다, 안 좋아한다, 좋아한다...' },
  cosmos: { name: '코스모스', kind: 'flower', price: 80, note: '다리 건너 꽃들판에 피어요.' },

  stone: { name: '돌멩이', kind: 'rock', price: 25, note: '바위를 두드리면 나와요.' },
  crystal: { name: '종이 수정', kind: 'rock', price: 400, note: '셀로판지처럼 반짝여요. 아주 드물어요.' },

  minnow: { name: '피라미', kind: 'river', price: 40, size: [6, 14], note: '강에서 가장 흔해요.' },
  crucian: { name: '붕어', kind: 'river', price: 80, size: [15, 35], note: '붕어빵은 아니에요.' },
  carp: { name: '잉어', kind: 'river', price: 180, size: [40, 85], note: '힘이 아주 세요.' },
  salmon: { name: '연어', kind: 'river', price: 450, size: [60, 100], note: '고향 강으로 돌아온 귀한 손님이에요.' },

  frog: { name: '개구리', kind: 'pond', price: 90, size: [5, 11], note: '낚으려던 건 아니었는데...' },
  goldfish: { name: '금붕어', kind: 'pond', price: 160, size: [6, 18], note: '누가 연못에 놓아줬을까요?' },
  catfish: { name: '메기', kind: 'pond', price: 320, size: [40, 90], note: '수염이 멋져요.' },

  mackerel: { name: '전갱이', kind: 'sea', price: 70, size: [18, 38], note: '바다에서 가장 자주 만나요.' },
  squid: { name: '오징어', kind: 'sea', price: 220, size: [22, 48], note: '먹물 조심!' },
  puffer: { name: '복어', kind: 'sea', price: 260, size: [15, 40], note: '화나면 동그래져요. 늘 화나 있어요.' },
  octopus: { name: '낙지', kind: 'sea', price: 380, size: [30, 70], note: '연포탕이 생각나도 참아요.' },
  seabream: { name: '참돔', kind: 'sea', price: 900, size: [40, 90], note: '바다의 왕! 좋은 낚싯대면 더 잘 잡혀요.' },

  boot: { name: '헌 장화', kind: 'etc', price: 10, note: '누가 잃어버린 걸까요? 한 짝뿐이에요.' },

  ammonite: { name: '암모나이트', kind: 'fossil', price: 180, note: '돌돌 말린 조개 친척이에요. 아주 옛날에 살았대요.' },
  trilobite: { name: '삼엽충', kind: 'fossil', price: 220, note: '세 줄 무늬 갑옷을 입었어요.' },
  footprint: { name: '공룡 발자국', kind: 'fossil', price: 260, note: '누가 이렇게 큰 발로 섬을 걸었을까요?' },
  amber: { name: '호박 화석', kind: 'fossil', price: 340, note: '먹는 호박 말고, 나무 진이 굳은 보석이에요.' },
  dinoskull: { name: '공룡 머리뼈', kind: 'fossil', price: 480, note: '크앙! 이빨이 아직도 뾰족해요.' },

  carrot: { name: '당근', kind: 'crop', price: 70, note: '토밍이 자꾸 쳐다봐요.' },
  strawberry: { name: '딸기', kind: 'crop', price: 90, note: '씨가 바깥에 콕콕 박혀 있어요.' },
  tomato: { name: '토마토', kind: 'crop', price: 110, note: '과일일까요, 채소일까요?' },
  pumpkin: { name: '호박', kind: 'crop', price: 200, note: '두 손으로 안아야 해요.' },

  /* 만들기로만 얻어요. 요리는 팔거나 먹고, 꾸미개는 쓰고, 가구와 장식은 마을이나 집 안에 놓아요 */
  juice: { name: '과일 주스', kind: 'food', price: 240, note: '세 가지 과일을 꾹꾹 짰어요.' },
  jelly: { name: '도토리묵', kind: 'food', price: 170, note: '탱글탱글해요.' },
  grill: { name: '생선구이', kind: 'food', price: 170, note: '나뭇가지에 꿰어 노릇노릇 구웠어요.' },
  bungeo: { name: '붕어빵', kind: 'food', price: 220, note: '이번엔 진짜 붕어가 들어갔...을 리가요!' },
  muchim: { name: '낙지초무침', kind: 'food', price: 800, note: '새콤달콤! 16일에 먹은 그 맛이에요.' },
  yeonpo: { name: '연포탕', kind: 'food', price: 850, note: '국물이 끝내줘요. 무교동이 생각나요.' },

  salad: { name: '텃밭 샐러드', kind: 'food', price: 260, note: '아삭아삭! 직접 키워서 더 맛있어요.' },
  pumpkinsoup: { name: '호박죽', kind: 'food', price: 480, note: '달콤하고 뜨끈해요. 새알심도 있어요.' },
  strawcake: { name: '딸기 케이크', kind: 'food', price: 300, note: '누구 생일이었더라? 초는 31개!' },

  flowercrown: { name: '꽃 화관', kind: 'wear', slot: 'head', size: 1.35, dy: -.2, note: '들꽃을 엮어 만든 화관이에요.' },
  acornhat: { name: '도토리 모자', kind: 'wear', slot: 'head', size: 1.15, dy: .02, note: '깍정이를 쏙 뒤집어썼어요.' },
  mushcap: { name: '버섯 모자', kind: 'wear', slot: 'head', size: 1.4, dy: .02, note: '비가 와도 걱정 없어요.' },
  shellpin: { name: '조개 머리핀', kind: 'wear', slot: 'head', size: .62, dy: -.12, dx: .34, note: '바다 냄새가 살짝 나요.' },
  starpin: { name: '별 머리핀', kind: 'wear', slot: 'head', size: .66, dy: -.1, dx: .34, note: '불가사리는 별이 되고 싶었대요.' },
  cherryband: { name: '체리 머리띠', kind: 'wear', slot: 'head', size: 1.2, dy: .05, note: '걸을 때마다 체리가 달랑거려요.' },
  santahat: { name: '산타 모자', kind: 'wear', slot: 'head', size: 1.2, dy: .1, event: true, note: '크리스마스에 광장 트리 밑에서 받았어요.' },
  crown: { name: '수정 왕관', kind: 'wear', slot: 'head', size: 1.15, dy: .08, note: '종이섬에서 제일 반짝이는 모자예요.' },
  pinwheel: { name: '바람개비', kind: 'wear', slot: 'hand', size: 1.1, note: '달리면 빙글빙글 돌 것 같아요.' },
  bouquet: { name: '꽃다발', kind: 'wear', slot: 'hand', size: 1.0, note: '누구에게 줄까요?' },
  lantern: { name: '소라 등불', kind: 'wear', slot: 'hand', size: 1.0, note: '저녁 산책에 딱이에요.' },
  balloon: { name: '복어 풍선', kind: 'wear', slot: 'hand', size: 1.35, note: '화가 난 게 아니라 부풀어 있는 거예요.' },

  flowerpot: { name: '꽃 화분', kind: 'decor', note: '물은 안 줘도 돼요. 종이거든요.' },
  logstool: { name: '통나무 의자', kind: 'decor', note: '앉으면 엉덩이가 따끔해요.' },
  campfire: { name: '모닥불', kind: 'decor', note: '종이라서 조금 조심스러워요.' },
  fruitbasket: { name: '과일 바구니', kind: 'decor', note: '손님이 오면 하나씩 나눠 줘요.' },
  mushstool: { name: '버섯 의자', kind: 'decor', note: '폭신폭신해요.' },
  shelllamp: { name: '조개 가로등', kind: 'decor', note: '밤이면 은은하게 빛나요.' },
  fishbowl: { name: '어항', kind: 'decor', note: '금붕어가 새집을 마음에 들어 해요.' },
  crystaltower: { name: '수정 탑', kind: 'decor', note: '온 동네가 구경하러 와요.' },
  bed: { name: '포근 침대', kind: 'decor', w: 1.5, d: 2, note: '누우면 5초 만에 잠들어요.' },
  table: { name: '나무 식탁', kind: 'decor', w: 1.5, d: 1, note: '연포탕 올려놓기 딱 좋아요.' },
  chair: { name: '나무 의자', kind: 'decor', note: '삐걱거리는 건 기분 탓이에요.' },
  bookshelf: { name: '책장', kind: 'decor', w: 1.5, d: 1, note: '전부 그림책이에요.' },
  rug: { name: '꽃무늬 깔개', kind: 'decor', w: 2.5, d: 2, flat: 1, note: '밟고 다녀도 괜찮아요.' },
  bench: { name: '긴 의자', kind: 'decor', w: 2, d: 1, note: '둘이 앉으면 딱 맞아요.' },
  lamppost: { name: '골목 가로등', kind: 'decor', note: '밤길을 밝혀 줘요.' },
  scarecrow: { name: '허수아비', kind: 'decor', note: '참새랑 친해져 버렸어요.' },
  fountain: { name: '분수', kind: 'decor', w: 2.5, d: 2.5, note: '솔방울을 던지면 소원이 이루어질지도?' },
  pumpkinlamp: { name: '호박등', kind: 'decor', note: '씨익 웃고 있어요.' },

  's-carrot': { name: '당근 씨앗', kind: 'seed', crop: 'carrot', note: '밭에 심으면 3분 뒤에 자라요.' },
  's-strawberry': { name: '딸기 씨앗', kind: 'seed', crop: 'strawberry', note: '밭에 심으면 4분 뒤에 자라요.' },
  's-tomato': { name: '토마토 씨앗', kind: 'seed', crop: 'tomato', note: '밭에 심으면 5분 뒤에 자라요.' },
  's-pumpkin': { name: '호박 씨앗', kind: 'seed', crop: 'pumpkin', note: '밭에 심으면 8분 뒤에 자라요.' },
  't-apple': { name: '사과나무 묘목', kind: 'sapling', tree: 'apple', note: '심으면 3분 만에 쑥쑥 자라요.' },
  't-orange': { name: '귤나무 묘목', kind: 'sapling', tree: 'orange', note: '심으면 3분 만에 쑥쑥 자라요.' },
  't-peach': { name: '복숭아나무 묘목', kind: 'sapling', tree: 'peach', note: '심으면 3분 만에 쑥쑥 자라요.' },
  't-cherry': { name: '벚나무 묘목', kind: 'sapling', tree: 'cherry', note: '분홍 구름이 피어요. 체리도 열려요.' },
  't-pine': { name: '소나무 묘목', kind: 'sapling', tree: 'pine', note: '심으면 3분 만에 쑥쑥 자라요.' }
};
/* 도감에 올라가는 것 (씨앗과 묘목, 며칠 동안만 받는 물건은 빼요) */
export const BOOK = Object.keys(ITEMS).filter((id) => !['seed', 'sapling'].includes(ITEMS[id].kind) && !ITEMS[id].event);
export const inStash = (id) => ['wear', 'decor', 'seed', 'sapling'].includes(ITEMS[id].kind);

/* ---------- 마을 꾸미기 ---------- */
/* 밭: 물을 한 번 주면 남은 시간이 절반이 돼요. sec는 심고 나서 다 자랄 때까지(초) */
export const CROPS = { carrot: { sec: 180 }, strawberry: { sec: 240 }, tomato: { sec: 300 }, pumpkin: { sec: 480 } };
export const TREE_GROW = 180;
export const TREES = ['apple', 'orange', 'peach', 'cherry', 'pine'];
export const PATHS = [{ name: '흙길', cost: 0 }, { name: '나무길', cost: 3 }, { name: '돌길', cost: 3 }, { name: '벽돌길', cost: 5 }];
export const FENCES = [{ name: '나무 울타리', cost: 5 }, { name: '하얀 울타리', cost: 5 }, { name: '덤불 울타리', cost: 8 }];
export const FIELD_COST = 10;
export const FLOWERS = ['tulip', 'daisy', 'cosmos'];
/* 섬에 놓는 것의 크기 [가로, 세로, 층]. 층 0은 바닥(길), 1은 물건, 2는 바닥까지 차지하는 것. 앞마당(들어가는 자리)도 크기에 들어 있어요 */
export function sizeOf(kind, data = {}) {
  if (kind === 'house') return [4.5, 4, 2];
  if (kind === 'site') return [TOWN[data.f].w, TOWN[data.f].d, 2];
  if (kind === 'tree') return [1.5, 1.5, 1];
  if (kind === 'decor') { const i = ITEMS[data.i]; return [i.w || 1, i.d || 1, i.flat ? 0 : 1]; }
  if (kind === 'fence') return [.8, .2, 1];        /* 모서리에서 만날 수 있게 조금 작게 재요 */
  return [1, 1, kind === 'path' ? 0 : kind === 'field' ? 2 : 1];
}
/* 마을 사업: 자리를 먼저 정하고, 다 같이 솔방울을 모으면 문을 열어요. cost는 design/supabase-island.sql의 값과 같아야 해요 */
export const TOWN = {
  museum: { name: '박물관', cost: 800, w: 7.5, d: 5.5, keeper: 'turtle', takes: ['fossil', 'rock', 'beach', 'forest', 'flower'], note: '화석과 섬에서 찾은 것들을 기증해서 함께 채워요.' },
  aquarium: { name: '수족관', cost: 1000, stars: 2, w: 7.5, d: 5.5, keeper: 'turtle2', takes: ['river', 'pond', 'sea'], note: '낚은 물고기를 기증하면 커다란 수조에서 헤엄쳐요.' },
  cafe: { name: '솔방울 찻집', cost: 600, stars: 3, w: 5.5, d: 5, keeper: 'hedgehog', note: '따뜻한 차를 마시면 오래오래 빨리 걸어요.' }
};
export const TEA = { price: 30, sec: 240 };
export const DONATE_REWARD = 60;
/* 섬 별점: 점수를 넘으면 별이 늘고, 사람마다 한 번씩 선물을 받아요 */
export const STARS = [0, 40, 110, 220, 380];
export const POINTS = { house: 15, site: 40, tree: 3, decor: 3, fence: .5, path: .3, field: 2, flower: 1, museum: 4 };
/* 상점에서 파는 씨앗과 묘목 */
export const SEEDS = { 's-carrot': 15, 's-strawberry': 20, 's-tomato': 25, 's-pumpkin': 40, 't-apple': 80, 't-orange': 80, 't-peach': 100, 't-pine': 60, 't-cherry': 160 };
/* 만들기: 재료는 가방에서 바로 빠져요 */
export const RECIPES = {
  flowercrown: { tulip: 2, daisy: 1 }, acornhat: { acorn: 2, branch: 1 }, mushcap: { mushroom: 2 }, shellpin: { shell: 2 }, starpin: { starfish: 1, shell: 1 }, cherryband: { cherry: 2, branch: 1 }, crown: { crystal: 1, stone: 2 },
  pinwheel: { branch: 1, tulip: 1, daisy: 1 }, bouquet: { tulip: 1, daisy: 1, cosmos: 1 }, lantern: { conch: 1, branch: 1 }, balloon: { puffer: 1, branch: 1 },
  flowerpot: { tulip: 1, stone: 1 }, logstool: { branch: 2 }, campfire: { branch: 2, stone: 2 }, fruitbasket: { apple: 1, orange: 1, peach: 1 }, mushstool: { mushroom: 2, branch: 1 }, shelllamp: { shell: 2, stone: 1 }, fishbowl: { goldfish: 1, stone: 1 }, crystaltower: { crystal: 1, stone: 3 },
  bed: { branch: 3, daisy: 2 }, table: { branch: 2, stone: 1 }, chair: { branch: 2 }, bookshelf: { branch: 3, acorn: 1 }, rug: { tulip: 2, daisy: 2 }, bench: { branch: 2, stone: 1 }, lamppost: { branch: 1, stone: 1, shell: 1 }, scarecrow: { branch: 2, pumpkin: 1 }, fountain: { stone: 5, conch: 1 }, pumpkinlamp: { pumpkin: 1, branch: 1 },
  salad: { carrot: 1, tomato: 1 }, pumpkinsoup: { pumpkin: 2 }, strawcake: { strawberry: 2, peach: 1 }, juice: { apple: 1, orange: 1, peach: 1 }, jelly: { acorn: 3 }, grill: { mackerel: 1, branch: 1 }, bungeo: { crucian: 1, acorn: 1 }, muchim: { octopus: 1, orange: 1 }, yeonpo: { octopus: 1, mushroom: 1 }
};
export const MEAL = { sec: 90, speed: 1.3 };     /* 요리를 먹으면 잠깐 빨라져요 */

/* 집: 텐트는 공짜, 조금만 모으면 바로 큰 집이 돼요 */
export const HOME = {
  levels: [{ name: '텐트', cost: 0 }, { name: '종이집', cost: 200 }, { name: '이층집', cost: 600 }],
  roof: ['#4FB38A', '#E8685C', '#5E9FDB', '#F2A33C', '#A98BE0', '#F39BB8'],
  wall: ['#FFF4E2', '#FBE1D3', '#DCEBF7', '#E3F1D6', '#F7E7A9', '#E9DDF6'],
  door: ['#C97B3F', '#E8483C', '#3D8FD6', '#3FAE5A', '#8E6BD0', '#F58FB0'],
  /* 집 안: 벽지와 바닥 색, 방 크기 [가로, 세로], 가구 수 */
  paper: ['#FBE9D2', '#DCEBF7', '#FBDDE3', '#E3F1D6', '#E9DDF6', '#F7E7A9'], floor: ['#D9AC73', '#B98A55', '#A9C7DF', '#F0D9A8', '#D79A8A', '#A5C987'],
  room: [[6, 5], [8, 6], [10.5, 7]], items: 40
};
export const NOTE_COLORS = ['#FFF3B8', '#FFD9DF', '#D8ECFA', '#DDF2D0', '#E9DDF6'];
export const TEXT = { name: 8, post: 100, chat: 40 };
export const EMOTES = [['hi', '안녕!'], ['like', '좋아!'], ['haha', '하하하!'], ['party', '축하해!'], ['dance', '둠칫둠칫']];
/* 낚일 확률 (무게). rare는 좋은 낚싯대일 때 두 배가 돼요 */
export const CATCH = {
  river: [['minnow', 40], ['crucian', 32], ['carp', 16], ['salmon', 4, 1], ['boot', 5]],
  pond: [['frog', 36], ['goldfish', 30], ['catfish', 10, 1], ['boot', 5]],
  sea: [['mackerel', 40], ['squid', 20], ['puffer', 14], ['octopus', 9], ['seabream', 3, 1], ['boot', 4]]
};
/* 땅에서 돋아나는 것들: 구역마다 최대 개수와 다시 나는 시간(초) */
export const WILD = {
  beach: { max: 9, every: 20, pick: [['shell', 60], ['conch', 26], ['starfish', 9]] },
  forest: { max: 8, every: 20, pick: [['mushroom', 45], ['acorn', 55]] },
  meadow: { max: 8, every: 20, pick: [['tulip', 50], ['daisy', 50]] },
  east: { max: 9, every: 20, pick: [['cosmos', 60], ['tulip', 20], ['daisy', 20]] },
  dig: { max: 3, every: 100, pick: [['sparkle', 1]] }      /* 반짝이는 땅: 삽으로 파면 화석이 나와요 */
};
export const DIG = [['ammonite', 30], ['trilobite', 26], ['footprint', 20], ['amber', 14], ['dinoskull', 10]];
export const REGROW = { tree: 2 * 60, pine: 60, rock: 2 * 60 };   /* 초 */

export const BAG = { start: 16, stack: 10 };
/* 곰실 상점 */
export const SHOP = [
  { id: 'bag1', name: '가방 주머니', price: 250, note: '가방이 16칸에서 24칸으로 늘어나요.', has: (s) => s.cap >= 24, buy: (s) => { s.cap = 24; } },
  { id: 'bag2', name: '큰 가방 주머니', price: 900, note: '가방이 36칸으로 늘어나요.', need: (s) => s.cap >= 24, has: (s) => s.cap >= 36, buy: (s) => { s.cap = 36; } },
  { id: 'shoes', name: '골판지 운동화', price: 350, note: '걸음이 더 빨라져요.', has: (s) => s.shoes, buy: (s) => { s.shoes = 1; } },
  { id: 'rod2', name: '좋은 낚싯대', price: 600, note: '당길 시간이 길어지고, 귀한 물고기가 더 잘 물어요.', need: (s) => s.rod >= 1, has: (s) => s.rod >= 2, buy: (s) => { s.rod = 2; } }
];
export const BRIDGE_COST = 600;      /* 섬 친구들이 다 같이 모아요. design/supabase-island.sql의 600과 같아야 해요 */

/* 차례로 하나씩 보여주는 할 일. need가 있으면 그만큼 세요 */
export const GOALS = [
  { id: 'office', text: '마을사무소에 들어가 입주 신고하기', reward: 50 },
  { id: 'home', text: '마음에 드는 곳에 텐트 치기', reward: 100 },
  { id: 'fruit', text: '나무를 흔들어 과일 3개 줍기', need: 3, reward: 100 },
  { id: 'sell', text: '곰실 상점에 들어가 물건 팔기', reward: 100 },
  { id: 'farm', text: '꾸미기에서 밭을 일구고 씨앗 심기', reward: 100 },
  { id: 'craft', text: '만들기로 아무거나 하나 만들기', reward: 100 },
  { id: 'move', text: '꾸미기에서 나무 한 그루 옮겨 심기', reward: 100 },
  { id: 'post', text: '광장 게시판에 글 남기기', reward: 100 },
  { id: 'rod', text: '강가의 뒤뚱에게 낚싯대 받기', reward: 50 },
  { id: 'fish', text: '물고기 한 마리 낚기', reward: 150 },
  { id: 'town', text: '사무소에서 마을 사업에 솔방울 보태기', reward: 150 },
  { id: 'donate', text: '박물관이나 수족관에 하나 기증하기', reward: 200 },
  { id: 'bridge', text: '다 같이 동쪽 다리 놓기', reward: 200 },
  { id: 'sheep', text: '다리 건너 몽글 만나기', reward: 300 }
];

/* 건물을 지키는 친구들 (그림은 js/villagers.js) */
export const KEEPERS = {
  squirrel: { name: '다람', height: 1.75, pitch: 820 }, turtle: { name: '느루', height: 1.75, pitch: 260 }, turtle2: { name: '바루', height: 1.7, pitch: 480 }, hedgehog: { name: '도치', height: 1.6, pitch: 380 }
};
/* 마을사무소에서 처음 만났을 때 */
export const MOVE_IN = ['종이섬 마을사무소에 오신 걸 환영해요! 저는 다람이에요. 콩!', '입주 신고서에 도장 쾅! 텐트랑 삽, 물뿌리개를 드릴게요.', '텐트는 섬 어디든 마음에 드는 곳에 칠 수 있어요. 바닥이 초록색이면 되고, 빨간색이면 안 돼요!'];
/* 사무소에 날마다 세 가지씩 올라오는 부탁: [물건, 개수, 솔방울, 부탁한 친구] */
export const ERRANDS = [
  ['apple', 3, 220, 'bunny'], ['orange', 3, 220, 'penguin'], ['peach', 2, 220, 'bunny'], ['shell', 3, 240, 'cat'], ['conch', 1, 180, 'hedgehog'], ['mushroom', 2, 220, 'cat'], ['acorn', 4, 220, 'squirrel'], ['branch', 3, 130, 'bear'], ['stone', 3, 170, 'turtle'],
  ['tulip', 3, 200, 'bunny'], ['daisy', 3, 200, 'cat'], ['carrot', 2, 260, 'bunny'], ['strawberry', 2, 300, 'hedgehog'], ['tomato', 2, 330, 'bear'], ['minnow', 1, 120, 'cat'], ['crucian', 1, 180, 'penguin'], ['mackerel', 1, 160, 'cat'], ['jelly', 1, 280, 'squirrel'], ['juice', 1, 360, 'turtle'], ['grill', 1, 290, 'penguin']
];
/* 날짜로 정해지는 것들: 모두에게 같은 날 같은 것이 나와요 */
const dayNumber = () => Math.floor((Date.now() + 9 * 3600e3) / 864e5);
export const today = () => String(dayNumber());
const roll = (n) => { let t = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); t ^= t >>> 13; t = Math.imul(t, 0xC2B2AE35); return (t ^ (t >>> 16)) >>> 0; };
export const errands = () => { const pool = ERRANDS.slice(), out = []; for (let i = 0; i < 3; i++) out.push(pool.splice(roll(dayNumber() * 7 + i) % pool.length, 1)[0]); return out; };
/* 오늘 곰실이 두 배로 사는 물건 */
const HOT = ['apple', 'orange', 'peach', 'acorn', 'mushroom', 'shell', 'conch', 'tulip', 'daisy', 'stone', 'crucian', 'mackerel', 'carrot', 'strawberry', 'tomato'];
export const hot = () => HOT[roll(dayNumber() * 3 + 1) % HOT.length];
export const priceOf = (id) => (ITEMS[id].price || 0) * (hot() === id ? 2 : 1);

/* 주민: 이름과 목소리는 생일 마을 친구들과 같아요 (js/config.js의 VILLAGERS) */
export const RESIDENTS = {
  bear: { room: 'shop', at: [0, -1.9], first: ['어서 와! 난 상점을 하는 곰실이라고 해.', '섬에서 주운 건 뭐든 가져와. 솔방울로 바꿔 줄게!', '씨앗이랑 묘목도 팔아. 밭을 일궈서 키워 봐!'],
    chat: [['꿀은 안 팔아. 내가 다 먹거든. 히히.'], ['날마다 두 배로 사는 물건이 달라. 매일 들러 봐!'], ['친구 밭에 물을 주면 친구가 정말 좋아할걸?'], ['다리가 놓이면 손님이 더 많아지겠지?']] },
  squirrel: { room: 'office', at: [0, -1.7], chat: [['섬은 다 같이 꾸미는 거예요. 길도 깔고 꽃도 심어 보세요!'], ['나무가 집 자리를 막고 있으면 옮겨 심으면 돼요.'], ['도장을 하도 찍었더니 손목이 튼튼해졌어요. 콩!']] },
  turtle: { room: 'museum', at: [0, -2.2], first: ['허허... 어서 오게나. 난 관장 느루일세.', '여긴 섬에서 찾은 귀한 것들을 모아 두는 곳이지.', '땅에서 반짝이는 곳을 삽으로 파면 화석이 나온다네. 기증해 주면 자네 이름을 적어 두겠네.'],
    chat: [['화석은 하루아침에 안 만들어진다네. 나도 그렇고.'], ['천천히 보게나. 서두르면 놓치는 게 많아.']] },
  turtle2: { room: 'aquarium', at: [0, -2.2], first: ['안녕! 난 느루 형 동생, 바루야. 형보다 0.1초 빨라!', '물고기를 데려오면 여기서 편하게 살게 해 줄게. 이름표에 네 이름도 적어 줄 거야.'],
    chat: [['낙지는 유리병 뚜껑도 연대. 그래서 뚜껑에 테이프 붙였어.'], ['개구리도 받아! 수영은 잘하니까.']] },
  hedgehog: { room: 'cafe', at: [0, -1.7], first: ['...어서 와. 도치야. 차 마실래?', '...솔방울 차. 마시면 몸이 가벼워져.'],
    chat: [['...오늘 바람 좋더라.'], ['...단골 되면 쿠키 줄게. 아마도.'], ['...혼자 조용히 있어도 괜찮아. 여긴 그런 곳이야.']] },
  bunny: { first: ['깡충! 난 과수원지기 토밍이야.', '나무 앞에 서서 흔들면 과일이 떨어져. 다시 열리는 데는 2분이면 돼!'],
    chat: [['복숭아가 사과보다 비싸게 팔려. 비밀이야!'], ['나무를 옮겨 심어도 열매는 그대로 열려. 신기하지?'], ['당근 심었어? 진짜? 언제 다 자라?'], ['다리 건너에는 체리가 열린대. 먹어 보고 싶다...'], ['설아 생일 잔치 때 뛰느라 다리가 아직도 아파. 깡충!']] },
  penguin: { first: ['펭! 새로 온 친구구나? 난 낚시꾼 뒤뚱이야.', '이 낚싯대 줄게. 물에 비친 그림자 가까이 가서 던져 봐.', '찌가 톡톡 할 땐 참고, 쑥 들어가면 그때 당기는 거야. 펭!'],
    chat: [['강, 연못, 바다마다 사는 물고기가 달라. 펭!'], ['성급하게 당기면 다 도망가. 쑥! 할 때까지 기다려.'], ['참돔은 나도 딱 한 번 봤어. 펭...']] },
  cat: { first: ['냐옹. 난 숲에서 낮잠 자는 치즈야.', '바위를 두드리면 돌이 나와. 아주 가끔 반짝이는 것도 나온다냥.'],
    chat: [['버섯은 그늘에서 자란다냥.'], ['소나무를 흔들면 솔방울이 떨어질 때가 있어.'], ['생일 마을 트리가 여기 소나무보다 크더라. 냐옹.']] },
  sheep: { first: ['메에~ 다리가 놓였구나! 얼마 만의 손님이야!', '여긴 꽃들판이야. 체리도 따고 코스모스도 꺾어 가렴.'],
    chat: [['풍차 옆이 제일 시원해. 메에~'], ['이쪽 바위에선 종이 수정이 더 잘 나온대.'], ['코스모스는 여기서만 피어. 몽글몽글하지?']] }
};

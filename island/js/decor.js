/* 놓을 수 있는 것들의 모양: 집, 마을 시설, 가구와 장식, 길, 울타리, 밭. 모두 발치가 0이고 앞은 카메라 쪽(+z)이에요 */
import * as THREE from 'three';
import { Kit, rect, arch, circle, seeded } from '../../js/paper.js';
import { PAPER } from '../../js/config.js';
import { body, windowPane } from '../../js/world.js';
import { HOME, TOWN } from './data.js';
import { tent, leafyKit, pineKit, bloomKit, bench } from './land.js';
import { ROOF_SNOW } from './season.js';

const HALF = Math.PI / 2, SNOW = '#FFFDF6', TAU = Math.PI * 2;
const dim = (c, q) => `#${new THREE.Color(c).multiplyScalar(q).getHexString()}`;

/* ---------- 가구와 장식 ---------- */
export const DECOR = {
  flowerpot(k) { k.cyl(.26, .19, .36, '#D9764A', { p: [0, .18, 0], n: 10 }).cyl(.29, .29, .08, '#E88F63', { p: [0, .36, 0], n: 10 }); [[-.12, .26, PAPER.pink], [.1, .4, PAPER.red], [.14, .2, PAPER.yellow]].forEach(([x, h, c]) => { k.stick([x * .6, .38, 0], [x, .4 + h, .04], .02, '#4FA24F', { n: 4 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.sheet(circle(.07, 7, Math.cos(a) * .085, Math.sin(a) * .085), c, { t: .03, p: [x, .43 + h, .05], wobble: 0 }); } k.ball(.05, SNOW, { p: [x, .43 + h, .08], n: 6, m: 5 }); }); },
  logstool(k) { k.cyl(.3, .32, .42, '#B98A55', { p: [0, .21, 0], n: 11, bucket: 'kraft' }).cyl(.27, .27, .04, '#F0D9A8', { p: [0, .43, 0], n: 11 }).ring(.15, .012, '#B98A55', { p: [0, .456, 0], r: [HALF, 0, 0], n: 12 }); },
  campfire(k) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; k.ball(.11, '#B4B9CB', { p: [Math.cos(a) * .32, .07, Math.sin(a) * .32], s: [1, .8, 1], n: 6, m: 5 }); } [.5, -.5].forEach((a) => k.stick([-Math.cos(a) * .24, .1, Math.sin(a) * .24], [Math.cos(a) * .24, .14, -Math.sin(a) * .24], .055, '#A9764A')); k.sheet([[-.2, 0], [.2, 0], [.24, .24], [.12, .2], [.03, .62], [-.1, .28], [-.22, .36]], PAPER.orange, { t: .04, p: [0, .12, 0], bucket: 'glow' }).sheet([[-.1, 0], [.1, 0], [.1, .16], [0, .36], [-.09, .14]], '#FFE27A', { t: .04, p: [0, .13, .04], bucket: 'glow' }); },
  fruitbasket(k) { k.cyl(.36, .27, .3, '#D9AC73', { p: [0, .15, 0], n: 12, bucket: 'kraft' }).ring(.35, .04, '#B98A55', { p: [0, .3, 0], r: [HALF, 0, 0], n: 14 }); [['#EC5448', -.15, .08], ['#F9A13B', .14, .1], ['#FBB3A6', 0, -.13], ['#EC5448', .02, .02]].forEach(([c, x, z], i) => k.ball(.14, c, { p: [x, .36 + (i === 3 ? .16 : 0), z], n: 8, m: 6 })); },
  mushstool(k) { k.cyl(.14, .19, .32, '#FFF1D8', { p: [0, .16, 0], n: 9 }).ball(.38, PAPER.red, { p: [0, .3, 0], s: [1, .55, 1], n: 12, m: 8 }); [[0, .3], [2.1, .24], [4.2, .27], [1, .1]].forEach(([a, r]) => k.ball(.06, SNOW, { p: [Math.cos(a) * r, .3 + Math.sqrt(1 - (r / .38) ** 2) * .21, Math.sin(a) * r], s: [1, .5, 1], n: 6, m: 5 })); },
  shelllamp(k) { k.cyl(.19, .24, .12, '#B4B9CB', { p: [0, .06, 0], n: 9 }).cyl(.05, .06, 1.05, PAPER.bark, { p: [0, .6, 0], n: 7, bucket: 'kraft' }).ball(.17, '#FFE9A3', { p: [0, 1.22, .03], n: 9, m: 7, bucket: 'glow' }).sheet([[0, -.24], [.13, -.18], [.3, .08], [.2, .26], [0, .32], [-.2, .26], [-.3, .08], [-.13, -.18]], '#FBC4CF', { t: .05, p: [0, 1.25, -.1] }); },
  fishbowl(k) { k.box(.5, .32, .42, '#C97B3F', { p: [0, .16, 0], bucket: 'crayon' }).ball(.29, '#A8DCF7', { p: [0, .56, 0], s: [1, .85, 1], n: 12, m: 8 }).ring(.17, .03, SNOW, { p: [0, .79, 0], r: [HALF, 0, 0], n: 12 }).sheet([[-.13, 0], [0, .08], [.09, .02], [.17, .09], [.15, -.08], [.09, -.02], [0, -.08]], '#F7763C', { t: .04, p: [0, .56, .28], wobble: 0 }); },
  crystaltower(k) { [[0, 0, .2, 1.25, '#A8DCF7'], [-.22, .06, .13, .72, '#F9C6DE'], [.21, .1, .14, .85, '#C9B5F2']].forEach(([x, z, r, h, c]) => k.cyl(r, r * .85, h, c, { p: [x, h / 2, z], n: 6 }).cyl(0, r, r * 1.5, c, { p: [x, h + r * .75, z], n: 6 })); k.cyl(.42, .46, .12, '#B4B9CB', { p: [0, .06, 0], n: 9 }); },
  bed(k) { k.box(1.3, .3, 1.8, '#C97B3F', { p: [0, .2, 0], bucket: 'crayon' }).box(1.2, .2, 1.66, SNOW, { p: [0, .42, .02], bucket: 'snow' }).box(1.26, .16, 1.1, '#7FB6EC', { p: [0, .5, .32], bucket: 'crayon' }).box(1.28, .17, .2, SNOW, { p: [0, .51, -.2] }).ball(.3, SNOW, { p: [0, .56, -.58], s: [1.5, .5, .8], n: 10, m: 7 }); k.sheet([[-.68, 0], [.68, 0], [.68, .75], [.4, 1], [-.4, 1], [-.68, .75]], '#D9925A', { t: .1, p: [0, 0, -.9], bucket: 'crayon' }); },
  table(k) { k.box(1.35, .1, .85, '#D9AC73', { p: [0, .68, 0], bucket: 'crayon' }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.cyl(.06, .05, .64, '#B98A55', { p: [a * .55, .32, b * .32], n: 7, bucket: 'kraft' })); k.sheet(rect(.5, .87, 0, -.435), '#FBDDE3', { t: .02, p: [0, .745, 0], r: [-HALF, 0, 0] }).cyl(.13, .09, .16, PAPER.sky, { p: [0, .83, 0], n: 9 }).ball(.09, PAPER.pink, { p: [0, .98, 0], n: 7, m: 5 }); },
  chair(k) { k.box(.58, .08, .54, '#D9AC73', { p: [0, .42, .02], bucket: 'crayon' }).box(.48, .06, .44, '#F39BB8', { p: [0, .48, .03], bucket: 'crayon' }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.cyl(.04, .04, .4, '#B98A55', { p: [a * .23, .2, b * .2 + .02], n: 6 })); k.sheet(arch(.56, .72), '#D9AC73', { t: .07, p: [0, .4, -.24], bucket: 'crayon' }); },
  bookshelf(k) { k.box(1.35, 1.7, .5, '#C98A4B', { p: [0, .85, -.18], bucket: 'crayon' }); [.12, .64, 1.16].forEach((y, j) => { k.box(1.2, .42, .06, '#8C5E3C', { p: [0, y + .22, .06] }); const r = seeded(j + 4); for (let x = -.5, i = 0; x < .5; i++) { const w = .08 + r() * .07, h = .26 + r() * .12; k.box(w, h, .2, ['#EC5448', '#5E9FDB', '#FFCF33', '#7CCB6A', '#F39BB8', '#A98BE0'][(i + j * 2) % 6], { p: [x + w / 2, y + .04 + h / 2, .08], r: [0, 0, i % 5 === 4 ? .15 : 0] }); x += w + .015; } }); k.box(1.45, .08, .58, '#D9A15E', { p: [0, 1.72, -.16] }); },
  rug(k) { const e = (a, b, c, y) => k.sheet(circle(1, 30).map(([x, z]) => [x * a, z * b]), c, { t: .02, p: [0, y, 0], r: [-HALF, 0, 0], wobble: 0 }); e(1.2, .95, '#F39BB8', .02); e(1.05, .8, '#FFF6E4', .03); e(.8, .6, '#F9C6DE', .04); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.sheet(circle(.16, 10, Math.cos(a) * .24, Math.sin(a) * .24), PAPER.red, { t: .02, p: [0, .05, 0], r: [-HALF, 0, 0], wobble: 0 }); } k.sheet(circle(.14, 10), PAPER.yellow, { t: .02, p: [0, .06, 0], r: [-HALF, 0, 0], wobble: 0 }); },
  bench(k) { bench(k, 0, 0, 0, '#F2A33C'); },
  lamppost(k) { k.cyl(.2, .26, .14, PAPER.navy, { p: [0, .07, 0], n: 9 }).cyl(.06, .08, 2.1, PAPER.navy, { p: [0, 1.1, 0], n: 8 }).cyl(.26, .18, .44, '#FFE27A', { p: [0, 2.34, 0], n: 6, bucket: 'glow' }).cyl(.03, .4, .28, PAPER.navy, { p: [0, 2.7, 0], n: 6 }).cyl(.2, .2, .07, PAPER.navy, { p: [0, 2.1, 0], n: 6 }); },
  scarecrow(k) { k.stick([0, 0, 0], [0, 1.6, 0], .05, PAPER.bark).stick([-.7, 1.05, 0], [.7, 1.05, 0], .045, PAPER.bark); k.sheet([[-.38, .5], [.38, .5], [.3, 1.2], [-.3, 1.2]], '#5E9FDB', { t: .16, bucket: 'crayon' }); [-1, 1].forEach((q) => k.box(.42, .26, .15, '#5E9FDB', { p: [q * .48, 1.06, 0], bucket: 'crayon' }).cyl(.02, .1, .2, '#F2CF5B', { p: [q * .78, 1.06, 0], r: [0, 0, q * HALF], n: 6 })); k.ball(.27, '#F6E0B4', { p: [0, 1.48, .02], n: 10, m: 8 }); [-.09, .09].forEach((x) => k.ball(.035, '#3B2A1E', { p: [x, 1.52, .27], n: 6, m: 5 })); k.cyl(.46, .46, .05, '#D9AC73', { p: [0, 1.66, 0], n: 14, bucket: 'kraft' }).cone(.27, .34, '#D9AC73', { p: [0, 1.67, 0], n: 8, bucket: 'kraft' }); k.box(.2, .2, .02, PAPER.yellow, { p: [.12, .74, .09], r: [0, 0, .2] }); },
  fountain(k) { k.cyl(1.12, 1.18, .42, '#C8CCDA', { p: [0, .21, 0], n: 22 }).cyl(.98, .98, .05, '#8ACBF1', { p: [0, .42, 0], n: 22, bucket: 'crayon' }).ring(1.08, .09, '#E1E4EC', { p: [0, .44, 0], r: [HALF, 0, 0], n: 24 }).cyl(.16, .24, .9, '#C8CCDA', { p: [0, .8, 0], n: 10 }).cyl(.54, .3, .2, '#E1E4EC', { p: [0, 1.28, 0], n: 16 }).cyl(.46, .46, .04, '#8ACBF1', { p: [0, 1.38, 0], n: 16, bucket: 'crayon' }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.stick([Math.cos(a) * .42, 1.4, Math.sin(a) * .42], [Math.cos(a) * .66, .45, Math.sin(a) * .66], .035, '#DDF2FC', { n: 5 }); } k.ball(.12, '#DDF2FC', { p: [0, 1.72, 0], n: 8, m: 6 }).stick([0, 1.38, 0], [0, 1.7, 0], .05, '#DDF2FC'); },
  pumpkinlamp(k) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.ball(.2, i % 2 ? '#F28A2E' : '#F79A3E', { p: [Math.cos(a) * .16, .28, Math.sin(a) * .16], s: [1, 1.35, 1], n: 8, m: 7 }); } k.stick([0, .5, 0], [.05, .7, 0], .05, '#5DAF55'); [-.12, .12].forEach((x) => k.sheet([[-.07, 0], [.07, 0], [0, .12]], '#FFE27A', { t: .04, p: [x, .32, .35], bucket: 'glow', wobble: 0 })); k.sheet([[-.16, .08], [-.06, .04], [0, .07], [.06, .04], [.16, .08], [.08, -.04], [-.08, -.04]], '#FFE27A', { t: .04, p: [0, .2, .36], bucket: 'glow', wobble: 0 }); }
};

/* ---------- 집: 텐트 → 종이집 → 이층집 ---------- */
export function house(k, h) {
  const roof = HOME.roof[h.roof], wall = HOME.wall[h.wall], door = HOME.door[h.door], side = dim(wall, .93);
  if (h.lv === 0) { k.push([0, 0, 0], [0, -.16, 0]); tent(k, roof, dim(roof, .93)); k.pop(); return; }
  if (h.lv === 1) {
    body(k, { w: 3.1, d: 2.2, h: 1.55, rh: 1.15, wall, side, roof, snow: ROOF_SNOW, over: .28 });
    k.sheet(arch(.8, 1.2), door, { p: [-.55, .02, 1.12] }).ball(.05, PAPER.yellow, { p: [-.3, .58, 1.2], n: 6, m: 5 }); windowPane(k, .75, .62, [.75, .85, 1.12], { bar: door });
    k.box(.42, .75, .42, '#C97B6B', { p: [.95, 2.45, -.3], bucket: 'crayon' }).box(.5, .1, .5, SNOW, { p: [.95, 2.85, -.3] });
    return;
  }
  body(k, { w: 3.5, d: 2.3, h: 2.85, rh: 1.25, wall, side, roof, snow: ROOF_SNOW, over: .3 });
  k.box(3.66, .14, 2.46, door, { p: [0, 1.52, 0], bucket: 'crayon' });
  k.sheet(arch(.9, 1.28), door, { p: [0, .02, 1.17] }).ball(.05, PAPER.yellow, { p: [.28, .62, 1.25], n: 6, m: 5 });
  [-1.15, 1.15].forEach((x) => windowPane(k, .68, .62, [x, .85, 1.17], { bar: door })); [-1, 1].forEach((x) => windowPane(k, .72, .62, [x, 2.25, 1.17], { bar: door }));
  windowPane(k, .5, .5, [0, 2.25, 1.17], { round: true, bar: door });
  for (let i = 0; i < 5; i++) k.sheet([[-.13, 0], [.13, 0], [.13, -.2], [0, -.32], [-.13, -.2]], i % 2 ? SNOW : roof, { t: .05, p: [-.52 + i * .26, 1.5, 1.42], r: [-.7, 0, 0], wobble: 0 });
  k.box(.44, .8, .44, '#C97B6B', { p: [1.05, 4, -.35], bucket: 'crayon' }).box(.52, .1, .52, SNOW, { p: [1.05, 4.42, -.35] });
}

/* 문패 */
export function sign(k, x, z, color) { k.cyl(.06, .08, 1.05, PAPER.bark, { p: [x, .52, z], n: 7, bucket: 'kraft' }).sheet(rect(1.5, .5), PAPER.kraft, { t: .07, p: [x, .82, z + .1], bucket: 'kraft' }).sheet(rect(1.38, .4), color, { t: .04, p: [x, .87, z + .15] }); }
/* 우편함: 문패 옆에 서 있어요 */
export function mailbox(k, x, z, color) { k.cyl(.05, .06, .7, PAPER.bark, { p: [x, .35, z], n: 7, bucket: 'kraft' }).box(.42, .3, .3, color, { p: [x, .82, z], bucket: 'crayon' }).box(.3, .04, .02, SNOW, { p: [x, .86, z + .16] }).box(.04, .24, .04, PAPER.red, { p: [x + .24, .98, z] }); }

/* ---------- 마을 시설 ---------- */
const FACILITY = {
  museum(k) {
    body(k, { w: 6.3, d: 3.5, h: 2.9, rh: 1.35, wall: '#F6EBD8', side: '#E3D3B8', roof: '#7E8FC4', snow: ROOF_SNOW }); const z = 1.8;
    k.box(6.7, .16, 1.1, '#D8DCE6', { p: [0, .08, z + .35] }).box(6.3, .14, .8, '#E8EBF2', { p: [0, .2, z + .28] });
    [-2.6, -1.35, 1.35, 2.6].forEach((x) => k.cyl(.2, .23, 2.45, SNOW, { p: [x, 1.45, z + .3], n: 12 }).box(.56, .14, .56, '#E8EBF2', { p: [x, .32, z + .3] }).box(.56, .16, .56, '#E8EBF2', { p: [x, 2.72, z + .3] }));
    k.box(6.2, .3, .8, '#E8EBF2', { p: [0, 2.95, z + .26], bucket: 'crayon' }); k.sheet([[-3.1, 0], [3.1, 0], [0, 1.15]], '#F6EBD8', { t: .5, p: [0, 3.08, z + .24], bucket: 'crayon' });
    k.ring(.3, .09, '#D9A15E', { p: [0, 3.5, z + .52], n: 16 }).ring(.13, .06, '#D9A15E', { p: [.05, 3.46, z + .54], n: 12 });
    k.sheet(arch(1.5, 2.1), '#8C5E3C', { t: .1, p: [0, .24, z] }).sheet(arch(1.26, 1.9), '#C97B3F', { t: .1, p: [0, .24, z + .04] }).box(.05, 1.7, .04, '#8C5E3C', { p: [0, 1.1, z + .11] });
    [-1.98, 1.98].forEach((x) => windowPane(k, .7, 1.1, [x, 1.5, z], { bar: '#7E8FC4' }));
  },
  aquarium(k) {
    body(k, { w: 6.3, d: 3.5, h: 2.7, rh: 1.2, wall: '#CFE8F6', side: '#A9D4EE', roof: '#3D8FD6', snow: ROOF_SNOW }); const z = 1.78;
    [['#5FA8E0', 0, .62], ['#8ACBF1', .06, .38]].forEach(([c, dz, h]) => { const p = [[3.1, 0], [-3.1, 0]]; for (let x = -3.1; x <= 3.11; x += .31) p.push([x, h + Math.sin(x * 4 + dz * 40) * .09]); k.sheet(p.reverse(), c, { t: .06, p: [0, .02, z + dz], bucket: 'crayon', wobble: 0 }); });
    k.sheet(arch(1.4, 1.9), '#2F6FB0', { t: .1, p: [0, .02, z + .1] }).sheet(arch(1.16, 1.7), '#FFF6E4', { t: .1, p: [0, .02, z + .14] }).box(.05, 1.5, .04, '#2F6FB0', { p: [0, .8, z + .21] });
    [-2, 2].forEach((x, i) => { k.ring(.62, .1, SNOW, { p: [x, 1.6, z], n: 22 }).sheet(circle(.58, 24), '#7CC4EC', { t: .08, p: [x, 1.6, z], bucket: 'glow' }); k.sheet([[-.26, 0], [-.05, .16], [.16, .03], [.32, .16], [.28, 0], [.32, -.16], [.16, -.03], [-.05, -.16]], i ? '#F7763C' : '#FFCF33', { t: .05, p: [x, 1.62, z + .08], wobble: 0 }); });
    /* 지붕 위 물고기 간판 */
    k.push([0, 3.9, 1.1]); k.sheet([[-1.2, 0], [-.9, .42], [-.2, .62], [.5, .3], [1.05, .68], [.95, .1], [1.05, -.46], [.5, -.12], [-.2, -.42], [-.9, -.3]], '#F7894A', { t: .18, bucket: 'crayon' }).ball(.09, '#3B2A1E', { p: [-.72, .16, .1], n: 7, m: 5 }).sheet([[0, 0], [.4, .16], [.3, -.16]], '#FFCF6B', { t: .05, p: [-.1, .05, .12] }); k.stick([-.4, -.9, 0], [-.4, -.3, 0], .05, PAPER.bark).stick([.4, -.9, 0], [.4, -.1, 0], .05, PAPER.bark).pop();
  },
  cafe(k) {
    body(k, { w: 4.4, d: 2.9, h: 2.1, rh: 1.4, wall: '#F3DDB4', side: '#E3C692', roof: '#9A6A44', snow: ROOF_SNOW }); const z = 1.48;
    k.sheet(arch(.95, 1.55), '#6B4A32', { p: [-1.2, .02, z] }).ball(.06, PAPER.yellow, { p: [-.9, .75, z + .1], n: 6, m: 5 }); windowPane(k, 1.7, .85, [.75, 1.1, z], { bar: '#6B4A32' });
    for (let i = 0; i < 7; i++) k.sheet([[-.27, 0], [.27, 0], [.27, -.6], [0, -.76], [-.27, -.6]], i % 2 ? SNOW : '#4FB38A', { t: .05, p: [-1.62 + i * .54, 2.02, z + .1], r: [-.85, 0, 0], wobble: 0 });
    k.box(.5, .9, .5, '#C97B6B', { p: [1.4, 3, -.4], bucket: 'crayon' }).ball(.2, SNOW, { p: [1.45, 3.7, -.4], n: 8, m: 6, bucket: 'snow' }).ball(.28, SNOW, { p: [1.65, 4.05, -.4], n: 8, m: 6, bucket: 'snow' });
    /* 찻잔 간판과 바깥 자리 */
    k.push([0, 2.75, z + .06]); k.sheet([[-.42, .42], [.42, .42], [.3, -.12], [-.3, -.12]], SNOW, { t: .16 }).ring(.17, .05, SNOW, { p: [.46, .18, 0], n: 12 }).sheet(rect(.7, .1, 0, .3), '#A8764E', { t: .18 }).sheet(rect(1, .08, 0, -.22), '#D3A56C', { t: .2 }).pop();
    k.cyl(.42, .42, .07, '#D9AC73', { p: [1.6, .62, z + 1], n: 14, bucket: 'crayon' }).cyl(.06, .16, .6, PAPER.bark, { p: [1.6, .3, z + 1], n: 8 }).cyl(.1, .07, .13, PAPER.pink, { p: [1.6, .72, z + 1], n: 8 }); k.push([.85, 0, z + 1]); DECOR.logstool(k); k.pop();
  },
  /* 공사 중: 어떤 시설이 들어올지 팻말이 서 있어요 */
  work(k, w, d) {
    k.sheet(circle(1, 26).map(([x, y], i) => [x * w * .47 * (1 + .04 * Math.sin(i * 2)), y * d * .45 * (1 + .04 * Math.cos(i * 3))]), '#E9D2A0', { t: .03, p: [0, .02, 0], r: [-HALF, 0, 0], wobble: 0 });
    [-1, 1].forEach((q) => { k.cyl(.07, .09, .9, PAPER.bark, { p: [q * (w / 2 - .5), .45, d / 2 - .8], n: 7, bucket: 'kraft' }).cyl(.07, .09, .9, PAPER.bark, { p: [q * .9, .45, d / 2 - .8], n: 7, bucket: 'kraft' }); const len = w / 2 - 1.4, x = q * (w / 4 + .2); k.box(len, .26, .07, '#FFCF33', { p: [x, .68, d / 2 - .8] }); for (let i = 0; i < 4; i++) k.sheet([[-.08, 0], [.06, 0], [.2, .26], [.06, .26]], '#3B2A1E', { t: .09, p: [x - len * .36 + i * len * .24, .55, d / 2 - .8], wobble: 0 }); });
    [0, 1, 2].forEach((i) => k.box(1.7, .14, .3, i % 2 ? '#D9AC73' : '#E3B982', { p: [-w / 4, .1 + i * .14, -.4], r: [0, .12 * i, 0], bucket: 'kraft' }));
    k.box(.9, .7, .7, '#C97B6B', { p: [w / 4, .35, -.6], bucket: 'crayon' }).box(.7, .4, .6, '#D99A8A', { p: [w / 4 + .1, .9, -.6], bucket: 'crayon' }).cone(.24, .6, PAPER.orange, { p: [w / 4 - .9, 0, .2], n: 8, fold: .97 }).cone(.24, .6, PAPER.orange, { p: [-w / 4 + 1.3, 0, .5], n: 8, fold: .97 });
  }
};
export function facility(k, data) { const t = TOWN[data.f]; if (data.paid >= t.cost) { k.push([0, 0, data.f === 'cafe' ? -.9 : -.9]); FACILITY[data.f](k); k.pop(); } else FACILITY.work(k, t.w, t.d); }

/* ---------- 길 · 울타리 · 밭 · 농작물 ---------- */
const PATH = [
  (k) => k.sheet(rect(1.05, 1.05, 0, -.525), '#E9CE9A', { t: .04, p: [0, .02, 0], r: [-HALF, 0, 0], bucket: 'paper', edge: '#D9B27A', wobble: .03 }).ball(.05, '#D9B27A', { p: [.25, .035, .2], s: [1, .4, 1], n: 6, m: 4 }).ball(.04, '#D9B27A', { p: [-.28, .035, -.22], s: [1, .4, 1], n: 6, m: 4 }),
  (k) => [-.34, 0, .34].forEach((z, i) => k.box(1.02, .06, .3, i % 2 ? '#D9AC73' : '#C99558', { p: [0, .03, z], bucket: 'kraft' })),
  (k) => { k.box(1.04, .03, 1.04, '#B9C3A0', { p: [0, .015, 0] }); [[-.24, -.24, .23], [.25, -.2, .2], [-.22, .25, .2], [.23, .24, .24], [.02, .02, .1]].forEach(([x, z, r], i) => k.cyl(r, r * 1.05, .05, i % 2 ? '#D5D9E3' : '#C3C8D6', { p: [x, .045, z], n: 8 })); },
  (k) => { k.box(1.04, .03, 1.04, '#F0D9C0', { p: [0, .015, 0] }); for (let r = 0; r < 4; r++) for (let c = 0; c < (r % 2 ? 3 : 2); c++) k.box(r % 2 && c !== 1 ? .22 : .46, .045, .22, (r + c) % 2 ? '#D98A74' : '#C9705C', { p: [r % 2 ? [-.38, 0, .38][c] : c * .5 - .25, .035, r * .25 - .375] }); }
];
const FENCE = [
  (k) => { [-.5, .5].forEach((x) => k.cyl(.07, .08, .8, '#B98A55', { p: [x, .4, 0], n: 7, bucket: 'kraft' }).ball(.085, '#D9AC73', { p: [x, .82, 0], n: 7, m: 5 })); [.32, .6].forEach((y) => k.box(1, .1, .06, '#D9AC73', { p: [0, y, 0], bucket: 'kraft' })); },
  (k) => { [.28, .54].forEach((y) => k.box(1.04, .08, .05, SNOW, { p: [0, y, 0] })); [-.5, -.25, 0, .25, .5].forEach((x) => k.sheet([[-.085, 0], [.085, 0], [.085, .64], [0, .76], [-.085, .64]], SNOW, { t: .05, p: [x, .02, .04], edge: '#E3D3B8', wobble: 0 })); },
  (k) => { k.box(1.04, .56, .34, '#4FA85A', { p: [0, .3, 0], bucket: 'snow' }); [[-.4, '#62BC62'], [-.13, '#58B45B'], [.14, '#6FC96B'], [.41, '#5DB56B']].forEach(([x, c], i) => k.ball(.2, c, { p: [x, .6, (i % 2) * .05 - .02], s: [1, .75, 1], n: 8, m: 6, bucket: 'snow' })); k.ball(.05, PAPER.pink, { p: [-.25, .5, .19], n: 6, m: 4 }).ball(.05, SNOW, { p: [.3, .36, .19], n: 6, m: 4 }); }
];
const soil = (c, d) => (k) => { k.box(1.02, .08, 1.02, d, { p: [0, .04, 0] }); [-.34, 0, .34].forEach((z) => k.cyl(.15, .15, .96, c, { p: [0, .05, z], r: [0, 0, HALF], n: 8 })); };
const SPROUT = (k) => [[-.28, -.2], [.26, .05], [-.1, .28]].forEach(([x, z]) => [-1, 1].forEach((q) => k.sheet([[0, 0], [.13 * q, .08], [.16 * q, .2], [.03 * q, .13]], '#7CCB6A', { t: .03, p: [x, .16, z], wobble: 0 })));
const LEAVES = (k) => [[-.28, -.2], [.26, .05], [-.12, .28]].forEach(([x, z], i) => [-.5, 0, .5].forEach((a) => k.sheet([[-.05, 0], [.05, 0], [.1, .24], [0, .42], [-.1, .24]], ['#5DB56B', '#7CCB6A', '#4FAE55'][i], { t: .03, p: [x, .14, z], r: [0, 0, a], wobble: 0 })));
const RIPE = {
  carrot(k) { LEAVES(k); [[-.28, -.2], [.26, .05], [-.12, .28]].forEach(([x, z]) => k.cone(.1, .2, '#F28A2E', { p: [x, .12, z + .05], n: 7, fold: .98 }).cyl(.11, .1, .1, '#F28A2E', { p: [x, .18, z + .05], n: 8 })); },
  strawberry(k) { LEAVES(k); [[-.38, .02], [.14, .2], [.4, .1], [-.2, .42], [.05, .42], [-.16, -.05]].forEach(([x, z]) => k.ball(.1, '#E8483C', { p: [x, .2, z + .08], s: [1, 1.15, 1], n: 7, m: 6 }).ball(.05, '#5DAF55', { p: [x, .31, z + .08], s: [1.4, .5, 1.4], n: 6, m: 4 })); },
  tomato(k) { [-.24, .24].forEach((x, i) => { k.stick([x, .1, 0], [x, .95, 0], .03, PAPER.bark); [[0, .4], [.1, .62], [-.08, .82]].forEach(([a, y]) => k.ball(.17, i ? '#62BC62' : '#4FAE55', { p: [x + a, y, -.04], s: [1, .8, .8], n: 7, m: 6, bucket: 'snow' })); [[-.12, .38], [.13, .5], [-.03, .72]].forEach(([a, y]) => k.ball(.1, '#EC5448', { p: [x + a, y, .13], n: 8, m: 6 })); }); },
  pumpkin(k) { LEAVES(k); k.push([.02, .1, .1]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.ball(.17, i % 2 ? '#F28A2E' : '#F79A3E', { p: [Math.cos(a) * .15, .2, Math.sin(a) * .15], s: [1, 1.25, 1], n: 8, m: 7 }); } k.stick([0, .38, 0], [.05, .54, 0], .04, '#5DAF55').pop(); }
};
/* 아직 덜 자란 묘목 */
const SAPLING = (k) => { k.stick([0, 0, 0], [0, .5, 0], .05, PAPER.bark); [-1, 1].forEach((q) => k.sheet([[0, 0], [.2 * q, .1], [.3 * q, .32], [.06 * q, .22]], '#7CCB6A', { t: .04, p: [0, .42, 0], wobble: 0 })); k.sheet([[-.07, 0], [.07, 0], [.1, .22], [0, .36], [-.1, .22]], '#62BC62', { t: .04, p: [0, .46, .02], wobble: 0 }); };

export const LEAF = { apple: ['#4FAE55', '#62BC62', '#58B45B'], orange: ['#3F9F62', '#55B271', '#4AA869'], peach: ['#7CC05A', '#90CE6C', '#86C863'], cherry: ['#F4A9C4', '#F9C0D4', '#F6B4CC'] };
const BLOOM = { tulip: '#F0697F', daisy: SNOW, cosmos: '#D79AE8' };
const flower = (c) => (k) => [[-.22, -.16], [.22, -.04], [-.04, .2]].forEach(([x, z], i) => { const b = bloomKit(c, 1.25 + (i % 2) * .15); Object.entries(b.buckets).forEach(([n, l]) => l.forEach((g) => { g.translate(x, 0, z); (k.buckets[n] = k.buckets[n] || []).push(g); })); });
const from = (fn) => { const k = new Kit(); fn(k); return k; };
/* 이름표로 모양 만들기. 같은 이름표끼리는 한 번에 모아서 그려요 */
export function kitFor(key) {
  const [a, b, c] = key.split(':');
  if (a === 'leafy') return leafyKit(LEAF[b]); if (a === 'pine') return pineKit(); if (a === 'sapling') return from(SAPLING);
  if (a === 'path') return from(PATH[b]); if (a === 'fence') return from(FENCE[b]); if (a === 'flower') return from(flower(BLOOM[b]));
  if (a === 'field') return from(b === '1' ? soil('#8A5A3A', '#7A4E31') : soil('#B07B4F', '#9C6A42'));
  if (a === 'crop') return from(c === '2' ? RIPE[b] : c === '1' ? LEAVES : SPROUT);
  if (a === 'decor') return from(DECOR[b]);
  return new Kit();
}
/* 놓기 전에 미리 보여줄 모양 */
export function preview(kind, data) {
  if (kind === 'house') return from((k) => { k.push([0, 0, -.55]); house(k, data); k.pop(); });
  if (kind === 'site') return from((k) => facility(k, { f: data.f, paid: 1e6 }));
  if (kind === 'tree') return kitFor(data.small ? 'sapling' : data.k === 'pine' ? 'pine' : `leafy:${data.k}`);
  if (kind === 'decor') return kitFor(`decor:${data.i}`); if (kind === 'flower') return kitFor(`flower:${data.i}`);
  if (kind === 'field') return kitFor('field:0'); return kitFor(`${kind}:${data.s}`);
}

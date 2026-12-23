/* 크리스마스 꾸밈: 광장 트리, 선물, 전구 줄, 눈사람, 선착장 문, 내리는 눈. season.js의 날짜에만 불러요 */
import * as THREE from 'three';
import { Kit, rect } from '../../js/paper.js';
import { PAPER } from '../../js/config.js';
import { bigTree, snowman, garlandGate, wreath, bulbLine } from '../../js/world.js';
import { candyCane, gingerbread, nutcracker } from '../../js/props.js';
import { Snowfall } from '../../js/actors.js';
import { PLACE, state } from './land.js';

const HALF = Math.PI / 2, SNOW = '#FFFDF6';
const TREE = { x: PLACE.plaza.x, z: PLACE.plaza.z };

function present(k, x, z, w, h, color, ribbon, a) {
  k.push([x, .1, z], [0, a, 0]);
  k.box(w, h, w, color, { p: [0, h / 2, 0], bucket: 'crayon' }).box(w + .06, .1, w + .06, color, { p: [0, h, 0] }).box(w + .08, h + .08, .14, ribbon, { p: [0, h / 2 + .03, 0] }).box(.14, h + .08, w + .08, ribbon, { p: [0, h / 2 + .03, 0] });
  [1, -1].forEach((q) => k.sheet([[0, 0], [.26 * q, .2], [.3 * q, .02]], ribbon, { t: .08, p: [0, h + .06, 0] })); k.ball(.07, ribbon, { p: [0, h + .1, 0], n: 7, m: 5 }); k.pop();
}

export function decorate(scene, land, { lamps, few }) {
  const add = (g, x = 0, y = 0, z = 0, s = 1, ry = 0) => { g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = ry; g.traverse((o) => { o.frustumCulled = false; }); scene.add(g); return g; };
  /* r가 0이면 그냥 지나갈 수 있지만 그 위에 집을 짓지는 못해요 */
  const round = (x, z, r, why) => { if (r) land.colliders.push({ x, z, r }); if (why) state.props.push([x, z, Math.max(r, .3) + .35, Math.max(r, .3) + .35, why]); };

  /* 광장 한가운데 큰 트리와 선물 */
  const tree = bigTree(); add(tree.group, TREE.x, .06, TREE.z, .5); tree.halo.scale.setScalar(4.4); round(TREE.x, TREE.z, 1.25);
  land.glows.push([tree.halo.material, .8]);
  const k = new Kit();
  [[-1.75, 1.35, .62, .5, PAPER.red, SNOW, .3], [-.95, 1.95, .5, .42, PAPER.sky, PAPER.yellow, -.2], [-.1, 2.1, .66, .6, PAPER.green, PAPER.red, .1], [.85, 1.95, .46, .7, PAPER.yellow, PAPER.red, .5], [1.6, 1.45, .6, .44, PAPER.pink, SNOW, -.4], [2.1, .7, .44, .44, PAPER.purple, PAPER.yellow, .2], [-2.15, .5, .42, .36, PAPER.orange, SNOW, 0]].forEach(([x, z, w, h, c, r, a]) => present(k, TREE.x + x * .68, TREE.z + z * .68, w * .74, h * .74, c, r, a));

  /* 트리에서 등불까지, 가게 처마, 선착장: 전구 줄 */
  lamps.slice(0, 4).forEach(([x, z]) => bulbLine(k, [TREE.x, 3.9, TREE.z], [x, 3.3, z], 15, .16));
  lamps.forEach(([x, z]) => { wreath(k, .25, [x, 1.9, z + .12]); k.ball(.28, SNOW, { p: [x, 3.34, z], s: [1, .4, 1], n: 9, m: 6, bucket: 'snow' }); });
  const S = PLACE.shop, O = PLACE.office;
  k.push([S.x, 0, S.z], [0, .12, 0]); bulbLine(k, [-3, 2.62, 2.3], [3, 2.62, 2.3], 13, .06); wreath(k, .3, [-1.5, 1.3, 2.06]); k.pop();
  k.push([O.x, 0, O.z]); bulbLine(k, [-3.1, 2.5, 2.42], [3.1, 2.5, 2.42], 13, .06); [-.32, .32].forEach((x) => wreath(k, .2, [x, 1.55, 2.12])); bulbLine(k, [-.75, 5, .9], [.75, 5, .9], 5, .05); k.pop();
  [-1.35, 1.35].forEach((x) => { bulbLine(k, [x, .98, 31.8], [x, .98, 29.6], 5, .06); bulbLine(k, [x, .98, 29.6], [x, .98, 27.6], 5, .06); });

  /* 길가 사탕 지팡이와 진저브레드 */
  [10.6, 13.6].forEach((z) => [-1.95, 1.95].forEach((x) => { candyCane(k, [x, 0, z], 1.05, x > 0 ? Math.PI : 0); round(x, z, 0, '사탕 지팡이가 있어요'); }));
  gingerbread(k, [S.x - 4.1, 0, S.z + 2.6], .3); round(S.x - 4.1, S.z + 2.6, 0, '진저브레드가 서 있어요');
  gingerbread(k, [27, 0, 7.4], -.2); round(27, 7.4, 0, '진저브레드가 서 있어요');
  add(k.build());

  /* 사무소 앞 호두까기 인형, 눈사람 */
  [[-2.15, PAPER.red], [2.15, PAPER.blue]].forEach(([x, c]) => { add(nutcracker(c), O.x + x, 0, O.z + 3.2, .72); round(O.x + x, O.z + 3.2, .25); });
  [[5.4, 14.6, -.25, .95], [-12.6, 1.8, .3, .8]].forEach(([x, z, a, s]) => { add(snowman(), x, 0, z, s, a); round(x, z, .7 * s, '눈사람이 있어요'); });

  /* 선착장에서 섬으로 들어서는 문 */
  const gate = garlandGate(false, [['MERRY CHRISTMAS', 5.3, .75]]); add(gate.group, 0, 0, 18.6, .86);
  [-4.47, 4.47].forEach((x) => round(x, 18.6, 0, '크리스마스 문이 있어요'));

  /* 하늘의 산타 썰매와 내리는 눈 */
  land.heaven.sleigh.visible = true;
  const snow = new Snowfall(scene, few ? 170 : 300);
  return {
    tree: TREE,
    update(dt, clock, look, glow) {
      snow.update(dt, clock, { x: look.x, z: look.z + 3 });
      tree.lights.forEach((m, i) => { const v = .75 + .25 * glow + (.5 + .5 * Math.sin(clock * 3 + i * 2.1)) * .5; m.color.setRGB(v, v, v); });
      const st = (clock + 9) % 30 / 15; land.heaven.sleigh.position.set(-44 + st * 70, 1.2 + Math.sin(st * 2.2) * 3, -60); land.heaven.sleigh.rotation.z = .1 - st * .06;
      gate.rows.forEach((r) => { r.rotation.x = Math.sin(clock * 1.3) * .05; });
    }
  };
}

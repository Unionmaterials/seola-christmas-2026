/* 아이템 그림: 잉크 선 + 흰 스티커 테두리. 화면 아이콘과 섬에 놓인 물건이 같은 그림을 써요 */
import * as THREE from 'three';

const INK = '#4A372B', S = 128;
const P = (d) => new Path2D(d);
const ink = (g, d, fill, w = 4) => { const p = typeof d === 'string' ? P(d) : d; if (fill) { g.fillStyle = fill; g.fill(p); } if (w) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(p); } };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const oval = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, 7); return p; };
const shine = (g, d) => { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.stroke(P(d)); };
const leaf = (g, x, y, c = '#4FB866') => ink(g, `M${x} ${y} q12 -16 28 -9 q-7 17 -28 9Z`, c, 3.5);

const round = (c, dark) => (g) => { ink(g, 'M50 30 C70 18 90 32 86 58 C83 82 66 92 50 88 C34 92 17 82 14 58 C10 32 30 18 50 30Z', c); g.fillStyle = dark; g.fill(P('M84 50 C86 78 66 88 50 85 C70 80 80 68 84 50Z')); ink(g, 'M50 32 Q49 20 55 12', null, 5); leaf(g, 54, 20); shine(g, 'M26 48 Q28 38 38 36'); };
/* 옆모습 물고기: fat 통통함, tail 꼬리 색 */
const fish = (c, belly, { fat = 1, fin = c, extra } = {}) => (g) => {
  const h = 24 * fat;
  ink(g, `M70 52 L94 ${34} Q88 52 94 ${70}Z`, fin);
  ink(g, `M36 ${54 - h * .8} Q50 ${40 - h} 62 ${54 - h * .6}Z`, fin);
  ink(g, `M6 54 Q22 ${54 - h * 1.35} 52 ${54 - h} Q70 ${54 - h * .5} 78 52 Q70 ${54 + h * .5} 52 ${54 + h} Q22 ${54 + h * 1.35} 6 54Z`, c);
  g.save(); g.clip(P(`M6 54 Q22 ${54 - h * 1.35} 52 ${54 - h} Q70 ${54 - h * .5} 78 52 Q70 ${54 + h * .5} 52 ${54 + h} Q22 ${54 + h * 1.35} 6 54Z`));
  g.fillStyle = belly; g.fill(oval(40, 54 + h * 1.1, 40, h * .75)); if (extra) extra(g, h); g.restore();
  ink(g, `M34 ${54 - h * .5} Q42 54 34 ${54 + h * .55}`, null, 3); ink(g, 'M44 58 Q54 56 54 66 Q46 68 44 58Z', fin, 3);
  dot(g, 21, 50, 4.6, INK); dot(g, 19.6, 48.4, 1.6, '#fff');
};
const petals = (g, n, cx, cy, r, len, w, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; ink(g, oval(cx + Math.cos(a) * r, cy + Math.sin(a) * r, len, w, a), c, 3); } };
const stem = (g, y) => { g.strokeStyle = INK; g.lineWidth = 8; g.stroke(P(`M50 ${y} Q48 78 51 94`)); g.strokeStyle = '#4FB866'; g.lineWidth = 4; g.stroke(P(`M50 ${y} Q48 78 51 94`)); ink(g, 'M50 82 q-22 2 -24 -16 q20 -2 24 16Z', '#4FB866', 3); };

const ART = {
  apple: round('#EC5448', '#CF3F36'), orange: round('#F9A13B', '#E98A24'), peach: (g) => { round('#FBB3A6', '#F28D86')(g); ink(g, 'M50 34 Q40 58 50 86', null, 3); },
  cherry(g) { ink(g, 'M32 62 Q38 30 62 14 Q66 36 70 60', null, 4); ink(g, oval(30, 72, 18, 18), '#D93A4C'); ink(g, oval(70, 70, 18, 18), '#E8485A'); leaf(g, 60, 18); shine(g, 'M20 68 Q22 60 29 59'); shine(g, 'M60 66 Q62 58 69 57'); },
  acorn(g) { ink(g, 'M24 44 Q26 82 50 92 Q74 82 76 44Z', '#D79A55'); ink(g, 'M16 46 Q18 22 50 22 Q82 22 84 46 Q50 54 16 46Z', '#8C5E3C'); ink(g, 'M50 22 Q48 14 54 8', null, 6); shine(g, 'M36 56 Q37 70 44 78'); },
  branch(g) { g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; const d = P('M16 82 L84 20 M44 56 L36 28 M60 42 L84 52'); g.stroke(d); g.strokeStyle = '#A9764A'; g.lineWidth = 8; g.stroke(d); leaf(g, 32, 28); leaf(g, 72, 24, '#7CCB6A'); },
  mushroom(g) { ink(g, 'M38 52 Q40 76 34 90 Q50 96 66 90 Q60 76 62 52Z', '#FFF1D8'); ink(g, 'M10 56 Q10 16 50 14 Q90 16 90 56 Q50 66 10 56Z', '#E8483C'); [[34, 34, 7], [60, 28, 6], [74, 46, 6], [50, 48, 5], [22, 48, 4]].forEach(([x, y, r]) => dot(g, x, y, r, '#FFFDF6')); },
  shell(g) { ink(g, 'M50 88 L34 82 Q4 62 14 38 Q30 10 50 14 Q70 10 86 38 Q96 62 66 82Z', '#FBC4CF'); ['M50 84 V18', 'M46 84 Q24 60 28 26', 'M54 84 Q76 60 72 26'].forEach((d) => ink(g, d, null, 3)); },
  conch(g) { ink(g, 'M20 78 Q10 50 34 38 Q40 14 66 10 Q88 24 82 46 Q90 74 62 88 Q34 94 20 78Z', '#F7D9A6'); ink(g, 'M30 76 Q34 54 62 52 Q72 66 58 82 Q42 88 30 76Z', '#F49A84', 3.5); ink(g, 'M34 40 Q56 46 82 44 M48 22 Q62 30 80 26', null, 3.5); },
  starfish(g) { ink(g, 'M50 8 Q58 34 62 36 Q70 38 94 38 Q74 56 72 62 Q72 68 80 92 Q58 78 50 78 Q42 78 20 92 Q28 68 28 62 Q26 56 6 38 Q30 38 38 36 Q42 34 50 8Z', '#F7894A'); [[50, 28], [74, 45], [66, 74], [34, 74], [26, 45], [50, 54]].forEach(([x, y]) => dot(g, x, y, 3.4, '#FFE0B0')); },
  tulip(g) { stem(g, 48); ink(g, 'M26 18 Q36 30 40 26 Q46 10 50 10 Q54 10 60 26 Q64 30 74 18 Q82 58 50 58 Q18 58 26 18Z', '#F0697F'); ink(g, 'M40 26 Q40 44 50 56 Q60 44 60 26', null, 3); },
  daisy(g) { stem(g, 46); petals(g, 9, 50, 34, 19, 12, 7.5, '#FFFDF6'); ink(g, oval(50, 34, 11, 11), '#FFCF33', 3); },
  cosmos(g) { stem(g, 46); petals(g, 7, 50, 34, 19, 13, 9.5, '#D79AE8'); ink(g, oval(50, 34, 9, 9), '#FFE27A', 3); },
  stone(g) { ink(g, 'M12 70 Q10 46 34 34 Q56 18 76 36 Q94 52 88 74 Q74 88 46 86 Q18 88 12 70Z', '#B9BDCB'); ink(g, 'M34 36 Q46 50 40 62 M76 38 Q66 48 72 58', null, 3); shine(g, 'M24 58 Q26 48 34 44'); },
  crystal(g) { ink(g, 'M50 6 L72 30 L66 88 L36 88 L28 30Z', '#A8DCF7'); ink(g, 'M72 40 L90 52 L82 88 L66 88Z', '#C9B5F2'); ink(g, 'M28 48 L12 58 L18 88 L36 88Z', '#F9C6DE'); ink(g, 'M28 30 L50 40 L72 30 M50 40 V88', null, 3); shine(g, 'M38 44 L40 70'); },
  minnow: fish('#A9C9DE', '#F2F7FA', { fat: .62 }), crucian: fish('#C2A35B', '#F1E2B0', { fat: 1 }),
  carp: fish('#8E7A52', '#E5CD8E', { fat: 1.05, fin: '#B5653A', extra: (g, h) => { g.strokeStyle = 'rgba(74,55,43,.45)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) g.stroke(P(`M${42 + i * 7} ${50 - h * .6} q6 6 0 12 q6 6 0 12`)); } }),
  salmon: fish('#F08C72', '#FFE4D6', { fat: .95, fin: '#C8604F', extra: (g) => [[36, 40], [48, 38], [58, 44], [44, 48]].forEach(([x, y]) => dot(g, x, y, 2.6, INK)) }),
  goldfish: fish('#F7763C', '#FFD9A0', { fat: 1.12, fin: '#FFB25E' }),
  frog(g) { ink(g, 'M14 88 Q8 66 24 62 Q18 40 50 38 Q82 40 76 62 Q92 66 86 88Z', '#7CCB6A'); ink(g, oval(32, 36, 13, 13), '#7CCB6A'); ink(g, oval(68, 36, 13, 13), '#7CCB6A'); dot(g, 32, 36, 5, INK); dot(g, 68, 36, 5, INK); ink(g, 'M32 60 Q50 72 68 60', null, 4); dot(g, 24, 58, 5, '#F9A9B8'); dot(g, 76, 58, 5, '#F9A9B8'); g.fillStyle = '#EAF7D8'; g.fill(oval(50, 80, 18, 8)); },
  catfish: (g) => { fish('#6D7396', '#D7D9E8', { fat: .95 })(g); ink(g, 'M8 58 Q0 70 8 82 M14 62 Q14 76 24 82', null, 3.5); },
  mackerel: fish('#5B9FD0', '#EEF6FB', { fat: .82, fin: '#F2CF5B', extra: (g) => { g.strokeStyle = 'rgba(35,70,110,.55)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) g.stroke(P(`M${38 + i * 10} 28 q5 8 0 16`)); } }),
  seabream: fish('#EE5A5F', '#FFD5CC', { fat: 1.25, fin: '#D63E4C', extra: (g) => [[40, 36], [52, 38], [46, 46], [60, 46]].forEach(([x, y]) => dot(g, x, y, 2.4, '#8FD3F2')) }),
  puffer(g) { ink(g, 'M78 44 L96 34 L94 66 L78 58Z', '#F2CF5B'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ink(g, `M${46 + Math.cos(a) * 34} ${52 + Math.sin(a) * 34} L${46 + Math.cos(a + .1) * 46} ${52 + Math.sin(a + .1) * 46} L${46 + Math.cos(a + .24) * 34} ${52 + Math.sin(a + .24) * 34}Z`, '#E8B83A', 3); } ink(g, oval(46, 52, 36, 36), '#F2CF5B'); g.fillStyle = '#FFFDF6'; g.fill(oval(44, 68, 27, 17)); dot(g, 28, 46, 5, INK); dot(g, 56, 46, 5, INK); ink(g, oval(41, 58, 6, 5), '#F08C8C', 3); },
  squid(g) { ink(g, 'M30 58 L22 92 L32 84 L38 94 L46 84 L52 94 L58 84 L66 94 L70 58Z', '#FBE3E0'); ink(g, 'M22 34 Q50 -10 78 34 L68 34 L70 64 Q50 72 30 64 L32 34Z', '#FFF3EE'); dot(g, 41, 54, 4.6, INK); dot(g, 59, 54, 4.6, INK); g.fillStyle = '#F6B9B4'; g.fill(oval(50, 24, 7, 6)); },
  octopus(g) { ['M30 56 Q8 66 14 90', 'M40 60 Q30 78 36 94', 'M60 60 Q70 78 64 94', 'M70 56 Q92 66 86 90'].forEach((d) => { g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; g.stroke(P(d)); g.strokeStyle = '#E98B7D'; g.lineWidth = 8; g.stroke(P(d)); }); ink(g, 'M20 42 Q18 8 50 8 Q82 8 80 42 Q78 68 50 68 Q22 68 20 42Z', '#E98B7D'); dot(g, 38, 42, 5, INK); dot(g, 62, 42, 5, INK); ink(g, oval(50, 54, 5, 5), '#B94F48', 3); shine(g, 'M30 30 Q34 20 42 17'); },
  boot(g) { ink(g, 'M32 10 H62 V56 Q88 58 88 82 H32Z', '#6FB05F'); ink(g, 'M28 82 H90 V92 H28Z', '#5B4636'); ink(g, 'M28 8 H66 V22 H28Z', '#8FCB7E'); ink(g, 'M46 44 l10 0 M46 52 l10 0', null, 3); },
  /* ---------- 요리 ---------- */
  juice(g) { ink(g, 'M60 34 L74 6', null, 7); ink(g, 'M22 30 H78 L70 92 H30Z', '#FBE9D2'); ink(g, 'M25 46 H75 L70 90 H30Z', '#F9A13B', 3); ink(g, oval(76, 34, 14, 14), '#FFCF6B', 3.5); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(P('M76 24 V44 M66 34 H86')); shine(g, 'M36 56 L39 78'); },
  jelly(g) { ink(g, oval(50, 80, 42, 11), '#FFFDF6'); ink(g, 'M20 44 L38 32 H82 L80 66 L64 80 H22Z', '#A8764E'); ink(g, 'M20 44 H64 L82 32 M64 44 V80', null, 3.5); [[34, 36], [56, 38], [46, 40]].forEach(([x, y]) => dot(g, x, y, 3.5, '#6FBF5C')); shine(g, 'M28 54 V68'); },
  grill(g) { g.strokeStyle = INK; g.lineWidth = 9; g.stroke(P('M12 92 L90 12')); g.strokeStyle = '#D9A15E'; g.lineWidth = 4; g.stroke(P('M12 92 L90 12')); g.save(); g.translate(12, 46); g.rotate(-.78); g.translate(2, -14); fish('#C98A4B', '#F1CF97', { fat: .8, fin: '#A9693A', extra: (q) => { q.strokeStyle = 'rgba(74,45,30,.7)'; q.lineWidth = 4; for (let i = 0; i < 3; i++) q.stroke(P(`M${36 + i * 12} 38 l-6 30`)); } })(g); g.restore(); },
  bungeo: fish('#D99A4E', '#F0C27B', { fat: 1.15, fin: '#C9823A', extra: (g) => { g.strokeStyle = 'rgba(110,65,25,.6)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.stroke(P(`M${40 + i * 10} ${38 + j * 11} q6 5 0 10`)); } }),
  muchim(g) { ink(g, oval(50, 72, 44, 20), '#FFFDF6'); ink(g, oval(50, 66, 34, 13), '#F6E7CF', 3); ink(g, 'M22 60 Q18 40 34 44 Q34 24 50 32 Q64 20 70 38 Q86 38 78 60 Q50 74 22 60Z', '#E8553C'); ink(g, 'M32 56 q6 -12 14 -4 M52 46 q10 -8 14 4 M50 62 q8 -8 16 -2', null, 3.5); [[40, 40], [60, 58], [66, 44]].forEach(([x, y]) => ink(g, oval(x, y, 5, 3, .5), '#7CCB6A', 2)); dot(g, 48, 52, 2, '#FFF6D8'); dot(g, 34, 50, 2, '#FFF6D8'); },
  yeonpo(g) { ink(g, 'M4 50 H96 V58 H4Z', '#5B6070'); ink(g, 'M12 50 H88 Q86 88 66 90 H34 Q14 88 12 50Z', '#6F7690'); ink(g, oval(50, 48, 38, 13), '#EAF3E4'); ink(g, 'M34 46 Q34 26 50 26 Q66 26 66 46Z', '#E9A39A'); dot(g, 44, 38, 3, INK); dot(g, 56, 38, 3, INK); ink(g, 'M24 50 q6 -8 12 0 M64 50 q6 -8 12 0', null, 4); g.strokeStyle = 'rgba(120,110,120,.6)'; g.lineWidth = 4; g.stroke(P('M30 20 q-6 -7 0 -14 M70 20 q-6 -7 0 -14')); },
  /* ---------- 꾸미개 ---------- */
  flowercrown(g) { g.strokeStyle = INK; g.lineWidth = 12; g.stroke(P('M8 62 Q50 34 92 62')); g.strokeStyle = '#5DB56B'; g.lineWidth = 6; g.stroke(P('M8 62 Q50 34 92 62')); [[14, 60, '#F0697F'], [32, 50, '#FFFDF6'], [50, 45, '#F0697F'], [68, 50, '#FFFDF6'], [86, 60, '#F0697F']].forEach(([x, y, c]) => { petals(g, 6, x, y, 8, 6.5, 5.5, c); ink(g, oval(x, y, 5, 5), '#FFCF33', 2); }); },
  acornhat(g) { ink(g, 'M50 34 Q46 18 56 8', null, 9); g.strokeStyle = '#B98A55'; g.lineWidth = 4; g.stroke(P('M50 34 Q46 18 56 8')); ink(g, 'M6 76 Q6 30 50 28 Q94 30 94 76 Q50 90 6 76Z', '#8C5E3C'); ink(g, 'M16 58 Q50 74 84 58 M24 44 Q50 56 76 44 M34 80 Q30 54 40 32 M66 80 Q70 54 60 32', null, 2.6); shine(g, 'M20 52 Q24 42 32 38'); },
  mushcap(g) { ink(g, 'M4 72 Q6 18 50 16 Q94 18 96 72 Q50 88 4 72Z', '#E8483C'); [[28, 44, 9], [56, 32, 8], [78, 54, 9], [50, 60, 8], [16, 64, 5]].forEach(([x, y, r]) => dot(g, x, y, r, '#FFFDF6')); shine(g, 'M22 32 Q30 24 38 23'); },
  shellpin(g) { ART.shell(g); }, starpin(g) { ART.starfish(g); dot(g, 43, 50, 3.4, INK); dot(g, 58, 50, 3.4, INK); ink(g, 'M46 58 q5 5 9 0', null, 3); },
  cherryband(g) { ink(g, 'M4 84 Q8 50 50 50 Q92 50 96 84 L86 86 Q82 62 50 62 Q18 62 14 86Z', '#F9C0D4'); ink(g, 'M36 40 Q40 18 54 10 Q60 20 64 38', null, 4); ink(g, oval(34, 44, 13, 13), '#D93A4C'); ink(g, oval(66, 43, 13, 13), '#E8485A'); leaf(g, 52, 14); shine(g, 'M27 41 Q29 36 34 35'); shine(g, 'M59 40 Q61 35 66 34'); },
  santahat(g) { ink(g, 'M14 68 Q18 22 56 10 Q84 8 92 40 Q82 34 72 36 Q86 50 86 68Z', '#E8483C'); ink(g, 'M72 36 Q64 38 60 46', null, 4); ink(g, oval(91, 47, 10, 10), '#FFFDF6'); ink(g, 'M8 66 Q50 54 92 66 Q98 78 91 86 Q50 74 9 86 Q2 78 8 66Z', '#FFFDF6'); shine(g, 'M27 46 Q32 32 44 24'); },
  crown(g) { ink(g, 'M8 84 L4 32 L28 54 L50 14 L72 54 L96 32 L92 84 Q50 94 8 84Z', '#FFD75E'); ink(g, 'M50 40 L60 54 L50 72 L40 54Z', '#A8DCF7', 3.5); ink(g, oval(22, 70, 6, 6), '#F9C6DE', 3); ink(g, oval(78, 70, 6, 6), '#C9B5F2', 3); [[4, 30], [50, 12], [96, 30]].forEach(([x, y]) => ink(g, oval(x, y, 5, 5), '#FFFDF6', 3)); },
  pinwheel(g) { g.strokeStyle = INK; g.lineWidth = 9; g.stroke(P('M50 42 V97')); g.strokeStyle = '#D9A15E'; g.lineWidth = 4; g.stroke(P('M50 42 V97')); [['#F58FB0', 0], ['#FFCF33', 1.571], ['#6FB7E8', 3.142], ['#7CCB6A', 4.712]].forEach(([c, a]) => { g.save(); g.translate(50, 38); g.rotate(a); ink(g, 'M0 0 L0 -34 Q26 -32 28 -10Z', c, 3.5); g.restore(); }); ink(g, oval(50, 38, 5.5, 5.5), '#FFFDF6', 3); },
  bouquet(g) { [[30, 26, '#F0697F'], [52, 18, '#FFFDF6'], [72, 28, '#D79AE8'], [42, 38, '#FFCF6B'], [62, 42, '#F9A9BE']].forEach(([x, y, c]) => { petals(g, 6, x, y, 9, 7, 6, c); ink(g, oval(x, y, 5, 5), '#FFE27A', 2.5); }); ink(g, 'M16 44 Q50 62 84 44 L58 94 H42Z', '#FBEBD3'); ink(g, 'M36 72 Q50 80 64 72 L70 82 L50 78 L30 82Z', '#E8685C', 3); },
  lantern(g) { ink(g, 'M20 12 Q50 2 74 18', null, 9); g.strokeStyle = '#A9764A'; g.lineWidth = 4; g.stroke(P('M20 12 Q50 2 74 18')); ink(g, 'M70 18 V36', null, 3); g.save(); g.translate(34, 32); g.scale(.68, .66); ART.conch(g); g.restore(); dot(g, 66, 76, 9, 'rgba(255,240,150,.95)'); },
  balloon(g) { ink(g, 'M50 62 Q44 78 52 97', null, 3); ink(g, 'M80 32 L95 24 L93 48 L80 42Z', '#F2CF5B', 3.5); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ink(g, `M${48 + Math.cos(a) * 28} ${36 + Math.sin(a) * 26} L${48 + Math.cos(a + .1) * 37} ${36 + Math.sin(a + .1) * 35} L${48 + Math.cos(a + .25) * 28} ${36 + Math.sin(a + .25) * 26}`, '#F7D774', 2.5); } ink(g, oval(48, 36, 30, 28), '#F7D774'); g.fillStyle = '#FFFDF6'; g.fill(oval(46, 50, 21, 11)); dot(g, 38, 32, 4.5, INK); dot(g, 58, 32, 4.5, INK); ink(g, oval(48, 42, 5, 4), '#F58F7A', 3); },
  /* ---------- 마당 장식 ---------- */
  flowerpot(g) { [[30, 30, '#F58FB0'], [52, 18, '#E8483C'], [72, 34, '#FFCF33']].forEach(([x, y, c]) => { g.strokeStyle = INK; g.lineWidth = 6; g.stroke(P(`M50 62 Q50 48 ${x} ${y}`)); petals(g, 6, x, y, 9, 7, 6, c); ink(g, oval(x, y, 4.5, 4.5), '#FFFDF6', 2.5); }); ink(g, 'M26 62 H74 L68 94 H32Z', '#D9764A'); ink(g, 'M20 54 H80 V66 H20Z', '#E88F63'); },
  logstool(g) { ink(g, 'M14 36 V78 Q50 98 86 78 V36Z', '#B98A55'); ink(g, oval(50, 36, 36, 16), '#F0D9A8'); ink(g, oval(50, 36, 22, 9), null, 3); ink(g, oval(50, 36, 8, 3.5), null, 3); ink(g, 'M28 60 V74 M66 62 V80', null, 3); },
  campfire(g) { ink(g, 'M50 6 Q56 24 70 34 Q86 50 72 72 H28 Q12 52 32 36 Q34 48 42 46 Q38 24 50 6Z', '#F7894A'); ink(g, 'M50 40 Q66 56 58 72 H42 Q34 58 50 40Z', '#FFE27A', 3); ink(g, 'M10 74 L84 92 M90 74 L16 92', null, 15); g.strokeStyle = '#A9764A'; g.lineWidth = 8; g.stroke(P('M10 74 L84 92 M90 74 L16 92')); },
  fruitbasket(g) { ink(g, 'M18 54 Q18 8 50 8 Q82 8 82 54', null, 9); g.strokeStyle = '#D9AC73'; g.lineWidth = 4; g.stroke(P('M18 54 Q18 8 50 8 Q82 8 82 54')); ink(g, oval(32, 44, 14, 14), '#EC5448'); ink(g, oval(68, 44, 14, 14), '#FBB3A6'); ink(g, oval(50, 38, 15, 15), '#F9A13B'); ink(g, 'M8 52 H92 L80 92 H20Z', '#D9AC73'); ink(g, 'M14 66 H86 M18 80 H82 M34 54 V90 M50 54 V90 M66 54 V90', null, 2.5); },
  mushstool(g) { ink(g, 'M36 52 Q38 76 32 90 Q50 97 68 90 Q62 76 64 52Z', '#FFF1D8'); ink(g, 'M6 54 Q8 20 50 20 Q92 20 94 54 Q50 68 6 54Z', '#E8483C'); [[30, 38, 7], [56, 32, 6], [76, 46, 7], [48, 50, 5]].forEach(([x, y, r]) => dot(g, x, y, r, '#FFFDF6')); },
  shelllamp(g) { ink(g, 'M46 48 H54 V88 H46Z', '#B98A55', 3.5); ink(g, 'M30 86 H70 V96 H30Z', '#B4B9CB', 3.5); g.save(); g.translate(20, -2); g.scale(.6, .6); ART.shell(g); g.restore(); dot(g, 50, 30, 9, '#FFF0A8'); [[14, 14, 24, 20], [86, 14, 76, 20], [10, 38, 20, 36], [90, 38, 80, 36]].forEach(([a, b, c, d]) => ink(g, `M${a} ${b} L${c} ${d}`, null, 3.5)); },
  fishbowl(g) { ink(g, 'M28 14 H72 L68 24 Q92 38 88 62 Q82 90 50 90 Q18 90 12 62 Q8 38 32 24Z', '#E6F4FC'); g.fillStyle = '#A8DCF7'; g.fill(P('M14 46 Q50 38 86 46 Q92 88 50 88 Q8 88 14 46Z')); g.save(); g.translate(26, 34); g.scale(.5, .5); ART.goldfish(g); g.restore(); shine(g, 'M22 50 Q22 66 30 74'); },
  crystaltower(g) { ink(g, 'M50 2 L64 22 L62 82 H38 L36 22Z', '#A8DCF7'); ink(g, 'M76 30 L88 44 L84 84 H64 L66 44Z', '#C9B5F2'); ink(g, 'M24 38 L36 50 L38 84 H16 L12 50Z', '#F9C6DE'); ink(g, 'M36 22 L50 30 L64 22 M50 30 V82', null, 3); ink(g, 'M8 82 H92 L86 95 H14Z', '#B9BDCB'); },
  bed(g) { ink(g, 'M8 26 H20 V92 H8Z', '#C97B3F'); ink(g, 'M80 46 H92 V92 H80Z', '#C97B3F'); ink(g, 'M20 52 H80 V80 H20Z', '#FFFDF6'); ink(g, 'M42 50 Q62 42 80 52 V80 H42Z', '#7FB6EC'); ink(g, oval(30, 48, 12, 8), '#FFFDF6'); },
  table(g) { ink(g, 'M16 52 H26 V92 H16Z M74 52 H84 V92 H74Z', '#B98A55'); ink(g, 'M4 40 H96 V54 H4Z', '#D9AC73'); ink(g, 'M38 40 H62 V64 L50 58 L38 64Z', '#FBDDE3', 3); ink(g, 'M42 22 H58 L55 40 H45Z', '#6FB7E8', 3); dot(g, 50, 16, 7, '#F58FB0'); },
  chair(g) { ink(g, 'M28 8 Q50 0 72 8 V52 H28Z', '#D9AC73'); ink(g, 'M36 18 H64 V42 H36Z', '#F0D9A8', 3); ink(g, 'M24 62 H34 V94 H24Z M66 62 H76 V94 H66Z', '#B98A55'); ink(g, 'M20 50 H80 V64 H20Z', '#F39BB8'); },
  bookshelf(g) { ink(g, 'M14 6 H86 V94 H14Z', '#C98A4B'); [[12, 32], [40, 60], [68, 88]].forEach(([a, b], j) => { ink(g, `M22 ${a} H78 V${b} H22Z`, '#8C5E3C', 3); ['#EC5448', '#5E9FDB', '#FFCF33', '#7CCB6A', '#F39BB8'].forEach((c, i) => ink(g, `M${25 + i * 10} ${a + 3 + ((i + j) % 2) * 3} h8 V${b} h-8Z`, c, 2)); }); },
  rug(g) { ink(g, oval(50, 56, 46, 32), '#F39BB8'); ink(g, oval(50, 56, 35, 23), '#FFF6E4', 3); petals(g, 6, 50, 56, 11, 8, 6, '#E8685C'); ink(g, oval(50, 56, 5, 5), '#FFCF33', 2.5); },
  bench(g) { ink(g, 'M16 66 H26 V94 H16Z M74 66 H84 V94 H74Z', '#B98A55'); ink(g, 'M8 30 H92 V46 H8Z M4 56 H96 V70 H4Z', '#F2A33C'); ink(g, 'M20 46 V56 M80 46 V56', null, 6); },
  lamppost(g) { ink(g, 'M46 40 H54 V88 H46Z', '#5B6BA8'); ink(g, 'M34 86 H66 V95 H34Z', '#5B6BA8'); ink(g, 'M34 16 H66 L60 42 H40Z', '#FFE27A'); ink(g, 'M28 18 L50 3 L72 18Z', '#5B6BA8'); [[14, 22, 24, 26], [86, 22, 76, 26], [16, 44, 26, 38], [84, 44, 74, 38]].forEach(([a, b, c, d]) => ink(g, `M${a} ${b} L${c} ${d}`, null, 3.5)); },
  scarecrow(g) { ink(g, 'M47 70 H53 V96 H47Z', '#B98A55'); ink(g, 'M4 50 L30 42 H70 L96 50 L92 62 L70 60 L74 82 H26 L30 60 L8 62Z', '#5E9FDB'); ink(g, oval(50, 30, 17, 16), '#F6E0B4'); ink(g, 'M18 22 Q50 30 82 22 L64 16 L58 2 H42 L36 16Z', '#D9AC73'); dot(g, 44, 31, 2.8, INK); dot(g, 56, 31, 2.8, INK); ink(g, 'M44 38 q6 5 12 0', null, 3); ink(g, 'M56 66 h10 v10 h-10Z', '#FFCF33', 2.5); },
  fountain(g) { ink(g, 'M50 34 Q50 6 30 20 M50 34 Q50 6 70 20 M50 34 V8', null, 9); g.strokeStyle = '#8ACBF1'; g.lineWidth = 4.5; g.stroke(P('M50 34 Q50 6 30 20 M50 34 Q50 6 70 20 M50 34 V8')); ink(g, 'M26 34 H74 Q70 48 56 48 V66 H44 V48 Q30 48 26 34Z', '#C8CCDA'); ink(g, 'M4 64 H96 L88 92 H12Z', '#C8CCDA'); ink(g, oval(50, 65, 45, 10), '#8ACBF1'); },
  pumpkinlamp(g) { ART.pumpkin(g); g.fillStyle = '#FFE27A'; g.strokeStyle = INK; g.lineWidth = 3; ['M28 54 L42 54 L35 42Z', 'M58 54 L72 54 L65 42Z', 'M26 64 Q50 74 74 64 L66 78 L58 72 L50 80 L42 72 L34 78Z'].forEach((d) => { g.fill(P(d)); g.stroke(P(d)); }); },
  /* ---------- 화석 · 농작물 · 씨앗 · 묘목 ---------- */
  ammonite(g) { ink(g, oval(50, 52, 42, 40), '#D9B98E'); ink(g, 'M52 54 Q58 44 48 42 Q34 44 38 60 Q46 74 64 66 Q80 52 68 32 Q46 16 26 32 Q12 54 26 76', null, 5); [[84, 34, 74, 40], [90, 56, 78, 54], [80, 78, 72, 68], [56, 90, 56, 78], [32, 86, 38, 74]].forEach(([a, b, c, d]) => ink(g, `M${a} ${b} L${c} ${d}`, null, 3.5)); },
  trilobite(g) { ink(g, 'M20 34 Q22 8 50 8 Q78 8 80 34 L74 80 Q50 100 26 80Z', '#B9A58C'); ink(g, 'M38 32 Q38 16 50 16 Q62 16 62 32 L58 84 H42Z', '#D9C6A8', 3.5); [42, 53, 64, 75].forEach((y) => ink(g, `M23 ${y - 4} Q50 ${y + 8} 77 ${y - 4}`, null, 3)); ink(g, 'M20 34 Q50 46 80 34', null, 4); dot(g, 31, 26, 4, INK); dot(g, 69, 26, 4, INK); },
  footprint(g) { ink(g, 'M8 20 Q50 4 92 20 Q98 60 88 88 Q50 98 12 88 Q2 54 8 20Z', '#D8CDB8'); ink(g, 'M50 84 Q30 82 34 62 L22 40 Q24 28 34 36 L44 50 L44 26 Q50 14 56 26 L56 50 L66 36 Q76 28 78 40 L66 62 Q70 82 50 84Z', '#A8967C'); },
  amber(g) { ink(g, 'M30 14 Q60 4 78 24 Q96 52 78 80 Q52 98 26 82 Q4 54 30 14Z', '#F7A83C'); g.fillStyle = 'rgba(255,225,140,.6)'; g.fill(oval(46, 42, 22, 24)); ink(g, oval(52, 56, 8, 11, .4), '#6B4A32', 3); ink(g, 'M44 50 l-10 -6 M44 58 l-11 2 M60 52 l10 -7 M61 60 l10 2 M48 46 l-3 -8 M56 45 l5 -8', null, 2.6); shine(g, 'M26 36 Q30 24 42 20'); },
  dinoskull(g) { ink(g, 'M6 56 Q10 30 40 28 Q50 8 76 14 Q98 24 92 54 Q90 70 74 72 L70 62 L64 74 L58 64 L52 76 L46 66 L40 77 L34 67 L28 77 L22 68 L12 70Z', '#F4EAD2'); ink(g, 'M20 82 Q50 90 78 78 L84 88 Q52 100 18 92Z', '#F4EAD2'); ink(g, oval(68, 36, 10, 11), '#5B4636', 3); ink(g, oval(20, 46, 4, 3), '#5B4636', 2); ink(g, 'M42 34 Q48 44 44 54', null, 3); },
  carrot(g) { [[-14, '#7CCB6A'], [14, '#4FAE55'], [0, '#5DB56B']].forEach(([x, c]) => ink(g, `M50 34 Q${44 + x * 1.6} 18 ${50 + x * 1.5} 4 Q${60 + x * 1.6} 16 50 34Z`, c, 3.5)); ink(g, 'M30 36 Q50 24 70 36 Q70 66 50 96 Q30 66 30 36Z', '#F28A2E'); ink(g, 'M34 48 h12 M54 58 h11 M38 68 h9', null, 3); },
  strawberry(g) { ink(g, 'M50 94 Q12 66 18 38 Q28 22 50 30 Q72 22 82 38 Q88 66 50 94Z', '#E8483C'); ink(g, 'M50 34 L26 32 L36 22 L30 10 L46 18 L50 6 L54 18 L70 10 L64 22 L74 32Z', '#5DB56B', 3.5); [[34, 46], [50, 50], [66, 46], [42, 62], [58, 62], [50, 76]].forEach(([x, y]) => dot(g, x, y, 2.8, '#FFE9A3')); },
  tomato(g) { ink(g, oval(50, 58, 42, 36), '#EC5448'); ink(g, 'M50 32 L28 38 L38 26 L30 14 L46 20 L52 6 L56 20 L72 16 L62 27 L74 38Z', '#4FAE55', 3.5); shine(g, 'M20 58 Q20 44 30 38'); },
  pumpkin(g) { ink(g, 'M46 28 Q44 12 58 8 L62 16 Q54 18 56 28Z', '#5DAF55'); ink(g, oval(24, 60, 20, 30), '#F28A2E'); ink(g, oval(76, 60, 20, 30), '#F28A2E'); ink(g, oval(38, 60, 20, 33), '#F79A3E'); ink(g, oval(62, 60, 20, 33), '#F79A3E'); ink(g, oval(50, 60, 15, 34), '#F9A94E'); },
  salad(g) { ink(g, 'M20 46 Q10 22 32 24 Q40 6 54 20 Q74 8 76 28 Q94 30 82 48Z', '#7CCB6A'); ink(g, oval(36, 40, 11, 11), '#EC5448', 3); ink(g, oval(62, 36, 10, 10), '#EC5448', 3); ink(g, 'M46 26 l10 14 l-7 5Z', '#F28A2E', 3); ink(g, 'M6 48 H94 Q92 84 66 90 H34 Q8 84 6 48Z', '#FFFDF6'); ink(g, 'M14 62 Q50 72 86 62', null, 3); },
  pumpkinsoup(g) { ink(g, 'M6 46 H94 Q92 84 66 90 H34 Q8 84 6 46Z', '#6FB7E8'); ink(g, oval(50, 46, 44, 14), '#F9A13B'); [[36, 44], [52, 50], [64, 42]].forEach(([x, y]) => ink(g, oval(x, y, 6, 4.5), '#FFFDF6', 2.5)); g.strokeStyle = 'rgba(120,110,120,.6)'; g.lineWidth = 4; g.stroke(P('M34 24 q-6 -8 0 -16 M54 24 q-6 -8 0 -16 M74 26 q-6 -8 0 -16')); },
  strawcake(g) { ink(g, 'M10 56 L78 34 Q94 40 92 56 V84 H10Z', '#FFF1D8'); ink(g, 'M10 56 L78 34 Q94 40 92 56Z', '#FFFDF6'); ink(g, 'M10 70 H92', null, 7); g.strokeStyle = '#F58FB0'; g.lineWidth = 4; g.stroke(P('M12 70 H90')); g.save(); g.translate(48, 8); g.scale(.36, .38); ART.strawberry(g); g.restore(); },
  sparkle(g) { ink(g, 'M50 4 Q54 42 94 50 Q54 58 50 96 Q46 58 6 50 Q46 42 50 4Z', '#FFE27A'); ink(g, oval(82, 18, 7, 7), '#FFFDF6', 3); ink(g, oval(20, 82, 6, 6), '#FFFDF6', 3); },
  hand(g) { ink(g, 'M30 92 L18 60 Q12 48 22 46 L32 58 V22 Q38 12 44 22 V44 L46 14 Q52 6 58 14 V44 L62 20 Q70 14 72 24 V50 L76 36 Q84 32 86 42 L82 74 L72 92Z', '#FFF1D8'); },
  broom(g) { ink(g, 'M78 6 L88 14 L56 52 L46 44Z', '#D9A15E'); ink(g, 'M38 42 L62 62 L44 94 Q22 88 10 68Z', '#F2CF5B'); ink(g, 'M30 56 L18 74 M42 62 L30 84 M52 66 L44 88', null, 3); },
  hoe(g) { ink(g, 'M58 18 L66 24 L22 92 L12 86Z', '#D9A15E'); ink(g, 'M50 8 Q84 2 94 34 L78 38 Q74 22 52 24Z', '#B9BDCB'); },
  tent(g) { ink(g, 'M50 14 L96 88 H4Z', '#F9C46B'); ink(g, 'M50 24 L68 88 H32Z', '#FBE3B4', 3.5); ink(g, 'M50 24 L50 88 L34 88Z', '#8C5E3C', 3); ink(g, 'M50 16 V2 L66 7 L50 12', '#E8483C', 3); },
  shovel(g) { ink(g, 'M36 4 H64 V14 H36Z', '#E8483C'); ink(g, 'M46 14 H54 V54 H46Z', '#D9A15E'); ink(g, 'M30 52 H70 V74 Q64 92 50 97 Q36 92 30 74Z', '#B9BDCB'); },
  can(g) { ink(g, 'M72 40 Q96 32 92 60 Q88 74 72 72', null, 6); ink(g, 'M30 38 H74 V90 H30Z', '#6FB7E8'); ink(g, 'M30 72 L10 40 L4 44 L2 32 L20 26 L18 36 L32 56Z', '#8FCBF0'); ink(g, 'M34 38 Q36 16 52 16 Q68 16 70 38', null, 6); },
  rod(g) { g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 11; g.stroke(P('M14 90 L80 12')); g.strokeStyle = '#D9A15E'; g.lineWidth = 5; g.stroke(P('M14 90 L80 12')); ink(g, 'M80 12 Q92 40 84 64', null, 2.5); ink(g, oval(84, 70, 8, 8), '#E8483C', 3.5); ink(g, oval(36, 70, 8, 8), '#6FB7E8', 3.5); },
  rod2(g) { ART.rod(g); ink(g, 'M20 10 L25 22 L38 23 L28 31 L31 44 L20 37 L9 44 L12 31 L2 23 L15 22Z', '#FFCF33', 3.5); },
  bag1(g) { ink(g, 'M32 34 Q34 10 50 10 Q66 10 68 34', null, 6); ink(g, 'M16 36 Q14 26 26 26 H74 Q86 26 84 36 L88 82 Q88 92 76 92 H24 Q12 92 12 82Z', '#F7B25C'); ink(g, 'M26 56 H74 V82 H26Z', '#FBD08F', 3.5); ink(g, 'M26 64 H74', null, 3); dot(g, 50, 66, 4, INK); },
  bag2(g) { ART.bag1(g); ink(g, 'M4 54 Q4 46 12 46 V80 Q4 80 4 72Z', '#E8483C', 3.5); ink(g, 'M96 54 Q96 46 88 46 V80 Q96 80 96 72Z', '#E8483C', 3.5); },
  shoes(g) { ink(g, 'M10 40 L40 34 Q48 54 78 58 Q92 60 92 76 H12Z', '#6FB7E8'); ink(g, 'M8 74 H94 V86 H8Z', '#FFFDF6'); ink(g, 'M44 46 l10 -8 M54 52 l10 -8', null, 4); ink(g, 'M14 58 Q30 64 44 58', null, 3); },
  coin(g) { ink(g, 'M50 8 Q84 26 78 62 Q70 90 50 94 Q30 90 22 62 Q16 26 50 8Z', '#B97B47'); ['M28 34 Q50 48 72 34', 'M22 50 Q50 66 78 50', 'M24 66 Q50 82 76 66', 'M50 12 V92'].forEach((d) => ink(g, d, null, 3.4)); [[38, 28], [62, 28], [34, 46], [64, 46], [38, 64], [62, 64]].forEach(([x, y]) => dot(g, x, y, 2.6, '#EFC48C')); }
};

/* 씨앗 봉투와 묘목 화분은 자란 모습을 작게 그려 넣어요 */
['carrot', 'strawberry', 'tomato', 'pumpkin'].forEach((c) => { ART[`s-${c}`] = (g) => { ink(g, 'M18 12 L26 18 L34 12 L42 18 L50 12 L58 18 L66 12 L74 18 L82 12 V94 H18Z', '#FFF3D0'); ink(g, 'M18 76 H82 V94 H18Z', '#7CCB6A'); g.save(); g.translate(26, 26); g.scale(.48, .48); ART[c](g); g.restore(); }; });
[['apple', '#62BC62', '#EC5448'], ['orange', '#4AA869', '#F9A13B'], ['peach', '#90CE6C', '#FBB3A6'], ['cherry', '#F9C0D4', '#D9304A']].forEach(([k, c, f]) => { ART[`t-${k}`] = (g) => { ink(g, 'M46 52 H54 V72 H46Z', '#A9764A', 3.5); ink(g, 'M50 6 Q74 4 78 24 Q92 40 74 52 Q50 64 26 52 Q8 40 22 24 Q26 4 50 6Z', c); [[36, 26], [62, 30], [48, 44]].forEach(([x, y]) => ink(g, oval(x, y, 6, 6), f, 2.5)); ink(g, 'M28 68 H72 L66 95 H34Z', '#D9764A'); }; });
ART['t-pine'] = (g) => { ink(g, 'M46 56 H54 V72 H46Z', '#A9764A', 3.5); ink(g, 'M50 2 L70 28 H62 L80 58 H20 L38 28 H30Z', '#3C9D6A'); ink(g, 'M28 68 H72 L66 95 H34Z', '#D9764A'); };
['#E9CE9A', '#D9AC73', '#B9C3A0', '#F0D9C0'].forEach((c, i) => { ART[`path${i}`] = (g) => { ink(g, 'M26 26 H94 L74 80 H6Z', c); if (i === 1) ink(g, 'M20 44 H87 M13 62 H81', null, 4); if (i === 2) [[38, 40], [66, 40], [32, 64], [60, 64]].forEach(([x, y]) => ink(g, oval(x, y, 11, 8), '#D5D9E3', 3)); if (i === 3) { ink(g, 'M20 44 H87 M13 62 H81 M48 26 L42 44 M74 26 L70 44 M30 44 L25 62 M58 44 L53 62 M40 62 L36 80 M66 62 L62 80', null, 3.5); } }; });
ART.fence0 = (g) => { ink(g, 'M4 36 H96 V48 H4Z M4 62 H96 V74 H4Z', '#D9AC73'); ink(g, 'M16 20 H30 V94 H16Z M70 20 H84 V94 H70Z', '#B98A55'); };
ART.fence1 = (g) => { ink(g, 'M4 44 H96 V54 H4Z M4 70 H96 V80 H4Z', '#FFFDF6', 3); [8, 32, 56, 78].forEach((x) => ink(g, `M${x} 94 V28 L${x + 8} 16 L${x + 16} 28 V94Z`, '#FFFDF6')); };
ART.fence2 = (g) => { ink(g, 'M6 90 V44 Q10 26 26 32 Q34 14 50 28 Q66 12 76 32 Q94 28 94 46 V90Z', '#5DB56B'); [[26, 56], [50, 48], [72, 62], [40, 74]].forEach(([x, y], i) => dot(g, x, y, 4.5, i % 2 ? '#FFFDF6' : '#F58FB0')); };
ART.museum = (g) => { ink(g, 'M12 38 H88 V92 H12Z', '#F6EBD8'); ink(g, 'M4 38 L50 8 L96 38Z', '#7E8FC4'); [20, 38, 56, 74].forEach((x) => ink(g, `M${x} 44 h8 V88 h-8Z`, '#FFFDF6', 3)); ink(g, 'M6 88 H94 V96 H6Z', '#D8DCE6', 3); };
ART.aquarium = (g) => { ink(g, 'M10 36 H90 V92 H10Z', '#CFE8F6'); ink(g, 'M4 38 L20 14 H80 L96 38Z', '#3D8FD6'); ink(g, oval(50, 64, 20, 20), '#7CC4EC'); g.save(); g.translate(34, 47); g.scale(.34, .34); ART.goldfish(g); g.restore(); ink(g, 'M10 80 q10 -8 20 0 t20 0 t20 0 t20 0 V92 H10Z', '#5FA8E0', 3); };
ART.cafe = (g) => { ink(g, 'M72 40 Q98 38 90 62 Q84 72 70 68', null, 6); ink(g, 'M14 34 H74 L66 82 H22Z', '#FFFDF6'); ink(g, 'M18 44 H72 L70 54 H20Z', '#A8764E', 3); ink(g, oval(46, 88, 40, 7), '#D9AC73'); g.strokeStyle = 'rgba(120,110,120,.6)'; g.lineWidth = 4; g.stroke(P('M34 24 q-6 -8 0 -16 M54 24 q-6 -8 0 -16')); };

const cache = {};
export function iconCanvas(id) {
  if (cache[id]) return cache[id];
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const art = make(), g = art.getContext('2d');
  g.translate(13, 11); g.scale(1.02, 1.02); g.lineJoin = 'round'; g.lineCap = 'round';
  ART[id](g);
  /* 스티커 테두리: 실루엣을 사방으로 밀어 흰 종이를 만들어요 */
  const flat = (color) => { const c = make(), q = c.getContext('2d'); q.drawImage(art, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, S, S); return c; };
  const out = make(), o = out.getContext('2d'), kraft = flat('#C9965D'), paper = flat('#FFFDF6');
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; o.drawImage(kraft, Math.cos(a) * 6 + 1.5, Math.sin(a) * 6 + 3.5); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; o.drawImage(paper, Math.cos(a) * 6, Math.sin(a) * 6); }
  o.drawImage(art, 0, 0);
  return (cache[id] = out);
}
const urls = {}, mats = {};
export const iconURL = (id) => (urls[id] = urls[id] || iconCanvas(id).toDataURL());
export function icon(id, size = 48) { const i = new Image(size, size); i.src = iconURL(id); i.alt = ''; i.draggable = false; return i; }
export const iconMats = mats;
export function iconMaterial(id) {
  if (!mats[id]) {
    const t = new THREE.CanvasTexture(iconCanvas(id)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    mats[id] = new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide }); mats[id].defines = { NO_FADE: '' };
  }
  return mats[id];
}

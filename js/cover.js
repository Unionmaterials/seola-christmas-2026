/* 표지: 기존 초대장의 쪽지 떼기 연출을 그대로 옮겨 왔어요 */
import { PAPER } from './config.js';

const star = (cx, cy, r, attrs = '') => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + i * Math.PI / 5;
    const rr = i % 2 ? r * .45 : r;
    pts.push(`${(cx + Math.cos(ang) * rr).toFixed(1)},${(cy + Math.sin(ang) * rr).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" ${attrs}/>`;
};
function addCardboardEdges(svg) {
  const [dx, dy] = (svg.dataset.edge || '2,5').split(',').map(Number);
  svg.querySelectorAll('.cb').forEach((shape) => {
    const edge = shape.cloneNode(false);
    edge.removeAttribute('class');
    edge.removeAttribute('filter');
    const hollow = shape.getAttribute('fill') === 'none';
    edge.setAttribute(hollow ? 'stroke' : 'fill', 'url(#corrEdge)');
    if (!hollow) edge.removeAttribute('stroke');
    const tf = shape.getAttribute('transform') || '';
    edge.setAttribute('transform', `translate(${dx} ${dy}) ${tf}`);
    shape.parentNode.insertBefore(edge, shape);
  });
}
function coverLabels() {
  return `
    <g class="label-new">
      <g filter="url(#paper)">
        <rect class="cb" x="370" y="328" width="860" height="140" rx="10" fill="#FFE1EA" transform="rotate(1.5 800 398)"/>
      </g>
      <rect x="360" y="318" width="110" height="34" fill="${PAPER.yellow}" opacity=".85" transform="rotate(-18 415 335)"/>
      <rect x="1130" y="318" width="110" height="34" fill="${PAPER.yellow}" opacity=".85" transform="rotate(14 1185 335)"/>
      <g filter="url(#crayon)">
        <text x="800" y="436" text-anchor="middle" font-family="Single Day" font-size="104" fill="#C2362B" transform="rotate(1.5 800 398)">염설아 생일파티</text>
        <path d="M330 360 l-26 -16 M326 400 l-32 0 M1270 360 l26 -16 M1274 400 l32 0" stroke="${PAPER.red}" stroke-width="5" stroke-linecap="round"/>
      </g>
    </g>
    <g class="label-old">
      <g filter="url(#paper)">
        <rect class="cb" x="300" y="334" width="1000" height="128" rx="4" fill="#E4E1D8" transform="rotate(-2 800 398)"/>
      </g>
      <rect x="292" y="330" width="90" height="30" fill="#FFFFFF" opacity=".6" transform="rotate(-24 337 345)"/>
      <rect x="1222" y="434" width="90" height="30" fill="#FFFFFF" opacity=".6" transform="rotate(-24 1267 449)"/>
      <g filter="url(#crayon)">
        <text x="780" y="424" text-anchor="middle" font-family="Single Day" font-size="76" fill="#4A4F5C" transform="rotate(-2 800 398)">고충토로위원회모임 2차 회동</text>
        <g transform="rotate(-12 1240 372)">
          <rect x="1190" y="344" width="100" height="56" rx="8" fill="none" stroke="#D2392F" stroke-width="5"/>
          <text x="1240" y="386" text-anchor="middle" font-family="Jua" font-size="38" fill="#D2392F">극비</text>
        </g>
      </g>
    </g>`;
}

function coverMarkup() {
  return `
    <rect width="1600" height="900" fill="url(#corrFace)"/>
    <g filter="url(#crumple)"><rect class="cb" x="250" y="130" width="1100" height="640" rx="14" fill="#FFFDF6"/></g>
    <rect x="230" y="110" width="170" height="44" fill="${PAPER.green}" opacity=".85" transform="rotate(-14 315 132)"/>
    <rect x="1210" y="740" width="170" height="44" fill="${PAPER.pink}" opacity=".9" transform="rotate(-10 1295 762)"/>
    <g filter="url(#paper)">
      <polygon class="cb" points="1230,560 1290,670 1265,670 1310,760 1150,760 1195,670 1170,670" fill="${PAPER.green}"/>
      ${star(1230, 552, 26, `class="cb" fill="${PAPER.yellow}"`)}
    </g>
    <g filter="url(#crayon)">
      <rect x="290" y="170" width="1020" height="560" rx="10" fill="none" stroke="${PAPER.red}" stroke-width="6" stroke-dasharray="22 14"/>
      <text x="800" y="290" text-anchor="middle" font-family="Gaegu" font-weight="700" font-size="58" fill="${PAPER.red}">HAPPY BIRTHDAY &amp; MERRY CHRISTMAS</text>
      <text x="800" y="520" text-anchor="middle" font-family="Gaegu" font-weight="700" font-size="60" fill="#2C7F41">2026. 12. 16 (수) 오후 6:30</text>
      <text x="840" y="650" text-anchor="middle" font-family="Single Day" font-size="62" fill="#8A7262">설아의 31번째 생신모임</text>
    </g>
    ${coverLabels()}
    <g class="intro-seola"><g transform="translate(222 500) scale(.53)">${charImage('seola', -4)}</g></g>`;
}
const CHAR_ART = {
  seola: { src: 'chars/seola.png', w: 480, h: 580 },
  puppy: { src: 'chars/puppy.png', w: 392, h: 556 },
  bird: { src: 'chars/bird.png', w: 439, h: 477 }
};
function charImage(name, tilt = 0) {
  const { src, w, h } = CHAR_ART[name];
  return `<g transform="rotate(${tilt} ${w / 2} ${h})"><image href="${src}" width="${w}" height="${h}"/></g>`;
}

export function setupCover(svg, { reduceMotion, onReady }) {
  svg.innerHTML = coverMarkup();
  addCardboardEdges(svg);
  let timer = 0, done = false;
  function finish() {
    if (done) return;
    done = true; clearTimeout(timer);
    svg.classList.remove('intro', 'intro-wait');
    onReady();
  }
  if (reduceMotion) finish();
  else svg.classList.add('intro', 'intro-wait');
  return {
    get running() { return !done; },
    finish,
    start() { if (done) return; svg.classList.remove('intro-wait'); timer = setTimeout(finish, 4200); }
  };
}

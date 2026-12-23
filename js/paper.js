/* 종이공예 재료 상자: 질감, 재질, 오려낸 골판지 조각을 만드는 도구 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- 굴러가는 듯한 둥근 땅: 카메라에서 멀어질수록 아래로 휘어요 ---------- */
export const BEND = { k: 0.0042, start: 14 };
/* 캐릭터를 가리는 물건은 그 둘레만 점점이 비쳐요. x, y: 화면 자리(픽셀) · z: 캐릭터 발밑까지의 거리 · w: 비치는 반지름(0이면 끔) */
export const SEE = new THREE.Vector4(0, 0, 0, 0);
THREE.Material.prototype.onBeforeCompile = function (shader) { shader.uniforms.seeAt = { value: SEE }; };
(function installBend() {
  const plain = THREE.ShaderChunk.project_vertex;
  /* 그림자를 그릴 때는 휘지 않은 원래 자리를 써요 */
  ['depth', 'distanceRGBA'].forEach((key) => {
    const lib = THREE.ShaderLib[key];
    lib.vertexShader = lib.vertexShader.replace('#include <project_vertex>', plain);
  });
  THREE.ShaderChunk.project_vertex = `
    vec4 mvPosition = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    #ifdef NO_BEND
      mvPosition = modelViewMatrix * mvPosition;
    #else
      mvPosition = modelMatrix * mvPosition;
      float bendD = max( 0.0, cameraPosition.z - mvPosition.z - ${BEND.start.toFixed(1)} );
      /* 카드를 위에서 내려다볼 때는 평평하게 */
      bendD *= sqrt( 1.0 - smoothstep( 20.0, 40.0, cameraPosition.y ) );
      mvPosition.y -= bendD * bendD * ${BEND.k.toFixed(5)};
      mvPosition = viewMatrix * mvPosition;
    #endif
    vFadeY = ( modelMatrix * vec4( transformed, 1.0 ) ).y;
    gl_Position = projectionMatrix * mvPosition;`;
  /* 카메라 바로 앞을 가리는 키 큰 물건은 점점이 투명해져요 (땅은 그대로) */
  THREE.ShaderChunk.fog_pars_vertex = `varying float vFadeY;\n${THREE.ShaderChunk.fog_pars_vertex}`;
  THREE.ShaderChunk.fog_pars_fragment = `varying float vFadeY;\nuniform vec4 seeAt;\n${THREE.ShaderChunk.fog_pars_fragment}`;
  THREE.ShaderChunk.fog_fragment = `
    #if ! defined( NO_BEND ) && ! defined( NO_FADE )
      /* 높이만큼 되돌려서 바닥 기준 거리로 견줘요 (뒤에 있는 키 큰 나무는 그대로) */
      if ( seeAt.w > 0.0 && vFadeY > 0.3 && 1.0 / gl_FragCoord.w + vFadeY * viewMatrix[ 1 ].z < seeAt.z ) {
        float seeQ = 0.86 * ( 1.0 - smoothstep( 0.55, 1.0, length( ( gl_FragCoord.xy - seeAt.xy ) * vec2( 1.15, 0.9 ) ) / seeAt.w ) );
        if ( fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ) < seeQ ) discard;
      }
    #endif
    #if ! defined( NO_BEND ) && ! defined( NO_FADE ) && defined( USE_FOG )
      /* 안개 시작 거리가 카메라 거리에 맞춰 바뀌어서, 그 비율로 '너무 가까움'을 정해요 */
      float nearFade = smoothstep( fogNear * 0.327, fogNear * 0.367, 1.0 / gl_FragCoord.w );
      if ( vFadeY > 0.35 && nearFade < 0.98 && nearFade < fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ) * 0.9 + 0.08 ) discard;
    #endif
    ${THREE.ShaderChunk.fog_fragment}`;
  const sprite = THREE.ShaderLib.sprite;
  sprite.vertexShader = sprite.vertexShader.replace(/vec4 mvPosition = [^;]+;/, (line) => `${line}
    #ifndef NO_BEND
      float bendD = max( 0.0, cameraPosition.z - modelMatrix[ 3 ].z - ${BEND.start.toFixed(1)} );
      vFadeY = 9.0;
      bendD *= sqrt( 1.0 - smoothstep( 20.0, 40.0, cameraPosition.y ) );
      mvPosition += viewMatrix * vec4( 0.0, - bendD * bendD * ${BEND.k.toFixed(5)}, 0.0, 0.0 );
    #endif
`);
})();
export function bendDrop(z, camZ) {
  const d = Math.max(0, camZ - z - BEND.start);
  return d * d * BEND.k;
}

export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- 질감 (전부 캔버스로 직접 그려요) ---------- */
function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
function repeatTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function grainCanvas() {
  return canvas(256, 256, (g, w, h) => {
    const rnd = seeded(5);
    const img = g.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 255 - rnd() * rnd() * 46;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v - 2; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 620; i++) {
      g.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.4)' : rnd() < .2 ? 'rgba(110,70,40,.26)' : 'rgba(90,60,40,.1)';
      g.lineWidth = .5 + rnd() * 1.1;
      const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 4 + rnd() * 12;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.6, y + Math.sin(a + .6) * l * 1.6); g.stroke();
    }
  });
}
/* 크레파스로 칠한 종이: 비스듬한 결과 종이 알갱이가 비쳐요 */
function crayonCanvas() {
  return canvas(512, 512, (g, w, h) => {
    const rnd = seeded(41);
    g.fillStyle = '#EFEAE8'; g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const x = rnd() * w, y = rnd() * h, l = 40 + rnd() * 120, a = -.95 + (rnd() - .5) * .3;
      g.strokeStyle = rnd() < .55 ? `rgba(255,255,255,${.16 + rnd() * .3})` : `rgba(70,40,50,${.035 + rnd() * .075})`;
      g.lineWidth = 2 + rnd() * 5;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox + l < 0 || x + ox - l > w || y + oy + l < 0 || y + oy - l > h) continue;
        g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5 + 5, y + oy + Math.sin(a) * l * .5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke();
      }
    }
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const q = rnd(), v = q > .9 ? 22 : q < .12 ? -20 : (q - .5) * 12; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
    g.putImageData(img, 0, 0);
  });
}
/* 골판지 단면: 물결 모양 속심 */
function edgeCanvas() {
  return canvas(64, 64, (g, w, h) => {
    g.fillStyle = '#E8C898'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9C6F42'; g.lineWidth = 9;
    g.beginPath();
    for (let x = -4; x <= w + 4; x += 2) { const y = h / 2 - Math.cos(x / w * Math.PI * 2) * h * .3; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
    g.fillStyle = '#B98A55'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
  });
}
/* 살짝 구겨진 종이: 눈 언덕에만 써요 */
function crumpleCanvas() {
  const N = 256;
  const rnd = seeded(17);
  const noise = (cells) => {
    const grid = Array.from({ length: cells * cells }, rnd);
    return (x, y) => {
      const fx = x / N * cells, fy = y / N * cells;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const at = (a, b) => grid[((b + cells) % cells) * cells + ((a + cells) % cells)];
      const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
      const bot = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
      return top * (1 - ty) + bot * ty;
    };
  };
  const a = noise(7), b = noise(15), c = noise(34);
  const height = (x, y) => { x = (x + N) % N; y = (y + N) % N; return a(x, y) * 9 + b(x, y) * 4 + c(x, y) * 1.4; };
  return canvas(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const lit = (height(x + 1, y) - height(x - 1, y)) * .6 + (height(x, y + 1) - height(x, y - 1)) * .6;
      const v = Math.max(205, Math.min(255, 243 + lit * 20));
      const i = (y * N + x) * 4;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = Math.min(255, v + 3); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}
function stripeCanvas(dark, light) {
  return canvas(64, 64, (g, w, h) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    g.fillStyle = dark; g.fillRect(36, 0, 18, h);
    g.fillStyle = light; g.fillRect(8, 0, 8, h);
  });
}

/* ---------- 재질 ---------- */
export const tex = { crayon: repeatTexture(crayonCanvas()), grain: repeatTexture(grainCanvas()), edge: repeatTexture(edgeCanvas()), crumple: repeatTexture(crumpleCanvas()), ridge: repeatTexture(stripeCanvas('#CDBDBB', '#FFFFFF')), kraft: repeatTexture(stripeCanvas('#EBDCC6', '#FFFFFF')) };
tex.crumple.repeat.set(.55, .55);
tex.ridge.repeat.set(10, 1);
tex.kraft.repeat.set(8, 1);
const lam = (map, extra = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, map, ...extra });
export const MAT = {
  paper: lam(tex.grain, { side: THREE.DoubleSide, bumpMap: tex.grain, bumpScale: 1.6 }),
  crayon: lam(tex.crayon, { side: THREE.DoubleSide, bumpMap: tex.crayon, bumpScale: 1.8 }),
  snow: lam(tex.crumple, { bumpMap: tex.crumple, bumpScale: 3 }),
  edge: lam(tex.edge),
  ridge: lam(tex.ridge),
  kraft: lam(tex.kraft, { bumpMap: tex.kraft, bumpScale: 1.5 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, map: tex.grain })
};

/* ---------- 도형 ---------- */
export const rect = (w, h, x = 0, y = 0) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
export const circle = (r, n = 28, cx = 0, cy = 0, sy = 1) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r * sy]);
export const starPts = (r, inner = .48) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const arch = (w, h, n = 12) => { const r = w / 2, out = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; out.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); } return out; };
/* 손으로 자른 듯 가장자리를 조금씩 흔들어요 */
let wobSeed = 1;
export function wob(pts, amt = .02, step = .45) {
  const rnd = seeded(wobSeed++);
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n + (rnd() - .5) * amt * 2, p[1] + (q[1] - p[1]) * k / n + (rnd() - .5) * amt * 2]);
  });
  return out;
}
const toShape = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

const uvGenerator = (t) => ({
  generateTopUV: (g, v, a, b, c) => [a, b, c].map((i) => new THREE.Vector2(v[i * 3] * .24, v[i * 3 + 1] * .24)),
  generateSideWallUV: (g, v, a, b, c, d) => {
    const alongX = Math.abs(v[a * 3 + 1] - v[b * 3 + 1]) < Math.abs(v[a * 3] - v[b * 3]);
    return [a, b, c, d].map((i) => new THREE.Vector2((alongX ? v[i * 3] : v[i * 3 + 1]) * 5.5, v[i * 3 + 2] / t));
  }
});

function boxUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ax > ay && ax > az ? [p.getZ(i), p.getY(i)] : ay > az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u * .24; uv[i * 2 + 1] = v * .24;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/* 부채처럼 접은 종이 고깔 (나무) */
export function pleatedCone(r, h, n = 12, tooth = .25, fold = .84) {
  const pts = [], m = n * 2;
  const at = (i) => { const a = i / m * Math.PI * 2, q = i % 2 ? r * fold : r; return [Math.cos(a) * q, i % 2 ? tooth : 0, Math.sin(a) * q]; };
  for (let i = 0; i < m; i++) pts.push(0, h, 0, ...at(i + 1), ...at(i));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  return g;
}

/* ---------- 조각 모음: 여러 조각을 재질별로 하나의 메시로 합쳐요 ---------- */
const trs = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(
  new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));

export class Kit {
  constructor() { this.buckets = {}; this.matrix = new THREE.Matrix4(); this.stack = []; }
  push(p, r, s) { this.stack.push(this.matrix.clone()); this.matrix.multiply(trs(p, r, s)); return this; }
  pop() { this.matrix = this.stack.pop(); return this; }
  raw(bucket, geo, color, { p, r, s } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.uv) boxUV(g);
    Object.keys(g.attributes).forEach((k) => { if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); });
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.applyMatrix4(this.matrix.clone().multiply(trs(p, r, s)));
    (this.buckets[bucket] = this.buckets[bucket] || []).push(g);
    return this;
  }
  /* 두께 있는 종이 한 장. p는 도형 원점, 두께는 앞뒤로 반씩 */
  sheet(pts, color, { t = .12, p, r, s, bucket = 'paper', edge = '#FFFFFF', wobble = .015 } = {}) {
    const geo = new THREE.ExtrudeGeometry(toShape(wobble ? wob(pts, wobble) : pts), { depth: t, bevelEnabled: false, UVGenerator: uvGenerator(t) });
    geo.translate(0, 0, -t / 2);
    const flat = geo.index ? geo.toNonIndexed() : geo;
    flat.groups.forEach(({ start, count, materialIndex }) => {
      const part = new THREE.BufferGeometry();
      ['position', 'normal', 'uv'].forEach((k) => { const a = flat.attributes[k]; part.setAttribute(k, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize)); });
      this.raw(materialIndex ? 'edge' : bucket, part, materialIndex ? edge : color, { p, r, s });
    });
    return this;
  }
  solid(geo, color, o = {}) { geo.deleteAttribute('uv'); return this.raw(o.bucket || 'paper', geo, color, o); }
  box(w, h, d, color, o) { return this.solid(new THREE.BoxGeometry(w, h, d), color, o); }
  cyl(rt, rb, h, color, o = {}) { return this.solid(new THREE.CylinderGeometry(rt, rb, h, o.n || 14, 1), color, o); }
  ball(r, color, o = {}) { return this.solid(new THREE.SphereGeometry(r, o.n || 12, o.m || 9), color, o); }
  ring(r, tube, color, o = {}) { return this.solid(new THREE.TorusGeometry(r, tube, 7, o.n || 18, o.arc || Math.PI * 2), color, o); }
  cone(r, h, color, o = {}) { return this.solid(pleatedCone(r, h, o.n, o.tooth, o.fold), color, o); }
  /* 두 점을 잇는 막대 */
  stick(a, b, r, color, o = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, o.n || 6, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate(...va.add(vb).multiplyScalar(.5).toArray());
    return this.solid(g, color, { bucket: o.bucket });
  }
  build({ cast = true, receive = true } = {}) {
    const group = new THREE.Group();
    Object.entries(this.buckets).forEach(([name, list]) => {
      const mesh = new THREE.Mesh(mergeGeometries(list), MAT[name]);
      mesh.castShadow = cast && name !== 'glow';
      mesh.receiveShadow = receive;
      mesh.frustumCulled = false;
      group.add(mesh);
    });
    return group;
  }
}

/* ---------- 글자가 적힌 종이 (글꼴을 다 불러온 뒤에 만들어요) ---------- */
/* outline: [[색, 두께], ...] 바깥 테두리부터 차례로 그려요 (종이 스티커처럼) */
export function textTexture(text, { w = 256, h = 96, font = '"Single Day"', size = 64, color = '#5B4636', bg = null, weight = 400, outline = null } = {}) {
  const t = new THREE.CanvasTexture(canvas(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.font = `${weight} ${size}px ${font}, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
    if (outline) { g.lineJoin = 'round'; outline.forEach(([c, lw]) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeText(text, w / 2, h / 2 + size * .04); }); }
    g.fillText(text, w / 2, h / 2 + size * .04);
  }));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function textPlane(text, width, opts = {}) {
  const map = textTexture(text, opts);
  const { w = 256, h = 96 } = opts;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * h / w), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}
export function glowTexture() {
  const t = new THREE.CanvasTexture(canvas(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,233,163,.95)'); r.addColorStop(.35, 'rgba(255,222,140,.38)'); r.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export { canvas };

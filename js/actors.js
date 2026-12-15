/* 종이 스티커 캐릭터와 색종이 효과 */
import * as THREE from 'three';
import { PAPER, CAST, VILLAGERS } from './config.js';
import { canvas, starPts, Kit } from './paper.js';
import { spriteMaterial } from './world.js';

const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`이미지를 못 불러왔어요: ${src}`)); i.src = src; });

export async function loadCast() {
  const art = {};
  await Promise.all(Object.entries(CAST).map(async ([id, c]) => {
    const img = await loadImage(c.src);
    const toTexture = (src) => { const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const back = canvas(img.width, img.height, (g, w, h) => { g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = PAPER.kraft; g.fillRect(0, 0, w, h); });
    art[id] = { front: toTexture(img), back: toTexture(back), ratio: img.width / img.height };
  }));
  return art;
}

/* 원본 그림을 그대로 쓰고, 움직임은 기울기·점프·돌기만 해요 */
export class Sticker {
  constructor(id, art, isPlayer = false) {
    this.id = id; this.info = CAST[id] || VILLAGERS[id];
    const h = this.info.height, w = h * art.ratio;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - h * .025, 0);
    const mat = (map, extra) => { const m = new THREE.MeshBasicMaterial({ map, alphaTest: .5, alphaToCoverage: true, ...extra }); m.defines = { NO_FADE: '' }; return m; };
    this.face = mat(art.front); this.kraft = mat(art.back, { side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(geo, i ? this.kraft : this.face);
      m.position.z = .05 - i * .024; m.castShadow = i === 1; m.renderOrder = 2;
      this.body.add(m);
    }
    if (isPlayer) {
      /* 건물 뒤에 있을 때 보이는 분홍 실루엣 */
      const ghost = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: art.back, color: '#FFD0DE', alphaTest: .5, transparent: true, opacity: .5, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false }));
      ghost.position.z = .08; ghost.renderOrder = 3; this.ghost = ghost; this.body.add(ghost);
    }
    this.body.traverse((o) => { o.frustumCulled = false; });
    this.phase = Math.random() * 6; this.yaw = 0; this.walk = 0; this.jump = 0; this.spin = 0; this.talking = 0; this.squash = 0;
  }
  hop(power = 1, spin = false) { if (this.jump > 0) return false; this.jump = .0001; this.power = power; this.spinning = spin; return true; }
  /* 걸음마다 true를 돌려줘요 (발소리용) */
  update(dt, speed, dirX, time) {
    let stepped = false;
    const targetYaw = speed > .3 ? Math.max(-1, Math.min(1, dirX)) * .62 : this.lookX || 0;
    this.yaw += (targetYaw - this.yaw) * Math.min(1, dt * 10);
    let y = 0, tilt = 0, sy = 1 + Math.sin(time * 2.2 + this.phase) * .013;
    if (speed > .3) {
      const before = Math.floor(this.walk / Math.PI);
      this.walk += dt * (5.2 + speed * 1.15);
      stepped = Math.floor(this.walk / Math.PI) !== before;
      y = Math.abs(Math.sin(this.walk)) * .24; tilt = Math.cos(this.walk) * .1;
      sy = 1 + (y - .12) * .22;
    } else this.walk = 0;
    if (this.talking > 0) { this.talking -= dt; sy += Math.sin(time * 24) * .025; tilt += Math.sin(time * 9) * .03; }
    let turn = 0;
    if (this.jump > 0) {
      this.jump += dt / .55;
      if (this.jump >= 1) { this.jump = 0; this.squash = 1; stepped = true; } else { y = Math.sin(this.jump * Math.PI) * 1.15 * this.power; if (this.spinning) turn = this.jump * Math.PI * 2; }
    }
    this.squash = Math.max(0, this.squash - dt * 5);
    sy *= 1 - Math.sin(this.squash * Math.PI) * .14;
    if (this.ghost) this.ghost.visible = !turn;
    this.body.position.y = y + .06;
    this.body.rotation.set(-.06, this.yaw + turn, tilt);
    this.body.scale.set(2 - sy, sy, 1);
    return stepped;
  }
}

/* ---------- 별 조각 ---------- */
export function makeStarPiece() {
  const g = new THREE.Group();
  const pts = starPts(.5, .52);
  const inner = new Kit().sheet(pts, PAPER.yellow, { t: .2, bucket: 'glow', edge: '#FFE9B0' }).build({ receive: false });
  const halo = new THREE.Sprite(spriteMaterial(.9)); halo.scale.setScalar(2.1);
  /* 멀리서도 보이도록 하늘로 올라가는 빛기둥 */
  const beamMap = new THREE.CanvasTexture(canvas(64, 128, (c) => {
    for (let x = 0; x < 64; x++) { const q = Math.pow(Math.sin((x + .5) / 64 * Math.PI), 2), l = c.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,226,140,0)'); l.addColorStop(1, `rgba(255,226,140,${.75 * q})`); c.fillStyle = l; c.fillRect(x, 0, 1, 128); }
  }));
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 7), new THREE.MeshBasicMaterial({ map: beamMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.material.defines = { NO_FADE: '' };
  beam.position.y = 3;
  g.add(inner, halo, beam);
  g.traverse((o) => { o.frustumCulled = false; });
  g.userData.inner = inner;
  return g;
}

/* ---------- 색종이 · 불꽃 · 눈가루 ---------- */
export class Bits {
  constructor(scene, max = 700) {
    this.max = max; this.next = 0; this.items = [];
    const make = (additive) => {
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: !additive }), max);
      m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      return m;
    };
    this.mesh = make(false);
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, this.zero); this.mesh.setColorAt(i, new THREE.Color('#fff')); this.items.push({ life: 0 }); }
    scene.add(this.mesh);
    this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  add(p, v, color, { life = 2, size = 1, gravity = 4, drag = .6 } = {}) {
    const i = this.next; this.next = (i + 1) % this.max;
    this.items[i] = { life, total: life, p, v, size, gravity, drag, spin: [Math.random() * 6, Math.random() * 6], rate: 3 + Math.random() * 6 };
    this.mesh.setColorAt(i, this.c.set(color)); this.mesh.instanceColor.needsUpdate = true;
  }
  burst([x, y, z], count, colors, { speed = 4, up = 3, ...o } = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), s = speed * (.55 + Math.random() * .45);
      this.add([x, y, z], [Math.cos(a) * Math.sin(b) * s, Math.cos(b) * s + up, Math.sin(a) * Math.sin(b) * s], colors[i % colors.length], { ...o, life: (o.life || 2) * (.7 + Math.random() * .5) });
    }
  }
  update(dt) {
    let any = false;
    this.items.forEach((b, i) => {
      if (b.life <= 0) return;
      any = true; b.life -= dt;
      if (b.life <= 0) { this.mesh.setMatrixAt(i, this.zero); return; }
      const keep = Math.exp(-b.drag * dt);
      b.v[0] *= keep; b.v[2] *= keep; b.v[1] = b.v[1] * keep - b.gravity * dt;
      for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * dt;
      if (b.p[1] < .06) { b.p[1] = .06; b.v[0] = b.v[2] = 0; b.v[1] = 0; b.rate = 0; }
      b.spin[0] += b.rate * dt; b.spin[1] += b.rate * .7 * dt;
      this.o.position.set(...b.p); this.o.rotation.set(b.spin[0], b.spin[1], 0);
      this.o.scale.setScalar(b.size * Math.min(1, b.life / b.total * 3));
      this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix);
    });
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- 불꽃놀이: 동그라미, 고리, 별, 하트, 글자 모양으로 터져요 ---------- */
function textShape(text) {
  const w = 220, h = 110, c = canvas(w, h, (g) => { g.font = '92px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(text, w / 2, h / 2 + 5); });
  const d = c.getContext('2d').getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) if (d[(y * w + x) * 4 + 3] > 120) pts.push([(x - w / 2) / 58, (h / 2 - y) / 58]);
  return pts;
}
export class Fireworks {
  constructor(scene, max = 2600) {
    this.max = max; this.next = 0; this.parts = new Array(max).fill(null); this.rockets = [];
    this.pos = new Float32Array(max * 3).fill(-999); this.col = new Float32Array(max * 3);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    /* 종이 별가루처럼 보이는 불꽃 하나 */
    const map = new THREE.CanvasTexture(canvas(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.3, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.beginPath(); starPts(17, .45).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](32 + x, 32 - y)); g.fill();
    }));
    const mat = new THREE.PointsMaterial({ map, size: 2.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    mat.defines = { NO_BEND: '' };
    this.mesh = new THREE.Points(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
    scene.add(this.mesh);
    this.c = new THREE.Color(); this.flash = 0; this.scale = 1;
    this.shapes = { name: textShape('설아'), n31: textShape('31'),
      heart: Array.from({ length: 70 }, (_, i) => { const a = i / 70 * 6.283; return [Math.pow(Math.sin(a), 3) * 1.05, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15]; }),
      star: Array.from({ length: 80 }, (_, i) => { const p = starPts(1.15, .46), q = i / 8, a = p[Math.floor(q) % 10], b = p[(Math.floor(q) + 1) % 10], t = q % 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }) };
  }
  spark(p, v, color, life, drag, gravity) {
    const i = this.next; this.next = (i + 1) % this.max;
    const c = this.c.set(color);
    this.parts[i] = { p, v, r: c.r, g: c.g, b: c.b, life, total: life, drag, gravity, tw: Math.random() * 6 };
  }
  launch(x, y, z, colors, shape) { this.rockets.push({ x0: x * .75, x, y0: -3, y, z, t: 0, dur: .75 + y * .022, colors, shape }); }
  burst(x, y, z, colors, shape) {
    this.flash = 1; this.mesh.material.size = 1.1 + 1.4 * this.scale;
    const pts = this.shapes[shape];
    if (pts) { const s = (shape === 'name' || shape === 'n31' ? 10 : 9.4) * this.scale; pts.forEach(([a, b], i) => this.spark([x, y, z], [a * s, b * s, 0], colors[shape === 'name' || shape === 'n31' || i % 5 ? 0 : 1], 2.9 + Math.random() * .3, 1.15, .35)); return; }
    const ring = shape === 'ring', n = ring ? 70 : 150, power = (12 + Math.random() * 5) * this.scale;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, u = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - u * u), q = i / n * 6.283;
      const d = ring ? [Math.cos(q), Math.sin(q) * .45, Math.sin(q) * .8] : [Math.cos(a) * r, u, Math.sin(a) * r], s = power * (ring ? 1.1 : i % 3 ? 1 : .55);
      this.spark([x, y, z], [d[0] * s, d[1] * s, d[2] * s], colors[i % 4 ? 0 : 1], 2.2 + Math.random() * 1, 1.3, 1.5);
    }
  }
  update(dt, onBurst) {
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.rockets = this.rockets.filter((r) => {
      r.t = Math.min(1, r.t + dt / r.dur);
      const q = 1 - (1 - r.t) * (1 - r.t), x = r.x0 + (r.x - r.x0) * q + Math.sin(r.t * 14) * .12, y = r.y0 + (r.y - r.y0) * q;
      this.spark([x, y, r.z], [(Math.random() - .5) * .6, -1, 0], '#FFDFA0', .5, 1, 1);
      if (r.t < 1) return true;
      this.burst(r.x, r.y, r.z, r.colors, r.shape); onBurst(); return false;
    });
    this.parts.forEach((b, i) => {
      if (!b) return;
      b.life -= dt;
      if (b.life <= 0) { this.parts[i] = null; this.pos[i * 3 + 1] = -999; this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0; return; }
      const keep = Math.exp(-b.drag * dt), q = b.life / b.total, f = Math.min(1, q * 1.8) * (q < .45 ? .55 + .45 * Math.sin(b.life * 26 + b.tw) : 1);
      for (let k = 0; k < 3; k++) { b.v[k] *= keep; b.p[k] += b.v[k] * dt; this.pos[i * 3 + k] = b.p[k]; }
      b.v[1] -= b.gravity * dt;
      this.col[i * 3] = b.r * f; this.col[i * 3 + 1] = b.g * f; this.col[i * 3 + 2] = b.b * f;
    });
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
}

/* ---------- 내리는 눈 ---------- */
export class Snowfall {
  constructor(scene, count) {
    this.box = [34, 16, 30];
    const pos = new Float32Array(count * 3);
    this.seed = Array.from({ length: count }, () => [Math.random() * 6, .7 + Math.random() * .8]);
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.random() * this.box[k];
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = new THREE.CanvasTexture(canvas(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); }));
    this.mesh = new THREE.Points(this.geo, new THREE.PointsMaterial({ map: dot, size: .13, transparent: true, opacity: .9, depthWrite: false, fog: false }));
    this.mesh.material.defines = { NO_BEND: '' };
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  update(dt, time, focus) {
    const a = this.geo.attributes.position, [bx, by, bz] = this.box;
    for (let i = 0; i < a.count; i++) {
      const [ph, sp] = this.seed[i];
      let x = a.getX(i) + Math.sin(time * .9 + ph) * dt * .5, y = a.getY(i) - sp * dt * 1.5, z = a.getZ(i);
      const dx = x - focus.x, dz = z - focus.z;
      if (y < 0) y += by;
      if (dx > bx / 2) x -= bx; else if (dx < -bx / 2) x += bx;
      if (dz > bz / 2) z -= bz; else if (dz < -bz / 2) z += bz;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
  }
}

/* ---------- 눈 위 발자국 ---------- */
export class Footprints {
  constructor(scene, max = 70) {
    this.max = max; this.i = 0; this.items = [];
    const geo = new THREE.CircleGeometry(.12, 10); geo.rotateX(-Math.PI / 2); geo.scale(.8, 1, 1.2);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#8E9CCB', transparent: true, opacity: .42, depthWrite: false }), max);
    this.mesh.frustumCulled = false; this.o = new THREE.Object3D();
    for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.items.push(null); }
    scene.add(this.mesh);
  }
  add(x, z, dx, dz) {
    const side = this.i % 2 ? .17 : -.17, l = Math.hypot(dx, dz) || 1;
    this.items[this.i % this.max] = { x: x - dz / l * side, z: z + dx / l * side, a: Math.atan2(dx, dz), t: 9 };
    this.i++;
  }
  update(dt) {
    this.items.forEach((f, i) => {
      if (!f) return;
      f.t -= dt;
      this.o.position.set(f.x, .075, f.z); this.o.rotation.y = f.a; this.o.scale.setScalar(Math.max(0, Math.min(1, f.t / 3)));
      this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix);
      if (f.t <= 0) this.items[i] = null;
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

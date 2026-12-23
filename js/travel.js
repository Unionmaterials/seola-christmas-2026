/* 섬과 섬 사이 비행기 여행: 종이 막, 이륙, 착륙. 생일 마을과 종이섬이 함께 써요 */
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (t) => { const q = clamp(t, 0, 1); return q * q * (3 - 2 * q); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const WATER = -1.3;

/* ---------- 양쪽에서 닫히고 열리는 종이 막 ---------- */
function makeCurtain(text) {
  const box = document.createElement('div');
  box.className = 'curtain'; box.setAttribute('role', 'status');
  const l = document.createElement('i'), r = document.createElement('i'), b = document.createElement('b');
  b.textContent = text; box.append(l, r, b);
  document.body.append(box);
  return box;
}
export async function closeCurtain(text) {
  const box = makeCurtain(text);
  void box.offsetWidth; box.classList.add('shut');
  await new Promise((r) => setTimeout(r, still ? 150 : 850));
}
/* 새 화면은 막이 닫힌 채로 시작해서 열려요 */
export function openCurtain(text) {
  const box = makeCurtain(text);
  box.classList.add('shut', 'now');
  return () => {
    box.classList.remove('now'); void box.offsetWidth; box.classList.remove('shut');
    setTimeout(() => box.remove(), 1000);
  };
}

/* ---------- 비행기 길 ---------- */
/* dock: 비행기가 묶여 있는 자리 [x, y, z] */
export const takeOffRoute = ([x, y, z]) => new THREE.CatmullRomCurve3([[x, y, z], [x + 2.6, y, z + 2.2], [x + 8, y, z + 2.8], [x + 15, y + .2, z + .6], [x + 21, y + 4, z - 5], [x + 25, y + 11, z - 15], [x + 26, y + 20, z - 30]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
export const landingRoute = ([x, y, z]) => new THREE.CatmullRomCurve3([[x - 34, 17, z - 24], [x - 14, 13.5, z - 10], [x + 8, 9.5, z - 4], [x + 17, 5, z + 3], [x + 16.5, 1.4, z + 9], [x + 9.5, y, z + 10.4], [x + 2.6, y, z + 8], [x, y, z]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');

/* 길을 따라 비행기를 옮기고 기울여요. state = { yaw, roll } */
export function flyAlong(plane, route, u, dt, state) {
  const p = plane.root.position, t = route.getTangentAt(clamp(u, 0, 1));
  route.getPointAt(clamp(u, 0, 1), p);
  if (p.y < WATER) p.y = WATER;
  const wet = p.y < WATER + .25, want = Math.atan2(t.x, t.z), turn = Math.atan2(Math.sin(want - state.yaw), Math.cos(want - state.yaw));
  const step = turn * Math.min(1, dt * 5);
  state.yaw += step;
  state.roll += (clamp(-step / Math.max(dt, .001) * (wet ? .1 : .7), -.55, .55) - state.roll) * Math.min(1, dt * 4);
  plane.root.rotation.set(-Math.asin(clamp(t.y, -1, 1)) * .6, state.yaw, state.roll);
  return wet;
}
export function spray(bits, plane, yaw, dt, power = 1) {
  const p = plane.root.position;
  if (Math.random() < dt * 60) [-1.4, 1.4].forEach((q) => bits.add([p.x + Math.cos(yaw) * q - Math.sin(yaw) * 1.8, WATER + .5, p.z - Math.sin(yaw) * q - Math.cos(yaw) * 1.8], [(Math.random() - .5) * 3 - Math.sin(yaw), 2 + Math.random() * 2.5 * power, (Math.random() - .5) * 3 - Math.cos(yaw)], ['#FFFFFF', '#DCEBFF', '#B2D0F7'][Math.floor(Math.random() * 3)], { life: .9, size: 1.2, gravity: 7 }));
}

/* 캐릭터가 비행기에 올라타서 날아가고, 종이 막이 닫힌 뒤 다음 섬으로 가요 */
export async function takeOff({ plane, player, tween, audio, bits, text, url }) {
  const seat = () => { plane.root.updateMatrixWorld(); return new THREE.Vector3().copy(plane.seat).applyMatrix4(plane.root.matrixWorld); };
  if (!still) {
    const from = player.root.position.clone(), to = seat();
    audio.pop();
    await tween(.7, (t) => { const q = smooth(t); player.root.position.lerpVectors(from, to, q); player.root.position.y += Math.sin(t * Math.PI) * 1.9; player.body.rotation.set(-.06, t * Math.PI * 2, 0); });
    if (player.ghost) player.ghost.visible = false;
    const SEC = 4.6, d = plane.root.position, route = takeOffRoute([d.x, WATER, d.z]), state = { yaw: Math.PI, roll: 0 };
    let last = 0;
    audio.plane(SEC);
    setTimeout(() => audio.splash(), 700);
    const flight = tween(SEC, (t) => {
      const dt = (t - last) * SEC; last = t;
      const wet = flyAlong(plane, route, Math.pow(t, 1.9), dt, state);
      plane.prop.rotation.z += dt * (10 + 30 * Math.min(1, t * 3));
      if (wet && t > .12) spray(bits, plane, state.yaw, dt, 1 + t * 3);
      player.root.position.copy(seat()); player.body.rotation.set(-.06, 0, state.roll * .5);
    });
    await new Promise((r) => setTimeout(r, SEC * 1000 - 1100));
    await Promise.all([closeCurtain(text), flight]);
  } else await closeCurtain(text);
  location.href = url;
}
/* 떠나는 비행기를 카메라가 고개 들어 따라가요 (focusOn에 넣어 써요) */
export const followPlane = (plane, z) => { const p = plane.root.position, x0 = p.x; return { far: true, z, get x() { return 2 + (p.x - x0) * .75; }, get up() { return Math.max(0, p.y - WATER) * .55; } }; };
/* 뒤로 가기로 떠나던 화면이 그대로 되살아나면(사파리) 막이 닫힌 채라, 새로 열어요 */
addEventListener('pageshow', (e) => { if (e.persisted && document.querySelector('.curtain')) location.reload(); });

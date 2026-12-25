/* 문명: 2076 광장 – 찜질방 방 지도. 벽, 부딪힘, 카메라, 지금 보이는 방, 방 이름이 모두 이 표에서 나온다(같은 숫자를 여러 곳에 적지 않는다).
   좌표는 찜질방 기준이고 광장으로 나가는 문 쪽이 +z, 단위는 m. z가 -8.4보다 작으면 광장 가운데에서 36m 밖이라 광장에 있는 사람과 자리가 겹치지 않는다.
   둔덕 안은 로비이고, 나머지 방은 그 뒤쪽 땅속으로 뻗어 있다. 서버 plaza/src/play.js 의 BATH 네모가 이 방들을 모두 감싸야 하고, 놀이방 네모는 PLAY 와 같아야 한다 */
export const AT = [-16.2, 22.3], RY = 2.513;
const C = Math.cos(RY), S = Math.sin(RY);
export const toW = (x, z) => [AT[0] + x * C + z * S, AT[1] - x * S + z * C];
export const toL = (x, z) => { const a = x - AT[0], b = z - AT[1]; return [a * C - b * S, a * S + b * C]; };

/* 둔덕 안(로비)의 둥근 돌 천장 */
export const HX = 4.7, Z0 = -6.6, Z1 = 6.2, vault = x => 2.5 + 1.9 * Math.sqrt(Math.max(0, 1 - (x / HX) ** 2));
/* 불가마: 가운데, 바깥 반지름, 안쪽 반지름. 문은 +z 쪽 */
export const KC = [12.9, -26.4], KR = 3.1, KI = 2.65;
export const domeY = d => 1.1 + 2.2 * Math.sqrt(Math.max(0, 1 - (d / KR) ** 2)), domeIn = d => (1.1 + 2.2 * Math.sqrt(Math.max(0, 1 - (d / KI) ** 2))) * .9;

/* 방: r 네모 [x0, x1, z0, z1], h 천장 높이, n 사람 목록에 보이는 이름, low 낮은 방(낮게 뛴다) */
export const ROOM = {
  lobby: { r: [-HX, HX, Z0, Z1], h: 4.4, top: vault, n: '찜질방 입구' },
  pass: { r: [-1.5, 1.5, -9.4, Z0], h: 2.7, n: '찜질방 입구' },
  hall: { r: [-8, 8, -25, -9.4], h: 4, n: '찜질방' },
  dine: { r: [-16.4, -8.4, -18.4, -9.4], h: 3.2, n: '찜질방 매점' },
  foot: { r: [-16.4, -8.4, -25, -18.8], h: 3, n: '찜질방 족욕탕' },
  yard: { r: [8.4, 17.4, -26, -14], h: 4.2, n: '찜질 마당' },
  salt: { r: [8.4, 12.7, -13.6, -9.4], h: 2.6, n: '찜질방 소금방', low: 1 },
  clay: { r: [13.1, 17.4, -13.6, -9.4], h: 2.6, n: '찜질방 황토방', low: 1 },
  coal: { r: [17.8, 22.2, -18.2, -14], h: 2.6, n: '찜질방 숯방', low: 1 },
  ice: { r: [17.8, 22.2, -22.6, -18.6], h: 2.6, n: '찜질방 얼음방', low: 1 },
  kiln: { r: [KC[0] - KI, KC[0] + KI, KC[1] - KI, KC[1] + KI], c: [...KC, KI], h: 3, top: (x, z) => domeIn(Math.hypot(x - KC[0], z - KC[1])), n: '찜질방 불가마', low: 1 },
  sleep: { r: [-16.4, -4.6, -36.6, -25.4], h: 3.4, n: '찜질방 수면방' },
  play: { r: [-4.2, 7.6, -32, -25.4], h: 3.2, n: '찜질방 놀이방' },
  song: { r: [2.6, 7.6, -36.6, -32.4], h: 2.8, n: '찜질방 노래방' },
  rest: { r: [-4.2, 2.2, -36.6, -32.4], h: 2.8, n: '찜질방 안마방' },
};
/* 문: a와 b를 잇는다. ax는 벽이 놓인 축('x'면 벽이 x=at), d는 벽 두께의 절반, p는 문 폭 [시작, 끝], h는 문 높이. gate가 있으면 저절로 열리는 미닫이다. b가 빈 글이면 광장 */
export const DOOR = [
  { a: 'lobby', b: '', ax: 'z', at: 6.65, d: .45, p: [-1.05, 1.05], h: 2.4 },
  { a: 'lobby', b: 'pass', ax: 'z', at: Z0, d: 0, p: [-1.5, 1.5], h: 2.7 },
  { a: 'pass', b: 'hall', ax: 'z', at: -9.4, d: 0, p: [-1.5, 1.5], h: 2.7 },
  { a: 'hall', b: 'dine', ax: 'x', at: -8.2, d: .2, p: [-16.6, -11.2], h: 2.8 },
  { a: 'hall', b: 'foot', ax: 'x', at: -8.2, d: .2, p: [-22.8, -21], h: 2.2 },
  { a: 'hall', b: 'yard', ax: 'x', at: 8.2, d: .2, p: [-19, -15.4], h: 2.8 },
  { a: 'yard', b: 'salt', ax: 'z', at: -13.8, d: .2, p: [9.95, 11.15], h: 1.95, gate: 1 },
  { a: 'yard', b: 'clay', ax: 'z', at: -13.8, d: .2, p: [14.65, 15.85], h: 1.95, gate: 1 },
  { a: 'yard', b: 'coal', ax: 'x', at: 17.6, d: .2, p: [-16.7, -15.5], h: 1.95, gate: 1 },
  { a: 'yard', b: 'ice', ax: 'x', at: 17.6, d: .2, p: [-21.2, -20], h: 1.95, gate: 1 },
  { a: 'yard', b: 'kiln', ax: 'z', at: KC[1] + (KR + KI) / 2, d: (KR - KI) / 2 + .08, p: [KC[0] - .6, KC[0] + .6], h: 1.95, gate: 1 },
  { a: 'hall', b: 'sleep', ax: 'z', at: -25.2, d: .2, p: [-7.3, -5.9], h: 2.1, gate: 1 },
  { a: 'hall', b: 'play', ax: 'z', at: -25.2, d: .2, p: [5.3, 7.1], h: 2.2 },
  { a: 'play', b: 'song', ax: 'z', at: -32.2, d: .2, p: [4.5, 5.7], h: 2.05, gate: 1 },
  { a: 'play', b: 'rest', ax: 'z', at: -32.2, d: .2, p: [-1.8, .2], h: 2.2 },
];
/* 바닥보다 조금 높은 곳(노래방 무대, 매점 마루): 방마다 [x0, x1, z0, z1, 높이]. plaza-spa-play.js 의 무대, plaza-spa-food.js 의 마루와 같아야 한다 */
export const STEP = { song: [4, 6.2, -36.6, -33.98, .08], dine: [-16.4, -8.4, -18.4, -16.78, .1] }, floorAt = (n, x, z) => { const s = STEP[n]; if (!s) return 0; const [a, b] = toL(x, z); return a > s[0] && a < s[1] && b > s[2] && b < s[3] ? s[4] : 0; };
/* 큰 티비 화면(놓이는 벽은 +z를 본다)과 매점 계산대 앞 */
export const TV = { x: -.3, y: 2.3, z: -24.9, w: 4.2 }, MARTL = [-12.7, -13.9];
/* 방마다 티비 소리가 들리는 크기. 멀고 조용해야 하는 방일수록 작다 */
export const HEAR = { lobby: .4, pass: .6, hall: 1, dine: .5, foot: .4, yard: .4, salt: .14, clay: .14, coal: .08, ice: .14, kiln: .14, sleep: .05, play: .32, song: .03, rest: .22 };
/* 방마다 사람을 비추는 불빛: [자리 x, 높이, z, 색, 거리, 세기, 위쪽 빛, 아래쪽 빛, 세기, 달빛] */
export const LIGHT = {
  lobby: [0, 3.3, -.3, 0xffdcae, 14, 30, 0xfff0d8, 0xb08a64, 1.7, .15], pass: [0, 2.4, -8, 0xffd2a0, 12, 16, 0xffecd0, 0xb08a64, 1.6, .1], hall: [0, 3.4, -17, 0xffdcae, 20, 46, 0xfff0d8, 0xb08a64, 1.75, .12],
  dine: [-12.2, 2.8, -13.9, 0xfff0d2, 14, 26, 0xfff4e2, 0xc8a87e, 1.9, .1], foot: [-12.4, 2.7, -21.9, 0xffe6c4, 12, 18, 0xfaf4e6, 0xc6c4b2, 1.9, .1], yard: [12.9, 3.4, -18.6, 0xffc48a, 16, 32, 0xffe6c8, 0xa87850, 1.6, .1],
  salt: [10.55, 2, -11.5, 0xffb08a, 8, 12, 0xffdccb, 0xffb59a, 1.8, .05], clay: [15.25, 2, -11.5, 0xffb468, 8, 12, 0xffd8ac, 0xc88a54, 1.6, .05], coal: [20, 2, -16.1, 0xa8c0d8, 8, 8, 0xb4c4d6, 0x54504c, 1.35, .05], ice: [20, 2, -20.6, 0xc8ecff, 8, 10, 0xd8f0ff, 0xa8cce0, 1.9, .05],
  kiln: [KC[0], 1.2, KC[1] - .6, 0xff7a2a, 7, 16, 0xffc08a, 0xff8a4a, 1.3, .05], sleep: [-10.5, 2.6, -31, 0xffc98a, 14, 13, 0xb8b4c8, 0x7a6a60, 1.05, .05], play: [1.7, 2.7, -28.7, 0xffe8c8, 14, 24, 0xfff2e0, 0xb89a78, 1.85, .1], song: [5.1, 2.2, -34.5, 0xffd0b0, 9, 12, 0xe8d0dc, 0x8a6a74, 1.5, .05], rest: [-1, 2.3, -34.5, 0xffdcae, 10, 14, 0xffecd4, 0xb08a64, 1.6, .1],
};
const KEYS = Object.keys(ROOM), OF = Object.fromEntries(KEYS.map(k => [k, DOOR.map((d, i) => d.a === k || d.b === k ? i : -1).filter(i => i >= 0)]));
export const doorsOf = k => OF[k];
/* 문이 뚫린 자리의 네모. e만큼 앞뒤로 늘리고 m만큼 폭을 줄인다 */
const hole = (d, e = 0, m = 0) => d.ax === 'x' ? [d.at - d.d - e, d.at + d.d + e, d.p[0] + m, d.p[1] - m] : [d.p[0] + m, d.p[1] - m, d.at - d.d - e, d.at + d.d + e];
const within = (r, x, z, m = 0) => x >= r[0] + m && x <= r[1] - m && z >= r[2] + m && z <= r[3] - m;
const inRoom = (R, x, z, m = 0) => R.c ? Math.hypot(x - R.c[0], z - R.c[1]) <= R.c[2] - m : within(R.r, x, z, m);

/* 불가마는 마당 안으로 튀어나와 있다. 마당에서는 그 바깥벽이 기둥처럼 막는다 */
const domed = (k, x, z, q) => k === 'yard' && Math.hypot(x - KC[0], z - KC[1]) < KR + q;

/* 어느 방인지(찜질방 좌표). 문 안에 서 있으면 가까운 쪽 방. 밖이면 빈 글 */
let lastK = 'lobby';
/* k0: 지난번에 있던 방(먼저 본다) */
export function roomL(x, z, k0 = lastK) {
  if (z > Z1 + .25 || z < -40 || x < -20 || x > 26) return '';
  if (ROOM[k0] && inRoom(ROOM[k0], x, z) && !domed(k0, x, z, 0)) return lastK = k0;
  for (const k of KEYS) if (inRoom(ROOM[k], x, z) && !domed(k, x, z, 0)) return lastK = k;
  for (const d of DOOR) if (within(hole(d), x, z)) { const v = (d.ax === 'x' ? x : z) - d.at, A = ROOM[d.a], c = d.ax === 'x' ? (A.r[0] + A.r[1]) / 2 : (A.r[2] + A.r[3]) / 2; return d.b === '' ? (v < 0 ? d.a : '') : (v < 0) === (c < d.at) ? d.a : d.b; }
  return '';
}

/* 안에 있는 사람을 방과 문 안에 붙잡아 둔다: 갈 수 있는 자리 가운데 가장 가까운 점을 준다(벽을 따라 미끄러진다) */
export function hold(x, z, m = .2) {
  let bx = x, bz = z, bd = 1e9; const put = (a, b) => { const d = (a - x) ** 2 + (b - z) ** 2; if (d < bd) { bd = d; bx = a; bz = b; } }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  for (const d of DOOR) { const r = hole(d, m + .15, m); if (d.b === '') r[3] += 1.6; put(clamp(x, r[0], r[1]), clamp(z, r[2], r[3])); if (!bd) return [x, z]; }
  for (const k of KEYS) { const R = ROOM[k]; if (R.c) { const u = x - R.c[0], w = z - R.c[1], l = Math.hypot(u, w), q = R.c[2] - m; l <= q ? put(x, z) : put(R.c[0] + u / l * q, R.c[1] + w / l * q); continue; }
    let a = clamp(x, R.r[0] + m, R.r[1] - m), b = clamp(z, R.r[2] + m, R.r[3] - m); if (domed(k, a, b, m)) { const u = a - KC[0], w = b - KC[1], l = Math.hypot(u, w) || 1; a = KC[0] + u / l * (KR + m); b = KC[1] + w / l * (KR + m); if (b < R.r[2] + m) { b = R.r[2] + m; a = KC[0] + Math.sign(u || 1) * Math.sqrt(Math.max(0, (KR + m) ** 2 - (b - KC[1]) ** 2)); } } put(a, b); }
  return [bx, bz];
}

/* 카메라를 가리는 큰 물건: 방 이름 → [x, z, 너비 절반, 깊이 절반, 높이, 기울기]. 안쪽을 만드는 쪽에서 넣는다 */
const TALL = {}; let lastF = 'lobby';
const camIn = (k, x, h, z) => { const R = ROOM[k]; if (!inRoom(R, x, z, .24)) return 0; if (h > (R.top ? R.top(x, z) : R.h) - .22) return -1; return domed(k, x, z, .22) && h < domeY(Math.max(0, Math.hypot(x - KC[0], z - KC[1]) - .2)) + .12 ? 0 : 1; };
/* 카메라가 있어도 되는 자리인가. open(i)는 i번 문이 열려 있는지 */
export function freeL(x, h, z, open) {
  if (h < .3) return false; let q = camIn(lastF, x, h, z), k = q ? lastF : '';
  if (!q) for (const n of KEYS) if (n !== lastF && (q = camIn(n, x, h, z))) { k = n; break; }
  if (q < 0) return false; if (k) lastF = k;
  else { let ok = false; for (let i = 0; i < DOOR.length; i++) { const d = DOOR[i], X = d.ax === 'x', u = X ? x : z, v = X ? z : x; if (v > d.p[0] + .14 && v < d.p[1] - .14 && u > d.at - d.d - .26 && u < (d.b ? d.at + d.d + .26 : 8.8) && h < d.h - .14 && (!d.gate || open(i))) { ok = true; break; } } return ok; }
  const L = TALL[k]; if (L) for (const [a, b, w, d, t, c, s] of L) { if (h > t) continue; const u = x - a, v = z - b; if (Math.abs(u) > w + d || Math.abs(v) > w + d) continue; if (Math.abs(u * c - v * s) < w && Math.abs(u * s + v * c) < d) return false; }
  return true;
}
export const tall = (x, z, hw, hd, h, ry = 0, k = roomL(x, z)) => { (TALL[k] ||= []).push([x, z, hw + .14, hd + .14, h + .12, Math.cos(ry), Math.sin(ry)]); };

/* 길 찾기: from 방에서 to 방으로 갈 때 처음 지나는 문 번호(없으면 -1). 빈 글은 광장 */
export function route(from, to) { if (from === to) return -1; const F = new Map([[to, -1]]), Q = [to]; for (const k of Q) for (let i = 0; i < DOOR.length; i++) { const d = DOOR[i], n = d.a === k ? d.b : d.b === k ? d.a : null; if (n === null || F.has(n)) continue; if (n === from) return i; F.set(n, i); Q.push(n); } return -1; }
/* 문 가운데 자리(찜질방 좌표) */
export const midOf = i => { const d = DOOR[i], c = (d.p[0] + d.p[1]) / 2; return d.ax === 'x' ? [d.at, c] : [c, d.at]; };

/* ---- 지금 보이는 방: 카메라가 있는 방에서 시작해, 열린 문이 화면에 비치는 네모를 좁혀 가며 옆방으로 넘어간다 ---- */
const PT = DOOR.map(d => { const L = d.ax === 'x' ? [[d.at, d.p[0]], [d.at, d.p[1]]] : [[d.p[0], d.at], [d.p[1], d.at]]; const [[a, b], [e, f]] = L.map(p => toW(...p)); return [[a, 0, b], [a, d.h, b], [e, d.h, f], [e, 0, f]]; });
/* 문이 화면에서 차지하는 네모(-1~1). 카메라 뒤로 넘어간 부분은 잘라 낸다. 모두 뒤에 있으면 null */
const NEAR = .005; /* 크게 하면 카메라가 문 바로 앞에 멈췄을 때 옆방이 빈다 */
function rectOf(M, i) {
  const Q = PT[i].map(([x, y, z]) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[3] * x + M[7] * y + M[11] * z + M[15]]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (u, v, w) => { x0 = Math.min(x0, u / w); x1 = Math.max(x1, u / w); y0 = Math.min(y0, v / w); y1 = Math.max(y1, v / w); };
  for (let n = 0; n < 4; n++) { const a = Q[n], b = Q[(n + 1) % 4]; if (a[2] >= NEAR) add(...a); if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { const t = (NEAR - a[2]) / (b[2] - a[2]); add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR); } }
  return x1 < x0 ? null : [x0, y0, x1, y1];
}
/* M: 투영×보기 행렬(three의 elements). from이 빈 글이면 광장에서 바깥문 너머를 본다. 돌려주는 표: 방 이름 → 화면에서 보이는 네모. 빈 이름은 광장 */
export function look(M, from, open, out = new Map()) {
  out.clear();
  const go = (k, x0, y0, x1, y1, via, n) => { const o = out.get(k); if (o) { if (x0 >= o[0] && y0 >= o[1] && x1 <= o[2] && y1 <= o[3]) return; o[0] = Math.min(o[0], x0); o[1] = Math.min(o[1], y0); o[2] = Math.max(o[2], x1); o[3] = Math.max(o[3], y1); } else out.set(k, [x0, y0, x1, y1]); if (!k || n > 5) return;
    for (const i of OF[k]) { if (i === via || !open(i)) continue; const q = rectOf(M, i); if (!q) continue; const a = Math.max(x0, q[0]), b = Math.max(y0, q[1]), c = Math.min(x1, q[2]), d = Math.min(y1, q[3]); if (a < c && b < d) go(DOOR[i].a === k ? DOOR[i].b : DOOR[i].a, a, b, c, d, i, n + 1); } };
  if (from) go(from, -1, -1, 1, 1, -1, 0); else if (open(0)) { const q = rectOf(M, 0); if (q) { const a = Math.max(-1, q[0]), b = Math.max(-1, q[1]), c = Math.min(1, q[2]), d = Math.min(1, q[3]); if (a < c && b < d) go('lobby', a, b, c, d, 0, 1); } } return out;
}

/* 벽 조각: 방 k의 네 벽을 문 자리를 비우고 나눈 것. [벽 축, 자리, 시작, 끝, 아래, 방 안을 보는 쪽]. 문 위쪽 벽도 들어 있다 */
export function wallsOf(k) {
  const [x0, x1, z0, z1] = ROOM[k].r, out = [];
  for (const [ax, at, a, b, dir] of [['x', x0, z0, z1, 1], ['x', x1, z0, z1, -1], ['z', z0, x0, x1, 1], ['z', z1, x0, x1, -1]]) { let s = a; const D = OF[k].map(i => DOOR[i]).filter(d => d.ax === ax && Math.abs(Math.abs(d.at - at) - d.d) < .02 && d.p[1] > a && d.p[0] < b).sort((p, q) => p.p[0] - q.p[0]); for (const d of D) { if (d.p[0] > s + .01) out.push([ax, at, s, d.p[0], 0, dir]); out.push([ax, at, Math.max(a, d.p[0]), Math.min(b, d.p[1]), d.h, dir]); s = d.p[1]; } if (s < b - .01) out.push([ax, at, s, b, 0, dir]); }
  return out;
}

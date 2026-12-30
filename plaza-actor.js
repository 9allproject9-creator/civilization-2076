/* 문명: 2076 광장 – 문명네컷 배우: 문명님 캐릭터(뼈대), 흰 기둥(고무 팔), 손 모양, 포즈 */
import * as THREE from 'three';
import { V, clamp, lerp, ease, pgeo, sgeo, COL } from 'pz/kit';

/* ================= 문명님 캐릭터: 게임의 주인공 모델을 그대로 쓴다 ================= */
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 3, 9, 10, 1, 12, 13, 1, 15, 16]; let heroP = null;
export function loadHero(base = 'model/') {
  return heroP ||= (async () => { const j = async (n, k) => { for (let i = 0; ; i++) try { const r = await fetch(base + n, { cache: i ? 'reload' : 'default' }); if (!r.ok) throw new Error(n + ' ' + r.status); return await r[k](); } catch (e) { if (i > 3) throw e; await new Promise(q => setTimeout(q, 900 * (i + 1))); } }, L = new THREE.TextureLoader();
    const [m, b, map, nm] = await Promise.all([j('hero.json', 'json'), j('hero.bin', 'arrayBuffer'), L.loadAsync(base + 'hero_color.jpg'), L.loadAsync(base + 'hero_normal.jpg')]); map.flipY = nm.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const { nv, ni, off: o, rest } = m, P = new Uint16Array(b, o[0], nv * 3), N = new Int8Array(b, o[1], nv * 4), U = new Uint16Array(b, o[2], nv * 2), J = new Uint8Array(b, o[3], nv * 4).slice(), W = new Uint8Array(b, o[4], nv * 4), I = new Uint32Array(b, o[5], ni), p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), w = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = m.min[k] + P[i * 3 + k] / 65535 * m.size[k]; n[i * 3 + k] = N[i * 4 + k] / 127; } u[i * 2] = U[i * 2] / 65535; u[i * 2 + 1] = U[i * 2 + 1] / 65535; for (let k = 0; k < 4; k++) w[i * 4 + k] = W[i * 4 + k] / 255; }
    /* 가방(몸은 검고 가방은 밝다)은 팔을 따라가지 않고 가슴에 붙어 있게 한다: 팔을 들 때 끈이 딸려 올라가지 않는다 */
    const cw = 512, cv = document.createElement('canvas'); cv.width = cv.height = cw; const cg = cv.getContext('2d', { willReadFrequently: true }); cg.drawImage(map.image, 0, 0, cw, cw); const px = cg.getImageData(0, 0, cw, cw).data;
    for (let i = 0; i < nv; i++) { const x = Math.min(cw - 1, u[i * 2] * cw | 0), y = Math.min(cw - 1, u[i * 2 + 1] * cw | 0), q = (y * cw + x) * 4; if (px[q] < 62) continue; for (let k = 0; k < 4; k++) if (J[i * 4 + k] > 5 && J[i * 4 + k] < 12) J[i * 4 + k] = 3; }
    const g = new THREE.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); A('position', p, 3); A('normal', n, 3); A('uv', u, 2); A('skinIndex', Uint16Array.from(J), 4); A('skinWeight', w, 4); g.setIndex(new THREE.BufferAttribute(I, 1)); const mat = new THREE.MeshStandardMaterial({ map, normalMap: nm, roughness: .92 }); mat.normalScale.set(.8, -.8); return { g, mat, rest }; })().catch(e => { heroP = null; throw e; }); }

/* ================= 손: 손목이 원점, +y가 손가락 쪽, +z가 손바닥, +x가 엄지(안쪽) ================= */
const cap = (r, a, b, n = 7) => { const A = V(...a), B = V(...b), L = A.distanceTo(B), g = new THREE.CapsuleGeometry(r, L, 3, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(.5); g.translate(m.x, m.y, m.z); return g; };
const blob = (x, y, z, a, b, c) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(a, b, c); g.translate(x, y, z); return g; };
const bent = (P, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), 12, r, 7);
const FX = [.03, .01, -.011, -.031], palm = () => blob(0, .042, 0, .046, .054, .029), curl = i => blob(FX[i] * 1.05, .088, .02, .0145, .019, .022), up = (i, l = .062, t = 0) => cap(.0135, [FX[i], .078, 0], [FX[i] + Math.sin(t) * l, .078 + Math.cos(t) * l, 0]), thumbIn = () => cap(.014, [.034, .045, .02], [.004, .068, .036]), thumbOut = () => cap(.0145, [.034, .035, .004], [.072, .072, .008]);
const HANDS = {
  open: () => [palm(), up(0, .062, .16), up(1, .07, .05), up(2, .066, -.06), up(3, .052, -.18), thumbOut()],
  flat: () => [palm(), up(0, .064), up(1, .07), up(2, .066), up(3, .054), cap(.014, [.034, .04, .008], [.046, .082, .008])],
  fist: () => [palm(), blob(0, .078, .012, .046, .036, .036), curl(0), curl(1), curl(2), curl(3), thumbIn()],
  v: () => [palm(), up(0, .082, .24), up(1, .086, -.2), curl(2), curl(3), thumbIn()],
  point: () => [palm(), up(0, .084), curl(1), curl(2), curl(3), thumbIn()],
  thumb: () => [blob(0, .04, 0, .042, .046, .046), ...[0, 1, 2, 3].map(i => blob(-.012, .012 + i * .02, .036, .034, .0125, .018)), cap(.0165, [.004, .07, 0], [.004, .13, -.006])],
  /* 손하트: 엄지와 검지를 엇갈리게 */
  fh: () => [palm(), blob(-.008, .076, .014, .04, .03, .034), curl(1), curl(2), curl(3), cap(.0145, [.03, .07, .016], [.004, .124, .026]), cap(.0145, [.0, .07, .03], [.03, .122, .034])],
  /* 반쪽 하트: 네 손가락이 안쪽으로 둥글게 내려오고 엄지가 아래 끝을 만든다 */
  half: () => [blob(-.012, .03, 0, .04, .05, .028), ...[-.012, 0, .012].map(z => bent([[-.02, .05, z], [-.018, .105, z], [.016, .142, z], [.058, .13, z], [.078, .096, z]], .0125)), bent([[-.004, .012, .004], [.02, -.026, .006], [.05, -.056, .004], [.08, -.084, 0]], .0145)],
  paw: () => [blob(0, .05, 0, .052, .054, .044), ...[-.03, -.01, .012, .032].map(x => blob(x, .092, .014, .0145, .0145, .017))],
};
const GEO = {}, handGeo = k => GEO[k] ||= (() => { const L = (HANDS[k] || HANDS.open)().map(g => { g.deleteAttribute('uv'); return g; }), n = L.reduce((s, g) => s + g.attributes.position.count, 0), ni = L.reduce((s, g) => s + g.index.count, 0), p = new Float32Array(n * 3), q = new Float32Array(n * 3), I = new Uint16Array(ni); let a = 0, b = 0; for (const g of L) { p.set(g.attributes.position.array, a * 3); q.set(g.attributes.normal.array, a * 3); for (let i = 0; i < g.index.count; i++) I[b + i] = g.index.array[i] + a; a += g.attributes.position.count; b += g.index.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; })();
const heartGeo = () => GEO.heart ||= (() => { const s = new THREE.Shape(); s.moveTo(0, -.03); s.bezierCurveTo(-.05, .005, -.03, .042, 0, .018); s.bezierCurveTo(.03, .042, .05, .005, 0, -.03); const g = new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 8 }); return g; })();
const heartM = new THREE.MeshStandardMaterial({ color: 0xd8303f, roughness: .35, emissive: 0x7a0d18, emissiveIntensity: .35 });
/* 손 하나. mir: +x쪽 팔이면 엄지가 반대라서 뒤집는다 */
class Hand { constructor(mat, mir, size) { this.g = new THREE.Group(); this.mir = mir; this.size = size; this.m = new THREE.Mesh(handGeo('open'), mat); this.m.castShadow = true; this.h = new THREE.Mesh(heartGeo(), heartM); this.h.position.set(.018, .165, .03); this.h.visible = false; this.hold = new THREE.Group(); this.hold.position.set(0, .06, .035); this.g.add(this.m, this.h, this.hold); this.k = ''; }
  set(k) { if (k === this.k) return; this.k = k; this.m.geometry = handGeo(k); this.h.visible = k === 'fh'; }
  /* 자리 p, 손가락 방향 f, 손바닥 방향 n */
  put(p, f, n, s = 1) { _y.copy(f).normalize(); _z.copy(n).addScaledVector(_y, -n.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z); this.g.quaternion.setFromRotationMatrix(_m); this.g.position.copy(p); const q = this.size * s; this.g.scale.set(this.mir ? -q : q, q, q); } }
const _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4();

/* ================= 고무 팔: 어깨에서 손목까지 휘는 관 ================= */
class Arm { constructor(mat, r0 = .046, r1 = .034, N = 12, K = 7) { this.N = N; this.K = K; this.r0 = r0; this.r1 = r1; const n = (N + 1) * K, I = []; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; I.push(a, a + K, b, b, a + K, b + K); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(I); this.m = new THREE.Mesh(g, mat); this.m.castShadow = true; this.m.frustumCulled = false; }
  set(A, B, C, D) { const p = this.m.geometry.attributes.position.array, q = this.m.geometry.attributes.normal.array, { N, K } = this; let u = V(0, 0, 1); const P = V(), T = V(), w = V(); for (let i = 0; i <= N; i++) { const t = i / N, s = 1 - t; P.set(0, 0, 0).addScaledVector(A, s * s * s).addScaledVector(B, 3 * s * s * t).addScaledVector(C, 3 * s * t * t).addScaledVector(D, t * t * t); T.set(0, 0, 0).addScaledVector(_x.subVectors(B, A), s * s).addScaledVector(_x.subVectors(C, B), 2 * s * t).addScaledVector(_x.subVectors(D, C), t * t); if (T.lengthSq() < 1e-8) T.set(0, 1, 0); T.normalize(); u.addScaledVector(T, -u.dot(T)); if (u.lengthSq() < 1e-6) u.set(1, 0, 0).addScaledVector(T, -T.x); u.normalize(); w.crossVectors(T, u); const r = lerp(this.r0, this.r1, t); for (let j = 0; j < K; j++) { const a = j / K * 6.28319, c = Math.cos(a), d = Math.sin(a), o = (i * K + j) * 3; for (let k = 0; k < 3; k++) { const e = (k ? k === 1 ? u.y * c + w.y * d : u.z * c + w.z * d : u.x * c + w.x * d); q[o + k] = e; p[o + k] = P.getComponent(k) + e * r; } } } this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.normal.needsUpdate = true; } }

/* ================= 포즈 표: 흰 기둥과 문명이 같이 쓴다 =================
   몸 앞은 +z(카메라 쪽). s: 손을 구분하는 부호(-1은 화면 왼쪽 팔, +1은 오른쪽 팔)
   A: 몸 치수(어깨 sx·sy, 가슴 cy·cz, 얼굴 fy·fz·fr, 머리 끝 top)
   C: 옆 사람 정보 { d: 옆 사람이 있는 쪽(-1/+1), g: 옆 사람까지 거리, mx·my: 손이 만나는 곳, top: 옆 사람 키, t: 시간 }
   팔: { p 손목, f 손가락 방향, n 손바닥 방향, k 손 모양, e 팔꿈치가 휘는 쪽, z 손 크기, b1·b2 휘는 점(직접 정할 때) } */
const H = (p, f, n, k, e, o) => ({ p, f, n, k, e, ...o }), W = (t, a = 1) => Math.sin(t * 9) * a;
const vee = (s, A, y = 0) => H([s * (A.fr + .115), A.fy - .14 + y, A.fz + .01], [s * .16, 1, .04], [0, 0, 1], 'v', [s, -.7, -.1]);
const side = (C, a, b) => (C.d < 0 ? { a, b } : { a: b, b: a });   /* a: 옆 사람 쪽 팔 */
export const POSES = [
  ['차렷', () => ({})],
  ['브이', (A, C) => side(C, null, vee(-C.d, A))],
  ['양손 브이', A => ({ a: vee(-1, A), b: vee(1, A) })],
  ['반쪽 하트', (A, C) => side(C, H([C.mx - C.d * .122, C.my, C.mz], [0, 1, 0], [0, 0, -1], 'half', [C.d * .4, -1, .3], { z: 1.5, two: 1 }), null)],
  ['가슴 하트', A => ({ two: 1, a: H([-.115, A.cy + .06, A.cz + .07], [0, 1, 0], [0, 0, 1], 'half', [-1, -.5, .2], { z: 1.5 }), b: H([.115, A.cy + .06, A.cz + .07], [0, 1, 0], [0, 0, 1], 'half', [1, -.5, .2], { z: 1.5 }) })],
  ['큰 하트', A => (A.hero ? { two: 1, a: H([-.175, A.top + .1, .02], [.95, -.3, 0], [0, -.3, 1], 'flat', [-1, .5, 0], { st: 1.8 }), b: H([.175, A.top + .1, .02], [-.95, -.3, 0], [0, -.3, 1], 'flat', [1, .5, 0], { st: 1.8 }) } : { two: 1, a: H([-.055, A.top + .2, .05], [.75, -.62, 0], [0, 0, 1], 'flat', [-1, .5, 0], { b1: [-.5, A.sy + .2, .06], b2: [-.42, A.top + .5, .05] }), b: H([.055, A.top + .2, .05], [-.75, -.62, 0], [0, 0, 1], 'flat', [1, .5, 0], { b1: [.5, A.sy + .2, .06], b2: [.42, A.top + .5, .05] }) })],
  ['손하트', (A, C) => side(C, null, H([-C.d * (A.fr + .12), A.fy - .16, A.fz + .05], [C.d * .12, 1, .05], [0, 0, 1], 'fh', [-C.d, -.7, 0], { z: 1.25 }))],
  ['양손 손하트', A => ({ a: H([-(A.fr + .12), A.fy - .14, A.fz + .05], [.12, 1, .05], [0, 0, 1], 'fh', [-1, -.7, 0], { z: 1.25 }), b: H([A.fr + .12, A.fy - .14, A.fz + .05], [-.12, 1, .05], [0, 0, 1], 'fh', [1, -.7, 0], { z: 1.25 }) })],
  ['볼하트', A => ({ two: 1, tilt: .07, a: H([-(A.fr - .015), A.fy - .12, A.fz + .03], [-.05, 1, 0], [0, 0, 1], 'half', [-1, -.5, 0], { z: 1.15 }), b: H([A.fr - .015, A.fy - .12, A.fz + .03], [.05, 1, 0], [0, 0, 1], 'half', [1, -.5, 0], { z: 1.15 }) })],
  ['꽃받침', A => ({ two: 1, a: H([-.055, A.fy - .27, A.fz + .06], [-.62, 1, .1], [.25, .2, -1], 'open', [-1, -.6, .2], { z: 1.1 }), b: H([.055, A.fy - .27, A.fz + .06], [.62, 1, .1], [-.25, .2, -1], 'open', [1, -.6, .2], { z: 1.1 }) })],
  ['엄지척', (A, C) => side(C, null, H([-C.d * (A.fr + .11), A.cy + .15, A.cz + .1], [0, 1, 0], [C.d * .5, 0, 1], 'thumb', [-C.d, -.8, 0], { z: 1.25 }))],
  ['양손 엄지', A => ({ a: H([-(A.fr + .11), A.cy + .17, A.cz + .1], [-.08, 1, 0], [.5, 0, 1], 'thumb', [-1, -.8, 0], { z: 1.25 }), b: H([A.fr + .11, A.cy + .17, A.cz + .1], [.08, 1, 0], [-.5, 0, 1], 'thumb', [1, -.8, 0], { z: 1.25 }) })],
  ['손 흔들기', (A, C) => side(C, null, H([-C.d * (A.fr + .19 + W(C.t, .02)), A.fy + .02, A.fz - .04], [-C.d * (.22 + W(C.t, .22)), 1, 0], [0, 0, 1], 'open', [-C.d, -.6, 0], { z: 1.1 }))],
  ['만세', A => ({ hop: .02, a: H([-(A.fr + .13), A.top + .1, .06], [-.22, 1, 0], [0, 0, 1], 'open', [-1, .1, 0]), b: H([A.fr + .13, A.top + .1, .06], [.22, 1, 0], [0, 0, 1], 'open', [1, .1, 0]) })],
  ['파이팅', (A, C) => side(C, null, H([-C.d * (A.fr + .12), A.fy - .04, A.fz + .06], [0, 1, .05], [C.d, 0, .5], 'fist', [-C.d, -.7, 0], { z: 1.2 }))],
  ['부끄부끄', A => ({ two: 1, bow: .06, a: H([-.09, A.fy - .13, A.fz + .05], [.12, 1, 0], [0, 0, -1], 'flat', [-1, -.6, .2], { z: 1.2 }), b: H([.09, A.fy - .13, A.fz + .05], [-.12, 1, 0], [0, 0, -1], 'flat', [1, -.6, .2], { z: 1.2 }) })],
  ['깜짝', A => ({ two: 1, bow: -.07, a: H([-(A.fr + .035), A.fy - .16, A.fz - .05], [.06, 1, .05], [1, 0, .25], 'flat', [-1, -.6, 0], { z: 1.15 }), b: H([A.fr + .035, A.fy - .16, A.fz - .05], [-.06, 1, .05], [-1, 0, .25], 'flat', [1, -.6, 0], { z: 1.15 }) })],
  ['어깨동무', (A, C) => ({ lean: C.d * .05, ...side(C, H(C.top > 1.6 ? [C.d * (C.g + .1), 1.225, .1] : [C.d * (C.g + .125), 1.03, .165], [-C.d * .3, -.35, 1], [-C.d, 0, 0], 'flat', [0, 0, -1], { b1: [C.d * .3, 1.16, -.3], b2: [C.d * (C.g + .3), 1.12, -.26], hug: 1 }), vee(-C.d, A)) })],
  ['기대기', (A, C) => ({ lean: C.d * .13, shift: -C.d * .04, ...side(C, null, vee(-C.d, A)) })],
  ['경례', A => ({ a: H([-(A.fr + .1), A.fy + .02, A.fz - .02], [.8, .5, .02], [-.1, -.5, .8], 'flat', [-1, -.2, 0], { z: 1.1 }), b: null })],
  ['턱 브이', (A, C) => side(C, null, H([-C.d * .06, A.fy - .3, A.fz + .07], [C.d * .1, 1, .1], [0, 0, -1], 'v', [-C.d, -.6, .2], { z: 1.2 }))],
  ['점프', (A, C) => ({ hop: .16 + .1 * Math.abs(Math.sin(C.t * 5)), jump: 1, a: H([-(A.fr + .2), A.fy + .12, .06], [-.4, 1, 0], [0, 0, 1], 'open', [-1, -.2, 0]), b: H([A.fr + .2, A.fy + .12, .06], [.4, 1, 0], [0, 0, 1], 'open', [1, -.2, 0]) })],
  ['뒤돌아 브이', (A, C) => ({ turn: Math.PI, ...side({ d: -C.d }, null, H([C.d * (A.fr + .15), A.fy, -.02], [C.d * .16, 1, 0], [0, 0, -1], 'v', [C.d, -.7, 0], { z: 1.1 })) })],
  ['쪼그려 앉기', A => ({ sit: 1, a: vee(-1, A, -.02), b: vee(1, A, -.02) })],
  ['갸우뚱 브이', (A, C) => ({ lean: -C.d * .1, shift: C.d * .06, tilt: -C.d * .12, ...side(C, null, H([-C.d * (A.fr + .11), A.fy + .02, A.fz + .02], [C.d * .85, .32, .12], [0, 0, 1], 'v', [-C.d, -.6, 0], { z: 1.2 })) })],
  ['춤추기', (A, C) => ({ lean: .1 + W(C.t * .6, .05), hop: Math.abs(W(C.t * .6, .04)), a: H([-(A.fr + .16), A.top - .02, .1], [-.35, 1, 0], [0, 0, 1], 'point', [-1, -.3, 0]), b: H([A.fr + .2, A.cy - .12, .12], [.8, -.4, .1], [0, -.6, 1], 'open', [1, .4, 0]) })],
  ['야옹', A => ({ tilt: .1, a: H([-(A.fr - .01), A.fy - .24, A.fz + .1], [0, .15, 1], [0, -1, .2], 'paw', [-1, -.6, 0], { z: 1.3 }), b: H([A.fr + .03, A.fy - .1, A.fz + .1], [0, .15, 1], [0, -1, .2], 'paw', [1, -.6, 0], { z: 1.3 }) })],
  ['하이파이브', (A, C) => side(C, H([C.mx - C.d * .03, C.my + .06, C.mz], [0, 1, .1], [C.d, 0, .15], 'open', [C.d * .2, -1, 0], { z: 1.25 }), null)],
  ['쿨쿨', (A, C) => ({ two: 1, tilt: C.d * .17, a: H([C.d * (A.fr + .02) - .015, A.fy - .2, A.fz + .02], [-C.d * .25, 1, 0], [-C.d, 0, .1], 'flat', [-1, -.6, .3]), b: H([C.d * (A.fr + .02) + .03, A.fy - .2, A.fz + .03], [-C.d * .25, 1, 0], [-C.d, 0, .1], 'flat', [1, -.6, .3]) })],
  ['팔짱', A => ({ two: 1, bow: -.03, a: H([.1, A.cy + .02, A.cz + .06], [.9, .25, 0], [0, 0, -1], 'fist', [-1, -.8, .6]), b: H([-.1, A.cy - .035, A.cz + .085], [-.9, .25, 0], [0, 0, -1], 'fist', [1, -.8, .7]) })],
  ['얘예요!', (A, C) => side(C, H([C.mx - C.d * .12, A.cy + .24, A.cz + .1], [C.d, .12, .05], [0, 0, 1], 'point', [0, -1, .2], { z: 1.25 }), null)],
  ['볼 콕', (A, C) => ({ tilt: -C.d * .1, ...side(C, null, H([-C.d * (A.fr + .15), A.fy - .13, A.fz], [C.d * .85, .4, .1], [0, 0, 1], 'point', [-C.d, -.7, 0], { z: 1.15 })) })],
  ['쓰담쓰담', (A, C) => side(C, H([C.d * (C.g - .06), C.top + .035, .03 + W(C.t * .7, .025)], [C.d, -.05, .1], [0, -1, 0], 'open', [0, .2, .2], { z: 1.1 }), null)],
  ['건배', (A, C) => ({ hop: .01, ...side(C, H([C.mx - C.d * .05, C.my + .16, C.mz], [0, 1, 0], [C.d, 0, .4], 'fist', [C.d * .2, -1, 0], { z: 1.2 }), null) })],
];
export const POSE_N = POSES.map(p => p[0]);

/* ================= 배우 ================= */
import { prop, HAND } from 'pz/props';
const A_PIL = { sx: .175, sy: .99, cy: .9, cz: .17, fy: 1.32, fz: .155, fr: .17, top: 1.55 }, A_HERO = { sx: .146, sy: 1.178, cy: 1.06, cz: .13, fy: 1.455, fz: .17, fr: .185, top: 1.64, hero: 1 };
const S1 = [-1, 1], _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), arr = (v, a) => v.set(a[0], a[1], a[2]);
/* 손 소품을 드는 자세: 팔을 접어 몸 앞 옆에서 든다 */
const HOLD = (s, A, id) => { const n = HAND[id][0], hi = n.startsWith('손팻말') || /봉|망치|풍선/.test(n), mid = /케이크|곰인형|카메라/.test(n); return H([s * (mid ? A.fr - .02 : A.fr + .1), hi ? A.cy + .16 : A.cy + .06, A.cz + (mid ? .17 : .12)], [0, mid ? .5 : .25, 1], [0, 1, -.3], 'fist', [s, -.8, .1], { z: 1.15 }); };
/* 포즈를 실제 팔 두 개로 푼다. 손 소품이 있으면 비어 있는 손이 든다 */
const TOUCHING = new Set(['반쪽 하트', '어깨동무', '하이파이브', '얘예요!', '쓰담쓰담', '건배'].map(n => POSES.findIndex(p => p[0] === n)));
function solve(id, A, C, hand) { const P = { lean: 0, bow: 0, turn: 0, tilt: 0, hop: 0, shift: 0, sit: 0, jump: 0, a: null, b: null, ...(POSES[id] || POSES[0])[1](A, C) }; P.held = 0; if (C.many) { /* 옆 사람과 손·팔꿈치가 겹치지 않게 안쪽으로 모은다 */ const lim = C.g / 2 - .062; if (!TOUCHING.has(id)) for (const k of ['a', 'b']) { const t = P[k]; if (!t || Math.abs(t.p[0]) < lim - .03) { if (t && t.b1) { t.b1[0] *= .7; t.b2[0] *= .7; } if (t && t.st) t.st = 1.5; continue; } const s = Math.sign(t.p[0]), out = C.end === s; if (!out) P[k] = { ...t, p: [s * lim, t.p[1], t.p[2] + .03], e: [s * .25, -1, -.1] }; } } if (hand) { if (P.two) P.held = 0; else if (POSES[id][0] === '건배') P.held = C.d; else if (!P.a) { P.a = HOLD(-1, A, hand); P.held = -1; } else if (!P.b) { P.b = HOLD(1, A, hand); P.held = 1; } else { P.a = { ...P.a, k: 'fist' }; P.held = -1; } } return P; }
/* 3D 없이 자세만 셈할 때(벽 사진 밑그림) */ export const plan = (hero, id, C, hand) => ({ A: hero ? A_HERO : A_PIL, ...solve(id, hero ? A_HERO : A_PIL, C, hero ? 0 : hand) });
/* 부드럽게 다가가는 값들 */
class Limb { constructor(s) { this.s = s; this.v = 0; this.p = V(); this.f = V(0, 1, 0); this.n = V(0, 0, 1); this.b1 = V(); this.b2 = V(); this.z = 1; this.k = 'open'; this.fresh = true; }
  /* t: 목표, S: 어깨, q: 얼마나 다가갈지(1이면 바로), rest: 팔을 내린 자리 */
  go(t, S, q, L0) { const on = !!t; if (on) { const p = arr(_a, t.p), f = arr(_b, t.f), n = arr(_c, t.n), z = t.z || 1; if (this.v < .02 || q === 1) { if (q !== 1) { this.p.copy(S); this.b1.copy(S); this.b2.copy(S); } this.f.copy(f); this.n.copy(n); } const b1 = _d, b2 = _e; if (t.b1) { arr(b1, t.b1); arr(b2, t.b2); } else { const d = S.distanceTo(p), w = Math.max(.035, Math.sqrt(Math.max(0, L0 * L0 - d * d)) * .62); arr(b1, t.e).normalize().multiplyScalar(w); b2.copy(b1); b1.add(_f.copy(S).lerp(p, .26)); b2.multiplyScalar(.85).add(_f.copy(S).lerp(p, .74)); _f.copy(f).normalize().multiplyScalar(-.13).add(p); b2.lerp(_f, .5); }
      this.p.lerp(p, q); this.f.lerp(f, q); this.n.lerp(n, q); this.b1.lerp(b1, q); this.b2.lerp(b2, q); this.z += (z - this.z) * q; if (q > .5 || this.p.distanceTo(p) < .12) this.k = t.k; else if (this.v < .3) this.k = t.k; } else { this.p.lerp(S, q); this.b1.lerp(S, q); this.b2.lerp(S, q); }
    this.v += ((on ? 1 : 0) - this.v) * q; if (q === 1) this.v = on ? 1 : 0; } }
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _f = V(), _g = V();

/* ---- 흰 기둥 ---- */
const pilM = new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: .66 }), mitt = new Map(), scarf = new Map();
const colM = (M, c, k) => { if (!M.has(c)) { const m = new THREE.MeshStandardMaterial({ color: COL[c % COL.length], roughness: 1 }); if (k !== 1) m.color.multiplyScalar(k); M.set(c, m); } return M.get(c); };
export class Pil { constructor(c = 0, wear = [0, 0, 0]) { this.A = A_PIL; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.m = new THREE.Mesh(pgeo, pilM); this.sc = new THREE.Mesh(sgeo, colM(scarf, c, 1)); for (const m of [this.m, this.sc]) m.castShadow = m.receiveShadow = true; this.body.add(this.m, this.sc); this.arms = S1.map(s => { const a = new Arm(pilM), h = new Hand(colM(mitt, c, 1.12), s > 0, 1.12); this.body.add(a.m, h.g); return { a, h, L: new Limb(s) }; }); this.c = c; this.w = []; this.on = [null, null, null]; this.dress(wear); this.o = { lean: 0, bow: 0, turn: 0, hop: 0, shift: 0, sit: 0 }; }
  color(c) { if (c === this.c) return; this.c = c; this.sc.material = colM(scarf, c, 1); for (const q of this.arms) q.h.m.material = colM(mitt, c, 1.12); }
  dress(w) { for (let i = 0; i < 3; i++) if ((w[i] || 0) !== this.w[i]) { this.w[i] = w[i] || 0; this.on[i]?.removeFromParent(); const p = this.on[i] = prop(i, this.w[i]); if (!p) continue; if (i === 0) p.position.set(0, 1.55, 0); else if (i === 1) { p.position.set(0, 1.325, .1585); p.rotation.x = -.015; } this.body.add(p); } }
  /* 포즈 id를 정보 C에 맞춰 잡는다. q: 1이면 바로 */
  pose(id, C, q = 1) { const A = this.A, P = solve(id, A, C, this.w[2]), o = this.o; for (const k in o) o[k] += ((P[k] || 0) - o[k]) * q; if (q === 1) for (const k in o) o[k] = P[k] || 0; const br = q === 1 ? 0 : Math.sin(C.t * 1.8 + (C.ph || 0)) * .004;
    this.body.position.set(o.shift, o.hop, 0); this.body.rotation.set(o.bow, o.turn, -o.lean - P.tilt * .5 * (q === 1 ? 1 : 1)); this.body.scale.set(1 + o.sit * .06, 1 - o.sit * .2 + br, 1 + o.sit * .06);
    this.arms.forEach((X, i) => { const s = S1[i], S = _g.set(s * A.sx, A.sy, .035); X.L.go(i ? P.b : P.a, S, q, .54); const v = X.L.v; X.a.m.visible = X.h.g.visible = v > .04; if (v > .04) { X.a.set(S, X.L.b1, X.L.b2, X.L.p); X.h.set(X.L.k); X.h.put(X.L.p, X.L.f, X.L.n, X.L.z * Math.min(1, v * 1.4)); } });
    const hp = this.on[2]; if (hp) { const X = this.arms[P.held > 0 ? 1 : 0]; hp.visible = !!P.held && X.L.v > .5; if (hp.visible) { hp.position.set(0, .055, .04).applyQuaternion(X.h.g.quaternion).multiplyScalar(1.12 * X.L.z).add(X.L.p); hp.rotation.set(.04, 0, -P.held * .1); } } return P; } }

/* ---- 문명님 ---- */
const heroHand = new THREE.MeshStandardMaterial({ color: 0x262527, roughness: .82 }), rim = (m, k = .34) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimF=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6); outgoingLight+=vec3(.52,.55,.62)*rimF*' + k.toFixed(2) + ';\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rim' + k; return m; }; rim(heroHand, .55);
export class Hero { constructor(D) { const K = .9, R = D.rest; this.A = A_HERO; this.g = new THREE.Group(); this.body = new THREE.Group(); this.in = new THREE.Group(); this.in.scale.setScalar(K); this.g.add(this.body); this.body.add(this.in); const B = this.B = R.map(() => new THREE.Bone()); B.forEach((b, i) => { const p = PAR[i]; if (p < 0) this.in.add(b); else { b.position.set(R[i][0] - R[p][0], R[i][1] - R[p][1], R[i][2] - R[p][2]); B[p].add(b); } b.userData.p = b.position.clone(); });
    const mat = rim(D.mat.clone()), m = this.m = new THREE.SkinnedMesh(D.g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.2); /* 그리는 차례에만 쓰인다. 안 정해 두면 처음 그릴 때 점을 다 재느라 멈춘다 */ this.in.add(m); m.bind(new THREE.Skeleton(B, R.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
    /* 뼈의 0번 팔은 +x쪽이다 */ this.arms = S1.map(s => { const h = new Hand(heroHand, s > 0, 1.12); this.body.add(h.g); const u = s > 0 ? 6 : 9; return { h, L: new Limb(s), ua: B[u], fa: B[u + 1], hd: B[u + 2], l1: B[u + 1].userData.p.length() * K, l2: B[u + 2].userData.p.length() * K }; }); this.o = { lean: 0, bow: 0, turn: 0, hop: 0, shift: 0, sit: 0, jump: 0, tilt: 0 }; }
  aim(b, child, w) { b.parent.getWorldQuaternion(_q).invert(); _d.setFromMatrixPosition(b.matrixWorld); _e.copy(w).sub(_d).applyQuaternion(_q).normalize(); b.quaternion.setFromUnitVectors(_f.copy(child.userData.p).normalize(), _e); b.updateMatrixWorld(true); }
  pose(id, C, q = 1) { const A = this.A, P = solve(id, A, C, 0), o = this.o, B = this.B; for (const k in o) o[k] = q === 1 ? P[k] || 0 : o[k] + ((P[k] || 0) - o[k]) * q; const br = q === 1 ? 0 : Math.sin(C.t * 1.7) * .012;
    this.body.position.set(o.shift, o.hop, 0); this.body.rotation.set(0, o.turn, -o.lean * .55); const sit = o.sit, J = o.jump; B[1].position.y = .9 - sit * .4; B[2].rotation.set(o.bow * .6 + sit * .12, 0, -o.lean * .25); B[3].rotation.set(o.bow * .4 + br, 0, -o.lean * .2); B[4].rotation.set(0, 0, -o.tilt * .4); B[5].rotation.set(o.bow * .9 - br, 0, -o.tilt * .6 - o.lean * .12);
    B[12].rotation.set(-sit * 1.95 - J * .75, 0, .05 + sit * .32); B[15].rotation.set(-sit * 1.95 + J * .25, 0, -.05 - sit * .32); B[13].rotation.set(sit * 2.25 + J * 1.45, 0, 0); B[16].rotation.set(sit * 2.25 + J * 1.15, 0, 0); B[14].rotation.set(-sit * .32 + J * .5, 0, -.05); B[17].rotation.set(-sit * .32 + J * .5, 0, .05); this.g.updateMatrixWorld(true);
    this.arms.forEach((X, i) => { const s = S1[i], t0 = i ? P.b : P.a, t = t0 ? (sit ? { ...t0, p: [t0.p[0], t0.p[1] - sit * .36, t0.p[2]] } : t0) : { p: [s * .225, .75 - sit * .3, .035], f: [s * .08, -1, .05], n: [-s, 0, .1], k: '', e: [s * .5, 0, -1], z: 1 }; const S = this.body.worldToLocal(_g.setFromMatrixPosition(X.ua.matrixWorld)); if (!X.L.v) { X.L.v = 1; X.L.p.copy(S); } X.L.go(t, S.clone(), q, X.l1 + X.l2);
      X.ua.quaternion.identity(); X.fa.quaternion.identity(); X.hd.quaternion.identity(); X.fa.position.copy(X.fa.userData.p); X.hd.position.copy(X.hd.userData.p); X.ua.updateMatrixWorld(true);
      const L1 = X.l1, L2 = X.l2, T = this.body.localToWorld(X.L.p.clone()), W0 = V().setFromMatrixPosition(X.ua.matrixWorld), d = T.clone().sub(W0), full = (L1 + L2) * .985; let D = d.length(), k = 1; if (D > full || t.st) { k = Math.min(1.8, Math.max(D / full, (t.st || 1) * q + (1 - q))); X.fa.position.multiplyScalar(k); X.hd.position.multiplyScalar(k); } const l1 = L1 * k, l2 = L2 * k; D = clamp(D, .06, (l1 + l2) * .999); d.normalize(); const a = (l1 * l1 + D * D - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), pole = arr(V(), t.e).transformDirection(this.body.matrixWorld); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-5) pole.set(0, -1, 0).addScaledVector(d, d.y); pole.normalize();
      const E = W0.clone().addScaledVector(d, a).addScaledVector(pole, h); this.aim(X.ua, X.fa, E); this.aim(X.fa, X.hd, W0.clone().addScaledVector(d, D)); const hk = X.L.k; X.h.g.visible = !!hk; X.hd.scale.setScalar(hk ? .04 : 1); if (hk) { X.h.set(hk); X.h.put(X.L.p, X.L.f, X.L.n, X.L.z); } }); return P; } }

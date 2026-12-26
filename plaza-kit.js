/* 문명: 2076 광장 – 소품 만드는 도구.
   작은 도형을 색칠해서 한 덩어리로 합친다. 물건이 수백 개여도 그리는 횟수는 재질 수만큼만 늘어난다(휴대폰에서 렉이 안 걸리게). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
export const FONT = 'Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
export function rng(s) { const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; return f; }
/* ---- 그래픽이 끊겼다 돌아올 때 ----
   휴대폰에서 다른 앱에 다녀오거나 메모리가 모자라면 그래픽이 끊긴다. 그때 그래픽카드에 올린 그림뿐 아니라 캔버스에 그려 둔 원본도 지워질 수 있다(그대로 두면 까맣게 보인다).
   그래서 캔버스로 만든 그림은 다시 그리는 법을 적어 두었다가 돌아오면 다시 그린다. keepArt(그림, 그리기(붓, 너비, 높이)). canvasTex와 판(Atlas)은 저절로 적힌다 */
const ART = []; export const keepArt = (t, f) => { ART.push({ t, f }); return t; };
export function canvasTex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = keepArt(new THREE.CanvasTexture(c), draw); if (!o.data) t.colorSpace = THREE.SRGBColorSpace; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = o.an || 4; return t; }

/* ---- 재질: 모두 정점 색을 쓰고, 결 그림(회색)을 곱한다 ---- */
let M = null;
export function mats() {
  if (M) return M; const r = rng(77);
  const wood = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const v = r() < .6 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r.r(.04, .17)})`; g.fillRect(r.r(0, w), 0, r.r(.6, 3.4), h); } for (let i = 0; i < 5; i++) { const x = r.r(10, w - 10), y = r.r(10, h - 10); g.strokeStyle = 'rgba(0,0,0,.2)'; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, k * 1.7, k * 4.5, 0, 0, 7); g.stroke(); } } }, { rep: 1 });
  const grit = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = r() < .55 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r.r(.02, .1)})`; g.beginPath(); g.arc(r.r(0, w), r.r(0, h), r.r(.5, 3), 0, 7); g.fill(); } }, { rep: 1 });
  const S = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, ...o }), F = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); /* 반짝이지 않는 것은 계산이 가벼운 재질로(저사양) */
  /* 불빛을 받아 스스로 조금 밝은 재질: 정점 색만큼 빛난다 */
  const lit = (o, k) => { const m = F(o); m.emissive.set(0xffffff); m.emissiveIntensity = k; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance*=diffuseColor.rgb;'); }; m.customProgramCacheKey = () => 'lit'; return m; };
  return M = { wood: F({ map: wood }), matte: F({ map: grit }), shine: S({ roughness: .32, metalness: .08 }), metal: S({ roughness: .42, metalness: .22 }), cloth: lit({ map: grit, side: THREE.DoubleSide }, .3), lit: lit({ map: grit }, .5), bright: lit({}, .85), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), glass: new THREE.MeshStandardMaterial({ color: 0xcfe2ee, transparent: true, opacity: .13, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }) };
}
/* 여러 개를 한 번에 그리는 묶음(InstancedMesh)과 낱개가 같은 재질을 쓰면 매 장면 셰이더를 다시 찾느라 느리다. 묶음에는 똑같은 짝을 준다(tint: 묶음 안에서 색이 다 다르면 1) */
const TWIN = new Map(); export function twin(m, tint = 0) { const k = m.uuid + tint; let t = TWIN.get(k); if (!t) { t = m.clone(); for (const n of ['onBeforeCompile', 'customProgramCacheKey']) if (Object.prototype.hasOwnProperty.call(m, n)) t[n] = m[n]; TWIN.set(k, t); } return t; }

/* ---- 글씨와 그림을 한 장에 모으는 판 ----
   size는 가로, H는 세로다(그림이 들어가는 만큼만 잡으면 그래픽 메모리가 준다). q는 실제 그림 크기(휴대폰은 조금 작게).
   once()를 부른 판은 그래픽카드에 올린 뒤 원본 그림을 비운다(휴대폰은 원본도 그래픽 메모리를 쓴다). 새로 그릴 것이 생기거나 그래픽이 끊겼다 돌아오면 처음부터 다시 그린다.
   그림 하나를 두 화면(광장과 촬영실)이 같이 쓰는 판에는 once()를 부르지 않는다 */
export const BOARDS = new Set();
/* 다 올린 판을 하나씩 비운다(1초에 한 번 부른다) */
export function tidy() { if (dead) return; if (sore) return mend(); const n = performance.now(); for (const b of BOARDS) if (b.one && b.up && !b.off && n - b.at > 4000) { b.c.width = b.c.height = 1; b.off = true; return; } }
/* 그래픽이 끊겼을 때와 돌아왔을 때 부른다. 끊긴 동안(dead)에는 새로 만들거나 올리지 않는다 */
export let dead = false; let sore = false; const gone = g => !!g.isContextLost?.();
export function lost() { dead = true; for (const b of BOARDS) b.up = false; }
export function redraw() { dead = false; for (const b of BOARDS) b.bad = true; for (const a of ART) a.bad = true; mend(); }
/* 캔버스는 조금 늦게 돌아오기도 한다. 그때는 표시를 남겨 두었다가 tidy가 다시 부른다 */
function mend() { sore = false; for (const b of BOARDS) if (b.bad) { b.back(); if (b.bad = gone(b._g)) sore = true; } for (const a of ART) if (a.bad) { const c = a.t.image, g = c.getContext('2d'); c.width = c.width; a.f(g, c.width, c.height); a.t.needsUpdate = true; if (a.bad = gone(g)) sore = true; } }
export class Atlas {
  constructor(size = 2048, H = size, q = 1) { this.c = document.createElement('canvas'); this._g = this.c.getContext('2d'); this.S = size; this.T = H; this.q = q; this.L = []; this.at = 0; this.up = this.off = this.one = false; BOARDS.add(this); this.clean(); this.x = this.y = this.h = 0; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.t.onUpdate = () => { this.up = true; };
    this.mat = new THREE.MeshLambertMaterial({ map: this.t, emissive: 0xffffff, emissiveMap: this.t, emissiveIntensity: .24 }); this.lamp = new THREE.MeshLambertMaterial({ map: this.t, emissive: 0xffffff, emissiveMap: this.t, emissiveIntensity: .8 }); this.cut = new THREE.MeshLambertMaterial({ map: this.t, transparent: true, depthWrite: false, emissive: 0xffffff, emissiveMap: this.t, emissiveIntensity: .5 }); }
  clean() { this.c.width = Math.round(this.S * this.q); this.c.height = Math.round(this.T * this.q); if (this.q !== 1) this._g.scale(this.q, this.q); }
  once() { this.one = true; return this; }
  dirty() { this.t.needsUpdate = true; this.up = false; this.at = performance.now(); }
  paint([x, y, w, h], f) { const g = this._g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(g, w, h); g.restore(); }
  /* 이미 잡은 자리(px)에 덧그린다 */
  more(r, f) { if (this.off) this.back(); this.L.push([r, f]); this.paint(r, f); this.dirty(); }
  back() { this.off = false; this.clean(); for (const l of this.L) this.paint(...l); this.dirty(); }
  /* w×h 자리에 그림을 그리고 그 자리의 좌표를 돌려준다 */
  put(w, h, draw) { const p = 4; if (this.x + w + p > this.S) { this.x = 0; this.y += this.h + p; this.h = 0; } if (this.y + h > this.T) { console.warn('그림판이 꽉 찼어요', w, h); this.x = this.y = 0; } const x = this.x, y = this.y, px = [x, y, w, h]; this.x += w + p; this.h = Math.max(this.h, h); this.more(px, draw); return { u0: x / this.S, u1: (x + w) / this.S, v0: 1 - (y + h) / this.T, v1: 1 - y / this.T, px }; }
}
/* 빈 곳을 찾아 빽빽하게 채우는 판. 다 그린 뒤 한 번만 그래픽카드에 올린다 */
export class Sheet extends Atlas {
  put(w, h, draw) { const q = 8, n = Math.floor(this.S / q), H = this.H ||= new Uint16Array(n), W = Math.ceil((w + 4) / q); let bx = -1, by = 1e9; for (let x = 0; x + W <= n; x++) { let m = 0; for (let i = 0; i < W; i++) m = Math.max(m, H[x + i]); if (m < by) { by = m; bx = x; } } H.fill(by + h + 4, bx, bx + W); this.x = bx * q; this.y = by; this.h = 0; return super.put(w, h, draw); } }
/* 간판 글씨: 굵고 둥글게. 자리에 맞춰 글자 크기를 줄인다 */
export function label(g, t, x, y, max, px, o = {}) { let s = px; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; do { g.font = `${o.w || 800} ${s}px ${FONT}`; } while (g.measureText(t).width > max && (s -= 2) > 8); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = s * (o.ew || .16); g.strokeText(t, x, y); } g.fillStyle = o.c || '#f6ead2'; if (o.fat) { g.strokeStyle = o.c || '#f6ead2'; g.lineWidth = s * o.fat; g.strokeText(t, x, y); } g.fillText(t, x, y); return s; }

/* 모서리를 깎은 상자. 깎은 띠가 이웃한 두 면의 빛을 이어서 둥글어 보인다. 정점 24개·면 44개라서 RoundedBox(정점 324개·면 108개)보다 훨씬 가볍다.
   꼭짓점 번호: 면(축 a, 쪽 s)마다 네 개. q는 그 꼭짓점이 놓인 귀퉁이의 부호 */
const cornerOf = (a, q) => (a * 2 + (q[a] > 0)) * 4 + (q[(a + 1) % 3] > 0) + 2 * (q[(a + 2) % 3] > 0);
const CUT = (() => {
  const at = i => { const a = i >> 3, s = i >> 2 & 1, p = [0, 0, 0]; p[a] = s ? 3 : -3; p[(a + 1) % 3] = i & 1 ? 2 : -2; p[(a + 2) % 3] = i & 2 ? 2 : -2; return p; }, I = [];
  /* 세 점을 바깥에서 볼 때 반시계 방향으로 넣는다 */
  const tri = (i, j, k) => { const [a, b, c] = [i, j, k].map(at), u = b.map((v, n) => v - a[n]), w = c.map((v, n) => v - a[n]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]) > 0 ? I.push(i, j, k) : I.push(i, k, j); };
  const S = [-1, 1]; for (let f = 0; f < 6; f++) { tri(f * 4, f * 4 + 1, f * 4 + 3); tri(f * 4, f * 4 + 3, f * 4 + 2); }
  for (let c = 0; c < 3; c++) { const a = (c + 1) % 3, b = (c + 2) % 3; for (const s of S) for (const t of S) { const q = e => { const p = []; p[a] = s; p[b] = t; p[c] = e; return p; }, [i, j, k, l] = [cornerOf(a, q(-1)), cornerOf(a, q(1)), cornerOf(b, q(1)), cornerOf(b, q(-1))]; tri(i, j, k); tri(i, k, l); } }
  for (const x of S) for (const y of S) for (const z of S) tri(cornerOf(0, [x, y, z]), cornerOf(1, [x, y, z]), cornerOf(2, [x, y, z]));
  return new Uint16Array(I); })();
export function cutBox(w, h, d, b) {
  b = Math.min(b, w / 2, h / 2, d / 2) * .8; const H = [w / 2, h / 2, d / 2], P = new Float32Array(72), N = new Float32Array(72), g = new THREE.BufferGeometry();
  for (let i = 0; i < 24; i++) { const a = i >> 3, u = (a + 1) % 3, v = (a + 2) % 3, s = i >> 2 & 1 ? 1 : -1; P[i * 3 + a] = s * H[a]; P[i * 3 + u] = (i & 1 ? 1 : -1) * (H[u] - b); P[i * 3 + v] = (i & 2 ? 1 : -1) * (H[v] - b); N[i * 3 + a] = s; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(CUT, 1)); return g; }

const _k = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V(), SNOW = new THREE.Color(0xe9eff8);
/* ---- 도형 모음 ---- */
export class Kit {
  constructor(winter) { this.W = winter; this.L = new Map(); this.M = new THREE.Matrix4(); this.st = []; }
  /* 이 자리를 기준으로 만든다 */
  at(x, y, z, ry, fn, s = 1) { this.st.push(this.M.clone()); this.M.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s))); fn(); this.M.copy(this.st.pop()); return this; }
  rot(x, y, z, rx, ry, rz, fn) { this.st.push(this.M.clone()); this.M.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1))); fn(); this.M.copy(this.st.pop()); return this; }
  /* c: 색 또는 (x,y,z,ny)=>색. o: m 재질, r 회전, s 크기, snow 윗면에 눈(0~1), ao 아래쪽을 어둡게, uv 결 크기 */
  geo(g, c, x = 0, y = 0, z = 0, o = {}) { const m = o.m || 'matte'; if (!g.index) { const n = g.attributes.position.count, I = n > 65535 ? new Uint32Array(n) : new Uint16Array(n); for (let i = 0; i < n; i++) I[i] = i; g.setIndex(new THREE.BufferAttribute(I, 1)); }
    if (o.s) { const s = Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]; g.scale(...s); }
    /* 물건이 많아서 여기가 만드는 시간의 대부분이다: 점마다 배열을 새로 만들지 않고 색도 한 번만 푼다 */
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, K = new Float32Array(n * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const v = P[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const H = hi[1] - lo[1] || 1, dx = hi[0] - lo[0], dz = hi[2] - lo[2], long = dx >= H && dx >= dz ? 0 : H >= dz ? 1 : 2, u = o.uv || 1, T = _m.compose(_p.set(x, y, z), o.r ? _q.setFromEuler(_e.set(...o.r)) : _q.identity(), _s.set(1, 1, 1)).premultiply(this.M).clone();
    if (!o.keepUV) { const U = new Float32Array(n * 2); for (let i = 0, j = 0; j < P.length; i += 2, j += 3) { const a = Math.abs(N[j]), b = Math.abs(N[j + 1]), e = Math.abs(N[j + 2]), ax = a >= b && a >= e ? 0 : b >= e ? 1 : 2; let p = (ax + 1) % 3, q = (ax + 2) % 3; if (p === long) { const t = p; p = q; q = t; } U[i] = P[j + p] * u + x; U[i + 1] = P[j + q] * u * .5 + z; } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
    const fn = typeof c === 'function', sn = this.W && o.snow, E = T.elements; if (!fn) _k.set(c); for (let i = 0; i < P.length; i += 3) { const ly = P[i + 1]; if (fn) _k.set(c(P[i], ly, P[i + 2], N[i + 1])); let R = _k.r, G = _k.g, B = _k.b; if (o.ao) { const q = 1 - o.ao * (1 - (ly - lo[1]) / H); R *= q; G *= q; B *= q; }
      if (sn) { const a = N[i], b = N[i + 1], e = N[i + 2], X = E[0] * a + E[4] * b + E[8] * e, Y = E[1] * a + E[5] * b + E[9] * e, Z = E[2] * a + E[6] * b + E[10] * e; if (Y > .55 * Math.sqrt(X * X + Y * Y + Z * Z)) { R += (SNOW.r - R) * o.snow; G += (SNOW.g - G) * o.snow; B += (SNOW.b - B) * o.snow; } } K[i] = R; K[i + 1] = G; K[i + 2] = B; }
    g.setAttribute('color', new THREE.BufferAttribute(K, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); g.morphAttributes = {}; g.applyMatrix4(T); if (!this.L.has(m)) this.L.set(m, []); this.L.get(m).push(g); return this; }
  box(w, h, d, c, x, y, z, o = {}) { return this.geo(o.bev ? o.seg > 1 ? new RoundedBoxGeometry(w, h, d, o.seg, o.bev) : cutBox(w, h, d, o.bev) : new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  cyl(r1, r2, h, c, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(r1, r2, h, o.n || 12, 1, !!o.open), c, x, y, z, o); }
  ball(r, c, x, y, z, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.n || 12, o.k || Math.max(6, Math.round((o.n || 12) * .7))), c, x, y, z, o); }
  cone(r, h, c, x, y, z, o = {}) { return this.geo(new THREE.ConeGeometry(r, h, o.n || 12), c, x, y, z, o); }
  ring(r, t, c, x, y, z, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, o.k || 7, o.n || 20, o.arc || Math.PI * 2), c, x, y, z, o); }
  lathe(p, c, x, y, z, o = {}) { return this.geo(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), o.n || 16), c, x, y, z, o); }
  tube(p, r, c, o = {}) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q)), !!o.closed), o.k || p.length * 4, r, o.n || 6, !!o.closed), c, 0, 0, 0, o); }
  shape(pts, d, c, x, y, z, o = {}) { const s = new THREE.Shape(); if (typeof pts === 'function') pts(s); else pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); return this.geo(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!o.bv, bevelSize: o.bv || 0, bevelThickness: o.bv || 0, bevelSegments: 1, curveSegments: o.n || 8 }), c, x, y, z, o); }
  /* 두 점을 잇는 막대 */
  bar(a, b, r, c, o = {}) { const A = V(...a), B = V(...b), L = A.distanceTo(B), g = o.sq ? new THREE.BoxGeometry(r * 2, L, r * 2) : new THREE.CylinderGeometry(r, o.r2 || r, L, o.n || 7); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()), e = new THREE.Euler().setFromQuaternion(q); A.lerp(B, .5); return this.geo(g, c, A.x, A.y, A.z, { ...o, r: [e.x, e.y, e.z] }); }
  /* 그림판(글씨) */
  pic(at, reg, w, h, x, y, z, o = {}) { const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, lerp(reg.u0, reg.u1, U.getX(i)), lerp(reg.v0, reg.v1, U.getY(i))); const k = o.m || 'mat'; this.at_ = at; this.geo(g, 0xffffff, x, y, z, { ...o, m: '@' + k, keepUV: true, snow: 0 }); return this; }
  /* 다 합쳐서 화면에 놓는다 */
  /* o.zones: [[x,z],...] 를 주면 가까운 구역끼리 따로 묶는다. 화면 밖 구역은 그리지 않는다.
     작은 조각(반지름 o.tiny 미만)은 또 따로 묶어 멀면 숨긴다(그림자도 없다). 돌려주는 목록의 small에 들어 있다 */
  zoned(parent, zones, tiny = .16) { const S = new THREE.Sphere(), big = zones.map(() => new Map()), sm = zones.map(() => new Map()), small = [];
    for (const [k, L] of this.L) for (const g of L) { g.computeBoundingSphere(); S.copy(g.boundingSphere); let b = 0, d = 1e9; zones.forEach(([x, z], i) => { const q = (S.center.x - x) ** 2 + (S.center.z - z) ** 2; if (q < d) { d = q; b = i; } }); const M = S.radius < tiny && k[0] !== '@' && k !== 'glass' ? sm[b] : big[b]; if (!M.has(k)) M.set(k, []); M.get(k).push(g); }
    zones.forEach((z, i) => { this.L = big[i]; this.build(parent); this.L = sm[i]; const G = new THREE.Group(); this.build(G, { shadow: false }); if (G.children.length) { parent.add(G); small.push({ g: G, x: z[0], z: z[1] }); } }); this.L = new Map(); return { small }; }
  build(parent, o = {}) { const mt = mats(), out = {}; for (const [k, L] of this.L) { const g = L.length > 1 ? mergeGeometries(L) : L[0], m = new THREE.Mesh(g, k[0] === '@' ? this.at_[k.slice(1)] : mt[k]); const flat = k === 'glow' || k === 'glass' || k[0] === '@'; m.castShadow = !flat && o.shadow !== false; m.receiveShadow = k !== 'glow' && k !== 'glass'; if (k === 'glass' || k === '@cut') m.renderOrder = 3; parent.add(m); out[k] = m; for (const q of L) if (q !== g) q.dispose(); } this.L.clear(); return out; }
}

/* ---- 자주 쓰는 모양 ---- */
/* 고구마: 가운데가 굵고 양끝이 뾰족한 덩어리 */
export function potatoGeo(seed = 1, L = .2, n = 9) { const r = rng(seed), g = new THREE.SphereGeometry(1, n, Math.round(n * .8)), p = g.attributes.position, a = r.r(0, 6), b = r.r(.1, .24); for (let i = 0; i < p.count; i++) { let x = p.getY(i), y = -p.getX(i), z = p.getZ(i); const t = 1 - Math.pow(Math.abs(x), 2.4) * .55, k = 1 + .1 * Math.sin(x * 5 + a) + .05 * Math.sin(z * 7 + a); p.setXYZ(i, x * L, y * L * .47 * t * k + b * L * (1 - x * x), z * L * .47 * t * k); } g.computeVertexNormals(); return g; }
export const potatoCol = (x, y, z) => (Math.sin(x * 60 + z * 40) > .75 ? 0x5b2731 : 0x7c3542);
/* 물고기: 머리가 +x. 등은 어둡고 배는 밝다 */
export function fishGeo(L = .4) { const g = new THREE.SphereGeometry(1, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getY(i), y = -p.getX(i), z = p.getZ(i), t = Math.pow(1 - Math.min(1, Math.abs(x)), .1), h = x < 0 ? lerp(1, .32, Math.pow(-x, 1.3)) : lerp(1, .7, x); p.setXYZ(i, x * L * .42, y * L * .15 * h * t, z * L * .075 * h * t); } g.computeVertexNormals();
  const tail = new THREE.BufferGeometry(), q = L * .38; tail.setAttribute('position', new THREE.Float32BufferAttribute([-q, 0, 0, -q - L * .2, L * .13, 0, -q - L * .13, 0, 0, -q, 0, 0, -q - L * .13, 0, 0, -q - L * .2, -L * .13, 0, -q * .3, L * .13, 0, q * .35, L * .13, 0, -q * .1, L * .22, 0], 3)); tail.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); const back = tail.clone(); { const a = back.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } const n = back.attributes.normal.array; for (let i = 2; i < n.length; i += 3) n[i] = -1; }
  const e = [1, -1].map(s => { const y = new THREE.SphereGeometry(L * .017, 6, 5); y.translate(L * .3, L * .03, s * L * .052); return y; }); return { body: g, fins: [tail, back], eyes: e }; }
export function fish(k, L, c, x, y, z, o = {}) { const f = fishGeo(L), top = new THREE.Color(c), bot = new THREE.Color(0xe4e7e4), q = new THREE.Color(); k.rot(x, y, z, ...(o.r || [0, 0, 0]), () => { k.geo(f.body, (X, Y) => q.copy(bot).lerp(top, clamp(Y / (L * .15) * 1.1 + .55, 0, 1)), 0, 0, 0, { m: 'shine' }); for (const g of f.fins) k.geo(g, c, 0, 0, 0, { m: 'shine' }); for (const g of f.eyes) k.geo(g, 0x0c0c0e, 0, 0, 0, { m: 'shine' }); }); }
/* 보릿단·짚단처럼 묶은 다발 */
export function sheaf(k, x, y, z, h, o = {}) { const r = rng(o.seed || 5), n = o.n || 26, c = o.c || 0xc9a24e; k.at(x, y, z, r.r(0, 6), () => { k.lathe([[.19, 0], [.15, h * .25], [.12, h * .5], [.17, h * .72], [.23, h * .9], [0, h * .96]], (X, Y, Z) => (Math.sin(Math.atan2(Z, X) * 22) > 0 ? 0xb88f3f : 0x94702e), 0, 0, 0, { m: 'wood', n: 44, ao: .25 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r.r(0, .2), q = Math.sqrt(r()) * .15, t = r.r(.2, .36), R0 = .06 + q; k.bar([Math.cos(a) * (R0 + .1), 0, Math.sin(a) * (R0 + .1)], [Math.cos(a) * (R0 + t * .6), h * r.r(.88, 1), Math.sin(a) * (R0 + t * .6)], .009, r() < .5 ? c : 0xb58c3c, { n: 3 }); const g = new THREE.ConeGeometry(.026, .2, 5); k.geo(g, r() < .5 ? 0xdcb95f : 0xc79c44, Math.cos(a) * (R0 + t * .66), h * r.r(.95, 1.04), Math.sin(a) * (R0 + t * .66), { r: [Math.sin(a) * .5, 0, -Math.cos(a) * .5] }); } k.ring(.17, .022, 0x8a6a34, 0, h * .5, 0, { r: [Math.PI / 2, 0, 0], n: 12, k: 5 }); }); }
/* 항아리 */
export function jar(k, x, z, s, c = 0x5a3324) { k.lathe([[0, 0], [.2, 0], [.29, .12], [.35, .32], [.33, .5], [.24, .62], [.22, .66], [.25, .68]].map(p => [p[0] * s, p[1] * s]), c, x, 0, z, { m: 'shine', ao: .35 }); k.lathe([[.27, .67], [.28, .7], [.17, .76], [.05, .79], [.05, .83], [0, .84]].map(p => [p[0] * s, p[1] * s]), c, x, 0, z, { m: 'shine', snow: .95 }); }
/* 리어카: 앞(+z)에 손잡이 */
export function cart(k, o = {}) { const w = o.c || 0x7a5a3c, f = 0x3c4248; k.box(1.05, .07, 1.7, w, 0, .62, 0, { m: 'wood', snow: o.snow ?? .5 }); for (const s of [-1, 1]) { k.box(.05, .26, 1.7, w, s * .52, .77, 0, { m: 'wood' }); k.bar([s * .5, .6, .8], [s * .42, .82, 1.75], .026, f, { m: 'metal' }); k.ring(.36, .045, 0x17181a, s * .66, .38, -.1, { r: [0, Math.PI / 2, 0], n: 22 }); k.cyl(.05, .05, .1, 0x777c80, s * .66, .38, -.1, { r: [0, 0, Math.PI / 2], m: 'metal' }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; k.box(.018, .68, .018, 0x888d90, s * .66, .38, -.1, { r: [a, 0, 0], m: 'metal' }); } } k.box(1.05, .26, .05, w, 0, .77, -.84, { m: 'wood' }); k.bar([-.42, .82, 1.75], [.42, .82, 1.75], .026, f, { m: 'metal' }); k.box(.06, .55, .06, f, 0, .3, .75, { m: 'metal' }); k.bar([-.7, .38, -.1], [.7, .38, -.1], .025, f, { m: 'metal' }); }
/* 나무 상자(과일 상자) */
export function crate(k, x, y, z, ry, o = {}) { const w = o.w || .6, d = o.d || .42, h = o.h || .26, c = o.c || 0xb08a5c; k.at(x, y, z, ry, () => { k.box(w, .02, d, c, 0, .01, 0, { m: 'wood' }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { k.box(w, h * .4, .018, c, 0, h * (.27 + i * .5), s * d / 2, { m: 'wood' }); k.box(.018, h * .4, d, c, s * w / 2, h * (.27 + i * .5), 0, { m: 'wood' }); } for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.03, h, .03, 0x8d6c44, a * (w / 2 - .02), h / 2, b * (d / 2 - .02), { m: 'wood' }); if (o.fill) o.fill(w, d, h); }); }

/* ================= 흰 기둥: 광장과 문명네컷이 같이 쓰는 몸·목도리·색 ================= */
export const pgeo = new RoundedBoxGeometry(.42, 1.55, .36, 4, .045); { const p = pgeo.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 - .15 * (p.getY(i) + .775) / 1.55; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } pgeo.translate(0, .775, 0); pgeo.computeVertexNormals(); }
export const sgeo = mergeGeometries([(() => { const g = new RoundedBoxGeometry(.415, .14, .36, 3, .05); g.translate(0, 1.13, 0); return g; })(), (() => { const g = new RoundedBoxGeometry(.12, .36, .05, 3, .022); g.rotateZ(.08); g.translate(.09, .95, .175); return g; })()]);
/* 광장에서 걸어 다니는 사람은 같은 모양을 면만 1/3로 줄여 쓴다(사람이 많은 찜질방에서 렉이 안 걸리게). 크게 찍는 문명네컷 부스는 위의 것을 쓴다 */
const soft = (w, h, d, n, r) => { const g = new RoundedBoxGeometry(w, h, d, n, r); g.deleteAttribute('uv'); return mergeVertices(g, 1e-5); };
export const pgeoL = soft(.42, 1.55, .36, 2, .045); { const p = pgeoL.attributes.position, n = pgeoL.attributes.normal, D = -.15 / 1.55, v = V(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), s = 1 + D * (p.getY(i) + .775); v.set(n.getX(i) / s, 0, n.getZ(i) / s); v.y = n.getY(i) - D * (x * v.x + z * v.z); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setX(i, x * s); p.setZ(i, z * s); } pgeoL.translate(0, .775, 0); }
export const sgeoL = mergeGeometries([soft(.415, .14, .36, 2, .05).translate(0, 1.13, 0), soft(.12, .36, .05, 1, .022).rotateZ(.08).translate(.09, .95, .175)]);
export const COL = [0xb23a3a, 0x2f6e4a, 0x3a62a8, 0xd29a35, 0x7a4b95, 0xd06a3a, 0x3f9a9a, 0xc46a8e, 0x6b6f78, 0x8a6a45];

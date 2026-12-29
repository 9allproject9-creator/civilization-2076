/* 문명: 2076 본편 – 가볍게 그리기.
   그림은 그대로 두고, 화면에 아무 영향이 없는 일만 덜어 낸다. 게임 코드는 예전처럼 물체를 움직이고 숨기면 되고, 여기서는 그리기 직전에만 끼어들었다가 바로 되돌린다.
   1) 자리 계산: 보이는 것 가운데 움직인 것만 다시 계산한다(예전에는 숨긴 것까지 3만 개를 매번 계산했다)
   2) 화면 밖·점보다 작은 것과 화면에 닿지 않는 그림자는 이번 장면에서 뺀다
   3) 땅과 풀처럼 큰 덩어리는 조각으로 나눠 보이는 조각만 그린다
   3-1) 가만히 있는 작은 물건은 가까운 것끼리 재질별로 한 덩어리로 묶어 한 번에 그린다. 하나라도 움직이거나 숨으면 바로 풀어 원래대로 그린다
   4) 점광원은 화면에 닿는 것만, 언제나 같은 수로 넘긴다(수가 바뀌면 셰이더를 새로 만드느라 멈춘다)
   5) 셰이더는 첫 화면에서 미리 만들어 둔다
   주소 끝에 ?lean=0 을 붙이면 예전 방식으로 그린다(견주어 볼 때) */
import * as THREE from './lib/three.module.js';

let SOFT = false;
/* 빛이 닿지 않는 점광원·손전등 빛은 계산을 건너뛴다(더해 봐야 0이라 그림은 같다) */
{ const C = THREE.ShaderChunk, k = 'lights_fragment_begin', s = C[k]; let n = 0;
  const t = s.replace(/(get(?:Point|Spot)LightInfo\([^;]*;[\s\S]*?\n)(\s*)RE_Direct\(/g, (_, a, b) => { n++; return a + b + 'if ( directLight.visible ) RE_Direct('; }); if (n === 2) C[k] = t;
  /* 그림자를 끌 때 셰이더를 통째로 새로 만들지 않게: 반지름이 음수면 그늘을 보지 않고 바로 「밝음」 */ const q = 'shadowmap_pars_fragment', h = 'float shadowRadius, vec4 shadowCoord ) {\n\t\tfloat shadow = 1.0;'; if (C[q].split(h).length === 2) { C[q] = C[q].replace(h, h + '\n\t\tif ( shadowRadius < 0.0 ) return shadow;'); SOFT = true; } }

const UNIT = 12, SLOT = 12;
class Meta { constructor() { this.v = 0; this.pv = -1; this.par = null; this.px = this.py = this.pz = this.qx = this.qy = this.qz = this.qw = this.sx = this.sy = this.sz = NaN; this.n = -1; this.iv = -1; this.ic = -1; this.g = null; this.gv = -1; this.kind = 0; this.ok = false; this.still = 0; this.need = 4; this.x = this.y = this.z = this.r = 0; this.cast = false; this.cut = null; this.sg = 0; this.wh = 0; this.bt = null; this.bad = 0; this.seen = -1; this.tiny = null; } }
const FREE = 1, BOX = 2, ONE = 3; // FREE 언제나 그림, BOX 속을 하나씩 본다, ONE 통째로 본다

export function lean({ renderer, scene, camera, sun, canvas, ground }) {
  const off = /[?&]lean=0/.test(location.search), stat = { hid: 0, small: 0, out: 0, lights: 0, cut: 0, tied: 0, packs: 0, calls: 0, tris: 0 };
  renderer.debug.checkShaderErrors = false; // 셰이더 검사는 결과를 기다리느라 멈춘다
  if (off) return { draw: c => renderer.render(scene, c || camera), warm: async () => { }, stat, set every(v) { }, get every() { return 1; }, off, reset() { }, calm() { } };
  scene.matrixWorldAutoUpdate = false;
  const gl = renderer.getContext(); let sig = 0, ver = 1, frame = 0, every = 1, full = true, slots = SLOT, budget = 0, structed = false;
  const F = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere(), S2 = new THREE.Sphere(), B = new THREE.Box3(), v0 = new THREE.Vector3(), hide = [], lights = [], P = new THREE.Vector3(), Z = new THREE.Vector3(), ax = new THREE.Vector3();
  const X = new THREE.Group(); X.name = 'lean'; X.matrixAutoUpdate = false; X.parent = scene; const own = o => { o.matrixAutoUpdate = false; o.parent = X; X.children.push(o); return o; };
  const idle = Array.from({ length: 24 }, () => { const l = own(new THREE.PointLight(0, 0, 1)); l.visible = false; l.matrixWorld.makeTranslation(0, -9000, 0); return l; });
  const meta = o => o.__lean || (o.__lean = new Meta());

  /* ---------- 자리 계산 ---------- */
  /* 게임이 자세를 잠깐 바꿔 자리를 계산하고 되돌리면(팔 맞추기 같은 것) 자세는 그대로인데 계산해 둔 자리만 달라진다. 그것도 알아보게 자리의 요약을 적어 둔다 */
  const mark = e => e[0] * 1.13 + e[1] * 2.71 + e[2] * 3.37 + e[4] * 4.19 + e[5] * 5.03 + e[6] * 6.61 + e[8] * 7.43 + e[9] * 8.09 + e[10] * 9.77 + e[12] * .47 + e[13] * .59 + e[14] * .83;
  function own1(o, m, pv) {
    let ch = false; const p = o.position, q = o.quaternion, s = o.scale;
    if (m.pv !== pv || m.par !== o.parent || m.px !== p.x || m.py !== p.y || m.pz !== p.z || m.qx !== q._x || m.qy !== q._y || m.qz !== q._z || m.qw !== q._w || m.sx !== s.x || m.sy !== s.y || m.sz !== s.z || !o.matrixAutoUpdate && o.matrixWorldNeedsUpdate) {
      if (o.matrixAutoUpdate) o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false;
      m.pv = pv; m.par = o.parent; m.px = p.x; m.py = p.y; m.pz = p.z; m.qx = q._x; m.qy = q._y; m.qz = q._z; m.qw = q._w; m.sx = s.x; m.sy = s.y; m.sz = s.z; m.v = ++ver; ch = true;
      m.wh = mark(o.matrixWorld.elements); if (o.isSkinnedMesh && o.bindMode === 'attached') o.bindMatrixInverse.copy(o.matrixWorld).invert();
    } else if (mark(o.matrixWorld.elements) !== m.wh) {
      if (o.matrixAutoUpdate) o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false; const h = mark(o.matrixWorld.elements); if (h !== m.wh) { m.wh = h; m.v = ++ver; ch = true; } if (o.isSkinnedMesh && o.bindMode === 'attached') o.bindMatrixInverse.copy(o.matrixWorld).invert();
    }
    if (o.isInstancedMesh) { const iv = o.instanceMatrix.version + (o.instanceColor ? o.instanceColor.version * 65536 : 0); if (m.iv !== iv || m.ic !== o.count) { m.iv = iv; m.ic = o.count; ch = true; } }
    const g = o.geometry; if (g !== undefined) { const a = g.attributes.position, gv = a === undefined ? 0 : a.version || 0; if (m.g !== g || m.gv !== gv) { m.g = g; m.gv = gv; ch = true; } }
    const n = o.children.length; if (m.n !== n) { m.n = n; ch = structed = true; }
    return ch;
  }
  function upd(o, pv) { const m = meta(o); sig = Math.imul(sig, 31) + o.id | 0; let ch = own1(o, m, pv); const c = o.children; for (let i = 0, n = c.length; i < n; i++) if (c[i].visible && upd(c[i], m.v)) ch = true; return ch; }

  /* ---------- 물체 나누기와 크기 재기 ---------- */
  function sort(o, m) { /* 빛·뼈대·「자르지 않음」이 들어 있으면 통째로 숨기지 않는다 */
    untiny(m); let one = true; const w = q => { if (q.isLight || q.isCamera || q.isSkinnedMesh || q.isLOD || q.geometry && q.frustumCulled === false) one = false; for (const c of q.children) if (one) w(c); }; w(o); m.kind = one ? ONE : o.children.length ? BOX : FREE; m.ok = false; }
  const sphereOf = (o, out) => { const g = o.geometry;
    if (o.isSprite) { out.center.setFromMatrixPosition(o.matrixWorld); out.radius = Math.max(o.scale.x, o.scale.y) * 1.5; return true; } if (!g || !g.attributes.position) return false; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere;
    if (o.isInstancedMesh) { out.makeEmpty(); const A = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { M.fromArray(A, i * 16); if (M.elements[0] === 0 && M.elements[1] === 0 && M.elements[5] === 0) continue; S2.copy(b).applyMatrix4(M); out.union(S2); } if (out.isEmpty()) return false; } else out.copy(b); out.applyMatrix4(o.matrixWorld); return true; };
  /* 3.5cm보다 작은 것의 그림자는 보이지 않으니 끈다. 다시 움직이거나 커지면 되돌린다 */ const untiny = m => { if (m.tiny !== null) { for (const q of m.tiny) q.castShadow = true; m.tiny = null; } };
  function bound(o, m) {
    untiny(m); const T = []; o.updateMatrixWorld(true); B.makeEmpty(); m.cast = false; let any = false; o.traverse(q => { if (!sphereOf(q, S)) return; any = true; if (q.castShadow) { if (S.radius < .035 && !q.isSkinnedMesh) T.push(q); else m.cast = true; } v0.setScalar(S.radius); B.expandByPoint(ax.copy(S.center).add(v0)); B.expandByPoint(ax.copy(S.center).sub(v0)); });
    if (!any) { m.r = 0; m.ok = true; return; } if (o.children.length) { B.getCenter(v0); m.r = B.getSize(ax).length() / 2; } else { v0.copy(S.center); m.r = S.radius; } m.x = v0.x; m.y = v0.y; m.z = v0.z;
    if (!(m.r < 1e6)) { m.kind = o.children.length ? BOX : FREE; return; } if (m.r > UNIT && o.children.length) { m.kind = BOX; m.ok = true; return; }
    if (T.length) { for (const q of T) q.castShadow = false; m.tiny = T; } m.ok = true;
  }

  /* ---------- 큰 덩어리 조각내기 ---------- */
  const tris = o => { const g = o.geometry, p = g.attributes.position; return p ? (g.index ? g.index.count : p.count) / 3 * (o.isInstancedMesh ? o.count : 1) : 0; };
  function piece(o, m) {
    const g = o.geometry, mt = o.material, A = g.attributes; if (Array.isArray(mt) || mt.transparent || o.isSkinnedMesh || g.morphAttributes.position || g.drawRange.count !== Infinity || !A.position) return null; for (const k in A) if (A[k].isInstancedBufferAttribute) return null;
    const tri = (g.index ? g.index.count : A.position.count) / 3; if (!sphereOf(o, S) || !(S.radius > (o.isInstancedMesh ? 14 : 60)) || S.radius > 5000) return null;
    const R = [], map = new Map(), e = o.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]) || 1, sz = Math.min(110, Math.max(18, S.radius / 3.6)) / sc, put = (x, z, i) => { const k = Math.floor(x / sz) + ',' + Math.floor(z / sz); let L = map.get(k); if (!L) map.set(k, L = []); L.push(i); };
    if (o.isInstancedMesh) { const T = o.instanceMatrix.array, K = o.instanceColor && o.instanceColor.array; if (!g.boundingSphere) g.computeBoundingSphere(); for (let i = 0; i < o.count; i++) { const j = i * 16; if (T[j] === 0 && T[j + 1] === 0 && T[j + 5] === 0) continue; put(T[j + 12], T[j + 14], i); } if (map.size < 3) return null;
      for (const L of map.values()) { const q = new THREE.InstancedMesh(g, mt, L.length), D = q.instanceMatrix.array, C = K && new Float32Array(L.length * 3); q.boundingSphere = new THREE.Sphere().makeEmpty(); L.forEach((i, n) => { for (let k = 0; k < 16; k++) D[n * 16 + k] = T[i * 16 + k]; if (C) for (let k = 0; k < 3; k++) C[n * 3 + k] = K[i * 3 + k]; q.boundingSphere.union(S2.copy(g.boundingSphere).applyMatrix4(M.fromArray(T, i * 16))); }); if (C) q.instanceColor = new THREE.InstancedBufferAttribute(C, 3); q.boundingSphere.radius += .3; R.push(q); } }
    else { const V = A.position, I = g.index, at = i => I ? I.getX(i) : i; for (let t = 0; t < tri; t++) { const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2); put((V.getX(a) + V.getX(b) + V.getX(c)) / 3, (V.getZ(a) + V.getZ(b) + V.getZ(c)) / 3, t); } if (map.size < 3) return null;
      for (const L of map.values()) { const h = new THREE.BufferGeometry(), N = new (V.count > 65535 ? Uint32Array : Uint16Array)(L.length * 3); B.makeEmpty(); L.forEach((t, n) => { for (let k = 0; k < 3; k++) { const i = N[n * 3 + k] = at(t * 3 + k); B.expandByPoint(v0.fromBufferAttribute(V, i)); } }); for (const k in A) h.setAttribute(k, A[k]); h.setIndex(new THREE.BufferAttribute(N, 1)); h.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); h.boundingSphere.radius += 1; R.push(new THREE.Mesh(h, mt)); } }
    for (const q of R) { own(q); q.visible = false; q.matrixWorld = o.matrixWorld; } stat.cut += R.length; return { L: R, mt, c: null, r: null, ro: null }; }
  function unpiece(m) { const s = new Set(m.cut.L); X.children = X.children.filter(q => !s.has(q)); for (const q of m.cut.L) { q.parent = null; if (q.isInstancedMesh) q.dispose(); else { /* 꼭짓점은 원래 것과 같이 쓰므로 번호표만 버린다 */ q.geometry.attributes = {}; q.geometry.dispose(); } } stat.cut -= m.cut.L.length; m.cut = null; }
  function pieces(o, m, ch) { /* 바뀐 덩어리는 원래대로 그리다가 한동안 그대로면 다시 나눈다 */
    if (ch) { if (m.cut && m.cut !== 1) { unpiece(m); m.need = Math.min(600, m.need * 4); } m.cut = null; return false; } if (m.cut === 1) return false; if (m.cut && o.geometry.drawRange.count !== Infinity) { unpiece(m); return false; } if (!m.cut) { if (tris(o) < 8000) { m.cut = 1; return false; } if (m.still < 20 + m.need || budget < 120) return false; budget -= 120; m.cut = piece(o, m) || 1; if (m.cut === 1) return false; }
    const k = m.cut; if (k.mt !== o.material || k.c !== o.castShadow || k.r !== o.receiveShadow || k.ro !== o.renderOrder) { k.mt = o.material; k.c = o.castShadow; k.r = o.receiveShadow; k.ro = o.renderOrder; for (const q of k.L) { q.material = k.mt; q.castShadow = k.c; q.receiveShadow = k.r; q.renderOrder = k.ro; } }
    for (const q of k.L) { q.visible = true; hide.push(q); } o.visible = false; hide.push(o); return true; }

  /* ---------- 가만히 있는 작은 물건 묶기 ---------- */
  const VMAX = 9000, BC = 18, pool = new Map(), ready = new Set(), batches = new Set(), none = THREE.Object3D.prototype, N3 = new THREE.Matrix3(), pend = [];
  const plain = t => !!t && !t.transparent && t.visible && !(t.transmission > 0) && !t.wireframe && !t.isShaderMaterial;
  function fits(o) { const t = o.material, g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !g || !t || o.renderOrder !== 0 || o.layers.mask !== 1 || !o.frustumCulled || o.customDepthMaterial || o.onBeforeRender !== none.onBeforeRender || o.onAfterRender !== none.onAfterRender) return false; if (Array.isArray(t)) { if (!g.groups.length || g.groups.length > 12) return false; for (const p of g.groups) if (!plain(t[p.materialIndex])) return false; } else if (!plain(t)) return false;
    const A = g.attributes; if (!A.position || !A.normal || A.tangent || A.position.count > 3000 || g.drawRange.start !== 0 || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) return false; for (const k in A) if (A[k].isInterleavedBufferAttribute || A[k].isInstancedBufferAttribute || A[k].count !== A.position.count) return false; return Math.abs(o.matrixWorld.determinant()) > 1e-12; }
  const vers = g => { let n = g.index ? g.index.version : 0; for (const k in g.attributes) n += g.attributes[k].version; return n; };
  function put(e) { let p = pool.get(e.k); if (!p) pool.set(e.k, p = { L: new Set(), t: 0 }); p.L.add(e); p.t = frame; if (e.G || p.L.size > 1) ready.add(e.k); }
  function offer(q, m) { /* 이 물건 속의 묶을 수 있는 것들을 재질·자리별 기다림 줄에 세운다 */
    const L = []; let all = 0; const w = o => { if (!o.visible) return; if (o.geometry || o.isSprite) { all++; if (fits(o) && sphereOf(o, S) && S.radius < 7) { const A = o.geometry.attributes, k = [+o.castShadow, +o.receiveShadow, Math.floor(S.center.x / BC), Math.floor(S.center.z / BC), ...Object.keys(A).sort().map(k => k + A[k].itemSize + A[k].array.constructor.name + (A[k].normalized ? 'n' : ''))].join(), one = { ne: 0, nb: 0 }, add = (t, G) => { one.ne++; L.push({ o, m, one, t, G, b: null, x: S.center.x, y: S.center.y, z: S.center.z, r: S.radius, k: t.id + ',' + k }); };
      if (Array.isArray(o.material)) { /* 면마다 재질이 다른 상자: 같은 재질을 쓰는 면끼리 나눠 묶는다 */ const by = new Map(); for (const g of o.geometry.groups) { const t = o.material[g.materialIndex]; if (!by.has(t)) by.set(t, []); by.get(t).push(g); } for (const [t, G] of by) add(t, G); } else add(o.material, null); } } for (const c of o.children) w(c); }; w(q);
    m.bt = { L, all, n: 0 }; for (const e of L) put(e); }
  function leave(m, hard) { const L = m.bt.L; m.bt = null; if (hard) m.bad++; for (const e of L) { if (e.b) loose(e.b); const p = pool.get(e.k); if (p) { p.L.delete(e); if (!p.L.size) pool.delete(e.k); } } }
  function loose(b) { batches.delete(b); for (const e of b.L) { e.b = null; if (e.one.nb-- === e.one.ne && e.m.bt) e.m.bt.n--; if (e.m.bt) put(e); } const i = X.children.indexOf(b.o); if (i >= 0) X.children.splice(i, 1); b.o.parent = null; b.o.geometry.dispose(); stat.tied -= b.L.length; stat.packs--; }
  function cut(e) { /* 쓰는 꼭짓점만 추린다: e.V 원래 번호, e.I 새 번호로 적은 세모 */ if (e.V) return e.V.length; const g = e.o.geometry, X = g.index ? g.index.array : null, c = g.attributes.position.count, N = new Int32Array(c).fill(-1), V = [], I = [], R = e.G || [{ start: 0, count: X ? g.index.count : c }]; for (const q of R) for (let i = q.start, n = Math.min(q.start + q.count, X ? g.index.count : c); i < n; i++) { const a = X ? X[i] : i; if (N[a] < 0) { N[a] = V.length; V.push(a); } I.push(N[a]); } e.V = V; e.I = I; return V.length; }
  function tie(p) { /* 자리·법선을 미리 옮겨 적어 한 덩어리로 만든다 */
    const L = []; let nv = 0, ni = 0; for (const e of p.L) { const c = cut(e); if (nv + c > VMAX && L.length) continue; L.push(e); nv += c; ni += e.I.length; } if (L.length < 2 && !L[0].G) return; for (const e of L) p.L.delete(e);
    const f = L[0].o, FA = f.geometry.attributes, h = new THREE.BufferGeometry(), O = new THREE.Vector3(L[0].x, L[0].y, L[0].z), D = {}; for (const k in FA) D[k] = new FA[k].array.constructor(nv * FA[k].itemSize); const I = new Uint16Array(ni); let v = 0, n = 0; S.makeEmpty();
    for (const e of L) { const g = e.o.geometry, A = g.attributes, V = e.V, c = V.length, W = e.o.matrixWorld, E = W.elements, P0 = A.position.array, N0 = A.normal; N3.getNormalMatrix(W); const T = N3.elements;
      for (const k in A) { const a = A[k], s = a.itemSize; if (k === 'position') { const d = D.position; for (let q = 0, j = v * 3; q < c; q++, j += 3) { const i = V[q] * 3, x = P0[i], y = P0[i + 1], z = P0[i + 2]; d[j] = E[0] * x + E[4] * y + E[8] * z + E[12] - O.x; d[j + 1] = E[1] * x + E[5] * y + E[9] * z + E[13] - O.y; d[j + 2] = E[2] * x + E[6] * y + E[10] * z + E[14] - O.z; } }
        else if (k === 'normal') { for (let i = 0; i < c; i++) { v0.fromBufferAttribute(N0, V[i]); const x = v0.x, y = v0.y, z = v0.z; v0.set(T[0] * x + T[3] * y + T[6] * z, T[1] * x + T[4] * y + T[7] * z, T[2] * x + T[5] * y + T[8] * z).normalize(); if (D.normal instanceof Float32Array) { const j = (v + i) * 3; D.normal[j] = v0.x; D.normal[j + 1] = v0.y; D.normal[j + 2] = v0.z; } else { const q = 2 ** (8 * D.normal.BYTES_PER_ELEMENT - 1) - 1, j = (v + i) * s; D.normal[j] = Math.round(v0.x * q); D.normal[j + 1] = Math.round(v0.y * q); D.normal[j + 2] = Math.round(v0.z * q); } } }
        else { const d = D[k], f = a.array; for (let i = 0; i < c; i++) for (let q = 0; q < s; q++) d[(v + i) * s + q] = f[V[i] * s + q]; } }
      const G = e.I, fl = W.determinant() < 0; for (let i = 0; i < G.length; i += 3) { const a = G[i], b = G[i + 1], d = G[i + 2]; I[n++] = v + a; I[n++] = v + (fl ? d : b); I[n++] = v + (fl ? b : d); } v += c; e.V = e.I = null; S2.center.set(e.x, e.y, e.z); S2.radius = e.r; S.union(S2); }
    for (const k in FA) h.setAttribute(k, new THREE.BufferAttribute(D[k], FA[k].itemSize, FA[k].normalized)); h.setIndex(new THREE.BufferAttribute(I, 1)); h.boundingSphere = new THREE.Sphere(S.center.clone().sub(O), S.radius + .2);
    const o = own(new THREE.Mesh(h, L[0].t)); o.visible = false; o.castShadow = f.castShadow; o.receiveShadow = f.receiveShadow; o.matrixWorld.makeTranslation(O.x, O.y, O.z); const m = new Meta(); m.x = S.center.x; m.y = S.center.y; m.z = S.center.z; m.r = S.radius; m.cast = o.castShadow;
    const b = { o, m, L, U: [...new Set(L.map(e => e.m))], mt: L[0].t, c: o.castShadow, r: o.receiveShadow, g: L.map(e => vers(e.o.geometry)) }; for (const e of L) { e.b = b; if (++e.one.nb === e.one.ne) e.m.bt.n++; } batches.add(b); stat.tied += L.length; stat.packs++; }
  function packs() { /* 묶인 것이 모두 제자리에 보이는지 먼저 확인하고, 그대로일 때만 한 덩어리로 그린다 */
    const slow = frame % 64; let no = 0; for (const b of batches) { let ok = !b.mt.transparent && b.mt.visible; if (ok) for (const u of b.U) if (u.seen !== frame) { ok = false; if (u.bt) gone.push(u); } if (ok) for (let i = 0, L = b.L; i < L.length; i++) { const e = L[i], o = e.o; if (e.G ? !e.G.every(g => o.material[g.materialIndex] === b.mt) : o.material !== b.mt) { ok = false; gone.push(e.m); } else if (o.castShadow !== b.c || o.receiveShadow !== b.r) { ok = false; gone.push(L[i].m); } } if (ok && (++no & 63) === slow) for (let i = 0; i < b.L.length; i++) if (vers(b.L[i].o.geometry) !== b.g[i]) { ok = false; gone.push(b.L[i].m); } if (!ok && b.mt.transparent) for (const e of b.L) gone.push(e.m); }
    for (const u of gone) if (u.bt) { leave(u, true); u.still = 0; } gone.length = 0;
    for (const b of batches) { b.o.visible = true; hide.push(b.o); see(b.o, b.m); for (const e of b.L) if (e.m.bt.n !== e.m.bt.all) { if (e.o.visible && e.one.nb === e.one.ne) { e.o.visible = false; hide.push(e.o); } } }
    for (const q of pend) { const m = q.__lean; if (m.bt && m.bt.n === m.bt.all) { q.visible = false; hide.push(q); } else see(q, m); } pend.length = 0;
    /* 새로 묶는 일은 한 장면에 3ms쯤만 */ if (ready.size && budget > 0) { const t0 = performance.now(); for (const key of ready) { const p = pool.get(key); if (!p) { ready.delete(key); continue; } if (frame - p.t < 12) continue; ready.delete(key); if (!p.L.size) { pool.delete(key); continue; } if (p.L.size < 2 && !p.L.values().next().value.G) continue; const n = p.L.size; tie(p); if (!p.L.size) pool.delete(key); else if (p.L.size < n) { p.t = frame; ready.add(key); } if (performance.now() - t0 > 3) break; } } }
  const gone = [];

  /* 납작하고 투명한 것은 앞뒤를 두 번 그릴 까닭이 없다(한쪽만 보이므로 그림은 같다). 같은 재질을 쓰는 것이 모두 납작할 때만 */
  function flat() { const ok = new Map(); scene.traverse(o => { if (!o.material || !o.geometry) return; for (const t of Array.isArray(o.material) ? o.material : [o.material]) { if (!t.transparent || t.side !== THREE.DoubleSide || t.forceSinglePass || ok.get(t) === false) continue; const g = o.geometry; let f = !o.isInstancedMesh && !o.isSkinnedMesh && !!g.attributes.position && !g.morphAttributes.position; if (f) { if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox.getSize(v0); f = Math.min(s.x, s.y, s.z) < 1e-4; } ok.set(t, f); } }); let n = 0; for (const [t, f] of ok) if (f) { t.forceSinglePass = true; t.needsUpdate = true; n++; } stat.flat = n; }

  /* ---------- 한 장면 ---------- */
  let K = 1, tying = true, low = -30, lx = 1e9, lz = 0, sub = false, shOn = false, sx = 0, sy = 0, sz = 0;
  function walk(o, pv) {
    const c = o.children; for (let i = 0, n = c.length; i < n; i++) { const q = c[i]; if (!q.visible) continue; const m = meta(q); if (m.kind === 0) sort(q, m);
      if (m.kind !== ONE) { structed = false; const ch = own1(q, m, pv); if (structed && ch && m.n >= 0 && m.kind === FREE && m.n > 0) sort(q, m); if (q.isPointLight) lights.push(q); if (m.n) walk(q, m.v); continue; }
      structed = false; sig = 0; let ch = upd(q, pv); if (m.sg !== sig) { m.sg = sig; ch = true; } if (ch && m.bt) leave(m, true); if (structed) { sort(q, m); if (m.kind !== ONE) { walkOne(q, m); continue; } }
      if (ch) { m.still = 0; untiny(m); if (m.ok) { m.ok = false; m.need = Math.min(240, m.need * 2); } } else m.still++; if (ch && m.cut) pieces(q, m, true);
      if (sub) continue; if (q.isMesh && !m.n && (ch || m.still > 20) && pieces(q, m, ch)) continue; if (!m.ok) { if (m.still < m.need || budget <= 0) continue; budget--; bound(q, m); if (m.kind !== ONE) continue; }
      m.seen = frame; if (m.bt === null) { if (m.still > 24 + m.need && m.bad < 6 && tying && budget > 0) { budget -= 2; offer(q, m); } see(q, m); } else if (m.bt.n > 0 && m.bt.n === m.bt.all) pend.push(q); else see(q, m); } }
  /* 방금 빛이 들어오거나 해서 나눠 보기로 바뀐 묶음 */ function walkOne(q, m) { if (q.isPointLight) lights.push(q); walk(q, m.v); }
  function see(q, m) {
    const dx = m.x - P.x, dy = m.y - P.y, dz = m.z - P.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), r = m.r; if (d < r + .5) return;
    if (r * K < .5 * (d - r)) { q.visible = false; hide.push(q); stat.small++; return; }
    let sh = false; if (shOn && m.cast) { const a = m.x - sx, b = m.y - sy, c = m.z - sz, t = a * ax0.x + b * ax0.y + c * ax0.z, R = 60 + r; sh = a * a + b * b + c * c - t * t < R * R && falls(m, r); }
    S.center.set(m.x, m.y, m.z); S.radius = r + .3; if (!F.intersectsSphere(S)) { if (!sh) { q.visible = false; hide.push(q); stat.out++; } } }
  const ax0 = new THREE.Vector3();
  /* 그림자가 떨어지는 길(물체에서 땅 아래까지)이 화면 안을 지나는지 */
  function falls(m, r) { const L = ax0.y < .03 ? 140 : Math.min(140, Math.max(2, (m.y + r - low) / ax0.y)), x = m.x - ax0.x * L, y = m.y - ax0.y * L, z = m.z - ax0.z * L, R = -(r + .3), p = F.planes;
    for (let i = 0; i < 6; i++) { const n = p[i].normal, w = p[i].constant; if (n.x * m.x + n.y * m.y + n.z * m.z + w < R && n.x * x + n.y * y + n.z * z + w < R) return false; } return true; }
  function lamps() { /* 화면에 닿는 점광원만 남기고 빈자리는 꺼진 전등으로 채운다 */
    const on = []; for (const l of lights) { const d = l.distance; let ok = l.intensity > 0; if (ok && d > 0) { S.center.setFromMatrixPosition(l.matrixWorld); S.radius = d; ok = F.intersectsSphere(S); } if (ok) on.push(l); else { l.visible = false; hide.push(l); } } stat.lights = on.length;
    while (slots < on.length) slots += 4; for (let i = 0, n = Math.min(idle.length, slots - on.length); i < n; i++) { idle[i].visible = true; hide.push(idle[i]); } }
  function setCam(cam) { if (cam.parent === null && cam.matrixWorldAutoUpdate) cam.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); P.setFromMatrixPosition(cam.matrixWorld); const e = cam.matrixWorld.elements; Z.set(-e[8], -e[9], -e[10]).normalize(); }
  const back = () => { for (let i = 0; i < hide.length; i++) { const o = hide[i]; o.visible = o.parent !== X; } hide.length = 0; };
  /* 숨은 것도 가끔은 제자리를 계산해 둔다(카메라가 벽에 막히는지 볼 때 쓴다) */ let turn = 0; function rest() { const c = scene.children, n = Math.min(c.length, 60); for (let i = 0; i < n; i++) { turn = (turn + 1) % c.length; if (!c[turn].visible) c[turn].updateMatrixWorld(); } }

  let raw = false, was = false; function draw(cam = camera, part = false, bare = false) {   /* bare: 그림자를 새로 그리지 않는다. 맨 처음 한 장은 전등 수가 아직 안 정해져 그림자 셰이더를 한 벌 더 만들기 때문에, 로딩 화면에 가려진 첫 장에만 쓴다 */
    if (raw) { scene.matrixWorldAutoUpdate = true; if (!part) renderer.shadowMap.autoUpdate = true; renderer.render(scene, cam); scene.matrixWorldAutoUpdate = false; return; } // 견주어 볼 때 쓰는 예전 방식
    sub = part; if (!part) { frame++; budget = 240; stat.small = stat.out = 0; } lights.length = 0; if (full) { full = false; flat(); scene.matrixWorldAutoUpdate = true; scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; } else if (!part) rest();
    setCam(cam); K = canvas.height / 2 * cam.projectionMatrix.elements[5]; const sm = renderer.shadowMap; shOn = sun.castShadow && sun.visible;
    /* 그림자를 몇 장면에 한 번만 그릴 때도, 막 켜졌거나 장면이 바뀌어 멀리 옮겨 갔으면 바로 그린다. 꺼져 있을 때 부탁해 두면 문명님 집 문 너머의 그림자를 엉뚱한 자리로 덮으므로 부탁하지 않는다 */
    if (!part) { if (every > 1) { const p = sun.target.position; sm.autoUpdate = false; if (shOn && (!was || frame % every === 0 || Math.abs(p.x - sx) + Math.abs(p.z - sz) > 3)) sm.needsUpdate = true; } else sm.autoUpdate = true; was = shOn; if (bare) { sm.autoUpdate = sm.needsUpdate = was = false; } }
    if (shOn) { sx = sun.target.position.x; sy = sun.target.position.y; sz = sun.target.position.z; ax0.copy(sun.position).sub(sun.target.position).normalize(); if (Math.abs(sx - lx) + Math.abs(sz - lz) > 4) { lx = sx; lz = sz; low = sy; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) low = Math.min(low, ground(sx + i * 8, sz + j * 8)); low -= 3; } }
    const dark = SOFT && !sun.castShadow && sun.visible, rad = sun.shadow.radius, au = sm.autoUpdate, nu = sm.needsUpdate;
    try { walk(scene, 0); if (!part) packs(); lamps(); scene.children.push(X); if (dark) { sun.castShadow = true; sun.shadow.radius = -1; sm.autoUpdate = sm.needsUpdate = false; } renderer.render(scene, cam); } finally { if (dark) { sun.castShadow = false; sun.shadow.radius = rad; sm.autoUpdate = au; sm.needsUpdate = nu; } if (scene.children[scene.children.length - 1] === X) scene.children.pop(); if (!part) stat.hid = hide.length; back(); }
    if (!part) { stat.calls = renderer.info.render.calls; stat.tris = renderer.info.render.triangles; } }

  /* 같은 셰이더를 쓰게 될 재질끼리 같은 이름표를 준다(three.js가 셰이더를 고를 때 보는 것들) */
  const MAPS = ['map', 'matcap', 'envMap', 'normalMap', 'bumpMap', 'displacementMap', 'emissiveMap', 'metalnessMap', 'roughnessMap', 'alphaMap', 'aoMap', 'lightMap', 'gradientMap', 'specularMap', 'clearcoatMap', 'transmissionMap'], NUMS = ['alphaTest', 'clearcoat', 'transmission', 'sheen', 'iridescence', 'anisotropy'];
  /* book: 한 번 훑는 동안 재질 이름표를 적어 두는 곳(물건 3만 개가 재질 4천 개를 나눠 쓴다) */
  function kind(t, o, book) { const g = o.geometry, A = g.attributes; let k = book && book.get(t); if (k === undefined) { k = tag(t); if (book) book.set(t, k); }
    return k + '|' + [!!A.tangent, A.color ? A.color.itemSize : 0, !!A.uv, o.isInstancedMesh ? 1 + (o.instanceColor ? 1 : 0) : 0, !!o.isSkinnedMesh, Object.keys(g.morphAttributes).join() + (g.morphAttributes.position ? g.morphAttributes.position.length : ''), !!o.isPoints].join(); }
  /* 이름표가 같을 물건을 빨리 알아보는 숫자(재질마다 견준다). 모양이 바뀌는 것(morph)은 언제나 자세히 본다 */ const shape = o => { const g = o.geometry, A = g.attributes; for (const _ in g.morphAttributes) return -1; return (A.tangent ? 1 : 0) | (A.uv ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.isPoints ? 8 : 0) | (o.isInstancedMesh ? o.instanceColor ? 32 : 16 : 0) | (o.castShadow && o.isMesh && !o.customDepthMaterial ? 64 : 0) | (A.color ? A.color.itemSize << 7 : 0); };
  function tag(t) { let k = t.type + (t.isShaderMaterial ? t.vertexShader.length + '/' + t.fragmentShader.length + '/' + t.uuid : '') + '|' + t.customProgramCacheKey() + '|' + (t.defines ? Object.entries(t.defines).join() : '') + '|'; for (const n of MAPS) { const x = t[n]; k += x ? 1 + (x.channel || 0) + (x.isVideoTexture ? 'v' : '') : 0; } for (const n of NUMS) k += t[n] > 0 ? 1 : 0;
    return k + '|' + [t.side, t.transparent, t.forceSinglePass, t.blending, t.premultipliedAlpha, t.vertexColors, t.flatShading, t.fog, t.toneMapped, t.dithering, t.alphaToCoverage, t.sizeAttenuation, t.normalMapType, t.combine].join(); }

  /* 그림자를 그릴 때 쓰는 재질(three.js의 getDepthMaterial과 같은 모양). 물체에 이 재질을 입힌 것처럼 보이는 그림자를 만들어 셰이더를 미리 맡긴다 */
  const deeps = new Map(); let small = null; function deep(o, m) { const a = m.alphaTest > 0, side = m.shadowSide !== null ? m.shadowSide : [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side], k = [side, m.map ? 1 + (m.map.channel || 0) : 0, a, m.alphaMap ? 1 : 0].join(); let d = deeps.get(k);
    if (!d) deeps.set(k, d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest })); return Object.create(o, { material: { value: d }, shade: { value: true } }); }

  /* 셰이더 미리 만들기: 새 셰이더를 두어 개씩만 맡기고, 다 되면 다음으로 넘어간다. 화면에 보이는 것부터, 숨어 있는 것(뒤에 나올 장면)까지 모두 */
  const veil = () => !!(window.LD && window.LD.on && !window.LD.closing);   /* 로딩 화면이 가리고 있을 때: 멈칫해도 안 보이니 한 번에 많이 맡긴다 */
  /* near: 지금 보이는 것만 준비한다(로딩 화면을 걷기 전). hurry()가 참이면 이야기를 시작하려고 기다리는 중이니 많이씩 맡긴다 */
  let warming = false, haste = false; const seen = new Set(), asked = new WeakSet(), many = () => haste || veil(), hall = () => document.body.classList.contains('lobby'); async function warm(root = scene, near = false) {
    const all0 = root === scene, lock = all0 && !near; if (lock) { if (warming) return; warming = true; } const A = [], C = [], T = { isScene: true, get environment() { return scene.environment; }, get fog() { return now && now.shade ? null : scene.fog; }, get overrideMaterial() { return null; }, traverseVisible(f) { bulbs.forEach(f); } }; let bulbs = [], now = null; const box = { traverse(f) { f(now); }, traverseVisible() { } };
    const nap = ms => new Promise(r => setTimeout(r, ms)); if (seen.slots !== slots) { seen.clear(); seen.slots = slots; }
    /* 물건을 다 훑는 데 느린 휴대폰은 0.5초가 걸린다. 화면이 보일 때는 조금씩 나눠 훑는다(그리는 틈에 한 번씩만 끼어들 수 있어서 너무 잘게 나누면 몇 초씩 밀린다) */
    { const st = [[root, true]], book = new Map(), once = new Map(); let t = performance.now(); while (st.length) { let [o, v] = st.pop(); v = v && o.visible; if (near && !v) continue; if (o.material && o.geometry) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const b = shape(o); if (b >= 0) { let z = once.get(m); if (!z) once.set(m, z = []); if (z.includes(b)) continue; z.push(b); } const k = kind(m, o, book); if (!seen.has(k)) { seen.add(k); (v ? A : C).push(o); }
        if (o.castShadow && o.isMesh && !o.customDepthMaterial) { const s = deep(o, m), q = 'S' + kind(s.material, s, book); if (!seen.has(q)) { seen.add(q); (v ? A : C).push(s); } } } for (let i = o.children.length - 1; i >= 0; i--) st.push([o.children[i], v]); if (all0 && !many() && performance.now() - t > (hall() ? 24 : 8)) { await nap(0); t = performance.now(); } } }
    const L = A.concat(C), all = renderer.info.programs;
    try { for (let i = 0; i < L.length;) { if (gl.isContextLost()) return; const n = all.length, on = sun.castShadow; bulbs = []; scene.traverseVisible(o => { if (o.isLight && !o.isPointLight) bulbs.push(o); }); while (bulbs.length && bulbs.filter(l => l.isPointLight).length < slots) bulbs.push(idle[bulbs.length % idle.length]); sun.castShadow = true; const t = performance.now();
        try { while (i < L.length && all.length < n + (near ? 400 : many() ? 48 : hall() ? 5 : 2) && performance.now() - t < (near ? 1500 : many() ? 160 : hall() ? 12 : 5)) { now = L[i++]; if (now.parent || !all0) { if (now.shade) { const r = renderer.getRenderTarget(); renderer.setRenderTarget(small || (small = new THREE.WebGLRenderTarget(4, 4))); try { renderer.compile(box, camera, T); } finally { renderer.setRenderTarget(r); } } else renderer.compile(box, camera, T); } } } catch (e) { stat.bad = (stat.bad || 0) + 1; } finally { sun.castShadow = on; }
        if (all0) stat.warm = i + '/' + L.length; if (near && i < L.length) await nap(0); else if (all.length > n || near) { /* 다 된 것은 처음 그릴 때 할 확인(값 자리 묻기)도 기다리는 동안 미리 해 둔다 */ let left = all.filter(p => !asked.has(p)); for (let k = 0, m = many() ? 1500 : 400; k < m && left.length; k++) { let u = performance.now(); for (const p of left) { if (!p.isReady()) continue; asked.add(p); p.getUniforms(); p.getAttributes(); if (performance.now() - u > (many() ? 40 : hall() ? 12 : 5)) break; } left = left.filter(p => !asked.has(p)); if (left.length) await nap(many() || hall() ? 8 : 25); } await nap(many() ? 0 : hall() ? 4 : 120); } else await nap(many() ? 0 : hall() ? 4 : 30); } }
    finally { if (lock) warming = false; } return L.length; }
  /* 그래픽이 끊겼다가 돌아오면 셰이더 기록을 버리고 새로 시작한다 */ canvas.addEventListener('webglcontextrestored', () => { seen.clear(); full = true; });
  /* 개수만 바꾼 풀은 곧 멈출 것이니 오래 기다리지 않고 다시 나눈다 */
  const calm = o => { const m = o.__lean; if (m) m.need = 1; };
  return { draw, warm, get haste() { return haste; }, set haste(v) { haste = v; }, stat, off, calm, reset() { full = true; }, get every() { return every; }, set every(v) { every = v; }, get slots() { return slots; }, get tie() { return tying; }, set tie(v) { tying = v; }, get raw() { return raw; }, set raw(v) { raw = v; } };
}

/* ================= 물건을 빨리 만들기 =================
   게임을 열 때 같은 모양(사람 팔다리, 둥근 상자, 돌 …)을 수천 번 처음부터 다시 계산하느라 느린 휴대폰은 몇 초씩 걸렸다.
   한 번 만든 모양은 숫자만 베껴 쓰고, 빛 방향·옮기기 계산은 같은 순서로 배열에서 바로 한다. 결과는 three.js가 만든 것과 한 자리도 다르지 않다. */
export function shapes(Rounded) {
  const N = { ...THREE }; let book = new Map();
  const quick = (T, first) => { const name = T.name, F = function (...a) { if (!book) return new T(...a); const k = name + a.join(), c = book.get(k);
      if (c && c !== 1) { const g = Reflect.construct(THREE.BufferGeometry, [], T); g.type = c.type; g.parameters = { ...c.par }; if (c.idx) g.setIndex(new THREE.BufferAttribute(c.idx.slice(), 1)); for (const [n, s, z] of c.at) g.setAttribute(n, new THREE.BufferAttribute(s.slice(), z)); for (const q of c.gr) g.addGroup(q.start, q.count, q.materialIndex); return g; }
      const g = new T(...a); if (!c && !first) book.set(k, 1); else book.set(k, { type: g.type, par: { ...g.parameters }, idx: g.index && g.index.array.slice(), at: Object.entries(g.attributes).map(([n, t]) => [n, t.array.slice(), t.itemSize]), gr: g.groups.map(q => ({ ...q })) }); return g; };
    F.prototype = T.prototype; Object.setPrototypeOf(F, T); return F; };
  for (const n of ['BoxGeometry', 'CylinderGeometry', 'SphereGeometry', 'CapsuleGeometry', 'IcosahedronGeometry', 'TorusGeometry']) N[n] = quick(THREE[n], false);
  const plain = t => t && !t.isInterleavedBufferAttribute && !t.normalized && t.itemSize === 3 && t.array instanceof Float32Array, B = THREE.BufferGeometry.prototype, A = THREE.BufferAttribute.prototype, cv = B.computeVertexNormals, m4 = A.applyMatrix4, nm = A.applyNormalMatrix;
  B.computeVertexNormals = function () { const p = this.attributes.position, ix = this.index; let n = this.attributes.normal; if (!plain(p) || n && (!plain(n) || n.count < p.count) || (ix ? ix.count : p.count) % 3 || ix && ix.isInterleavedBufferAttribute) return cv.call(this);
    if (!n) this.setAttribute('normal', n = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); else n.array.fill(0); const P = p.array, Q = n.array, I = ix && ix.array;
    for (let i = 0, l = ix ? ix.count : p.count; i < l; i += 3) { const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3, bx = P[b], by = P[b + 1], bz = P[b + 2], ux = P[c] - bx, uy = P[c + 1] - by, uz = P[c + 2] - bz, vx = P[a] - bx, vy = P[a + 1] - by, vz = P[a + 2] - bz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      if (I) { const ax = Q[a] + x, ay = Q[a + 1] + y, az = Q[a + 2] + z, dx = Q[b] + x, dy = Q[b + 1] + y, dz = Q[b + 2] + z, ex = Q[c] + x, ey = Q[c + 1] + y, ez = Q[c + 2] + z; Q[a] = ax; Q[a + 1] = ay; Q[a + 2] = az; Q[b] = dx; Q[b + 1] = dy; Q[b + 2] = dz; Q[c] = ex; Q[c + 1] = ey; Q[c + 2] = ez; }
      else { Q[a] = Q[b] = Q[c] = x; Q[a + 1] = Q[b + 1] = Q[c + 1] = y; Q[a + 2] = Q[b + 2] = Q[c + 2] = z; } }
    for (let i = 0, l = n.count * 3; i < l; i += 3) { const x = Q[i], y = Q[i + 1], z = Q[i + 2], s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); Q[i] = x * s; Q[i + 1] = y * s; Q[i + 2] = z * s; } n.needsUpdate = true; };
  A.applyMatrix4 = function (m) { if (!plain(this)) return m4.call(this, m); const Q = this.array, [a, b, c, d, e, f, g, h, i, j, k, l, o, p, q, r] = m.elements;
    for (let t = 0, n = this.count * 3; t < n; t += 3) { const x = Q[t], y = Q[t + 1], z = Q[t + 2], w = 1 / (d * x + h * y + l * z + r); Q[t] = (a * x + e * y + i * z + o) * w; Q[t + 1] = (b * x + f * y + j * z + p) * w; Q[t + 2] = (c * x + g * y + k * z + q) * w; } return this; };
  A.applyNormalMatrix = function (m) { if (!plain(this)) return nm.call(this, m); const Q = this.array, [a, b, c, d, e, f, g, h, i] = m.elements;
    for (let t = 0, n = this.count * 3; t < n; t += 3) { const x = Q[t], y = Q[t + 1], z = Q[t + 2], u = a * x + d * y + g * z, v = b * x + e * y + h * z, w = c * x + f * y + i * z, s = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); Q[t] = u * s; Q[t + 1] = v * s; Q[t + 2] = w * s; } return this; };
  return { THREE: N, RoundedBoxGeometry: quick(Rounded, true), /* 다 열린 뒤에는 베껴 둔 것을 버린다(메모리) */ done() { book = null; } };
}

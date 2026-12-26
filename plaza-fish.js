/* 광장 낚시의 물고기: 종류, 크기, 3D 모양. 게임에 있는 물고기 모델(model/fish)을 종마다 몸 비율·색·무늬를 바꿔 쓴다.
   FISH의 차례(0~12)는 서버 play.js와 같아야 한다. 0~3은 예전 것(빙어·붕어·농어·낡은 장화)이라 바꾸지 않는다 */
import * as THREE from 'three';

export const RAR = [['흔함', '#c9ced6'], ['보통', '#8fd58c'], ['드묾', '#80bcff'], ['아주 드묾', '#c7a0ff'], ['전설', '#ffd35a'], ['잡동사니', '#b4a48e']];
/* s: 길이·높이·두께 비율. back·belly: 모델 사진에 곱하는 색(1보다 크면 밝게). pat: 무늬 번호, c: 무늬 색. barb: 수염 */
export const FISH = [
  { n: '빙어', r: 0, lo: 6, hi: 15, s: [1, .66, .72], back: [.7, .85, .95], belly: [1.45, 1.5, 1.55], d: '얼음 아래에서 떼 지어 다니는 작고 말간 물고기예요.' },
  { n: '붕어', r: 0, lo: 10, hi: 40, s: [1, 1.24, 1.1], back: [.78, .6, .28], belly: [1.3, 1.12, .68], d: '연못과 논둑에서 흔히 만나는 누런 물고기예요.' },
  { n: '농어', r: 2, lo: 28, hi: 90, s: [1, .95, 1], back: [.5, .66, .78], belly: [1.25, 1.28, 1.26], pat: 1, c: 0x1d2830, d: '바다와 강이 만나는 곳에서 힘차게 헤엄치는 큰 물고기예요.' },
  { n: '낡은 장화', r: 5, lo: 26, hi: 26, s: [1, 1, 1], d: '누가 물에 빠뜨리고 간 장화예요. 무겁기만 해요.' },
  { n: '피라미', r: 0, lo: 7, hi: 18, s: [1, .8, .82], back: [.45, .82, .72], belly: [1.4, 1.22, 1.18], pat: 3, c: 0xc4578a, d: '맑은 냇물의 장난꾸러기. 옆구리에 분홍 띠가 있어요.' },
  { n: '은어', r: 1, lo: 10, hi: 30, s: [1, .78, .86], back: [.68, .74, .34], belly: [1.4, 1.38, 1.08], pat: 5, c: 0xffc328, d: '섬진강의 맑은 물에서 사는 물고기. 아가미 뒤에 노란 점이 있어요.' },
  { n: '산천어', r: 1, lo: 15, hi: 45, s: [1, .88, .92], back: [.5, .62, .32], belly: [1.35, 1.05, .76], pat: 2, c: 0x1f2a3a, d: '차가운 골짜기 물에 사는 물고기. 옆구리에 둥근 무늬가 줄지어 있어요.' },
  { n: '메기', r: 1, lo: 25, hi: 90, s: [1, .74, 1.14], back: [.3, .26, .18], belly: [1.05, .92, .66], pat: 6, c: 0x15110c, barb: 2, d: '긴 수염으로 바닥을 더듬으며 다니는 밤의 물고기예요.' },
  { n: '잉어', r: 2, lo: 30, hi: 100, s: [1, 1.16, 1.14], back: [.72, .48, .2], belly: [1.4, 1.05, .52], barb: 1, d: '오래 사는 큰 물고기. 힘이 아주 세요.' },
  { n: '뱀장어', r: 2, lo: 35, hi: 110, s: [1, 1, 1], d: '뱀처럼 길고 미끌미끌해요. 잡아도 자꾸 빠져나가려 해요.' },
  { n: '쏘가리', r: 3, lo: 20, hi: 60, s: [1, 1.26, 1.04], back: [1.25, .86, .24], belly: [1.55, 1.25, .62], pat: 4, c: 0x24160a, d: '황금빛 몸에 얼룩무늬가 있는 우리 강의 멋쟁이예요.' },
  { n: '가물치', r: 3, lo: 35, hi: 110, s: [1, .7, 1.02], back: [.34, .38, .2], belly: [.86, .82, .55], pat: 4, c: 0x0b0c07, d: '뱀 무늬를 두른 연못의 사냥꾼이에요.' },
  { n: '황금 잉어', r: 4, lo: 40, hi: 95, s: [1, 1.18, 1.14], back: [3.0, 1.55, .16], belly: [3.2, 2.2, .46], barb: 1, gold: 1, d: '아주 가끔 나타난다는 금빛 잉어. 본 사람은 운이 좋대요.' }];
/* 도감에 세는 것(장화는 물고기가 아니라서 뺀다) */
export const SPECIES = FISH.map((f, i) => i).filter(i => FISH[i].r < 5);
export const josa = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를';
/* 화면에 놓는 길이(m). 6cm도 보이고 1m는 사람만큼 크게 */
export const lenOf = (k, cm) => k === 3 ? .4 : Math.min(1.15, Math.max(.19, .14 + (cm || (FISH[k].lo + FISH[k].hi) / 2) * .0086));
/* 월척: 그 종에서 아주 큰 것 */
export const isBig = (k, cm) => k !== 3 && cm >= FISH[k].lo + (FISH[k].hi - FISH[k].lo) * .84;

/* 꿈틀거림의 시계(모든 물고기가 같이 쓴다) */
export const fishTime = { value: 0 };

const PATTERN = `
varying vec3 vFP; uniform vec3 uBack, uBelly, uPat; uniform float uKind;
float fh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1., 0.)), f.x), mix(fh(i + vec2(0., 1.)), fh(i + vec2(1., 1.)), f.x), f.y); }
float fishPat(){ float x = vFP.x, y = vFP.y, body = smoothstep(.34, .26, x) * smoothstep(-.4, -.32, x);
  if (uKind < .5) return 0.;
  if (uKind < 1.5) { vec2 g = vec2(x, y) * 24., c = floor(g), o = vec2(fh(c + 3.1), fh(c + 7.7)) * .4 + .3; return step(.42, fh(c)) * smoothstep(.3, .16, length(fract(g) - o)) * body * step(-.01, y); }
  if (uKind < 2.5) { float px = mod(x + .5, .094) - .047, e = length(vec2(px / .021, (y + .006) / .05)); return max(smoothstep(1., .65, e) * body, step(.78, fh(floor(vec2(x, y) * 48.))) * step(.03, y) * body * .8); }
  if (uKind < 3.5) return smoothstep(.15, .8, sin(x * 48.)) * smoothstep(.05, -.04, y) * body;
  if (uKind < 4.5) return smoothstep(.5, .6, fn2(vec2(x, y) * 16.) * .65 + fn2(vec2(x, y) * 37.) * .35) * body;
  if (uKind < 5.5) return smoothstep(.062, .024, length(vec2(x - .19, (y + .004) * 1.2)));
  return smoothstep(.45, .72, fn2(vec2(x, y) * 30.)) * smoothstep(.45, .3, x); }`;

/* 모델 사진 위에 등·배 색과 무늬를 입히고, 꼬리를 꿈틀거리게 한다 */
function skin(mat, U) { mat.onBeforeCompile = S => { Object.assign(S.uniforms, U, { uT: fishTime });
    S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 afp; varying vec3 vFP; uniform float uT, uWig;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFP = afp; transformed.z += sin(afp.x * 8. - uT * 10.) * uWig * max(0., .22 - afp.x);');
    S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\n' + PATTERN).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(uBelly, uBack, smoothstep(-.04, .075, vFP.y)); diffuseColor.rgb = mix(diffuseColor.rgb, uPat, fishPat() * .86);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .16; /* 밤에도 색이 보이게 살짝 */'); };
  mat.customProgramCacheKey = () => 'fishskin'; }

/* load(): 게임의 물고기 모델을 { g, mat } 으로 돌려주는 약속 */
export function fishKit(load) {
  let base = null, maps = null, loading = null; const waiting = new Set(), geos = new Map(), mats = new Map(), parts = new Map();
  const ready = () => loading ||= load().then(M => { const g = M.g.clone(); g.computeBoundingBox(); const b = g.boundingBox, L = b.max.x - b.min.x; g.translate(-(b.max.x + b.min.x) / 2, 0, 0); g.scale(1 / L, 1 / L, 1 / L); g.setAttribute('afp', g.attributes.position.clone()); base = g; maps = M.mat; for (const q of waiting) fill(q); waiting.clear(); }).catch(e => { loading = null; console.warn('물고기 모델', e); throw e; });
  const geoOf = k => { let g = geos.get(k); if (g) return g; const f = FISH[k], p = f.s; g = base.clone(); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (k === 7 && x > .18) { const t = Math.min(1, (x - .18) / .22); y *= 1 - .22 * t; z *= 1 + .5 * t; } P.setXYZ(i, x * p[0], y * p[1], z * p[2]); }
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); geos.set(k, g); return g; };
  const matOf = k => { let m = mats.get(k); if (m) return m; const f = FISH[k], U = { uBack: { value: new THREE.Color().setRGB(...f.back) }, uBelly: { value: new THREE.Color().setRGB(...f.belly) }, uPat: { value: new THREE.Color(f.c || 0) }, uKind: { value: f.pat || 0 }, uWig: { value: 0 } };
    m = new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, roughness: f.gold ? .3 : .42, metalness: f.gold ? .3 : .08, emissive: f.gold ? 0x5a3c08 : 0x0c1016 }); m.normalScale.set(.8, -.8); skin(m, U); m.userData.U = U; mats.set(k, m); return m; };
  /* 색을 따로 바꿀 것(굽는 물고기)과 꿈틀거림이 다른 것은 재질을 하나 더 만든다. 셰이더는 같은 것을 쓴다 */
  const own = (k, wig) => { const m = matOf(k).clone(), U = { ...matOf(k).userData.U, uWig: { value: wig } }; skin(m, U); m.userData.U = U; return m; };
  const std = o => new THREE.MeshStandardMaterial(o);
  const add = (G, geo, mat) => { const q = new THREE.Mesh(geo, mat); q.castShadow = true; G.add(q); return q; };
  const part = (key, make) => { let v = parts.get(key); if (!v) parts.set(key, v = make()); return v; };
  /* 뱀장어: 물결 모양의 긴 통 */
  const eelGeo = () => part('eel', () => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3(.5 - t, Math.sin(t * 5) * .012, Math.sin(t * 8.5) * .07 * t)); } const C = new THREE.CatmullRomCurve3(pts), N = 56, R = 10, g = new THREE.TubeGeometry(C, N, 1, R), P = g.attributes.position, col = new Float32Array(P.count * 3), top = new THREE.Color(0x2f3520), bot = new THREE.Color(0xc9b36a), c = new THREE.Color(), o = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { const t = i / N, r = t < .06 ? .016 + t / .06 * .021 : t < .6 ? .037 : .037 * (1 - (t - .6) / .4) + .004; C.getPointAt(t, o); for (let j = 0; j <= R; j++) { const n = i * (R + 1) + j; v.fromBufferAttribute(P, n).sub(o); c.copy(bot).lerp(top, Math.min(1, Math.max(0, v.y * 1.6 + .55))); c.toArray(col, n * 3); v.multiplyScalar(r).add(o); P.setXYZ(n, v.x, v.y, v.z); } } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const fin = new THREE.BufferGeometry(), F = [], I = []; for (let i = 0; i <= 30; i++) { const t = .34 + i / 30 * .66; C.getPointAt(Math.min(1, t), o); const r = t < .6 ? .037 : .037 * (1 - (t - .6) / .4) + .004, h = .022 * Math.sin(Math.min(1, i / 8) * Math.PI / 2); F.push(o.x, o.y + r * .8, o.z, o.x, o.y + r + h, o.z); if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a, a - 1, a + 1); } } fin.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); fin.setIndex(I); fin.computeVertexNormals();
    return { g, fin, eye: new THREE.SphereGeometry(.009, 8, 6), C }; });
  const bootGeo = () => part('boot', () => ({ leg: new THREE.LatheGeometry([[.001, 0], [.15, 0], [.16, .06], [.17, .46], [.2, .5], [.19, .52], [.15, .52], [.14, .46]].map(p => new THREE.Vector2(...p)), 16), foot: new THREE.SphereGeometry(.17, 18, 12).scale(1.75, .82, .95), sole: new THREE.CylinderGeometry(.17, .17, .05, 20).scale(1.75, 1, .97), weed: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.12, .5, .1], [.02, .55, .17], [.13, .4, .19], [.1, .22, .2], [.2, .1, .17]].map(p => new THREE.Vector3(...p))), 20, .018, 5),
    mL: std({ color: 0x7a5a3c, roughness: .55 }), mS: std({ color: 0x17130f, roughness: .8 }), mW: std({ color: 0x3f6a2e, roughness: .9 }) }));
  /* G 안에 길이 1, 머리가 +x인 물고기를 만든다 */
  function build(G, k, wig, cook) {
    if (k === 3) { const b = bootGeo(), H = new THREE.Group(); H.position.y = -.27; const leg = add(H, b.leg, cook ? b.mL.clone() : b.mL); leg.position.x = -.14; const foot = add(H, b.foot, leg.material); foot.position.set(.06, .08, 0); const sole = add(H, b.sole, b.mS); sole.position.set(.06, -.035, 0); add(H, b.weed, b.mW).position.x = -.14; G.add(H); G.userData.mat = leg.material; return; }
    if (k === 9) { const e = eelGeo(), m = std({ vertexColors: true, roughness: .3, metalness: .1, emissive: 0x0a0d06 }), fm = std({ color: 0x3a4226, roughness: .5, side: THREE.DoubleSide }), body = add(G, e.g, m); add(G, e.fin, fm); for (const s of [-1, 1]) { const eye = add(G, e.eye, part('eyeM', () => std({ color: 0x0c0c0e, roughness: .15 }))); eye.position.set(.46, .012, s * .026); } G.userData.mat = m; G.userData.wave = body; return; }
    const m = cook ? own(k, 0) : wig ? own(k, wig) : matOf(k), f = FISH[k]; add(G, geoOf(k), m); G.userData.mat = m; G.userData.U = m.userData.U;
    if (f.barb) { const long = f.barb === 2, bm = part('barb' + k, () => std({ color: f.gold ? 0xd9a62a : 0x2b2118, roughness: .5 })); for (const s of [-1, 1]) for (const [j, q] of (long ? [[[.48, -.02, .05], [.52, .02, .16], [.4, -.03, .24]], [[.46, -.05, .035], [.47, -.13, .09], [.4, -.16, .1]]] : [[[.48, -.04, .025], [.5, -.09, .045], [.47, -.12, .05]]]).entries()) add(G, part('bg' + k + ':' + s + j, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(p => new THREE.Vector3(p[0], p[1] * f.s[1], p[2] * f.s[2] * s))), 10, long && !j ? .007 : .005, 5)), bm); } }
  const fill = G => { if (!G.userData.want) return; const { k, wig, cook } = G.userData.want; G.userData.want = null; G.clear(); build(G, k, wig, cook); G.userData.onFill?.(G); };
  return {
    ready,
    /* 길이 1인 물고기. wig: 꿈틀거림 세기, cook: 색을 따로 바꿀 것. 모델이 아직 없으면 잠깐 은빛 덩어리를 보인다 */
    mesh(k, { wig = 0, cook = false, onFill } = {}) { const G = new THREE.Group(); Object.assign(G.userData, { want: { k, wig, cook }, onFill });
      if (base || k === 3 || k === 9) fill(G); else { const m = std({ color: 0xaab8c0, roughness: .4 }); add(G, part('ph', () => new THREE.SphereGeometry(.5, 12, 8).scale(1, .3, .18)), m); G.userData.mat = m; waiting.add(G); ready().catch(() => { }); }
      return G; } };
}

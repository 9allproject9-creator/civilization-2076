/* 문명: 2076 광장 – 사람 모아 그리기.
   흰 기둥은 모두 같은 모양이라, 사람마다 몸·목도리·팔·모자를 따로 그리지 않고 같은 모양끼리 한 번에 그린다(스무 명이면 60~100번 → 4~6번).
   사람의 메시(o.body 아래)는 그대로 두고 카메라가 안 보는 층으로만 옮긴다. 그래서 옷을 입히고, 색을 바꾸고, 숨기는 코드는 예전처럼 그 메시를 고치면 된다.
   그리기 직전에 gather가 자리와 색을 모은다. 자리(matrixWorld)는 부르는 쪽에서 먼저 계산해 둔다 */
import * as THREE from 'three';
import { twin } from 'pz/kit';

const OFF = 5;

/* 멀리서 보는 모양: 가까운 꼭짓점을 한 점으로 모아 면을 줄인다. s는 모으는 칸의 크기 */
export function lite(g, s) {
  const P = g.attributes.position, U = g.attributes.uv, K = g.attributes.color, I = g.index, cell = new Map(), of = new Int32Array(P.count), C = [];
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)], k = p.map(v => Math.round(v / s)).join(); let c = cell.get(k);
    if (c === undefined) { c = C.length; cell.set(k, c); C.push({ p: new THREE.Vector3(), n: new THREE.Vector3(), w: 0 }); }
    C[c].p.x += p[0]; C[c].p.y += p[1]; C[c].p.z += p[2]; C[c].w++; of[i] = c;
  }
  for (const c of C) c.p.divideScalar(c.w);
  /* 한 칸에 다 들어간 면과 겹친 면은 버린다 */
  const T = [], seen = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let t = 0, m = I ? I.count : P.count; t < m; t += 3) {
    const v = [t, t + 1, t + 2].map(i => I ? I.getX(i) : i), q = v.map(i => of[i]); if (q[0] === q[1] || q[1] === q[2] || q[0] === q[2]) continue;
    const k = [...q].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); T.push(v);
    a.subVectors(C[q[1]].p, C[q[0]].p).cross(b.subVectors(C[q[2]].p, C[q[0]].p)); for (const c of q) C[c].n.add(a);
  }
  /* 그림 자리(uv)가 많이 다른 꼭짓점은 따로 둔다. 자리와 법선은 같아서 틈이 안 생긴다 */
  const pos = [], nor = [], uv = [], col = [], ix = [], at = new Map();
  for (const v of T) for (const i of v) {
    const k = of[i] + ',' + Math.round(U.getX(i) * 8) + ',' + Math.round(U.getY(i) * 8); let q = at.get(k);
    if (q === undefined) { q = pos.length / 3; at.set(k, q); const c = C[of[i]]; b.copy(c.n).normalize(); pos.push(c.p.x, c.p.y, c.p.z); nor.push(b.x, b.y, b.z); uv.push(U.getX(i), U.getY(i)); if (K) col.push(K.getX(i), K.getY(i), K.getZ(i)); }
    ix.push(q);
  }
  const o = new THREE.BufferGeometry(); for (const [k, L, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) if (L.length) o.setAttribute(k, new THREE.Float32BufferAttribute(L, n)); o.setIndex(ix); return o;
}

/* 사람들. body·scarf·arm은 모양, skin·cloth는 재질(색만 다른 재질은 흰색 재질 하나에 사람마다 색을 곱해서 그린다), max는 한꺼번에 모을 사람 수 */
export function crowd({ scene, body, scarf, arm, skin, cloth, max = 24 }) {
  const G = new THREE.Group(), S = {}, F = new THREE.Frustum(), M = new THREE.Matrix4(), B = new THREE.Sphere();
  G.userData.keep = 3; scene.add(G);
  const plain = m => { const q = m.clone(); q.color.set(0xffffff); return q; };
  const slot = (k, geo, mat, n, tint) => {
    const q = S[k] = new THREE.InstancedMesh(geo, mat, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = q.matrixAutoUpdate = q.visible = false; q.count = 0; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (tint) { q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); q.instanceColor.setUsage(THREE.DynamicDrawUsage); } G.add(q);
  };
  const sm = plain(skin); slot('body', body, sm, max, 1); slot('arm', arm, sm, max * 2, 1); slot('scarf', scarf, plain(cloth), max, 1);
  /* 메시 하나를 묶음에 넣는다. 자리가 모자라면 그 메시는 원래대로 따로 그려진다 */
  const pair = (k, far, geo, mat) => { geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new THREE.Vector3()); mat = twin(mat); slot(k, geo, mat, max); slot(far, lite(geo, Math.max(s.x, s.y, s.z) / 10), mat, max); };
  const put = (q, m) => {
    if (!q || !m.visible) return; const i = q.count; if (i >= q.instanceMatrix.count) { if (m.layers.mask !== 1) m.layers.set(0); return; }
    if (m.layers.mask === 1) m.layers.set(OFF); q.instanceMatrix.array.set(m.matrixWorld.elements, i * 16); if (q.instanceColor) m.material.color.toArray(q.instanceColor.array, i * 3); q.count = i + 1;
  };
  return {
    G, S,
    /* 산타 모자(가까이, 멀리)와 양머리는 나중에 알려 준다 */
    hat(geo, mat) { pair('hat', 'hatFar', geo, mat); },
    sheep(m) { pair('sheep', 'sheepFar', m.geometry, m.material); },
    /* 화면에서 많이 벗어난 사람은 이번 장면에서 통째로 뺀다(자리 계산도 안 한다). 그림자가 들어올 만큼은 남긴다. 숨긴 것은 off에 담아 준다 */
    cut(list, cam, off) { F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const o of list) if (o.g.visible) { B.center.set(o.x, o.g.position.y + .9, o.z); B.radius = 3.3; if (!F.intersectsSphere(B)) { o.g.visible = false; off.push(o.g); } } },
    /* far보다 먼 모자는 면이 적은 것으로. 그림자를 다시 그리는 장면(sh)에서는 화면 밖이라도 그림자가 화면에 들어올 만큼 가까우면 넣는다 */
    gather(list, cam, far, sh) {
      for (const k in S) S[k].count = 0; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const o of list) {
        if (!o.g.visible) continue; B.center.set(o.x, o.g.position.y + .9, o.z); B.radius = 1.9; const on = F.intersectsSphere(B); B.radius = 3.2; if (!on && !(sh && F.intersectsSphere(B))) continue; const [b, c] = o.body.children;
        put(S.body, b); put(S.scarf, c); put(S.arm, o.arms[0].a); put(S.arm, o.arms[1].a); const f = !on || B.center.distanceTo(cam.position) > far; if (o.hat) put(f ? S.hatFar : S.hat, o.hat); if (o.yh?.visible) put(f ? S.sheepFar : S.sheep, o.yh.children[0]);
      }
      for (const k in S) { const q = S[k]; q.visible = q.count > 0; if (!q.visible) continue; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }
    },
  };
}

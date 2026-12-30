/* 문명: 2076 광장 – 사진 벽 보관함. 한 번 그린 벽 사진을 이 기기에 적어 두고, 다음에 들어오면 다시 그리지 않고 바로 붙인다.
   저장이 안 되는 곳(비공개 창 등)에서는 창이 열려 있는 동안만 기억한다. 벽에서 내려간 사진은 여기서도 지운다
   사진 그리는 모양(plaza-studio.js·plaza-actor.js·plaza-props.js)을 바꾸면 VER을 올린다. 안 올리면 다시 온 사람에게는 옛 모양이 보인다 */
const VER = 1, DB = 'civ2076_wall';
/* 사진 정보 → 짧은 이름표. 붙인 자리는 넣지 않는다(옮겨 붙여도 같은 사진) */
function tag(r) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of JSON.stringify([r.o, r.w, r.n, r.c, r.fr, r.fl, r.mu, r.msg, r.d])) { const q = c.codePointAt(0); a = Math.imul(a ^ q, 2654435761); b = Math.imul(b ^ q, 1597334677); } return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36); }
const wait = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }), nap = () => new Promise(r => setTimeout(r, 8));

/* 이름표 끝에 ~가 붙은 것은 밑그림이다. 진짜 사진이 다 되면 지운다
   size: 1미터를 몇 점으로 그리는지(기기마다 다르다). cells(정보, 그림) → 컷 네 칸의 [x, y, 너비, 높이] */
export function keeper(size, cells) { const head = `${VER}|${size}|`, mem = new Map(), key = r => head + tag(r); let db = null, list = null;
  const box = mode => db.transaction('p', mode).objectStore('p');
  /* 컷이 한 칸이라도 한 가지 색뿐이면 그래픽이 끊긴 사이에 찍힌 빈 사진이다. 적어 두면 계속 비어 보이니 적지 않는다 */
  const good = (r, cv) => { const g = cv.getContext('2d'); return cells(r, cv).every(([x, y, w, h]) => { const d = g.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data; let lo = 999, hi = -1; for (let i = 0; i < d.length; i += 4 * 7) { if (!d[i + 3]) return false; const v = d[i] + d[i + 1] + d[i + 2]; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo > 34; }); };
  /* 적어 둔 사진을 뒤에서 한 장씩 꺼낸다 */
  const open = async () => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); db = await wait(q); db.onversionchange = () => { db.close(); db = null; }; const K = await wait(box('readonly').getAllKeys()), L = await wait(box('readonly').getAll()); let t = performance.now();
    for (let i = 0; i < K.length; i++) { if (!String(K[i]).startsWith(head)) { if (db) box('readwrite').delete(K[i]); continue; } if (mem.has(K[i])) continue; const u = URL.createObjectURL(new Blob([L[i]], { type: 'image/jpeg' })), im = new Image(); im.src = u; try { await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); if (!mem.has(K[i])) mem.set(K[i], c); } catch (e) { if (db) box('readwrite').delete(K[i]); } URL.revokeObjectURL(u); if (performance.now() - t > 6) { await nap(); t = performance.now(); } }
    if (list) trim(list); };
  function trim(l) { list = l; const on = new Set(l.flatMap(r => [key(r), key(r) + '~'])); if (!on.size) return; for (const k of mem.keys()) if (!on.has(k)) mem.delete(k); if (db) try { const s = box('readwrite'), q = s.getAllKeys(); q.onsuccess = () => { for (const k of q.result) if (!on.has(k)) s.delete(k); }; } catch (e) { } }
  /* 저장소가 대답이 없는 브라우저도 있으니 오래 기다리지 않는다 */ const ready = Promise.race([open().catch(() => { db = null; }), new Promise(r => setTimeout(r, 2500))]);
  const del = k => { mem.delete(k); if (db) try { box('readwrite').delete(k); } catch (e) { } };
  return { ready, get size() { return mem.size; }, get: (r, s = '') => mem.get(key(r) + s), drop(r) { del(key(r)); del(key(r) + '~'); }, /* 벽에 지금 있는 사진들만 남긴다 */ trim,
    put(r, cv, s = '') { if (!good(r, cv)) return; const k = key(r) + s; if (!s) del(k + '~'); mem.set(k, cv); if (db) cv.toBlob(async b => { try { const a = await b.arrayBuffer(); if (db) box('readwrite').put(a, k); } catch (e) { } }, 'image/jpeg', .92); } }; }

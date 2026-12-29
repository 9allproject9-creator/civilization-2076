/* 문명: 2076 광장 – 사진 벽 규칙. 화면(plaza-wall.js)과 서버(plaza/src/wall.js)가 똑같은 파일을 쓴다. 고치면 둘 다 바꾼다
   자리는 [가운데 x, 가운데 y, 기울기(도)]. 왼쪽 위가 (0,0)이고 단위는 cm. 사진은 늘 앞면이 보인다
   벽은 오른쪽 벽, 왼쪽 벽, 그다음 앞 유리 네 칸(밖에서 볼 때 왼쪽부터)이고 x는 모두 이어 붙인 값이다. 새 벽은 뒤에만 덧붙인다(앞 벽 길이를 바꾸면 뒤 사진 자리가 밀린다)
   유리는 창틀을 넘어서 붙일 수 없으니 칸마다 벽 하나로 친다. 유리 칸 길이는 plaza-shop.js의 PANES와 같아야 한다 */
export const WALLS = [700, 700, 224, 160, 160, 224], WALL = [WALLS.reduce((a, b) => a + b), 200], SIZE = [[30, 90], [58, 87], [93, 62]], MAX = 90;
const EDGE = 3, SEE = .5, R = Math.PI / 180, dim = f => SIZE[f] || SIZE[0];
/* i번째 벽이 시작하는 x, x가 놓인 벽 번호 */
export const startOf = i => WALLS.slice(0, i).reduce((a, b) => a + b, 0);
export const wallOf = x => { let i = 0; while (i < WALLS.length - 1 && x >= startOf(i + 1)) i++; return i; };
/* 기울였을 때 차지하는 너비·높이의 반 */
export const half = (f, a) => { const [w, h] = dim(f), c = Math.abs(Math.cos(a * R)), s = Math.abs(Math.sin(a * R)); return [(w * c + h * s) / 2, (w * s + h * c) / 2]; };
/* 벽 밖으로 나가지 않게 맞춘다(가운데가 놓인 벽 안으로). 숫자가 아니면 null */
export function fitAt(at, f) { if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isFinite)) return null; const a = ((Math.round(at[2]) % 360) + 540) % 360 - 180, h = half(f, a), c = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v))), i = wallOf(at[0]), x0 = startOf(i); return [c(at[0], x0 + h[0] + EDGE, x0 + WALLS[i] - h[0] - EDGE), c(at[1], h[1] + EDGE, WALL[1] - h[1] - EDGE), a]; }
const inOne = (o, x, y) => { const [w, h] = dim(o.f), c = Math.cos(o.at[2] * R), s = Math.sin(o.at[2] * R), dx = x - o.at[0], dy = y - o.at[1]; return Math.abs(dx * c + dy * s) <= w / 2 && Math.abs(dy * c - dx * s) <= h / 2; };
const dots = o => { const [w, h] = dim(o.f), c = Math.cos(o.at[2] * R), s = Math.sin(o.at[2] * R), L = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const u = ((i + .5) / 5 - .5) * w, v = ((j + .5) / 9 - .5) * h; L.push([o.at[0] + u * c - v * s, o.at[1] + u * s + v * c]); } return L; };
const near = (a, b) => wallOf(a.at[0]) === wallOf(b.at[0]) && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 112;
/* list: 먼저 붙인 것부터 [{at, f}]. 새 사진 o를 맨 위에 붙이면 반 넘게 가려지는 사진이 생기는가 */
export function hides(o, list) { return list.some((q, i) => { if (!near(o, q)) return false; const up = list.slice(i + 1).filter(p => near(p, q)); let by = 0, see = 0; const D = dots(q); for (const [x, y] of D) { if (inOne(o, x, y)) by++; else if (!up.some(p => inOne(p, x, y))) see++; } return by > 0 && see < D.length * SEE; }); }
/* 빈자리 찾기: 덜 겹치는 곳, 그다음 앞 벽부터, 그 벽 가운데와 가까운 곳. only(벽 번호들)를 주면 거기서만 찾는다 */
export function freeAt(f, list, only) { const h = half(f, 0); let best = null, bs = 1e9; for (let w = 0; w < WALLS.length; w++) { if (only && !only.includes(w)) continue; const x0 = startOf(w), mid = x0 + WALLS[w] / 2; for (let y = h[1] + EDGE + 1; y <= WALL[1] - h[1] - EDGE; y += 21) for (let x = x0 + h[0] + EDGE + 1; x <= x0 + WALLS[w] - h[0] - EDGE; x += 16) { const o = { at: [Math.round(x), Math.round(y), 0], f }, L = list.filter(q => near(o, q)); let c = Math.hypot(x - mid, y - WALL[1] / 2) * .02 + w * 8; if (L.length) { for (const [u, v] of dots(o)) if (L.some(q => inOne(q, u, v))) c += 10; if (c < bs && hides(o, list)) c += 1000; } if (c < bs) { bs = c; best = o.at; } } } return best; }
/* 여기에 붙여도 되나. 벽이 꽉 차서 빈자리가 없을 때는 겹쳐도 된다 */
export const okAt = (o, list) => !hides(o, list) || hides({ at: freeAt(o.f, list), f: o.f }, list);

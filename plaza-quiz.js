/* 광장 OX 퀴즈 화면: 방장(제작자·문명님)의 시작 단추, 문제 판, 바닥의 O·X 자리. 진행과 판정은 서버(quiz.js)가 한다 */
import { keepArt } from 'pz/kit';
const QZ = { O: [-3.6, 9], X: [3.6, 9], r: 2.7 }, MC = [0, 9], COL = { O: '#3f7fd6', X: '#d65548' }; // 서버 quiz.js의 Z와 같아야 한다
export function quizUI(o) { const { THREE, scene, me, bot, send, toast, note } = o;
  const $ = i => document.getElementById(i), btn = $('bQuiz'), box = $('quiz'), [head, title, sub] = box.children;
  let hosts = [], q = null, until = 0, hideT = 0, sure = 0, marks = null, last = '';
  const tex = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return keepArt(t, draw); };
  const letter = (g, k, size, col) => { g.fillStyle = col; g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, 128, 134); };
  /* 동그라미는 처음 퀴즈를 할 때 만든다. 바닥 글자와, 멀리서도 보이게 위에 뜬 글자 */
  function build() { marks = new THREE.Group(); for (const k of ['O', 'X']) { const [x, z] = QZ[k];
      const floor = new THREE.Mesh(new THREE.CircleGeometry(QZ.r, 48), new THREE.MeshBasicMaterial({ map: tex(g => { g.fillStyle = COL[k] + '59'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = COL[k]; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.stroke(); letter(g, k, 150, '#ffffffd0'); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      floor.rotation.x = -Math.PI / 2; floor.position.set(x, .06, z);
      const up = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(g => { g.fillStyle = COL[k]; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); letter(g, k, 150, '#fff'); }), transparent: true })); up.position.set(x, 3.3, z); marks.add(floor, up); }
    scene.add(marks); }
  const isHost = () => !!me() && hosts.includes(me().id);
  const drawBtn = () => { btn.hidden = !isHost(); btn.textContent = q && q.s !== 'end' ? '퀴즈 그만' : 'OX 퀴즈'; };
  const setHost = ids => { const was = isHost(); hosts = ids; if (isHost() && !was) note('내가 방장이에요. 위의 「OX 퀴즈」를 누르면 퀴즈가 시작돼요.'); drawBtn(); };
  const show = on => { box.hidden = !on; document.body.classList.toggle('quiz', on); if (marks) marks.visible = on; };
  const stop = () => { clearTimeout(hideT); q = null; show(false); drawBtn(); };
  function state(m) { clearTimeout(hideT); q = m; until = performance.now() + (m.ms || 0); last = ''; if (!marks) build(); show(true); drawBtn(); }
  function end(m) { if (!q) return; const names = m.win.join(', '); state({ ...m, ms: 0 });
    head.textContent = 'OX 퀴즈 끝'; title.textContent = m.win.length ? `🏆 우승: ${names}` : m.stop ? '방장이 퀴즈를 그만했어요.' : m.started ? '우승한 사람이 없어요.' : 'O·X 자리에 아무도 없어서 끝났어요.'; sub.textContent = m.win.length ? '축하해요!' : '';
    note(m.win.length ? `OX 퀴즈 우승: ${names}` : 'OX 퀴즈가 끝났어요.'); hideT = setTimeout(stop, 6000); }
  function paint() { const i = me(); if (!q || q.s === 'end' || !i) return;
    const left = Math.max(0, Math.ceil((until - performance.now()) / 1000)), out = q.alive && !q.alive.includes(i.id), at = !i.inS && (Math.hypot(i.x - QZ.O[0], i.z - QZ.O[1]) <= QZ.r ? 'O' : Math.hypot(i.x - QZ.X[0], i.z - QZ.X[1]) <= QZ.r ? 'X' : '');
    const k = [q.s, q.i, left, at, out].join(); if (k === last) return; last = k;
    head.textContent = q.i < 0 ? 'OX 퀴즈' : `OX 퀴즈 ${q.i + 1}/${q.n}` + (q.alive ? ` · 남은 사람 ${q.alive.length}명` : '');
    if (q.s === 'ready') { title.textContent = '곧 시작해요! 가운데 O·X 자리로 모여요.'; sub.textContent = `${left}초 뒤 첫 문제`; }
    else if (q.s === 'ask') { title.textContent = q.text; sub.textContent = (out ? '구경 중이에요' : at ? `지금 ${at} 자리에 있어요` : 'O나 X 동그라미 안으로 가요') + ` · ${left}초`; }
    else { title.textContent = `정답은 ${q.ok}!`; sub.textContent = q.none ? '모두 틀려서 이번에는 아무도 안 떨어져요.' : q.out?.includes(i.id) ? '아쉬워요, 탈락이에요. 끝까지 구경해요.' : q.alive?.includes(i.id) ? '통과!' : q.text; }
    box.dataset.at = q.s === 'ask' && !out ? at || '' : ''; }
  btn.onclick = () => { if (!isHost()) return; if (!q || q.s === 'end') return send({ t: 'q', a: 'start' }); const now = performance.now(); if (now - sure < 3000) { sure = 0; send({ t: 'q', a: 'stop' }); } else { sure = now; toast('한 번 더 누르면 퀴즈를 그만해요.'); } };
  return {
    get hosts() { return hosts; },
    hi(m) { stop(); hosts = []; if (m.qz) state(m.qz); setHost(m.hosts || [m.host].filter(Boolean)); },
    msg(m) { if (m.t === 'host') return setHost(m.ids || [m.id].filter(Boolean)); if (m.s === 'end') return end(m); if (m.s === 'ready') note('OX 퀴즈가 곧 시작해요! 가운데 O·X 자리로 오세요.'); state(m); },
    reset() { stop(); hosts = []; btn.hidden = true; },
    tick(dt) {
      /* 문명 봇은 퀴즈 동안 두 동그라미 사이로 걸어가 사회를 보고, 끝나면 제자리로 간다 */
      const b = bot(), [tx, tz] = q ? MC : o.home, d = Math.hypot(tx - b.x, tz - b.z); if (d > .05) { const k = Math.min(1, 3 * dt / d); b.r = Math.atan2(tx - b.x, tz - b.z); b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.s = 1; b.walked = 1; } else if (b.walked) { b.walked = 0; b.s = 0; b.r = q ? 0 : .25; }
      if (!q) return; if (q.s !== 'end' && performance.now() > until + 8000) return stop(); paint(); }, // 서버에서 소식이 끊기면 판을 치운다
  };
}

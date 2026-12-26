/* 낚시 화면: 당기기 싸움(꾹 눌러 감고, 파닥거리면 떼기), 잡은 물고기 카드, 물고기 도감 */
import * as THREE from 'three';
import { FISH, RAR, SPECIES, josa, isBig, fishTime } from 'pz/fish';

const CSS = `#fight{position:fixed;z-index:6;left:50%;bottom:86px;transform:translateX(-50%);width:min(360px,calc(100vw - 28px));padding:12px 14px 14px;border-radius:14px;background:rgba(14,15,20,.88);border:1px solid var(--line);text-align:center}
#fight[hidden],#fcard[hidden]{display:none}#fight b{display:block;font-size:16px}#fight.bad b{color:#ff8d80}#fight .l{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:var(--dim)}#fight .l span{width:52px;text-align:left}
#fight .bar{flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}#fight .bar i{display:block;height:100%;width:0;border-radius:6px}
#fight button{display:block;width:100%;margin-top:11px;padding:17px 0;border-radius:12px;border:0;background:var(--accent);color:#1b140c;font-size:17px;font-weight:900;touch-action:none;-webkit-touch-callout:none}#fight button.on{background:#c9813c}#fight.bad button{background:#b9463c;color:#fff}
body.fighting #acts,body.fighting #joy,body.fighting .tb,body.fighting #emo,body.fighting #bOff,body.fighting #bRobe{display:none!important}
#fcard{position:fixed;inset:0;z-index:22;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(5,8,14,.55);overflow:hidden}
#fcard .fc{position:relative;width:min(420px,100%);max-height:100%;overflow-x:hidden;overflow-y:auto;padding:16px 18px;border-radius:18px;background:#17161a;border:2px solid var(--rc);text-align:center;animation:fcin .34s cubic-bezier(.2,1.5,.4,1)}
@keyframes fcin{from{transform:scale(.6);opacity:0}}
#fcard small{display:block;font-size:13px;color:var(--dim)}#fcard .fcv{position:relative;margin:4px auto 0}#fcard .fcv canvas{display:block;width:100%;height:auto;max-height:34vh;object-fit:contain;position:relative}
#fcard .rays{position:absolute;left:50%;top:50%;width:300px;height:300px;margin:-150px 0 0 -150px;border-radius:50%;background:repeating-conic-gradient(var(--rc) 0 7deg,transparent 7deg 20deg);opacity:.13;-webkit-mask:radial-gradient(closest-side,#000 25%,transparent 100%);mask:radial-gradient(closest-side,#000 25%,transparent 100%);animation:fcspin 14s linear infinite}
@keyframes fcspin{to{transform:rotate(360deg)}}
#fcard .fcr{display:inline-block;margin-top:2px;padding:2px 12px;border-radius:999px;background:var(--rc);color:#16130f;font-size:12px;font-weight:900}#fcard h2{margin:6px 0 0;font-size:24px}
#fcard .fccm{margin:0;font-size:46px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}#fcard .fccm span{font-size:19px;color:var(--dim);margin-left:3px}
#fcard .fcd{margin:6px 0 0;font-size:13.5px;line-height:1.5;color:#e3d9c7}#fcard .fcb{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px}#fcard .fcb i{font-style:normal;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:8px;border:1px solid var(--rc);color:var(--rc);animation:fcin .4s .5s both}
#fcard button{margin-top:12px;width:100%;padding:12px;border-radius:10px;border:0;background:var(--accent);color:#1b140c;font-size:16px;font-weight:800}
.cf{position:fixed;z-index:23;top:-14px;width:8px;height:13px;pointer-events:none;animation:cfall var(--t) linear forwards}
@keyframes cfall{to{transform:translate(var(--x),105vh) rotate(var(--r))}}
#dex .box{width:min(700px,100%)}#dex h2 small{margin-left:8px;font-size:14px;color:var(--accent)}#dex .pg{height:8px;margin-top:10px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden}#dex .pg i{display:block;height:100%;background:var(--accent)}
#dex ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;margin:12px 0 0;padding:0;list-style:none}#dex li{padding:6px 6px 9px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.04);text-align:center;cursor:default}#dex li.on{border-color:var(--rc);cursor:pointer}
#dex li img{display:block;width:100%;aspect-ratio:360/208;object-fit:contain}#dex li:not(.on) img{filter:brightness(0) invert(.28)}#dex li b{display:block;font-size:14px}#dex li em{font-style:normal;font-size:11px;font-weight:800;color:var(--rc)}#dex li s{display:block;text-decoration:none;font-size:12px;color:var(--dim)}
#dex .r{margin-top:12px}#dex .r .b{flex:1}
@media (max-height:520px){#fight{bottom:8px;padding:8px 12px 10px}#fight .l{margin-top:5px}#fight button{margin-top:7px;padding:12px 0}#fcard .fc{width:min(560px,100%);padding:10px 14px}#fcard .fcv canvas{max-height:30vh}#fcard h2{font-size:19px}#fcard .fccm{font-size:30px}#fcard button{margin-top:8px;padding:9px}}`;

const KEY = 'civ2076_plaza_fish';

/* X: { kit, store, audio(), toast, note, touch } */
export function fishUI(X) {
  const { kit, store } = X, el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
  document.head.append(el('style', '', CSS));
  /* ---- 기록(이 기기에만 남는다): 종류마다 [마릿수, 가장 큰 cm] ---- */
  const load = () => { try { return JSON.parse(store.get(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const add = (k, cm) => { const R = load(), v = R[k], isNew = !v, best = !!v && cm > v[1]; R[k] = [(v ? v[0] : 0) + 1, Math.max(cm || 0, v ? v[1] : 0)]; store.set(KEY, JSON.stringify(R)); return { isNew, best }; };

  /* ---- 소리 ---- */
  const tone = (f, at, d, v, ty = 'triangle', f2) => { const ac = X.audio(); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = ty; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .012); g.gain.exponentialRampToValueAtTime(.0005, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .02); };
  let nb = null; const hiss = (at, d, v, f, q = .8) => { const ac = X.audio(); if (!ac) return; if (nb?.sampleRate !== ac.sampleRate) { nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime + at; s.buffer = nb; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0005, n + d); s.connect(l).connect(g).connect(ac.destination); s.start(n, Math.random() * .2); s.stop(n + d + .02); };
  const fanfare = (r, isNew) => { if (r === 5) { tone(330, .05, .28, .12); tone(247, .3, .5, .12); return; }
    const N = [[523, 784], [523, 659, 784], [523, 659, 784, 1047], [392, 523, 659, 784, 1047], [523, 659, 784, 659, 784, 1047, 1319, 1568]][r];
    N.forEach((f, i) => { tone(f, .06 + i * .09, i === N.length - 1 ? .7 : .17, .13); tone(f * 2, .06 + i * .09, .12, .03, 'sine'); });
    const end = .06 + (N.length - 1) * .09; if (r >= 3) for (const f of [N[0], N[2]]) tone(f, end, .9, .06, 'sawtooth'); if (r >= 4) for (let i = 0; i < 22; i++) tone(1600 + Math.random() * 2400, end + i * .055, .12, .028, 'sine'); if (isNew) { tone(1568, end + .3, .5, .08, 'sine'); tone(2093, end + .42, .6, .06, 'sine'); } };

  /* ---- 당기기 싸움 ---- */
  const F = el('div'); F.id = 'fight'; F.hidden = true;
  const fT = el('b'), bar = s => { const l = el('div', 'l'), b = el('div', 'bar'), i = el('i'); b.append(i); l.append(el('span', '', s), b); return [l, i]; }, [l1, iP] = bar('끌어옴'), [l2, iT] = bar('팽팽함'), reel = el('button', '', '꾹 눌러 감기'); reel.type = 'button';
  F.append(fT, l1, l2, reel); document.body.append(F); iP.style.background = '#6fc7e8';
  let S = null;
  const hold = on => { if (!S) return; S.hold = !!on; reel.classList.toggle('on', !!on); };
  reel.addEventListener('pointerdown', e => { e.preventDefault(); try { reel.setPointerCapture(e.pointerId); } catch (_) { } hold(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) reel.addEventListener(t, () => hold(false));
  reel.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('blur', () => hold(false));
  const end = (ok, why) => { const q = S; if (!q) return; S = null; F.hidden = true; document.body.classList.remove('fighting'); q.done(ok, why); };
  /* d: 어려움(0~1), boot: 장화(파닥거리지 않는다), done(성공, 까닭) */
  function start({ d, boot, done, thrash }) { S = { d, boot, done, thrash, p: .12, t: .18, hold: false, thr: 0, next: 1.1 + Math.random(), red: 0, idle: 0, click: 0 }; F.hidden = false; F.classList.remove('bad'); fT.textContent = '걸렸다! 꾹 눌러서 감아요'; document.body.classList.add('fighting'); tone(700, 0, .1, .12, 'square'); tone(1050, .09, .16, .12, 'square'); if (X.touch) navigator.vibrate?.(60); }
  function tick(dt) { const s = S; if (!s) return;
    if (!s.boot && (s.next -= dt) <= 0 && s.thr <= 0) { s.thr = .34 + s.d * .46; s.next = (1.1 + Math.random() * 1.6) * (1.3 - s.d * .6) + s.thr; hiss(0, .3, .3, 520); hiss(.09, .22, .2, 900); s.thrash?.(); if (X.touch) navigator.vibrate?.(40); }
    const th = s.thr > 0; if (th) s.thr -= dt;
    if (s.hold) { s.p += dt * (th ? .05 : .46 - .24 * s.d); s.t += dt * (th ? .8 + .7 * s.d : .2 + .18 * s.d); s.idle = 0; if ((s.click -= dt) <= 0) { s.click = th ? .05 : .085; tone(th ? 1500 : 1000, 0, .02, .045, 'square'); } }
    else { s.p -= dt * (th ? .07 + .09 * s.d : .015); s.t -= dt * (th ? .35 : .75); s.idle += dt; }
    s.p = Math.min(1, Math.max(0, s.p)); s.t = Math.min(1, Math.max(0, s.t)); s.red = s.t >= 1 ? s.red + dt : 0;
    iP.style.width = s.p * 100 + '%'; iT.style.width = s.t * 100 + '%'; iT.style.background = s.t > .78 ? '#ff6b5e' : s.t > .52 ? '#ffc04d' : '#7fd189';
    const bad = th || s.t > .82; F.classList.toggle('bad', bad); const msg = th ? '파닥파닥! 잠깐 손 떼기' : s.t > .82 ? '줄이 끊어지겠어요! 떼요' : s.p > .75 ? '거의 다 왔어요!' : '꾹 눌러서 감아요'; if (fT.textContent !== msg) fT.textContent = msg;
    if (s.red > .45) { tone(760, 0, .35, .16, 'sawtooth', 90); end(false, 'snap'); } else if (s.p >= 1) { hiss(0, .4, .35, 700); end(true); } else if (s.idle > 14) end(false, 'away'); }

  /* ---- 물고기를 돌려 보는 작은 화면(따로 그린다) ---- */
  let R = null, scene, cam, fishG = null, raf = 0, T0 = 0;
  function view() { if (R) return; const lt = X.lite?.(); R = new THREE.WebGLRenderer({ antialias: !lt, alpha: true }); R.setPixelRatio(lt ? 1 : Math.min(devicePixelRatio || 1, 1.5)); R.setClearColor(0x000000, 0); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 560 / 320, .1, 20); cam.position.set(0, .06, 2.6); cam.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xfff6ea, 0x2a3a55, 2.1)); for (const [c, v, x, y, z] of [[0xffffff, 2.6, .8, 1.4, 2], [0x8fbaff, 1.8, -1.6, .6, -1.2], [0xffd9a8, .9, -1.2, -.4, 1.4]]) { const l = new THREE.DirectionalLight(c, v); l.position.set(x, y, z); scene.add(l); } }
  const put = (k, wig, onFill) => { if (fishG) scene.remove(fishG); fishG = kit.mesh(k, { wig, onFill }); fishG.scale.setScalar(k === 3 ? 1.35 : 1.6); scene.add(fishG); };
  const size = (w, h) => { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const thumbs = new Map();
  async function thumb(k) { if (thumbs.has(k)) return thumbs.get(k); await kit.ready().catch(() => { }); view(); size(360, 208); put(k, 0); fishG.rotation.y = .12; R.render(scene, cam); const u = R.domElement.toDataURL('image/png'); thumbs.set(k, u); scene.remove(fishG); fishG = null; return u; }

  /* ---- 잡은 물고기 카드 ---- */
  const C = el('div'); C.id = 'fcard'; C.hidden = true; document.body.append(C); let closeT = 0, countT = 0;
  const close = () => { if (C.hidden) return; C.hidden = true; cancelAnimationFrame(raf); raf = 0; clearTimeout(closeT); clearInterval(countT); if (fishG) scene.remove(fishG); fishG = null; C.replaceChildren(); };
  C.onclick = e => { if (e.target === C) close(); };
  function confetti(col, n) { if (document.body.dataset.lite) n = Math.round(n * .35); for (let i = 0; i < n; i++) { const e = el('i', 'cf'); e.style.left = Math.random() * 100 + 'vw'; e.style.background = i % 3 ? col : i % 2 ? '#f3efe6' : '#eaa55c'; e.style.setProperty('--t', 1.6 + Math.random() * 1.7 + 's'); e.style.setProperty('--x', (Math.random() * 120 - 60) + 'px'); e.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg'); document.body.append(e); setTimeout(() => e.remove(), 3600); } }
  /* isNew·best가 있으면 방금 잡은 것, look이면 도감에서 다시 보는 것 */
  function show(k, cm, { isNew = false, best = false, look = null } = {}) { close(); view(); const f = FISH[k], [rn, col] = RAR[f.r], box = el('div', 'fc'); box.style.setProperty('--rc', col);
    const v = el('div', 'fcv'); if ((f.r >= 1 && f.r < 5 || isNew && f.r < 5) && !X.lite?.()) v.append(el('div', 'rays')); size(560, 320); put(k, k === 3 ? 0 : .34); v.append(R.domElement);
    const num = el('b', '', String(cm || 0)), cmp = el('p', 'fccm'); cmp.append(num, el('span', '', 'cm'));
    box.append(el('small', '', look ? '물고기 도감' : f.r === 5 ? '뭔가 걸려 나왔어요' : '낚았다!'), v, el('span', 'fcr', rn), el('h2', '', f.n));
    if (f.r < 5) box.append(cmp);
    if (look) box.append(el('p', 'fcd', f.d), el('p', 'fcd', `지금까지 ${look[0]}마리${f.r < 5 ? ` · 가장 큰 것 ${look[1]}cm` : ''}`));
    else { const b = el('div', 'fcb'); if (isNew) b.append(el('i', '', '도감에 새로 등록!')); if (best) b.append(el('i', '', '내 최고 기록!')); if (isBig(k, cm)) b.append(el('i', '', '월척!')); if (b.children.length) box.append(b); if (isNew) box.append(el('p', 'fcd', f.d)); }
    const ok = el('button', '', look ? '닫기' : '좋아요'); ok.type = 'button'; ok.onclick = close; box.append(ok); C.append(box); C.hidden = false;
    document.body.dataset.lite = X.lite?.() ? '1' : ''; T0 = performance.now(); let odd = 0; const draw = () => { if (X.lite?.() && (odd ^= 1)) { raf = requestAnimationFrame(draw); return; } const t = (performance.now() - T0) / 1000; fishTime.value = t; if (fishG) { fishG.rotation.set(0, Math.sin(t * .9) * .5 + .1, Math.sin(t * 1.4) * .05); } R.render(scene, cam); raf = requestAnimationFrame(draw); }; draw();
    if (!look) { fanfare(f.r, isNew);
      /* cm는 0에서 올라가며 두근거리게 */ if (f.r < 5) { let n = 0; num.textContent = '0'; countT = setInterval(() => { n++; num.textContent = String(Math.round(cm * (1 - Math.pow(1 - Math.min(1, n / 18), 3)))); if (n >= 18) { clearInterval(countT); tone(1319, 0, .25, .1, 'sine'); } }, 36); }
      if (f.r < 5 && (f.r >= 2 || isNew || best || isBig(k, cm))) confetti(col, f.r >= 4 ? 130 : f.r >= 3 ? 80 : 40); if (X.touch && f.r >= 2 && f.r < 5) navigator.vibrate?.([60, 40, 120]);
      closeT = setTimeout(close, 12e3); } }

  /* ---- 도감 ---- */
  const D = el('div', 'scr'); D.id = 'dex'; D.hidden = true; document.body.append(D);
  const closeDex = () => { D.hidden = true; };
  D.onclick = e => { if (e.target === D) closeDex(); };
  function dex() { const Rec = load(), got = SPECIES.filter(k => Rec[k]).length, box = el('div', 'box'), h = el('h2', '', '물고기 도감'), pg = el('div', 'pg'), pi = el('i'), ul = el('ul'); h.append(el('small', '', `모은 물고기 ${got} / ${SPECIES.length}`)); pi.style.width = got / SPECIES.length * 100 + '%'; pg.append(pi);
    const order = [...SPECIES].sort((a, b) => FISH[a].r - FISH[b].r || a - b); if (Rec[3]) order.push(3);
    const imgs = order.map(k => { const f = FISH[k], v = Rec[k], li = el('li', v ? 'on' : ''), im = el('img'); li.style.setProperty('--rc', RAR[f.r][1]); im.alt = ''; li.append(im, el('em', '', RAR[f.r][0]), el('b', '', v ? f.n : '???'), el('s', '', v ? (f.r < 5 ? `최고 ${v[1]}cm · ${v[0]}마리` : `${v[0]}번 건졌어요`) : '아직 못 잡았어요')); if (v) li.onclick = () => show(k, v[1], { look: v }); ul.append(li); return [k, im]; });
    const r = el('div', 'r'), x = el('button', 'b', '닫기'); x.type = 'button'; x.onclick = closeDex; r.append(x);
    box.append(h, pg, el('p', '', got === SPECIES.length ? '모든 물고기를 모았어요! 진짜 낚시왕이에요.' : '연못에서 낚시하면 도감이 채워져요. 드문 물고기일수록 힘이 세요.'), ul, r); D.replaceChildren(box); D.hidden = false;
    (async () => { for (const [k, im] of imgs) { if (D.hidden || !im.isConnected) return; im.src = await thumb(k); await new Promise(q => setTimeout(q, 0)); } })(); }

  return {
    start, tick, hold, show, dex, add, load,
    cancel() { if (S) { S = null; F.hidden = true; document.body.classList.remove('fighting'); } },
    get fighting() { return !!S; },
    get open() { return !C.hidden || !D.hidden; },
    close() { if (!C.hidden) close(); else closeDex(); },
    /* 잡았다는 말(다른 사람에게도 보이는 알림) */
    brag: (name, k, cm) => `${name}님이 ${cm}cm ${FISH[k].n}${josa(FISH[k].n)} 낚았어요!`
  };
}

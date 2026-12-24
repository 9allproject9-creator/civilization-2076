/* 크리스마스 카운트다운: 한국 시각 12월 25일 0시까지 한 장씩 넘어가는 시계로 세고, 다 세면 「메리 크리스마스!」로 넘어간다.
   - 남은 시간을 저장하지 않고 매번 실제 시각으로 계산한다. 그래서 게임을 껐다 켜거나 다른 화면에 갔다 와도 그대로 이어진다.
   - 12월 24일 0시부터 보이고, 25일 하루 동안은 「메리 크리스마스!」가 보인다. 26일부터는 저절로 없어진다(해마다 같음).
   - 시계 자리는 data-xcd가 붙은 칸이다(시작 화면, 게임 중 왼쪽 위 칸, 광장). 마지막 10초는 어디에 있든 화면 가운데의 넓은 판으로도 센다.
   - 시험: 주소 끝에 ?cd=15(여는 순간 15초 남음), ?cd=-5(5초 지남). 날짜와 상관없이 보려면 ?xmas=1도 같이. */
(function () {
  const D = document, H = D.documentElement; if (!H.classList.contains('xmas')) return;
  const DAY = 864e5, WORD = '메리 크리스마스!', calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cd = /[?&]cd=(-?\d+)/.exec(location.search); let off = 0;
  const target = t => Date.UTC(new Date(t + 324e5).getUTCFullYear(), 11, 24, 15);   /* 그해 12월 25일 0시(한국) */
  if (cd) off = target(Date.now()) - cd[1] * 1000 - Date.now();
  const now = () => Date.now() + off, src = D.currentScript ? D.currentScript.src.split('?')[0] : location.pathname;

  /* 숫자: 글꼴 파일 없이 획으로 그린다(어느 기기에서나 똑같이 보인다). 이정표 숫자처럼 굵기가 고른 모양 */
  const N = ['M6 25a19 19 0 0 1 38 0V59a19 19 0 0 1-38 0Z', 'M32 0V84M32 5L13 20', 'M6.5 26V25a18.7 19 0 0 1 37.4 0c0 9-4.5 15-10.5 22L10.5 78H46', 'M7.5 24V23A17.5 17.5 0 1 1 25 40.5H18M25 40.5A19 18.75 0 1 1 6 59.5V58', 'M34 0V84M34 4L8 60H49', 'M42 6H13L10.5 41C14 36 19 33.5 25 33.5A19 22.2 0 0 1 25 78C15 78 8 72 6.3 62', 'M25 34a19 22 0 1 0 .01 0ZM6 56V30C6 14 13 6 25.5 6C34.5 6 41 11 43 20', 'M3 6H42L18 85', 'M25 6a16.5 17.4 0 1 0 .01 0ZM25 40.8a19 18.6 0 1 0 .01 0Z', 'M25 50a19 22 0 1 1 .01 0ZM44 28V54C44 70 37 78 24.5 78C15.5 78 9 73 7 64'];
  const pic = v => { const s = typeof v === 'number' ? String(v) : v, w = s.length * 61 - 11; return `<svg viewBox="0 0 150 120" aria-hidden="true">${[...s].map((c, i) => `<path transform="translate(${75 - w / 2 + i * 61} 18)" d="${N[c]}"/>`).join('')}</svg>`; };
  const face = v => v === WORD ? `<em>${WORD}</em>` : pic(v);

  /* 한 장: 위 반쪽(u)·아래 반쪽(d)은 그대로 있고, 넘어가는 장의 앞(a, 옛 숫자)과 뒤(b, 새 숫자)가 가운데 축을 따라 접힌다 */
  function card(el) {
    const h = {}; for (const k of 'udab') { const s = D.createElement('span'); s.className = 'xh ' + k; s.innerHTML = '<span></span><b></b>'; el.appendChild(s); h[k] = s; }
    const put = (k, v) => { h[k].firstChild.innerHTML = face(v); }, C = { el, h, v: null, run: [] };
    const stop = () => { for (const r of C.run) r.cancel(); C.run = []; el.classList.remove('go'); if (C.v !== null) put('d', C.v); };
    C.set = (v, move) => { if (v === C.v) return; stop(); const old = C.v; C.v = v; put('u', v);
      if (!move || old === null) return put('d', v);
      put('a', old); put('b', v); el.classList.add('go'); C.run = fold(h.a, h.b); C.run[1].onfinish = stop; };
    return C;
  }
  const fold = (a, b) => [a.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: 230, easing: 'cubic-bezier(.5,0,.85,.4)', fill: 'forwards' }),
    b.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 250, delay: 230, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'both' }),
    a.lastChild.animate([{ opacity: 0 }, { opacity: .5 }], { duration: 230, fill: 'forwards' }), b.lastChild.animate([{ opacity: .45 }, { opacity: 0 }], { duration: 250, delay: 230, fill: 'both' })];

  /* 시계 하나: 「크리스마스까지 11시간 47분 20초」. 다 세면 세 장이 함께 접히면서 넓은 한 장이 된다 */
  function clock(host) {
    host.setAttribute('role', 'timer'); host.innerHTML = '<span class="xl"></span><span class="xr"><span class="xc"></span><i>시간</i><span class="xc"></span><i>분</i><span class="xc"></span><i>초</i><span class="xc xw"></span></span>';
    const L = host.firstChild, R = host.lastChild, all = [...R.querySelectorAll('.xc')], wide = card(all[3]), c = all.slice(0, 3).map(card); wide.set(WORD); if (host.hasAttribute('data-santa')) santa(R, L);
    return { host, seen: () => host.getClientRects().length > 0 && !D.hidden,
      count(n, move) { R.classList.remove('fin', 'end'); L.textContent = '크리스마스까지'; const v = [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60].map(x => String(x).padStart(2, '0')); c.forEach((k, i) => k.set(v[i], move)); if (!move || n % 60 === 0) host.setAttribute('aria-label', `크리스마스까지 ${+v[0]}시간 ${+v[1]}분 남음`); },
      done(move) { if (R.classList.contains('fin') || R.classList.contains('end')) return; host.setAttribute('aria-label', WORD);
        if (!move) { L.textContent = '12월 25일'; R.classList.add('fin'); return; }
        c.forEach(k => k.set('00')); R.classList.add('end'); for (const k of c) { k.h.a.firstChild.innerHTML = face('00'); fold(k.h.a, k.h.b).forEach(r => { r.onfinish = () => { if (R.classList.contains('fin')) r.cancel(); }; }); }
        const w = fold(wide.h.a, wide.h.b); w[1].onfinish = () => { R.classList.add('fin'); R.classList.remove('end'); L.textContent = '12월 25일'; c.forEach(k => k.el.querySelectorAll('*').forEach(e => e.getAnimations().forEach(r => r.cancel()))); w.forEach(r => r.cancel()); }; } }; }

  /* 시계 위 산타(도트, 그림은 xmas-santa.png: 52x58칸 14장 = 걷기 8·서기 2·손 흔들기 4). data-santa가 붙은 시계와 가운데 넓은 판의 윗변을 걸어 다니다가 멈춰서 손을 흔든다.
     한 장마다 2칸씩 나아가서 디딘 발이 미끄러지지 않는다. 라벨(「크리스마스까지」) 위로는 가지 않는다. 화면에 안 보일 때는 쉰다 */
  const SW = 52, SH = 58, SN = 14, WAVE = [10, 11, 12, 11]; let santas = [], sTimer = 0, sImg = null;
  function santa(on, label, party) { const el = D.createElement('span'); el.className = 'xs'; el.setAttribute('aria-hidden', 'true'); on.appendChild(el);
    const Z = { on, el, x: null, dir: 1, mode: 'wave', n: 0, i: 0, goal: 0, party: false }; let s = 1, lo = 0, hi = 0, key = '';
    const fit = () => { const r = on.getBoundingClientRect(); if (!r.width) return false; const dpr = devicePixelRatio || 1, want = Math.min(party ? r.height * .62 : Math.max(44, Math.min(60, r.height * .58)), Math.max(40, r.top - 6)) / SH;
      s = Math.max(1, Math.round(want * dpr)) / dpr; lo = 0; if (label && label.textContent) { const g = D.createRange(); g.selectNodeContents(label); const b = g.getBoundingClientRect(); if (b.width && b.bottom <= r.top + 2) lo = b.right - r.left + 2; } hi = r.width - SW * s; if (hi < lo) lo = hi;
      const k = [s, lo, hi].map(Math.round).join() + s; if (k !== key) { key = k; el.style.cssText = `width:${SW * s}px;height:${SH * s}px;background-size:${SW * SN * s}px ${SH * s}px`; if (Z.x === null) Z.x = Math.round(lo + (hi - lo) * (party ? .5 : .6)); Z.x = Math.max(lo, Math.min(hi, Z.x)); Z.goal = Math.max(lo, Math.min(hi, Z.goal)); } return true; };
    const show = (f, y = 0) => { el.style.backgroundPosition = `${-f * SW * s}px 0`; el.style.transform = `translate(${Z.x}px,${y * s}px) scaleX(${Z.dir})`; };
    const go = () => { const span = hi - lo; if (span < 40) return void (Z.mode = 'idle', Z.n = 0); do Z.goal = lo + Math.random() * span; while (Math.abs(Z.goal - Z.x) < Math.min(60, span * .4)); Z.dir = Z.goal > Z.x ? 1 : -1; Z.mode = 'walk'; };
    Z.look = fit;
    Z.tick = () => { if (calm.matches) return show(11); Z.n++;
      if (Z.party) { const k = Z.n % 8; return show(WAVE[Z.n >> 1 & 3], [0, -2, -4, -5, -4, -2, 0, 0][k]); }
      if (Z.mode === 'walk') { Z.i = (Z.i + 1) % 8; Z.x += 2 * s * Z.dir; if ((Z.goal - Z.x) * Z.dir <= 0) { Z.mode = 'wave'; Z.n = 0; } return show(Z.i); }
      if (Z.mode === 'wave') { if (Z.n < 4) return show(8); const k = Z.n - 4 >> 1; if (k < 14) return show(k === 9 ? 13 : WAVE[k & 3]); Z.mode = 'idle'; Z.n = 0; }
      if (Z.n > 16) { if (hi - lo < 40) { Z.mode = 'wave'; Z.n = 0; } else go(); } show(Z.n > 8 && Z.n < 11 ? 9 : 8); };
    santas.push(Z); stroll(); return Z; }
  function stroll() { clearTimeout(sTimer); santas = santas.filter(z => z.on.isConnected); if (!santas.length) return; const t = performance.now();
    if (!(t - stroll.t < 1000)) { stroll.t = t; stroll.on = D.hidden ? [] : santas.filter(z => z.look()); if (stroll.on.length && !sImg) { sImg = new Image(); sImg.onload = () => H.classList.add('xsOk'); sImg.src = src.replace(/[^/]*$/, 'xmas-santa.png?v=1'); } }
    if (sImg && sImg.complete) for (const z of stroll.on) z.tick(); sTimer = setTimeout(stroll, stroll.on.length ? 90 : 1000); }

  /* 가운데 넓은 판: 마지막 10초와 0시 */
  let B = null, shut = 0;
  function big(v) { if (!B) { const el = D.createElement('div'); el.id = 'xcdBig'; el.setAttribute('role', 'status'); el.innerHTML = '<span class="xc xw"></span>'; D.body.appendChild(el); B = { el, c: card(el.firstChild) }; void el.offsetWidth; stroll.t = null; B.z = santa(el, null, true); }
    B.el.classList.add('on'); B.c.set(v, !calm.matches); clearTimeout(shut); if (v === WORD) { B.z.party = true; B.el.setAttribute('aria-label', WORD); shut = setTimeout(bigOff, 7000); } }
  function bigOff() { if (!B) return; const e = B.el; B = null; e.classList.remove('on'); setTimeout(() => e.remove(), 600); }

  /* 모양: 나무 판에 단 무광 판 세 장. 크기는 글자 크기 하나(--h = 판 높이)로 정한다. data-xcd="s"는 나무 판 없는 작은 시계 */
  const css = D.createElement('style'); css.textContent = `html:not(.cdRun):not(.cdDone) [data-xcd]{display:none!important}
.xl{color:#e3d9c7;font-weight:700} .xr{position:relative;display:inline-flex;align-items:flex-end;font-size:var(--h);line-height:1} .xr>i{font-style:normal;font-weight:700;font-size:max(10px,.2em);line-height:1;margin:0 .85em .3em .42em;color:#efe3cb} .xr>i:last-of-type{margin-right:0}
.xc{position:relative;display:block;flex:none;width:1.25em;height:1em;perspective:5em;border-radius:.05em;background:#0f0d0b} .xc::before{content:"";position:absolute;left:0;right:0;bottom:-.05em;height:.2em;border-radius:0 0 .05em .05em;background:#1a1714;box-shadow:inset 0 -.022em 0 #100e0c} .xc::after{content:"";position:absolute;left:0;right:0;top:calc(50% - .06em);height:.12em;border:solid #0b0a08;border-width:0 .035em}
.xh{position:absolute;left:0;right:0;height:calc(50% - .5px);overflow:hidden;background:#2c2824;border-radius:.05em .05em 0 0;backface-visibility:hidden;-webkit-backface-visibility:hidden} .xh.u,.xh.a{top:0;transform-origin:50% 100%} .xh.d,.xh.b{bottom:0;transform-origin:50% 0;background:#26221e;border-radius:0 0 .05em .05em} .xh.a,.xh.b{visibility:hidden} .xc.go .a,.xc.go .b{visibility:visible}
.xh>span{position:absolute;left:0;right:0;top:0;height:calc(200% + 1px);display:flex;align-items:center;justify-content:center} .xh.d>span,.xh.b>span{top:auto;bottom:0} .xh>b{position:absolute;inset:0;background:#000;opacity:0} .xh svg{display:block;width:100%;height:100%;fill:none;stroke:#e9dfcb;stroke-width:12;stroke-miterlimit:3} .xh em{font-style:normal;font-weight:800;font-size:.5em;letter-spacing:.02em;color:#e9dfcb;white-space:nowrap}
.xh.a,.xh.b{height:50%} .xh.a>span,.xh.b>span{height:200%} .xw{perspective:14em} .xr .xw{position:absolute;left:var(--px,0);right:var(--px,0);bottom:var(--pb,0);width:auto;visibility:hidden} .xr.end>i,.xr.fin>i{opacity:0;transition:opacity .2s} .xr.fin .xc:not(.xw){visibility:hidden} .xr.fin .xw{visibility:visible} [data-xcd="s"]:has(.fin) .xl{display:none} [data-xcd="s"] .xh em{font-size:.62em} .xr.end .xc:not(.xw) .u{visibility:hidden} .xr.end .xc:not(.xw) .a,.xr.end .xw .u,.xr.end .xw .b{visibility:visible} .xr.end .xw .u{z-index:0} .xr.end .xc:not(.xw){z-index:1;background:none} .xr.end .xw{z-index:auto} .xr.end .xw .b{z-index:2}
.xs{position:absolute;left:0;bottom:calc(100% - 1px);display:none;pointer-events:none;image-rendering:pixelated;background:url(${src.replace(/[^/]*$/, 'xmas-santa.png?v=1')}) 0 0 no-repeat;will-change:transform} .xsOk .xs{display:block} body:has(#xcdBig.on) .xr>.xs{visibility:hidden}
#xcdBig{position:fixed;z-index:60;left:50%;top:34%;transform:translate(-50%,-50%);--h:min(24vh,19vw,170px);font-size:var(--h);line-height:1;padding:.16em .18em .22em;border-radius:5px;pointer-events:none;opacity:0;transition:opacity .4s} #xcdBig.on{opacity:1} body.lobby #xcdBig{box-shadow:inset 0 -3px 0 #453420,0 0 0 200vmax rgba(8,7,6,.74)} #xcdBig .xw{width:4.3em}
[data-xcd]:not([data-xcd="s"]) .xr,#xcdBig{background:#5d4934 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='520' height='130' fill='none' stroke='%234f3d2a' stroke-width='1.6'%3E%3Cpath d='M0 9C120 4 210 15 330 9S470 6 520 9M0 122C90 127 200 117 300 122S450 126 520 122M0 34C60 31 90 38 150 35M380 101C430 98 470 105 520 102M0 88C40 86 70 92 110 90M410 27C450 24 480 30 520 27'/%3E%3C/svg%3E") 0 0/100% 100%;box-shadow:inset 0 -3px 0 #453420,0 5px 14px rgba(0,0,0,.4)} [data-xcd]:not([data-xcd="s"]) .xr{--px:.2em;--pb:.22em;padding:.17em .2em .22em;border-radius:4px}`; D.head.appendChild(css);

  let clocks = [], state = '', last = null, timer = 0;
  function step() { clearTimeout(timer); const t = now(), T = target(t), left = T - t, n = Math.ceil(left / 1000);
    const s = left > DAY ? 'wait' : n > 0 ? 'run' : left > -DAY ? 'done' : 'over', live = state === 'run' && last !== null && last - n < 3;   /* live: 지금 보고 있는 채로 이어지는 중 */
    H.classList.toggle('cdRun', s === 'run'); H.classList.toggle('cdDone', s === 'done');
    for (const k of clocks) { const see = k.seen(), mv = see && live && !calm.matches; if (s === 'run') k.count(n, mv); else if (s === 'done') { if (live) { k.count(0, mv); setTimeout(() => k.done(mv), mv ? 850 : 0); } else if (state !== 'done') k.done(false); } }
    if (s === 'run' && n <= 10 && !D.hidden) big(n); else if (s === 'done' && live && !D.hidden) big(WORD); else if (s !== 'done' && B) bigOff();
    state = s; last = n; timer = setTimeout(step, s === 'run' ? Math.max(20, left - (n - 1) * 1000 + 4) : Math.min(6e4, s === 'wait' ? Math.max(20, left - DAY + 4) : 6e4)); }

  /* 기기 시계가 틀린 사람도 같은 순간에 0시를 맞게: 게임을 주는 서버의 시각과 2초 넘게 다르면 서버 시각을 따른다(못 받으면 기기 시계 그대로) */
  let asked = -1e9;
  function ask() { if (cd || performance.now() - asked < 6e5) return; asked = performance.now(); const a = Date.now();
    fetch(src, { method: 'HEAD', cache: 'no-store' }).then(r => { const b = Date.now(), d = Date.parse(r.headers.get('date')); if (!(d > 0) || b - a > 4000) return; const o = d + 500 - (a + b) / 2; off = Math.abs(o) > 2000 ? o : 0; step(); }).catch(() => { }); }

  window.xmasClock = () => { clocks = [...D.querySelectorAll('[data-xcd]')].map(e => clocks.find(k => k.host === e) || clock(e)); step(); };   /* 시계 칸이 생긴 뒤에 부른다 */
  D.addEventListener('visibilitychange', () => { if (!D.hidden) { last = null; step(); ask(); } });
  xmasClock(); if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', xmasClock); setTimeout(ask, 1500);
})();

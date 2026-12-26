/* 노래방 노랫말과 반주. 가락은 오래돼 누구나 쓸 수 있는 것이고, 노랫말은 광장에서 새로 지은 것이다.
   노랫말은 가락의 음 하나에 글자 하나. 줄 하나가 화면 한 줄이다(차례는 plaza-spa-act.js의 SONGS와 같다) */
export const LYRICS = [
  ['따끈따끈', '맥반석', '톡톡 까서', '한 입에', '시원달콤', '식혜도', '꿀꺽꿀꺽', '넘어가', '양머리를', '쓰고서', '우리 모두', '웃어요'],
  ['퐁당 낚싯줄을', '살며시 드리우면', '찌가 쏘옥 들어가', '지금이야 당겨라', '파닥파닥 춤추는', '반짝이는 물고기', '얼마나 클까나', '도감에다 적어요'],
  ['뜨끈뜨끈 아랫목에', '둘러앉아 이야기 피우네', '땀방울 송골송골 맺히면', '참 좋구나', '얼음방 갔다가', '불가마 돌아서 오는 길', '별빛도 따라와 웃어주네', '좋을시고'],
  ['눈 위를 달려가면', '코끝이 시려', '모닥불 앞에', '손을 쬐어요', '노릇한 냄새', '고구마 익었네', '호호 불며 한 입 가득', '웃음이 터져요', '달려라 눈길을', '종소리 따라', '친구야 손잡고 같이 가', '하얗게 빛나는', '눈사람 만들고', '눈싸움 하고', '다 같이 웃으며 놀아요', '즐거운 겨울'],
  ['포근한 밤', '잠이 솔솔', '이불 속', '꿈나라', '별님이 인사', '속삭이면', '달님도 살짝', '창문 너머', '아침까지 푹', '쉬어', '좋은 꿈을 꾸어요'],
  ['신난다 광장', '모여 놀자', '웃음 가득', '우리 모두 함께', '종을 치고 노래하며', '눈 굴려 눈사람 만들자', '빙글빙글 춤을 추며', '모두 손을 흔들', '즐거운 하루 되자'],
  ['넓은 바다 푸른 하늘', '끝까지 노저어가', '손을 잡고 나아가면', '못할 일이 없다네', '힘들 땐 서로를 믿으며', '웃음으로 이겨 내자', '오늘보다 빛날 내일', '우리 함께 만들자'],
  ['넓고 푸른 강에', '달빛 따라 배를 띄워', '낚싯줄 던져 놓고', '커다란 놈 기다리네', '바람 솔솔 불어와', '졸음 솔솔 눈 감겨도', '찌가 까딱 흔들면', '눈이 번쩍 잠이 깨네요'],
  ['식혜 한 사발에', '구운 계란 세 알이면', '온몸이 사르르르', '세상 근심 다 녹아요', '얼씨구', '찜질방은 최고야', '황토방 불가마에', '땀을 쭉 빼고 또 올게요']];
/* 곡마다 흥: 박자 꼴(style)과 한 박 길이(u, 초). SONGS의 u를 대신한다(조금 빠르게) */
export const FEEL = [
  { style: 'polka', u: .47 }, { style: 'pop', u: .4 }, { style: 'jangdan', u: .2 }, { style: 'carol', u: .3 }, { style: 'lull', u: .52 },
  { style: 'pop', u: .37 }, { style: 'rock', u: .4 }, { style: 'waltz', u: .42 }, { style: 'polka', u: .32 }];
const hz = m => 440 * 2 ** ((m - 69) / 12), CHORD = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14] };
export const LEAD = 2.2;

/* 노랫말 줄을 음에 나눠 붙인다: 줄마다 { text, ch(글자 자리), at(음 시작 박), end(끝 박) } */
export function lines(L, i) { const out = []; let n = 0; for (const text of LYRICS[i]) { const ch = []; [...text].forEach((c, j) => { if (c !== ' ') ch.push(j); }); const notes = L.slice(n, n + ch.length); n += ch.length; if (!notes.length) break; out.push({ text, ch, at: notes.map(q => q[0]), d: notes.map(q => q[1]), t0: notes[0][0], end: notes.at(-1)[0] + notes.at(-1)[1] }); } return out; }
/* 지금 박(b)에서 그 줄의 글자를 얼마나 불렀나(글자 자리 단위, 소수) */
export function sung(ln, b) { let p = 0; for (let k = 0; k < ln.ch.length; k++) { if (b < ln.at[k]) break; const f = Math.min(1, (b - ln.at[k]) / Math.min(1, ln.d[k])); p = ln.ch[k] + f; } return p; }

/* 반주를 미리 [시각(초), 소리, 높이, 길이, 세기]로 풀어 둔다. s: score()가 만든 곡 */
export function arrange(s, i) { const F = FEEL[i] || FEEL[0], u = F.u, P = s.p || 1, B = s.b, out = [], e = (t, k, f = 0, d = .2, v = 1) => out.push([+t.toFixed(3), k, f, d, v]);
  const style = F.style, soft = style === 'lull', total = s.beats, half = Math.floor(total / B / 2) * B, bars = Math.ceil(total / B);
  /* 들어가기: 둘, 셋, 넷 */ const beat = style === 'jangdan' ? u * 3 : u;
  for (let k = 3; k >= 1; k--) e(-k * beat, soft ? 'bell' : 'stick', soft ? hz(84) : 0, .1, soft ? .4 : .8);
  if (!soft) e(0, 'crash', 0, 1.2, .7);
  for (const [a, d, m] of s.L) { e(a * u, soft ? 'bell' : 'lead', hz(m), d * u, 1); if (!soft && a >= half) e(a * u, 'spark', hz(m + 12), Math.min(d, 1) * u, .7); }
  for (let bar = 0; bar < bars; bar++) { const C = CHORD[s.C[Math.min(bar, s.C.length - 1)]], t = bar * B * u, full = bar * B >= half;
    if (style === 'lull') { e(t, 'bass', hz(36 + C[0]), B * u * .9, .5); for (const c of C) e(t, 'pad', hz(60 + c), B * u, .6); for (let k = 1; k < B; k++) e(t + k * u, 'pluck', hz(72 + C[k % 3]), u * .9, .35); continue; }
    e(t, 'pad', hz(60 + C[0]), B * u, .5); e(t, 'pad', hz(60 + C[1]), B * u, .5); e(t, 'pad', hz(60 + C[2]), B * u, .5);
    if (style === 'jangdan') { /* 세마치: 덩 - 덕 쿵 덕 */ for (let k = 0; k < B; k += 3) { const q = t + k * u; e(q, 'janggu', 0, .3, k ? .7 : 1); e(q + u * 2, 'deok', 0, .1, .8); if (k === 3 || full) e(q + u, 'deok', 0, .1, .45); e(q, 'bass', hz(36 + C[k ? 2 : 0] - (k ? 12 : 0)), u * 2.4, .9); for (const c of C) e(q + u * 2, 'stab', hz(60 + c), u, .5); } if (full) e(t + u * 7, 'shake', 0, .1, .7); continue; }
    if (style === 'waltz') { e(t, 'kick', 0, .2, 1); e(t, 'bass', hz(36 + C[0]), u * .9, .9); for (let k = 1; k < B; k++) { e(t + k * u, 'snare', 0, .1, full ? .45 : .25); for (const c of C) e(t + k * u, 'stab', hz(60 + c), u * .6, .6); e(t + k * u, 'hat', 0, .05, .5); } if (full) for (let k = 0; k < B * 2; k++) e(t + k * u / 2, 'shake', 0, .08, .4); continue; }
    /* 4박 계열: polka(쿵짝), pop(네 박 쿵), rock, carol(방울) */
    const beats = B === 2 ? 2 : 4;
    for (let k = 0; k < beats; k++) { const q = t + k * u, off = q + u / 2;
      if (style === 'polka') { e(q, 'kick', 0, .2, k % 2 ? .75 : 1); e(q, 'bass', hz(36 + C[k % 2 ? 2 : 0] - (k % 2 ? 12 : 0)), u * .45, 1); for (const c of C) e(off, 'stab', hz(60 + c), u * .3, .75); if (full) e(off, 'clap', 0, .12, .55); else e(off, 'hat', 0, .05, .6); }
      else { if (style === 'pop' ? true : k % 2 === 0) e(q, 'kick', 0, .2, 1); if (k % 2) { e(q, 'snare', 0, .14, style === 'rock' ? 1 : .8); if (full) e(q, 'clap', 0, .12, .7); } e(q, 'hat', 0, .04, .55); e(off, style === 'pop' && full ? 'open' : 'hat', 0, .1, .7); e(q, 'bass', hz(36 + C[0]), u * .42, .9); e(off, 'bass', hz((style === 'pop' ? 48 : 43) + C[0]), u * .36, .75); for (const c of C) e(off, 'stab', hz(60 + c), u * .26, full ? .8 : .55); }
      if (style === 'carol') { e(q, 'sleigh', 0, .12, k % 2 ? .6 : 1); e(off, 'sleigh', 0, .08, .45); } if (full && style !== 'carol') e(off, 'shake', 0, .08, .5); }
    /* 후렴으로 넘어갈 때 북 굴리기 */
    if (bar * B === half - B) for (let k = 0; k < 8; k++) e(t + B * u - (8 - k) * u / 4, k < 5 ? 'snare' : 'tom', 0, .1, .35 + k * .09);
    if (bar * B === half) e(t, 'crash', 0, 1.4, .9); }
  /* 끝: 쾅 하고 박수 */ const end = total * u; e(end, 'crash', 0, 1.8, soft ? .25 : 1); if (!soft) { e(end, 'kick', 0, .4, 1); for (const c of [0, 4, 7, 12]) e(end, 'stab', hz(60 + c), .9, .9); }
  for (let k = 0; k < (soft ? 30 : 90); k++) e(end + .35 + Math.random() * 2.4, 'app', 0, .1, (soft ? .12 : .3) * (1 - k / 130));
  out.sort((a, b) => a[0] - b[0]); return { ev: out, u }; }

/* 소리 내기. bus: 음량을 맞추는 마디(GainNode) */
export function synth(ac, bus) {
  /* 느린 기기(화질을 낮췄거나 휴대폰·코어 4개 이하)는 울림과 겹친 소리를 덜어 낸다 */
  let lite = false; try { lite = +(localStorage.getItem('civ2076_plaza_q') || 0) >= 2 || (navigator.hardwareConcurrency || 8) <= 4 || matchMedia('(pointer: coarse)').matches; } catch (e) { }
  const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16; const trim = ac.createGain(); trim.gain.value = .8; comp.connect(trim).connect(bus);
  let rv = null; if (!lite) { rv = ac.createConvolver(); const ir = ac.createBuffer(2, Math.floor(ac.sampleRate * 1.3), ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } rv.buffer = ir; const wet = ac.createGain(); wet.gain.value = .26; rv.connect(wet).connect(comp); }
  const out = (g, send) => { g.connect(comp); if (send && rv) { const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(rv); } };
  /* 음 하나: 파형, 높이, 시작, 길이, 세기, 옵션 */
  function osc(ty, f, t, d, v, o = {}) { const n = ac.createOscillator(), g = ac.createGain(); n.type = ty; n.frequency.setValueAtTime(f, t); if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + (o.in || d)); if (o.det) n.detune.value = o.det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .006)); if (o.hold) g.gain.setTargetAtTime(v * o.hold, t + .03, .15); g.gain.setTargetAtTime(0, t + d * (o.hold ? .9 : .25), o.r || d * .2);
    let x = n; if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(o.lp, t); if (o.lp2) l.frequency.exponentialRampToValueAtTime(o.lp2, t + d); l.Q.value = o.q || .8; x.connect(l); x = l; } x.connect(g); out(g, o.send);
    if (o.vib) { const m = ac.createOscillator(), mg = ac.createGain(); m.frequency.value = 5.6; mg.gain.setValueAtTime(0, t); mg.gain.linearRampToValueAtTime(o.vib, t + Math.min(d, .3)); m.connect(mg).connect(n.detune); m.start(t); m.stop(t + d + .4); }
    n.start(t); n.stop(t + d + .5); }
  function noise(t, d, v, ty, f, q = .8, send = 0) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; l.type = ty; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(l).connect(g); out(g, send); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
  const K = {
    lead(t, f, d, v) { osc('square', f, t, d, .07 * v, { hold: .65, lp: 2600, vib: 14, send: .5, r: .05 }); if (!lite) osc('sawtooth', f, t, d, .05 * v, { hold: .6, lp: 1900, det: 9, vib: 14, r: .05 }); osc('triangle', f, t, d, .09 * v, { hold: .7, r: .05 }); },
    spark(t, f, d, v) { osc('triangle', f, t, d, .045 * v, { send: .8 }); },
    bell(t, f, d, v) { osc('sine', f, t, d + .5, .14 * v, { send: .9, r: d * .45 + .2 }); osc('sine', f * 3.01, t, .3, .03 * v, { send: .6 }); },
    pluck(t, f, d, v) { osc('triangle', f, t, d, .08 * v, { send: .6 }); },
    pad(t, f, d, v) { for (const det of [-9, 9]) osc('sawtooth', f, t, d, .012 * v, { det, hold: .9, a: .12, lp: 1100, send: .7, r: .12 }); },
    stab(t, f, d, v) { osc('sawtooth', f, t, d, .036 * v, { lp: 3000, lp2: 700, r: d * .35 }); osc('square', f * 2, t, d * .6, .01 * v, { r: d * .2 }); },
    bass(t, f, d, v) { osc('sawtooth', f, t, d, .13 * v, { hold: .7, lp: 620, lp2: 180, q: 3, r: .04 }); osc('sine', f, t, d, .2 * v, { hold: .8, r: .04 }); },
    kick(t, f, d, v) { osc('sine', 150, t, .24, .55 * v, { to: 44, in: .13, r: .07 }); noise(t, .02, .12 * v, 'highpass', 1800); },
    snare(t, f, d, v) { noise(t, .17, .26 * v, 'bandpass', 2100, .7, .4); osc('triangle', 210, t, .09, .14 * v, { to: 140, r: .03 }); },
    clap(t, f, d, v) { for (const g of [0, .012, .024]) noise(t + g, .02, .24 * v, 'bandpass', 1500, 1.4); noise(t + .03, .12, .14 * v, 'bandpass', 1300, 1, .6); },
    app(t, f, d, v) { noise(t, .035, .24 * v, 'bandpass', 1100 + Math.random() * 1500, 1.2, .5); },
    hat(t, f, d, v) { noise(t, .045, .1 * v, 'highpass', 7800); },
    open(t, f, d, v) { noise(t, .2, .08 * v, 'highpass', 7000); },
    shake(t, f, d, v) { noise(t, .07, .07 * v, 'bandpass', 5600, 1.6); },
    crash(t, f, d, v) { noise(t, d, .16 * v, 'highpass', 4200, .5, .6); noise(t, d * .6, .08 * v, 'bandpass', 8000, .6); },
    tom(t, f, d, v) { osc('sine', 220, t, .22, .3 * v, { to: 90, in: .18, r: .07, send: .3 }); },
    stick(t, f, d, v) { noise(t, .03, .28 * v, 'bandpass', 2600, 5); osc('square', 1100, t, .03, .06 * v, { r: .01 }); },
    sleigh(t, f, d, v) { for (const h of lite ? [5300] : [4100, 5300, 6900]) osc('square', h + Math.random() * 90, t, .09, .008 * v, { r: .03 }); noise(t, .09, .05 * v, 'highpass', 6500); },
    janggu(t, f, d, v) { osc('sine', 130, t, .3, .4 * v, { to: 72, in: .2, r: .09, send: .3 }); noise(t, .05, .2 * v, 'bandpass', 900, 1.2); },
    deok(t, f, d, v) { noise(t, .08, .3 * v, 'bandpass', 2400, 2.2, .35); osc('triangle', 420, t, .05, .08 * v, { to: 300, r: .02 }); } };
  return (k, t, f, d, v) => { if (lite && (k === 'pad' || k === 'spark' || k === 'shake')) return; K[k](Math.max(t, ac.currentTime + .005), f, d, v); }; }

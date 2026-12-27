// Recorded sounds (see snd/CREDITS.txt) and looping engines.
const LOOPS = ['engine_car', 'engine_race', 'engine_truck', 'engine_tractor', 'diesel', 'engine_prop', 'heli'];
const NAMES = ['bark1', 'bark2', 'bark3', 'bark4', 'bark5', 'horn', 'beep', 'bighorn', 'siren', 'start', 'spray', 'splash1', 'splash2', 'splash3', 'bump1', 'bump2', 'bump3', 'soft1', 'soft2', 'soft3', 'step1', 'step2', 'step3', 'step4', 'step5', 'leaves1', 'leaves2', 'skid', 'whoosh', 'dirt', 'jingle', 'bird1', 'bird2', 'bird3', 'wave1', 'wave2', 'quack', 'wings', 'burner'];
const raw = {}, buf = {}, solo = {}; let A, out, muted = false, mine, other, revs = 0;
for (const n of [...LOOPS, ...NAMES]) raw[n] = fetch(`snd/${n}.${LOOPS.includes(n) ? 'wav' : 'mp3'}`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
export function start() {
  if (A) { A.resume(); return; }
  try {
    A = new (window.AudioContext || window.webkitAudioContext)();
    out = A.createGain(); out.gain.value = muted ? 0 : .85; const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out.connect(c).connect(A.destination);
    mine = motor(); other = motor();
    for (const n in raw) raw[n].then(b => b && A.decodeAudioData(b)).then(b => { if (b) buf[n] = b; }).catch(() => { });
  } catch (e) { A = null; }
}
// iPhones only allow sound from a finished tap, and stop it after a call or a trip to the home screen
for (const t of ['pointerup', 'touchend', 'click', 'keyup']) addEventListener(t, () => { if (A && A.state !== 'running' && !document.hidden) A.resume().catch(() => { }); }, true);
export const ready = () => Object.keys(buf).length;
export function mute(m) { muted = m; if (A) out.gain.setTargetAtTime(m ? 0 : .85, A.currentTime, .03); }
export const pause = p => { if (A) p ? A.suspend() : A.resume(); };
const pick = (n, k) => n + (1 + Math.random() * k | 0), vary = (r, v = .06) => r * (1 + (Math.random() - .5) * 2 * v);
function play(n, g = 1, rate = 1, delay = 0, one = false) {
  if (!A || !buf[n]) return; const s = A.createBufferSource(), v = A.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; v.gain.value = g; s.connect(v).connect(out);
  if (one) { const o = solo[n]; if (o) { o.v.gain.setTargetAtTime(0, A.currentTime, .04); o.s.stop(A.currentTime + .25); } solo[n] = { s, v }; }
  s.start(A.currentTime + delay);
}
// loop, pitch at rest, extra pitch at full speed, volume, second loop
const ENG = { buggy: ['engine_car', 1, 1.35, .3], pickup: ['engine_car', .82, 1.1, .34], race: ['engine_race', .8, 1.7, .32], ice: ['engine_car', .75, .9, .28], monster: ['engine_truck', 1.15, 1.2, .42, 'diesel'], fire: ['engine_truck', .95, .9, .36, 'diesel'], dump: ['engine_truck', .85, .8, .4, 'diesel'], bus: ['engine_truck', .9, .8, .34, 'diesel'], tractor: ['engine_tractor', .85, .9, .42], dozer: ['engine_truck', .72, .7, .42, 'diesel'], crane: ['engine_truck', .88, .8, .36, 'diesel'], plane: ['engine_prop', .8, .8, .34], heli: ['heli', .8, .35, .7], jetski: ['engine_race', .75, 1.1, .3], boat: ['engine_car', .8, 1.2, .36] };
function motor() {
  const f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; f.connect(g).connect(out); let kind = null, src = [];
  return (k, speed, vol, rev = 0) => {
    const t = A.currentTime; if (!ENG[k]) k = null;
    if (k !== kind && (!k || buf[ENG[k][0]])) { for (const s of src) { s.v.gain.setTargetAtTime(0, t, .06); s.s.stop(t + .4); } src = []; kind = k; if (k) for (const n of [ENG[k][0], ENG[k][4]]) if (n && buf[n]) { const s = A.createBufferSource(), v = A.createGain(); s.buffer = buf[n]; s.loop = true; v.gain.value = n === 'diesel' ? .3 : 1; s.connect(v).connect(f); s.start(t, Math.random() * .5); src.push({ s, v, n }); } }
    if (!k || !src.length) { g.gain.setTargetAtTime(0, t, .08); return; }
    const E = ENG[k], x = Math.min(1.25, speed + rev); for (const s of src) s.s.playbackRate.setTargetAtTime(E[1] + E[2] * x * (s.n === 'diesel' ? .5 : 1), t, .09);
    f.frequency.setTargetAtTime(650 + 3400 * x, t, .09); g.gain.setTargetAtTime(E[3] * vol * (.6 + .5 * x), t, .1);
  };
}
export function engines(kind, speed, near, nearSpeed, nearVol, dt) { if (!A) return; revs = Math.max(0, revs - dt * 1.3); mine(kind, speed, 1, revs); other(near, nearSpeed, nearVol); }
export const quack = (s = 1) => play('quack', .45, vary(s < 1 ? 1.45 : 1));
export const honkle = (s = 1) => play('quack', .4, vary(s < 1 ? .95 : .62));
export const wings = () => { play('wings', .4, vary(1.2)); play(pick('bird', 3), .22, vary(1.1)); };
export const burn = () => play('burner', .6, 1, 0, true);
export const hydraulic = () => { revs = .6; play('spray', .12, .6); };
export const jet = () => { revs = 1; play('spray', .5, 1.2); play(pick('splash', 3), .5); };
export const ignite = () => { play('start', .5); revs = .55; };
export const bark = (p = 1, g = .3) => { const pup = p > 1.1, n = pup ? pick('bark', 3) : 'bark' + (p < .9 ? 4 : 5), r = vary(pup ? p * 1.12 : p), v = Math.min(1, g * 2.6); play(n, v, r); if (Math.random() < .75) play(n, v * .9, vary(r, .04), .2 + Math.random() * .07); };
export const boing = (g = .25) => { if (g < .15) play(pick('soft', 3), .5, vary(1.5)); else { play(pick('bump', 3), Math.min(.9, g * 2.6), vary(.95)); play(pick('soft', 3), .5, vary(.9)); } };
export const hop = () => { play('whoosh', .16, 1.7); play(pick('step', 5), .5); };
export const out_ = () => { play('whoosh', .14, 1.5); play(pick('step', 5), .6, 1, .38); };
export const thud = g => { play(pick('soft', 3), Math.min(1, g * 3.4), vary(.75)); play(pick('bump', 3), Math.min(.5, g), .8); };
export const rustle = () => play(pick('leaves', 2), .7, vary(1.1));
export const honk = (f = 390) => { const n = f < 350 ? ['horn', .84] : ['beep', 1]; if (f < 350) { play(n[0], .5, n[1]); play(n[0], .5, n[1], .42); } else { play(n[0], .7, n[1]); } };
export const big = () => play('bighorn', .75, 1, 0, true);
export const siren = () => { play('siren', .42, 1, 0, true); play('spray', .7); };
export const zoom = () => { revs = 1; play('whoosh', .3, .9); };
export const peel = () => { revs = 1; play('skid', .4); play('whoosh', .3); };
export const chug = () => { revs = .9; };
export const lift = () => { revs = .5; play('dirt', .85, 1, .3, true); };
export const jingle = () => play('jingle', .6, 1, 0, true);
export const step = () => play(pick('step', 5), .32, vary(1.15, .1));
export const splash = g => play(pick('splash', 3), g, vary(.95, .15));
let birdT = 3, waveT = 1;
export function ambient(dt, sea) { if (!A) return; birdT -= dt; waveT -= dt; if (birdT < 0) { birdT = 5 + Math.random() * 9; play(pick('bird', 3), .09 + Math.random() * .07, vary(1, .08)); } if (waveT < 0) { waveT = 2.2 + Math.random(); if (sea > 0) play(pick('wave', 2), .3 * sea, vary(.95)); } }

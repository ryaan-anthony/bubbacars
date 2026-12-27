import * as T from '../vendor/three.module.min.js';
import { clamp, lerp, damp, wrap, Builder, mesh, paint, matte } from './geo.js';
import { makeDog, BUBBA, PALS } from './dogs.js';
import { makeVehicle } from './vehicles.js';
import { buildWorld, height, shore, circles, nearCircles, wet, BZ, lakeD, lakeN, lakeP, LAKE, onDock, DOCK_Y, boxes, fades, LOOPS, CARS } from './world.js';
import * as snd from './audio.js';
import { makeCritters } from './critters.js';

const $ = i => document.getElementById(i), TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a);
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = 1.08;
// One soft, sun-washed grade for everything: calmer colours, lifted shadows, a little warmth
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color = pow( NeutralToneMapping( color ), vec3( .4545 ) );
  float l = dot( color, vec3( .3, .59, .11 ) );
  color = mix( vec3( l ), color, .84 );
  color = mix( vec3( .17, .14, .20 ), vec3( 1., .985, .95 ), color );
  return pow( clamp( color, 0., 1. ), vec3( 2.2 ) );
}`);
const scene = new T.Scene(); scene.background = new T.Color('#b5dcea'); scene.fog = new T.Fog('#b5dcea', 60, 190);
const cam = new T.PerspectiveCamera(42, 1, .5, 420);
scene.add(new T.HemisphereLight('#e4f5ff', '#9cc474', 1.75));
const sun = new T.DirectionalLight('#fff0cf', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 110 }); scene.add(sun, sun.target);
const world = buildWorld(scene);

// ---------- things that move
const cars = CARS.map(([k, x, z, h, tint]) => { const v = makeVehicle(k, tint); Object.assign(v, { x, z, h, y: height(x, z) }); scene.add(v.root); return v; });
const NPC = [['buggy', 0, 20, 1, '#ff8a2b'], ['pickup', 0, 115, 1, '#5ccf7a'], ['race', 0, 210, -1, '#b06bff'], ['bus', 2, 30, 1], ['buggy', 2, 170, -1, '#3fb6e8'], ['pickup', 2, 300, 1, '#e2453b'], ['ice', 2, 430, -1, '#5ccf7a'], ['race', 3, 5, 1, '#ff8fc0'], ['race', 3, 40, 1, '#ffffff'],
  ['pickup', 4, 60, 1, '#ffd23e'], ['buggy', 4, 380, -1, '#ff5a4a'], ['bus', 4, 640, 1],
  ['ice', 1, 5, 1], ['buggy', 1, 45, -1, '#ff8fc0'], ['pickup', 1, 80, 1, '#ffd23e']];
NPC.forEach(([k, loop, at, dir, tint], i) => {
  const v = makeVehicle(k, tint), L = LOOPS[loop], p = L[at % L.length], q = L[(at + dir + L.length) % L.length];
  Object.assign(v, { x: p.x, z: p.z, h: Math.atan2(q.x - p.x, q.z - p.z), npc: { loop, at, dir, stuck: 0, back: 0, wait: 0, lane: 1.9, pace: loop === 3 ? .8 : rand(.5, .62), chat: 0, voice: rand(.75, 1.4) } });
  v.dog = makeDog(PALS[i % PALS.length]); v.dog.sit(true); v.dog.root.scale.setScalar(.95); v.seat.add(v.dog.root); v.driver = v.dog; scene.add(v.root); cars.push(v);
});
const bubba = { dog: makeDog(BUBBA), x: 0, z: 1.5, y: 0, vx: 0, vz: 0, vy: 0, h: .35, rad: .6, len: 0, mass: .4, car: null, jump: null, air: false, foot: true };
scene.add(bubba.dog.root);
const toys = [];
const toy = (g, x, z, r, ball, mass = .12) => { scene.add(g); toys.push({ g, x, z, y: height(x, z), vx: 0, vz: 0, vy: 0, rad: r, len: 0, mass, ball, toy: true, tip: 0, q: new T.Quaternion() }); };
const beach = c => { const b = new Builder(); for (let i = 0; i < 6; i++) b.add(new T.SphereGeometry(.8, 5, 14, i * TAU / 6, TAU / 6), i % 2 ? '#ffffff' : c[i / 2]); return mesh(b, paint); };
for (const [x, z] of [[-6, 5], [-19, 107 + BZ], [19, 106 + BZ], [-140, -4], [-122, -14], [-20, -112], [-50, -44], [-36, -44]]) toy(beach(['#ff5f57', '#3fb6e8', '#ffd23e']), x, z, .8, true);
for (const [x, z] of [[-130, -2], [-138, -12], [-126, -22], [-146, -16], [-131, 4]]) toy(mesh(new Builder().ball('#d4ea3a', .55, .55, .55, 0, 0, 0).torus('#ffffff', .54, .03, 0, 0, 0, .6, .4).torus('#ffffff', .54, .03, 0, 0, 0, -.8, 1.4), matte), x, z, .55, true);
const cone = () => mesh(new Builder().box('#ff7a2f', .9, .1, .9, 0, .05, 0, .04).cyl('#ff7a2f', .06, .32, 1, 0, .58, 0).cyl('#ffffff', .165, .225, .22, 0, .62, 0), paint);
for (const [x, z] of [[-39, 45], [-37, 47], [-35.5, 49.5], [-46, 60], [-56, 62], [112, -50], [114, -46], [140, -48], [142, -52], [-70, 100], [-84, 118], [-58, 122], [-96, 98], [-50, 36], [-53, 33]]) toy(cone(), x, z, .4);

const rock = i => { const g = new T.DodecahedronGeometry(.62, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = 1 + .13 * Math.sin(x * 9 + i) * Math.cos(y * 8 + z * 7); p.setXYZ(k, x * f, y * f * .86, z * f); } g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: ['#9a9088', '#b07a48', '#847b74'][i % 3], roughness: 1, flatShading: true })); m.castShadow = m.receiveShadow = true; return m; };
[[-6, 0], [-3, -2], [0, -4], [2, 3], [6, 10], [-10, 6], [12, 4], [-16, 4], [4, -12], [-20, -2]].forEach(([x, z], i) => { toy(rock(i), -163 + x, -165 + z, .6, true, .5); toys[toys.length - 1].rock = true; });
for (const [x, z] of [[-150, -150], [-158, -140], [-190, -160], [-128, -166]]) toy(cone(), x, z, .4);
const chute = mesh(new Builder().add(new T.SphereGeometry(1.7, 20, 8, 0, TAU, 0, 1.25), '#ff5f57', 0, 2.3, 0, 0, 0, 0, 1, .8, 1).add(new T.SphereGeometry(1.72, 5, 8, 0, TAU / 6, 0, 1.25), '#ffffff', 0, 2.3, 0, 0, 0, 0, 1, .8, 1).add(new T.SphereGeometry(1.72, 5, 8, TAU / 3, TAU / 6, 0, 1.25), '#ffffff', 0, 2.3, 0, 0, 0, 0, 1, .8, 1).add(new T.SphereGeometry(1.72, 5, 8, TAU * 2 / 3, TAU / 6, 0, 1.25), '#ffffff', 0, 2.3, 0, 0, 0, 0, 1, .8, 1).cyl('#ffffff', .015, .015, 2.4, .6, 1.7, 0, 0, 0, -.55, 5).cyl('#ffffff', .015, .015, 2.4, -.6, 1.7, 0, 0, 0, .55, 5), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .8 })); chute.visible = false; scene.add(chute);

// arrow that hovers over cars that Bubba can take
const arrows = Array.from({ length: 4 }, () => { const m = mesh(new Builder().add(new T.ConeGeometry(.5, .75, 20), '#ffd23e', 0, 0, 0, Math.PI).cyl('#ffd23e', .2, .2, .5, 0, .55, 0), new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ffb000', emissiveIntensity: .45, roughness: .4 })); m.visible = false; scene.add(m); return m; });

// ---------- particles
const PN = 260, puffs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .8 }), PN), ps = Array.from({ length: PN }, () => ({ l: 0 })), po = new T.Object3D(), pc = new T.Color(); let pi = 0;
puffs.frustumCulled = false; scene.add(puffs); for (let i = 0; i < PN; i++) puffs.setColorAt(i, pc.set('#fff'));
function puff(x, y, z, o) { const p = ps[pi]; Object.assign(p, { x, y, z, vx: 0, vy: 1, vz: 0, l: .6, s: .25, g: 0, grow: 0, bounce: false }, o); p.m = p.l; puffs.setColorAt(pi, pc.set(o.c || '#fff')); puffs.instanceColor.needsUpdate = true; pi = (pi + 1) % PN; }
const FUN = ['#ff5f57', '#ffd23e', '#3fb6e8', '#5ccf7a', '#ff8fc0', '#ffffff'];
const burst = (x, y, z, n, cs, sp = 5) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; puff(x, y, z, { vx: Math.cos(a) * sp * rand(.4, 1), vz: Math.sin(a) * sp * rand(.4, 1), vy: rand(2.5, 6), g: 13, l: rand(.5, .8), s: rand(.09, .19), c: cs[i % cs.length] }); } };

// ---------- input: hold a finger anywhere and Bubba (or his car) heads for it; grab him and he stays under it.
// Tap a vehicle to get in, tap it again for its trick (or tap Bubba for a bark). A quick tap on the ground hops out there, or sends him there when he is on foot.
const TAP = 260;
const grab = { id: null, x: 0, y: 0, ox: 0, oz: 0 }, keys = {}, taps = new Map(); let tapTarget = null, moved = false, playing = false, idle = 0;
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), ndc = new T.Vector2(), sp3 = new T.Vector3();
function ground(px, py, y) { ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(ndc, cam); plane.constant = -y; return ray.ray.intersectPlane(plane, hit) ? hit : null; }
function screen(o, up = .8) { sp3.set(o.x, o.y + up, o.z); const d = sp3.distanceTo(cam.position); sp3.project(cam); return { x: (sp3.x + 1) / 2 * innerWidth, y: (1 - sp3.y) / 2 * innerHeight, k: innerHeight / (2 * d * Math.tan(cam.fov * Math.PI / 360)), ok: sp3.z < 1 }; }
const holdY = () => bubba.y + .7;
function pick(px, py) { // the vehicle under the finger, with a generous edge for small hands
  let best = null, bd = 1; for (const v of cars) { const q = screen(v, 1), R = Math.max(46, (v.rad + v.len * .8 + .3) * q.k), d = Math.hypot(q.x - px, q.y - py) / R; if (q.ok && d < bd) bd = d, best = v; } return best;
}
function hold(id, px, py) { const g = ground(px, py, holdY()); if (!g) return; Object.assign(grab, { id, x: px, y: py, ox: bubba.x - g.x, oz: bubba.z - g.z }); tapTarget = null; grab.lead = false; }
function lead(id, px, py) { hold(id, px, py); grab.ox = grab.oz = 0; grab.lead = true; }
const rest = new Map(); // fingers that are down but not in charge, such as a thumb that only holds the phone
const demote = () => { if (grab.id !== null) { taps.delete(grab.id); rest.set(grab.id, { x: grab.x, y: grab.y, cx: grab.x, cy: grab.y }); grab.id = null; } };
const letGo = () => { grab.id = null; };
let poke = null; // a touch on Bubba or his car that has not turned into a drag
const down = e => {
  if (!playing) { begin(); return; }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.clientX < 22 || e.clientX > innerWidth - 22) { rest.set(e.pointerId, { x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY }); return; } // a grip on the very edge
  const px = e.clientX, py = e.clientY, q = screen(bubba), v = bubba.car, R = v ? Math.max(70, (v.rad + v.len * .7) * q.k) : Math.max(58, 1.15 * q.k), other = pick(px, py);
  const mine = Math.hypot(q.x - px, q.y - py) / R; let on = mine < 1;
  if (on && other && other !== v) { const o = screen(other, 1), od = Math.hypot(o.x - px, o.y - py) / Math.max(46, (other.rad + other.len * .8) * o.k); if (od < mine) on = false; }
  if (on) { const prev = grab.id === null ? null : { ...grab }; demote(); hold(e.pointerId, px, py); bubba.dog.happy = .5; poke = { id: e.pointerId, x: px, y: py, t: performance.now(), prev }; return; }
  taps.set(e.pointerId, { x: px, y: py, cx: px, cy: py, t: performance.now() });
  if (!v) { demote(); lead(e.pointerId, px, py); }
};
const move = e => {
  if (e.pointerId === grab.id) { grab.x = e.clientX; grab.y = e.clientY; }
  if (poke && poke.id === e.pointerId && Math.hypot(e.clientX - poke.x, e.clientY - poke.y) > 16) poke = null;
  const o = rest.get(e.pointerId); if (o) { o.cx = e.clientX; o.cy = e.clientY; if (grab.id === null && !taps.size && Math.hypot(o.cx - o.x, o.cy - o.y) > 30) { rest.delete(e.pointerId); lead(e.pointerId, o.cx, o.cy); } return; }
  const t = taps.get(e.pointerId); if (!t) return; t.cx = e.clientX; t.cy = e.clientY;
  if (Math.hypot(t.cx - t.x, t.cy - t.y) > 18) { taps.delete(e.pointerId); if (grab.id !== e.pointerId) { demote(); lead(e.pointerId, t.cx, t.cy); } }
};
// in a car, wait a moment first so that a quick tap can still mean "hop out"
function ripen() { const now = performance.now(); for (const [id, t] of taps) if (now - t.t > TAP) { taps.delete(id); if (grab.id !== id) { demote(); lead(id, t.cx, t.cy); } } }
const up = e => {
  rest.delete(e.pointerId);
  if (e.pointerId === grab.id) letGo();
  if (poke && poke.id === e.pointerId) { const quick = performance.now() - poke.t < 450, prev = poke.prev, o = prev && rest.get(prev.id); poke = null; if (quick && e.type === 'pointerup') { act(); if (o) { rest.delete(prev.id); Object.assign(grab, prev, { x: o.cx, y: o.cy }); } } return; }
  const t = taps.get(e.pointerId); taps.delete(e.pointerId); if (t && e.type === 'pointerup' && performance.now() - t.t <= TAP + 40) tapAt(t.x, t.y);
};
canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { letGo(); poke = null; taps.clear(); rest.clear(); for (const k in keys) keys[k] = false; });
addEventListener('keydown', e => { if (e.repeat) return; if (/^(Arrow|Space| )/.test(e.code)) e.preventDefault(); if (!playing) { begin(); return; } keys[e.code] = true; if (e.code === 'Space') act(); if (e.code === 'KeyE' || e.code === 'Enter') hopOut(); });
addEventListener('keyup', e => keys[e.code] = false);
function tapAt(px, py) {
  if (bubba.jump) return; const v = pick(px, py), cur = bubba.car;
  if (v === cur && v) { act(); return; }
  if (v && v.npc) { v.npc.chat = .05; v.sqv -= 2; return; } // that car is taken: its driver says hi
  if (v) {
    const d = Math.hypot(v.x - bubba.x, v.z - bubba.z) - v.len - v.rad; v.cool = false; demote();
    if (d < 6) { if (cur) leave(cur); hopIn(v); } else { if (cur) hopOut(v.x, v.z); tapTarget = v; v.until = performance.now() + 9000; }
    return;
  }
  const g = ground(px, py, cur ? cur.y : bubba.y); if (!g) return;
  if (cur) { const f = cur.alt > .5 ? ground(px, py, 0) : g; if (f) hopOut(f.x, f.z); } else tapTarget = { x: g.x, z: g.z, spot: true, until: performance.now() + 5000 };
}
const press = (el, f) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!playing) begin(); f(); });

press($('snd'), () => { const m = !$('snd').classList.contains('off'); $('snd').classList.toggle('off', m); $('snd').setAttribute('aria-pressed', m); snd.mute(m); try { localStorage.bubbaMute = m ? 1 : ''; } catch {} });
$('snd').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); $('snd').dispatchEvent(new Event('pointerdown')); } });
try { if (localStorage.bubbaMute) { $('snd').classList.add('off'); snd.mute(true); } } catch {}
document.addEventListener('visibilitychange', () => snd.pause(document.hidden));
function begin() { playing = true; snd.start(); document.body.classList.add('playing'); snd.bark(1.15); bubba.dog.happy = 1; }

// ---------- getting in and out, and each vehicle's special trick
const seatW = new T.Vector3();
function hopIn(v) {
  tapTarget = null; v.driver = bubba; bubba.jump = { v, t: 0, x: bubba.x, y: bubba.y, z: bubba.z }; bubba.vx = bubba.vz = 0; snd.hop(); v.sqv += 2;
}
function seated(v) {
  bubba.jump = null; bubba.car = v; bubba.dog.sit(true); v.seat.add(bubba.dog.root); bubba.dog.root.position.set(0, 0, 0); bubba.dog.root.rotation.set(0, 0, 0); bubba.dog.happy = 1.2; if (grab.id !== null) hold(grab.id, grab.x, grab.y);
  v.sqv -= 5; if (!v.K.quiet) snd.ignite(); snd.bark(1.15, .2); burst(v.x, v.y + 2.4, v.z, 14, FUN, 4);
}
function leave(v) {
  v.seat.getWorldPosition(seatW); scene.add(bubba.dog.root); bubba.dog.sit(false); bubba.car = null; v.driver = null; v.cool = true; bubba.x = seatW.x; bubba.y = seatW.y; bubba.z = seatW.z;
}
function hopOut(tx, tz) {
  const v = bubba.car; if (!v || bubba.jump) return;
  let best = null; const D = v.rad + v.len * .35 + 1.7, a0 = tx === undefined ? v.h + Math.PI / 2 : Math.atan2(tx - v.x, tz - v.z), far = tx === undefined ? 0 : Math.hypot(tx - v.x, tz - v.z);
  const high = v.alt > 2.4; if (far > v.rad + .8 && far < (high ? 16 : 8) && free(tx, tz, .7, v) && clearOf(v, tx, tz)) best = [tx, tz];
  for (let i = 0; i < 16 && !best; i++) { const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU / 16, R = far ? v.rad + v.len + 1 : D, x = v.x + Math.sin(a) * R, z = v.z + Math.cos(a) * R; if (free(x, z, .7, v)) best = [x, z]; }
  best ||= [v.x + Math.sin(v.h + 1.57) * D, v.z + Math.cos(v.h + 1.57) * D];
  demote(); leave(v);
  bubba.jump = { t: 0, x: seatW.x, y: seatW.y, z: seatW.z, to: best, dur: high ? 1.2 + v.alt * .13 : .42, chute: high }; bubba.h = Math.atan2(best[0] - v.x, best[1] - v.z); snd.out_();
}
const clearOf = (v, x, z) => { let ok = true; eachCircle(v, (a, b) => { if (Math.hypot(a - x, b - z) < v.rad + .7) ok = false; }); return ok; };
function free(x, z, r, not) {
  if (Math.hypot(x, z) > shore(Math.atan2(z, x)) - 4) return false;
  return circles.every(c => Math.hypot(c.x - x, c.z - z) > c.r + r) && boxes.every(b => Math.abs(b.x - x) > b.hw + r || Math.abs(b.z - z) > b.hd + r) && cars.every(v => v === not || Math.hypot(v.x - x, v.z - z) > v.rad + v.len + r);
}
let cd = 0;
function act() {
  if (cd > 0 || bubba.jump) return; const v = bubba.car; bubba.dog.happy = .7;
  if (!v) { cd = .35; snd.bark(1.15); if (!bubba.air) { bubba.vy = 5.2; bubba.air = true; } greet(bubba.x, bubba.z); return; }
  cd = .5; const f = [Math.sin(v.h), Math.cos(v.h)];
  switch (v.K.act) {
    case 'horn': snd.honk(v.kind === 'pickup' ? 300 : 415); v.sqv -= 3; break;
    case 'jump': if (!v.air) { v.vy = 9.5; v.air = true; snd.zoom(); burst(v.x, v.y + .3, v.z, 10, ['#e9dcbc', '#ffffff'], 5); } break;
    case 'water': v.actT = 1.5; cd = 1.5; snd.siren(); break;
    case 'tip': v.actT = 2.4; cd = 1.2; snd.lift(); v.dumped = false; break;
    case 'stop': v.actT = 1.8; snd.big(); v.sqv -= 3; break;
    case 'boost': v.actT = 1.1; cd = 1.3; snd.peel(); break;
    case 'puff': v.actT = .6; snd.chug(); v.sqv -= 2.5; break;
    case 'blade': v.actT = 1.6; snd.hydraulic(); break;
    case 'boom': v.actT = 3.2; cd = 1.2; snd.hydraulic(); break;
    case 'roll': case 'twirl': v.actT = 1.1; cd = 1.2; snd.zoom(); break;
    case 'burn': v.actT = 1.6; cd = 1.2; snd.burn(); break;
    case 'quack': v.actT = .5; snd.quack(); v.sqv -= 3; break;
    case 'jet': v.actT = 1; cd = 1.1; snd.jet(); v.sqv += 4; break;
    case 'music': v.actT = 1.7; cd = 1.7; snd.jingle(); break;
  }
  greet(v.x, v.z);
}
// nearby dogs answer
function greet(x, z) { let n = 0; for (const v of cars) if (v.npc && n < 2 && Math.hypot(v.x - x, v.z - z) < 17) { n++; v.npc.chat = .45 + n * .3; } }

// ---------- physics
const eachCircle = (o, f) => { if (!o.len) return f(o.x, o.z, 0); const s = Math.sin(o.h), c = Math.cos(o.h); f(o.x + s * o.len, o.z + c * o.len, 1); f(o.x - s * o.len, o.z - c * o.len, -1); if (o.len > 1) f(o.x, o.z, 0); };
let bumpCd = 0; const WADE = 3;
// near deep water a car's course bends along the beach, so holding "out to sea" never gets it stuck
function alongShore(v, dx, dz) {
  if (Math.abs(v.x - LAKE.x) < 75 && !(v.alt > .5)) { const d = lakeD(v.x, v.z), n = lakeN(v.x, v.z); [dx, dz] = v.K.boat ? bend(v, dx, dz, -d - v.rad - v.len - .5, n[0], n[1], 8) : bend(v, dx, dz, d + 1.6 - v.len, -n[0], -n[1], 9); }
  const r = Math.hypot(v.x, v.z); if (r < 285) return [dx, dz];
  return bend(v, dx, dz, shore(Math.atan2(v.z, v.x)) + (v.alt > .5 ? 26 : WADE) - v.rad - v.len - r, v.x / r, v.z / r, 13);
}
// d: distance left before the edge; (ox, oz): the way that leads out over it
function bend(v, dx, dz, d, ox, oz, reach) {
  const wo = dx * ox + dz * oz; if (d > reach + 2 || wo <= 0) return [dx, dz];
  const f = clamp(1 - (d - 2) / reach, 0, 1), tx = -oz, tz = ox, l = Math.hypot(dx, dz) || 1, ts = (dx * tx + dz * tz) / l, hs = Math.sin(v.h) * tx + Math.cos(v.h) * tz, sg = Math.abs(ts) > .25 ? Math.sign(ts) : Math.sign(hs) || 1;
  return [dx - ox * wo * f * 1.25 + tx * sg * wo * f, dz - oz * wo * f * 1.25 + tz * sg * wo * f];
}
function wallHit(o, nx, nz, pen, k, tree) {
  o.x += nx * pen; o.z += nz * pen; const vn = o.vx * nx + o.vz * nz;
  if (vn < 0) { const e = o.toy ? .7 : .45; o.vx -= nx * vn * (1 + e); o.vz -= nz * vn * (1 + e);
    if (vn < -3 && !o.toy) { if (o.sqv !== undefined) { o.sqv -= Math.min(5, -vn * .5); } if (near(o)) { if (bumpCd <= 0) { snd.boing(.2); bumpCd = .2; } if (tree) { snd.rustle(); for (let i = 0; i < 9; i++) puff(o.x - nx * 1.2 + rand(-1.3, 1.3), 3 + rand(-.6, .8), o.z - nz * 1.2 + rand(-1, 1), { vx: rand(-1.4, 1.4), vz: rand(-1, 1), vy: rand(-.4, 1), g: 3.4, l: 1.2, s: .12, c: ['#62bd49', '#8ad15f', '#4fa83c'][i % 3] }); } } } }
  if (k && o.len) o.h += k * (nx * Math.cos(o.h) - nz * Math.sin(o.h)) * Math.min(.05, pen * .5);
}
const near = o => Math.hypot(o.x - focus.x, o.z - focus.z) < 26;
function statics(o) {
  eachCircle(o, (x, z, k) => {
    for (const c of o.alt > 3 ? [] : nearCircles(x, z)) { if (c.dock && !(o.K && o.K.boat)) continue; const dx = x - c.x, dz = z - c.z, R = c.r + o.rad * (c.tree && o.len ? .8 : 1); if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.hypot(dx, dz); if (d < R && d > .001) wallHit(o, dx / d, dz / d, R - d, k, c.tree); }
    for (const b of boxes) { if (o.alt > b.h + .5) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > b.hw + o.rad || Math.abs(dz) > b.hd + o.rad) continue; const cx = clamp(dx, -b.hw, b.hw), cz = clamp(dz, -b.hd, b.hd); let nx = dx - cx, nz = dz - cz, d = Math.hypot(nx, nz); if (d >= o.rad) continue;
      if (d < .001) { const px = b.hw - Math.abs(dx), pz = b.hd - Math.abs(dz); if (px < pz) wallHit(o, Math.sign(dx) || 1, 0, px + o.rad, k); else wallHit(o, 0, Math.sign(dz) || 1, pz + o.rad, k); } else wallHit(o, nx / d, nz / d, o.rad - d, k); }
    if (!(o.alt > .5) && !o.foot && Math.abs(x - LAKE.x) < 75) { const d = lakeD(x, z), boat = o.K && o.K.boat; if (d < 9) { // boats stay on the lake, wheels stay out of its deep part, Bubba and balls may swim
      const p = boat ? d + o.rad * .7 + .5 : o.ball && !o.rock ? 0 : -d - 1.6; if (p > 0) { const [a, b] = lakeN(x, z), q = boat ? -1 : 1, nx = a * q, nz = b * q, vn = o.vx * nx + o.vz * nz; o.x += nx * p; o.z += nz * p; if (vn < 0) { o.vx -= nx * vn; o.vz -= nz * vn; } } } }
    const r = Math.hypot(x, z); if (r > 300) { const S = shore(Math.atan2(z, x)) + (o.alt > .5 ? 26 : WADE) - o.rad, p = r - S; if (p > 0) { const nx = -x / r, nz = -z / r, vn = o.vx * nx + o.vz * nz; o.x += nx * p; o.z += nz * p; if (vn < 0) { const e = o.toy ? 1.6 : 1; o.vx -= nx * vn * e; o.vz -= nz * vn * e; } } }
  });
}
function pair(a, b) {
  const lim = a.rad + a.len + b.rad + b.len; if (Math.abs(a.x - b.x) > lim || Math.abs(a.z - b.z) > lim || Math.abs(a.y - b.y) > 1.7) return;
  let pen = 0, nx, nz, ka, kb;
  eachCircle(a, (ax, az, i) => eachCircle(b, (bx, bz, j) => { const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), p = a.rad + b.rad - d; if (p > pen && d > .001) pen = p, nx = dx / d, nz = dz / d, ka = i, kb = j; }));
  if (!pen) return;
  // Bubba touching a free car hops straight in
  if (a.foot) { if (!b.toy && !b.driver && !b.cool && playing) { hopIn(b); return; } }
  const ia = 1 / a.mass, ib = 1 / b.mass, s = ia + ib; a.x -= nx * pen * ia / s; a.z -= nz * pen * ia / s; b.x += nx * pen * ib / s; b.z += nz * pen * ib / s;
  if (a.len) a.h -= ka * (nx * Math.cos(a.h) - nz * Math.sin(a.h)) * .03 * ia / s; if (b.len) b.h += kb * (nx * Math.cos(b.h) - nz * Math.sin(b.h)) * .03 * ib / s;
  const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv >= 0) return;
  const j = -(1 + (b.toy ? .9 : .75)) * rv / s; a.vx -= nx * j * ia; a.vz -= nz * j * ia; b.vx += nx * j * ib; b.vz += nz * j * ib;
  if (b.toy && rv < -2) { b.vy = Math.min(7, -rv * (b.ball ? .45 : .35)); b.y += .05; if (near(b)) snd.boing(.13); b.tip = 1; return; }
  if (rv < -2.2) { // bumper car moment
    const k = Math.min(1, -rv / 11); for (const o of [a, b]) { if (o.sqv !== undefined) o.sqv -= 3 + k * 4; const d = o.npc ? o.dog : o === bubba || o === bubba.car ? bubba.dog : null; if (d) d.happy = .9; if (o.npc && o.npc.chat <= 0) o.npc.chat = rand(.1, .3); if (o.foot && !o.air) { o.vy = 3.4; o.air = true; } }
    if (near(a) && bumpCd <= 0) { bumpCd = .18; snd.boing(.18 + k * .14); burst((a.x + b.x) / 2, Math.max(a.y, b.y) + 1.1, (a.z + b.z) / 2, 7 + k * 8 | 0, ['#ffd23e', '#ffffff', '#ff8fc0', '#3fb6e8'], 5); }
  }
}
function drive(v, want, amt, dt, limit = 1, held = false) {
  const K = v.K, boost = (K.act === 'boost' || K.act === 'jet') && v.actT > 0 ? 1.45 : 1; let target = 0, dh = 0;
  if (amt > .05) { dh = wrap(want - v.h); const turn = K.turn * (held ? 1.6 : 1) * (held && Math.abs(dh) > 1.7 && Math.abs(v.spd) < 8 ? 1.7 : 1) * (v.air && !K.air ? .4 : 1) * (.62 + .38 * Math.min(1, Math.abs(v.spd) / 6)); const st = clamp(dh, -turn * dt, turn * dt); v.h = wrap(v.h + st); v.steer = damp(v.steer, clamp(dh * 1.6, -1, 1), 10, dt); target = K.max * limit * boost * amt * clamp(.3 + .7 * Math.cos(dh), .22, 1); } else v.steer = damp(v.steer, 0, 8, dt);
  if (K.air) v.thr = amt; if (v.air && !K.air) return; const s = Math.sin(v.h), c = Math.cos(v.h), f = v.vx * s + v.vz * c, l = v.vx * c - v.vz * s;
  const nf = target > f ? Math.min(target, f + K.accel * (held ? 2 : 1) * boost * dt) : damp(f, target, held ? 6 : amt > .05 ? 2.2 : 2.6, dt), nl = l * Math.exp(-(K.grip || 7) * dt); v.vx = s * nf + c * nl; v.vz = c * nf - s * nl;
}
const footY = (x, z) => { const h = height(x, z); if (Math.abs(x - LAKE.x) > 75) return h; return onDock(x, z) ? Math.max(h, DOCK_Y) : lakeD(x, z) < 3 ? Math.max(h, LAKE.y - .74) : h; };
const landOK = (v, x, z) => Math.hypot(x, z) < shore(Math.atan2(z, x)) - 11 && lakeD(x, z) > v.rad + v.len + 1 && free(x, z, v.rad + v.len * .7 + .4, v);
function flight(v, dt) { // rises while someone steers, and settles on the nearest clear ground when nobody does
  const go = v.driver === bubba && v.thr > .05 && (!v.K.takeoff || v.alt > .3 || Math.abs(v.spd) > v.K.takeoff); let goal = go ? v.K.air + (v.actT > 0 && v.K.act === 'burn' ? 4 : 0) : 0;
  if (!go && v.alt > .3) { v.padT = (v.padT || 0) - dt; if (!landOK(v, v.x, v.z)) { goal = Math.max(5, Math.min(v.alt, v.K.air));
      if (!v.pad || v.padT < 0) { v.pad = null; v.padT = 1.5; for (let r = 3; r < 70 && !v.pad; r += 3) for (let i = 0; i < 12 && !v.pad; i++) { const a = v.h + i * TAU / 12, x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r; if (landOK(v, x, z)) v.pad = [x, z]; } }
      if (v.pad) { const dx = v.pad[0] - v.x, dz = v.pad[1] - v.z, l = Math.hypot(dx, dz) || 1, q = Math.min(6, l * 1.5) * dt / l; v.x += dx * q; v.z += dz * q; } } else v.pad = null; }
  v.av = damp(v.av, clamp((goal - v.alt) * 1.3, v.alt < 2 && !go ? -2.2 : -4.5, 5), 3.2, dt); v.alt = Math.max(0, v.alt + v.av * dt); if (v.alt === 0) v.av = Math.max(0, v.av); if (!go && v.alt < .04) v.alt = 0;
  const g = Math.max(height(v.x, v.z), v.alt > .3 ? -.5 : -9); v.gy = v.gy === undefined || v.alt < .05 ? g : damp(v.gy, g, 3, dt); v.y = v.gy + v.alt; v.air = v.alt > .15;
  if (v.air) v.gp = v.gr = 0; else { const s = Math.sin(v.h), c = Math.cos(v.h); v.gp = Math.atan2(height(v.x - s, v.z - c) - height(v.x + s, v.z + c), 2); v.gr = Math.atan2(height(v.x + c, v.z - s) - height(v.x - c, v.z + s), 2); }
}
function vertical(o, dt, g = 21) {
  if (o.K && o.K.air) return flight(o, dt);
  if (o.K && o.K.boat) { const q = clamp(Math.abs(o.spd) / o.K.max, 0, 1); o.y = LAKE.y + Math.sin(time * 1.7 + o.x) * .05 + q * .12; o.gp = Math.sin(time * 1.4 + o.z) * .025 - q * .13; o.gr = Math.sin(time * 1.9 + o.x) * .035; o.air = false; o.vy = 0; return; }
  let gy; if (o.len) { const s = Math.sin(o.h) * o.len, c = Math.cos(o.h) * o.len, a = height(o.x + s, o.z + c), b = height(o.x - s, o.z - c); gy = Math.max((a + b) / 2, height(o.x, o.z) - .25); o.gp = Math.atan2(b - a, 2 * o.len); const w = o.K.axle[0]; o.gr = Math.atan2(height(o.x + Math.cos(o.h) * w, o.z - Math.sin(o.h) * w) - height(o.x - Math.cos(o.h) * w, o.z + Math.sin(o.h) * w), 2 * w); } else { gy = o.foot ? footY(o.x, o.z) : height(o.x, o.z); if (o.ball && !o.rock && lakeD(o.x, o.z) < 1) gy = Math.max(gy, LAKE.y - .3); }
  if (o.air) { o.vy -= g * dt; o.y += o.vy * dt; if (o.y <= gy) { const iv = o.vy; o.y = gy; o.air = false; o.vy = 0; if (o.sqv !== undefined && iv < -3) { o.sqv += iv * .9; if (near(o)) { snd.thud(Math.min(.35, -iv * .035)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; puff(o.x + Math.sin(a) * 1.2, o.y + .2, o.z + Math.cos(a) * 1.2, { vx: Math.sin(a) * 3.5, vz: Math.cos(a) * 3.5, vy: .8, l: .5, s: .22, grow: .7, c: '#f0e4c8' }); } if (o === bubba.car) bubba.dog.happy = .8; } } if (o.ball && iv < -2) { o.vy = -iv * .62; o.air = true; } } }
  else { const v = (gy - o.y) / dt; if (v < o.vy - g * dt * 1.6 && o.vy > 1.2) { o.air = true; o.y += o.vy * dt; } else { o.vy = clamp(v, -8, 7.5); o.y = gy; } if (o.y > gy + .3) o.air = true; }
}
function brain(v, dt) {
  const n = v.npc, L = LOOPS[n.loop], N = L.length; let bi = n.at, bd = 1e9;
  for (let k = -3; k < 12; k++) { const i = (n.at + k * n.dir + N * 2) % N, p = L[i], d = (p.x - v.x) ** 2 + (p.z - v.z) ** 2; if (d < bd) bd = d, bi = i; }
  if (bd > 900) { L.forEach((p, i) => { const d = (p.x - v.x) ** 2 + (p.z - v.z) ** 2; if (d < bd) bd = d, bi = i; }); } n.at = bi;
  const look = 4, a = L[(bi + look * n.dir + N) % N], b = L[(bi + (look + 1) * n.dir + N) % N], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; let tx = a.x - dz / l * n.lane, tz = a.z + dx / l * n.lane, amt = 1;
  const s = Math.sin(v.h), c = Math.cos(v.h);
  const ahead = (o, m) => { const ex = o.x - v.x, ez = o.z - v.z, f = ex * s + ez * c, r = ex * c - ez * s, reach = 5 + v.len + (o.len || 0); return f > 0 && f < reach && Math.abs(r) < v.rad + o.rad + m ? { f, r } : null; };
  if (!bubba.car && !bubba.jump) { const h = ahead(bubba, .5); if (h) { amt = 0; if (n.wait <= 0) { n.wait = 2.5; if (n.chat <= 0) n.chat = .2; } } } n.wait -= dt;
  if (amt) for (const o of cars) if (o !== v) { const h = ahead(o, 0); if (h && !(o === bubba.car)) { if (o.npc && Math.cos(o.h - v.h) > 0) amt = Math.min(amt, .35); else { const q = h.r > 0 ? -1 : 1; tx += c * q * 3.4; tz -= s * q * 3.4; amt = .6; } } }
  const sp = Math.hypot(v.vx, v.vz); n.stuck = amt > 0 && sp < .8 ? n.stuck + dt : Math.max(0, n.stuck - dt * 2); if (n.stuck > 1.6) { n.stuck = 0; n.back = .9; n.side = Math.random() < .5 ? -1 : 1; }
  if (n.back > 0) { n.back -= dt; v.vx = damp(v.vx, -s * 4, 5, dt); v.vz = damp(v.vz, -c * 4, 5, dt); v.h += n.side * dt * 1.1; return; }
  drive(v, Math.atan2(tx - v.x, tz - v.z), amt, dt, n.pace * (v.kind === 'race' ? .85 : 1));
  if (n.chat > 0) { n.chat -= dt; if (n.chat <= 0) { v.dog.happy = .9; if (near(v)) snd.bark(n.voice, .14); } }
}
function step(dt) {
  const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), iy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  let amt = playing ? Math.min(1, Math.hypot(ix, iy)) : 0, want = Math.atan2(ix, iy), held = false, gx = 0, gz = 0, gd = 0;
  ripen();
  if (grab.id !== null && !bubba.jump) {
    const g = ground(grab.x, grab.y, holdY()); held = !!g;
    if (g) { gx = g.x + grab.ox - bubba.x; gz = g.z + grab.oz - bubba.z; gd = Math.hypot(gx, gz); want = Math.atan2(gx, gz); amt = bubba.car ? clamp((gd - .5) / 3, 0, 1) : gd > .06 ? 1 : 0; if (gd > .8) moved = true; if (gd < .5) grab.lead = false; }
  }
  if (amt > .1 || held) { tapTarget = null; idle = 0; } else idle += dt; if (amt > .1 && !held) moved = true;
  if (tapTarget && !bubba.car) { const dx = tapTarget.x - bubba.x, dz = tapTarget.z - bubba.z; if (tapTarget.driver || performance.now() > tapTarget.until || (tapTarget.spot && Math.hypot(dx, dz) < .5)) tapTarget = null; else { want = Math.atan2(dx, dz); amt = .9; tapTarget.cool = false; } }
  if (bubba.car && amt > .05) { const a = alongShore(bubba.car, Math.sin(want), Math.cos(want)); want = Math.atan2(a[0], a[1]); }
  for (const v of cars) { v.actT = Math.max(0, v.actT - dt); if (v.npc) brain(v, dt); else if (v === bubba.car) { drive(v, want, amt, dt, held ? 1.2 : 1, held);
      if (v.K.boat) { v.jam = amt > .2 && Math.hypot(v.x - (v.jx || 0), v.z - (v.jz || 0)) < .6 * dt * 60 * .05 ? (v.jam || 0) + dt : Math.max(0, (v.jam || 0) - dt * .5); v.jx = v.x; v.jz = v.z; if (v.jam > .45) { v.jam = Math.min(v.jam, 1); const dx = LAKE.x - v.x, dz = LAKE.z - v.z, l = Math.hypot(dx, dz) || 1; v.vx += dx / l * 26 * dt; v.vz += dz / l * 26 * dt; v.h = wrap(v.h + clamp(wrap(Math.atan2(dx, dz) - v.h), -2.5 * dt, 2.5 * dt)); } } } else { v.still = !v.air && !v.alt && Math.abs(v.vx) + Math.abs(v.vz) < .03; if (!v.still) drive(v, v.h, 0, dt); }
    if (v.cool && Math.hypot(v.x - bubba.x, v.z - bubba.z) > v.rad + v.len + 2.2 && !bubba.jump) v.cool = false; }
  if (!bubba.car && !bubba.jump) { if (amt > .08 && (!held || gd > .25)) bubba.h = wrap(bubba.h + clamp(wrap(want - bubba.h), -11 * dt, 11 * dt)); if (held) { const q = Math.min(lerp(grab.lead ? 9 : 17, 10.5, chase), gd * 14) / (gd || 1), f = bubba.air ? 6 : 30; bubba.vx = damp(bubba.vx, gx * q, f, dt); bubba.vz = damp(bubba.vz, gz * q, f, dt); } else { const sp = amt * 7.2; bubba.vx = damp(bubba.vx, amt > .08 ? Math.sin(want) * sp : 0, bubba.air ? 2 : 10, dt); bubba.vz = damp(bubba.vz, amt > .08 ? Math.cos(want) * sp : 0, bubba.air ? 2 : 10, dt); } }
  const foot = !bubba.car && !bubba.jump, all = [...cars, ...toys]; if (foot) all.push(bubba);
  for (const o of all) { o.x += o.vx * dt; o.z += o.vz * dt; if (o.toy) { const f = Math.exp(-(o.ball ? .5 : 2.6) * dt * (o.air ? .2 : 1)); o.vx *= f; o.vz *= f; } }
  for (let i = 0; i < cars.length; i++) { for (let j = i + 1; j < cars.length; j++) pair(cars[i], cars[j]); for (const t of toys) pair(cars[i], t); }
  if (foot) { for (const t of toys) pair(bubba, t); for (const v of cars) { if (bubba.jump) break; pair(bubba, v); } }
  for (const o of all) { if (o.still && !o.driver && !o.air && Math.abs(o.vx) + Math.abs(o.vz) < .03) { o.spd = 0; continue; } statics(o); vertical(o, dt); if (o.K) o.spd = o.vx * Math.sin(o.h) + o.vz * Math.cos(o.h); }
  bumpCd -= dt; cd -= dt;
}

// ---------- drawing
const focus = new T.Vector3(0, 0, 1.5), lookP = new T.Vector3(), camP = new T.Vector3(); let chase = 0, zoom = .62, time = 0;
const near2 = []; const movers = () => { near2.length = 0; if (!bubba.car && !bubba.jump) near2.push(bubba); for (const v of cars) if (v.driver && Math.hypot(v.x - focus.x, v.z - focus.z) < 60) near2.push(v); return near2; };
const critters = makeCritters(scene, (x, z, r) => free(x, z, r), snd);
let splashT = 0, stepD = 0;
const q1 = new T.Quaternion(), ax = new T.Vector3();
function visuals(dt) {
  time += dt; world.tick(time);
  for (const v of cars) {
    if (v.still && !v.driver && Math.abs(v.sq) + Math.abs(v.sqv) < .001 && v.actT <= 0 && v.set && !v.bed && !v.sign && !v.boom && !v.K.boat && !v.alt) continue; v.set = true;
    v.root.position.set(v.x, v.y, v.z); v.root.rotation.y = v.h;
    if (v.air && !v.K.air) v.pitch = damp(v.pitch, clamp(-v.vy * .035, -.3, .3), 3, dt); else { v.pitch = damp(v.pitch, v.gp || 0, 14, dt); v.roll = damp(v.roll, v.gr || 0, 14, dt); }
    v.tilt.rotation.x = v.pitch; v.tilt.rotation.z = v.roll;
    v.sqv += (-v.sq * 210 - v.sqv * 11) * dt; v.sq = clamp(v.sq + v.sqv * dt, -.45, .45);
    const sp = v.spd / v.K.max; v.lean = damp(v.lean, v.K.air && v.air ? -v.steer * (v.kind === 'plane' ? .5 : v.kind === 'heli' ? .28 : .05) : v.K.boat ? v.steer * sp * .3 : clamp(-v.steer * sp * .16, -.15, .15), v.K.air ? 4 : 7, dt);
    if (v.kind === 'plane' && v.air) v.pitch = damp(v.pitch, clamp(-v.av * .075, -.35, .3), 4, dt); if (v.kind === 'heli' && v.air) v.pitch = damp(v.pitch, sp * .24, 4, dt);
    v.sus.position.y = v.sq * .55 + (v.driver ? Math.sin(time * 34 + v.mass) * .006 : 0); v.sus.scale.set(1 - v.sq * .22, 1 + v.sq * .45, 1 - v.sq * .22); v.sus.rotation.z = v.lean; if (v.K.act === 'roll') { const k = v.actT > 0 && v.alt > 1.5 ? 1 - v.actT / 1.1 : 0; v.sus.rotation.z += k * k * (3 - 2 * k) * TAU; v.sus.position.y += Math.sin(k * Math.PI) * 1.2; } if (v.K.act === 'twirl') { const k = v.actT > 0 ? 1 - v.actT / 1.1 : 0; v.sus.rotation.y = k * k * (3 - 2 * k) * TAU; }
    for (const w of v.wheels) { w.m.rotation.x += v.spd * dt / w.R; if (w.front) w.s.rotation.y = v.steer * .5; }
    if (v.npc) v.dog.update(dt, clamp(Math.abs(sp), 0, 1), v.steer);
    const s = Math.sin(v.h), c = Math.cos(v.h), at = (r, y, f) => [v.x + c * r + s * f, v.y + y, v.z - s * r + c * f];
    if (v.prop || v.rotor) { v.rpm = damp(v.rpm || 0, v.driver ? 1 : v.alt > .1 ? .8 : 0, v.driver ? 1.6 : .8, dt); if (v.prop) v.prop.rotation.z += v.rpm * 26 * dt; else { v.rotor.rotation.y += v.rpm * 21 * dt; v.tailRotor.rotation.x += v.rpm * 28 * dt; } }
    if (v.flame) { const on = v.actT > 0 || (v.driver && v.thr > .05 && v.av > .6); v.flame.visible = on; if (on) v.flame.scale.set(1 + Math.sin(time * 40) * .15, 1 + Math.sin(time * 31) * .25, 1); }
    if (v.blade) v.blade.rotation.x = damp(v.blade.rotation.x, v.actT > .5 ? -.55 : 0, 6, dt);
    if (v.boom) { const up = v.actT > .9; v.boom.rotation.x = damp(v.boom.rotation.x, up ? -1.0 : -.07, 2.6, dt); v.turret.rotation.y = damp(v.turret.rotation.y, up ? .9 : 0, 2, dt); v.hook.rotation.x = -v.boom.rotation.x + Math.sin(time * 2.4) * .08; }
    if (v.paddles) for (const p of v.paddles) p.rotation.x += v.spd * dt * 1.6;
    if (v.K.boat && Math.abs(v.spd) > 1.5 && Math.random() < dt * Math.abs(v.spd) * 3.4) { const q = Math.random() < .5 ? -1 : 1; puff(...at(q * v.rad * .7, .1, -v.len - .6), { vx: c * q * 1.6 - s * 1.2, vz: -s * q * 1.6 - c * 1.2, vy: rand(.6, 1.6) + Math.abs(v.spd) * .06, g: 6, l: .75, s: rand(.12, .24), grow: .22, c: Math.random() < .5 ? '#ffffff' : '#c9f1fb' }); }
    if (v.kind === 'jetski' && v.actT > 0) for (let i = 0; i < 2; i++) puff(...at(0, .4, -1.8), { vx: -s * rand(3, 7) + rand(-1, 1), vz: -c * rand(3, 7) + rand(-1, 1), vy: rand(4, 8), g: 14, l: .9, s: rand(.12, .26), c: i ? '#c9f1fb' : '#ffffff' });
    if (v.beacons) v.beacons.forEach((b, i) => b.material.emissiveIntensity = v.actT > 0 ? (Math.sin(time * 18 + i * 3.1) > 0 ? 3 : .1) : .2);
    if (v.kind === 'fire' && v.actT > .15) for (let i = 0; i < 3; i++) puff(...at(.78, 3, .5), { vx: s * rand(12, 15) + v.vx + rand(-1, 1), vz: c * rand(12, 15) + v.vz + rand(-1, 1), vy: rand(4.5, 6.5), g: 15, l: 1, s: rand(.12, .22), c: i ? '#7fd8f7' : '#ffffff' });
    if (v.bed) { const on = v.actT > .5 ? .95 : 0; v.bed.rotation.x = damp(v.bed.rotation.x, -on, 5, dt); if (v.bed.rotation.x < -.75 && !v.dumped) { v.dumped = true; v.load.visible = false; for (let i = 0; i < 26; i++) puff(...at(rand(-.8, .8), 1.3, -2.4), { vx: -s * rand(1, 5) + rand(-1, 1), vz: -c * rand(1, 5) + rand(-1, 1), vy: rand(0, 3), g: 12, l: 1.3, s: rand(.16, .34), bounce: true, c: ['#a8703c', '#94602f', '#b57e48'][i % 3] }); } if (v.actT <= 0 && v.bed.rotation.x > -.05) v.load.visible = true; }
    if (v.sign) v.sign.rotation.y = damp(v.sign.rotation.y, v.actT > 0 ? Math.PI / 2 : 0, 9, dt);
    if (v.kind === 'race' && v.actT > 0) puff(...at(rand(-.3, .3), .65, -2.3), { vx: -s * 4, vz: -c * 4, vy: .5, l: .35, s: .28, c: Math.random() < .5 ? '#ffb81f' : '#ff6a2a' });
    if (v.kind === 'tractor' && v.driver && (v.actT > 0 || Math.random() < dt * 2.5)) puff(...at(.3, 2.65, 1.35), { vy: 3, vx: rand(-.4, .4), l: v.actT > 0 ? 1 : .6, s: v.actT > 0 ? .3 : .1, grow: v.actT > 0 ? .5 : .15, c: '#f2f2f2' });
    if (v.kind === 'ice' && v.actT > 0 && Math.random() < dt * 28) puff(...at(0, 4.4, -.9), { vx: rand(-4, 4), vz: rand(-4, 4), vy: rand(4, 7), g: 13, l: 1, s: .11, c: FUN[Math.random() * 6 | 0] });
    if (!v.air && !v.K.boat && Math.abs(v.spd) > 5 && near(v) && Math.random() < dt * (v === bubba.car ? 16 : 6)) puff(...at(rand(-.8, .8), .15, -v.K.axle[1]), { vy: .9, l: .45, s: .13, grow: .55, c: '#efe5cc' });
  }
  const D = bubba.dog;
  if (bubba.jump) {
    const j = bubba.jump; j.t += dt / (j.dur || .42); const t = Math.min(1, j.t); let X, Y, Z; if (j.v) { j.v.seat.getWorldPosition(seatW); X = seatW.x; Y = seatW.y; Z = seatW.z; } else { X = j.to[0]; Z = j.to[1]; Y = footY(X, Z); }
    bubba.x = lerp(j.x, X, t); bubba.z = lerp(j.z, Z, t); bubba.y = lerp(j.y, Y, t) + (j.chute ? Math.sin(t * Math.PI) * .8 : Math.sin(t * Math.PI) * 2.1); chute.visible = !!j.chute && t > .06 && t < .97; if (chute.visible) { chute.position.set(bubba.x, bubba.y + .4, bubba.z); chute.rotation.set(Math.sin(time * 3) * .1, 0, Math.cos(time * 2.4) * .12); chute.scale.setScalar(Math.min(1, t * 6)); } D.root.position.set(bubba.x, bubba.y, bubba.z);
    if (j.v) bubba.h += wrap(j.v.h - bubba.h) * t * .3; D.root.rotation.set(j.chute ? Math.sin(time * 3) * .12 - .3 : -Math.sin(t * Math.PI) * .5, bubba.h, 0); D.update(dt, .8);
    if (t >= 1) { chute.visible = false; if (j.v) seated(j.v); else { bubba.jump = null; bubba.y = Y; bubba.vx = bubba.vz = bubba.vy = 0; bubba.air = false; D.root.rotation.x = 0; } }
  } else if (bubba.car) { const v = bubba.car; bubba.x = v.x; bubba.z = v.z; bubba.y = v.y; D.update(dt, clamp(Math.abs(v.spd) / 14, 0, 1), v.steer); }
  else { const swim = lakeD(bubba.x, bubba.z) < 0 && bubba.y < LAKE.y - .5; D.root.position.set(bubba.x, bubba.y + (swim ? Math.sin(time * 3) * .05 : 0), bubba.z); D.root.rotation.set(swim ? -.16 : 0, bubba.h, 0); D.update(dt, Math.max(swim ? .4 : 0, clamp(Math.hypot(bubba.vx, bubba.vz) / 7, 0, 1))); }
  critters.tick(dt, focus, movers());
  for (const t of toys) {
    t.g.position.set(t.x, t.y + (t.ball ? t.rad : 0), t.z); const s = Math.hypot(t.vx, t.vz);
    if (t.ball && s > .05) { t.g.quaternion.premultiply(q1.setFromAxisAngle(ax.set(t.vz / s, 0, -t.vx / s), s * dt / t.rad)); }
    if (!t.ball) { t.tip = t.air || s > 1.5 ? t.tip : damp(t.tip, 0, 3, dt); t.g.rotation.set(t.tip * 1.1 * Math.sin(time * 7), t.g.rotation.y + s * dt, t.tip * .5); }
  }
  for (let i = 0; i < PN; i++) { const p = ps[i]; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.bounce && p.y < .1) { p.y = .1; p.vy *= -.3; p.vx *= .8; p.vz *= .8; } po.position.set(p.x, p.y, p.z); const k = p.l / p.m; po.scale.setScalar(Math.max(.0001, (p.s + p.grow * (1 - k)) * Math.min(1, k * 2.5))); } else { po.position.set(0, -50, 0); po.scale.setScalar(.0001); } po.updateMatrix(); puffs.setMatrixAt(i, po.matrix); } puffs.instanceMatrix.needsUpdate = true;
  // arrows over the closest free cars
  const list = !bubba.car && !bubba.jump && playing ? cars.filter(v => !v.driver && !v.cool).map(v => [Math.hypot(v.x - bubba.x, v.z - bubba.z), v]).filter(a => a[0] < 32).sort((a, b) => a[0] - b[0]) : [];
  arrows.forEach((m, i) => { const e = list[i]; m.visible = !!e; if (e) { const v = e[1]; m.position.set(v.x, v.y + (v.K.top || (v.kind === 'ice' ? 5.6 : v.kind === 'bus' || v.kind === 'monster' ? 4.6 : 3.4)) + Math.abs(Math.sin(time * 4 + i)) * .5, v.z); m.rotation.y = time * 2; } });
  // camera
  const sv = bubba.car ? Math.hypot(bubba.car.vx, bubba.car.vz) : 0, big = bubba.car ? bubba.car.len * .1 + bubba.car.K.seat[1] * .05 + (bubba.car.alt || 0) * .035 : 0, tall = cam.aspect < 1;
  zoom = damp(zoom, playing ? (bubba.car ? .84 + big + (grab.id === null ? sv * .015 : .1) : .7) * (tall ? 1.6 : 1) : (tall ? .8 : .5), 1.8, dt);
  const o = bubba.car || bubba;
  if (grab.id !== null && !bubba.jump) {
    // finger near the middle: the view stays put. Further out: follow fast, keep Bubba central and show what is ahead of him
    const hh = cam.position.distanceTo(lookP) * Math.tan(cam.fov * Math.PI / 360), fx = grab.x / innerWidth * 2 - 1, fy = grab.y / innerHeight * 2 - 1, m = clamp((Math.hypot(fx, fy) - .22) / .33, 0, 1);
    chase = damp(chase, m * m * (3 - 2 * m), 7, dt); const k = 1 - Math.exp(-7 * chase * dt);
    focus.x += (bubba.x + fx * hh * cam.aspect * .32 - focus.x) * k; focus.z += (bubba.z + fy * hh / .65 * .32 - focus.z) * k;
  } else { const keyed = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight, k = keyed ? 5 : 3.2, L = keyed ? .32 : .1; chase = 0; focus.x = damp(focus.x, bubba.x + o.vx * L, k, dt); focus.z = damp(focus.z, bubba.z + o.vz * L, k, dt); }
  focus.y = damp(focus.y, Math.max(0, bubba.y * .7), 4, dt);
  lookP.set(focus.x, focus.y + (playing ? .8 : 1.1), focus.z); camP.set(0, playing ? 13.2 : 7, playing ? 15.5 : 14).multiplyScalar(zoom); cam.position.lerpVectors(cam.position, camP.add(lookP), camInit ? 1 - Math.exp(-7 * dt) : 1); camInit = true; cam.lookAt(lookP); cam.updateMatrixWorld();
  sun.target.position.set(Math.round(focus.x), 0, Math.round(focus.z) - 4); sun.position.copy(sun.target.position).add(ax.set(-24, 42, 24));
  // see through anything standing between the camera and Bubba
  for (const f of fades) { const hide = bubba.z < f.z && f.z - bubba.z < f.h * 1.25 + f.d / 2 && Math.abs(f.x - bubba.x) < f.w / 2 + 2.5; f.o = damp(f.o, hide ? .15 : 1, 8, dt); const m = f.m.material, tr = f.o < .985; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? f.o : 1; }
  { let n = null, nd = 24; for (const v of cars) if (v.npc) { const d = Math.hypot(v.x - bubba.x, v.z - bubba.z); if (d < nd) nd = d, n = v; }
    snd.engines(bubba.car && bubba.car.kind, bubba.car ? clamp(sv / bubba.car.K.max, 0, 1) : 0, n && n.kind, n ? clamp(Math.abs(n.spd) / n.K.max, 0, 1) : 0, n ? (1 - nd / 24) ** 1.5 * .55 : 0, dt);
    if (playing) snd.ambient(dt, clamp(1 - (shore(Math.atan2(bubba.z, bubba.x)) - Math.hypot(bubba.x, bubba.z)) / 42, 0, 1)); }
  { const w = bubba.car || bubba, sp = Math.hypot(w.vx, w.vz); if (!bubba.jump && !w.air && !(w.K && w.K.boat)) {
    if (wet(w) && sp > 1.5) { splashT -= dt * (.5 + sp * .22); if (splashT < 0) { splashT = .55; snd.splash(clamp(sp * .05, .15, .6)); } if (Math.random() < dt * (8 + sp * 5)) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; puff(w.x + Math.cos(a) * w.rad, w.y + .7, w.z + Math.sin(a) * w.rad, { vx: Math.cos(a) * 2.4 + w.vx * .4, vz: Math.sin(a) * 2.4 + w.vz * .4, vy: rand(2, 4.5), g: 13, l: .7, s: rand(.1, .24), c: i ? '#c9f1fb' : '#ffffff' }); } }
    else if (!bubba.car && playing) { stepD += sp * dt; if (stepD > 1.55) { stepD = 0; snd.step(); } } } }
  const wait = playing && !bubba.jump && grab.id === null;
  // the hand shows the drag: from Bubba toward the nearest car
  const show = wait && !bubba.car && ((!moved && idle > .8) || idle > 20); $('hint').classList.toggle('show', show);
  if (show) { const a = screen(bubba, .5), t = list[0] ? screen(list[0][1], .6) : { x: a.x + 120, y: a.y - 60 }, l = Math.hypot(t.x - a.x, t.y - a.y) || 1, q = Math.min(1, 190 / l), H = $('hint').style; H.left = a.x - 30 + 'px'; H.top = a.y - 4 + 'px'; H.setProperty('--x', (t.x - a.x) * q + 'px'); H.setProperty('--y', (t.y - a.y) * q + 'px'); }
}
let camInit = false, last = 0, acc = 0, frames = 0, slow = 0, dpr = Math.min(devicePixelRatio || 1, 2);
function size() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
// resizing wipes the picture, so do it right before drawing the next one
let stale = false; addEventListener('resize', () => { stale = true; }); size();
function tick(dt) { acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 4) { step(1 / 60); acc -= 1 / 60; } if (n > 4) acc = 0; visuals(dt); }
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw <= 0) return; tick(Math.min(raw, .06)); if (stale) { stale = false; size(); } renderer.render(scene, cam);
  // on slower phones, lower the resolution until it runs smoothly
  if (++frames > 40 && raw < .3) { slow = raw > .025 ? slow + 1 : Math.max(0, slow - .5); if (slow > 45 && dpr > .9) { dpr = Math.max(.9, dpr * .82); slow = 0; stale = true; } }
}
document.body.classList.add('ready');
if (location.hash === '#test') window.G = { tick, render: () => renderer.render(scene, cam), cars, bubba, act, hopOut, begin, keys, toys, renderer, cam, scene, critters, lakeD, lakeP, LAKE, grab, rest, shore, snd, screen, height, hopIn, get target() { return tapTarget; }, tapAt }; else requestAnimationFrame(t => { last = t; loop(t); });

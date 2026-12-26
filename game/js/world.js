// The island: one height grid, roads, places to visit and simple colliders.
import * as T from '../vendor/three.module.min.js';
import { Builder, mesh, matte, paint, rng, clamp, lerp } from './geo.js';

const R = rng(77), TAU = Math.PI * 2;
export const BZ = 109; // how far the south beach sits from the first loop
const TRACK = [127, -58], FARM = [74, 118], JUMPS = [-76, 116], PARK = [-134, -20], SNOW = [-24, -136], CAMP = [-146, -146];
const DIRT = [[-51, 53, 21], [JUMPS[0], JUMPS[1], 34]];
export const shore = a => 232 + 10 * Math.sin(a * 3 + .6) + 7 * Math.sin(a * 5 + 1);

const closed = pts => new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
const ring = (r, n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r + f(a); return [Math.cos(a) * q, Math.sin(a) * q]; });
export const LOOPS = [
  closed(ring(91, 20, a => 4 * Math.sin(a * 3) + 3 * Math.sin(a * 2 + 1))).getSpacedPoints(280),
  closed(ring(35, 12, a => 2.5 * Math.sin(a * 2 + .5))).getSpacedPoints(110),
  closed(ring(177, 36, a => 7 * Math.sin(a * 3 + 2) + 5 * Math.sin(a * 2 + 2))).getSpacedPoints(560),
  closed(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [TRACK[0] + Math.cos(a) * 29, TRACK[1] + Math.sin(a) * 19]; })).getSpacedPoints(78),
];
LOOPS.forEach(l => l.pop());
const roadAt = (l, a) => { let b = null, bd = 9; for (const p of LOOPS[l]) { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(p.z, p.x) - a), Math.cos(Math.atan2(p.z, p.x) - a))); if (d < bd) bd = d, b = p; } return b; };
const SPOKES = [[1, 0, 0], [1, 0, 1.571], [1, 0, 3.1416], [1, 0, 4.712], [0, 2, .45], [0, 2, 1.571], [0, 2, 2.75], [0, 2, 3.9], [0, 2, 5.2]].map(([l, m, a]) => { const p = roadAt(l, a), q = roadAt(m, a), n = Math.round(Math.hypot(p.x - q.x, p.z - q.z) / 1.5); return Array.from({ length: n + 1 }, (_, k) => new T.Vector3(lerp(p.x, q.x, k / n), 0, lerp(p.z, q.z, k / n))); });
const RC = 14, roadGrid = new Map(); for (const p of [...LOOPS.flat(), ...SPOKES.flat()]) { const k = Math.floor(p.x / RC) * 1000 + Math.floor(p.z / RC); roadGrid.has(k) ? roadGrid.get(k).push(p) : roadGrid.set(k, [p]); }
export const roadDist = (x, z) => { let m = 1e4; const a = Math.floor(x / RC), b = Math.floor(z / RC); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const p of roadGrid.get(i * 1000 + j) || []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };

// bumps to jump over
export const MOUNDS = [[-52, 40, 6.5, 2.3], [-38, 53, 5.5, 1.9], [-61, 54, 5.5, 2.1], [-50, 65, 5, 1.6], [14, -14, 6, 1.3], [-17, 13, 5, 1.1], [62, 26, 6, 1.6], [66, -24, 5.5, 1.7], [-66, -22, 6, 1.7], [24, 68, 5.5, 1.5], [-22, -66, 6, 1.7], [108, 40, 5, 1.4], [-108, 26, 5, 1.4],
  [-76, 116, 9, 3.1], [-60, 104, 6, 2.2], [-93, 108, 6.5, 2.4], [-64, 128, 6, 2], [-88, 131, 6.5, 2.4], [-77, 96, 5, 1.7], [-100, 122, 5, 1.8], [-52, 118, 5, 1.7],
  [-24, -136, 8, 2.4], [-42, -146, 6, 1.9], [-6, -150, 6, 1.9], [140, 60, 7, 1.9], [-150, 60, 7, 1.9], [30, -200, 7, 1.7], [-120, 170, 6, 1.6], [150, 130, 7, 1.9], [-196, -60, 6, 1.6], [200, 30, 6, 1.6], [60, 195, 6, 1.5]];
const POND = [16, 12, 8.5];
// a hill may never touch a road: slide it to the nearest clear ground, or leave it out
for (let i = MOUNDS.length - 1; i >= 0; i--) {
  const m = MOUNDS[i], ok = (x, z) => { for (let a = 0; a < 16; a++) if (roadDist(x + Math.cos(a * TAU / 16) * m[2], z + Math.sin(a * TAU / 16) * m[2]) < 6.5) return false; return roadDist(x, z) > 6.5; };
  if (ok(m[0], m[1])) continue; let to = null;
  for (let d = 1; d < 22 && !to; d++) for (let a = 0; a < 16 && !to; a++) { const x = m[0] + Math.cos(a * TAU / 16) * d, z = m[1] + Math.sin(a * TAU / 16) * d; if (ok(x, z)) to = [x, z]; }
  if (to) { m[0] = to[0]; m[1] = to[1]; } else MOUNDS.splice(i, 1);
}

const N = 312, SIZE = 560, CELL = SIZE / N, H = new Float32Array((N + 1) ** 2);
const rawH = (x, z) => {
  const a = Math.atan2(z, x), e = shore(a) - Math.hypot(x, z);
  let h = 0;
  const rd = roadDist(x, z), k = clamp((rd - 6.5) / 7, 0, 1);
  h += k * (.45 + .45 * Math.sin(x * .09 + 1) * Math.cos(z * .08));
  for (const [mx, mz, r, mh] of MOUNDS) { const d = Math.hypot(x - mx, z - mz) / r; if (d < 1) h += mh * (.5 + .5 * Math.cos(d * Math.PI)); }
  const p = Math.hypot(x - POND[0], z - POND[1]) / POND[2]; if (p < 1) h -= 1.5 * (1 - p * p);
  if (e < 12) h = lerp(-2.6, h, clamp((e + 5) / 17, 0, 1) ** .7);
  return h;
};
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = rawH(i * CELL - SIZE / 2, j * CELL - SIZE / 2);
export function height(x, z) {
  const u = clamp((x + SIZE / 2) / CELL, 0, N - .001), v = clamp((z + SIZE / 2) / CELL, 0, N - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * (N + 1) + i;
  // same triangle split as the ground mesh
  const h00 = H[k], h10 = H[k + 1], h01 = H[k + N + 1], h11 = H[k + N + 2];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}

export const circles = [], boxes = [], fades = [];
const CC = 10, hash = new Map(), none = [];
export const nearCircles = (x, z) => hash.get(Math.floor(x / CC) * 1000 + Math.floor(z / CC)) || none;
export const wet = o => o.y < -1.05 || (o.y < -.12 && Math.hypot(o.x - POND[0], o.z - POND[1]) < POND[2]);
const solid = (x, z, r, tree) => circles.push({ x, z, r, tree });

export function buildWorld(scene) {
  let vanes;
  // ground
  const pos = [], col = [], idx = [], c = new T.Color(), c2 = new T.Color();
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = i * CELL - SIZE / 2, z = j * CELL - SIZE / 2, h = H[j * (N + 1) + i], e = shore(Math.atan2(z, x)) - Math.hypot(x, z);
    pos.push(x, h, z);
    const n = .5 + .5 * Math.sin(x * .17 + Math.sin(z * .11) * 2) * Math.sin(z * .15 + 1);
    c.set('#6fc04a').lerp(c2.set('#8fd45c'), n * .8 + R() * .12);
    let dirt = 0; for (const [a, b, q] of DIRT) dirt = Math.max(dirt, clamp(1.25 - Math.hypot(x - a, z - b) / q, 0, 1)); if (dirt > 0) c.lerp(c2.set(R() < .5 ? '#c58f55' : '#bb854c'), clamp(dirt * 4, 0, 1));
    const snow = clamp((43 - Math.hypot(x - SNOW[0], z - SNOW[1]) + 3 * Math.sin(x * .3) + 2 * Math.sin(z * .37)) / 4, 0, 1); if (snow > 0) c.lerp(c2.set(R() < .5 ? '#ffffff' : '#eef7ff'), snow);
    const sand = clamp((13.5 - e) / 4, 0, 1); if (sand > 0) c.lerp(c2.set('#f4dda0'), sand);
    if (e < 2.5) c.lerp(c2.set('#dcbd7c'), clamp((2.5 - e) / 3, 0, 1));
    const p = Math.hypot(x - POND[0], z - POND[1]); if (p < POND[2] + 1.5) c.lerp(c2.set('#e6cf95'), clamp((POND[2] + 1.5 - p) / 2, 0, 1));
    col.push(c.r, c.g, c.b);
  }
  const nor = new Float32Array(pos.length), W = N + 1, hh = (i, j) => H[clamp(j, 0, N) * W + clamp(i, 0, N)];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = hh(i - 1, j) - hh(i + 1, j), b = hh(i, j - 1) - hh(i, j + 1), l = Math.hypot(a, 2 * CELL, b), k = (j * W + i) * 3; nor[k] = a / l; nor[k + 1] = 2 * CELL / l; nor[k + 2] = b / l; }
  const PA = new T.Float32BufferAttribute(pos, 3), CA = new T.Float32BufferAttribute(col, 3), NA = new T.BufferAttribute(nor, 3), CH = 26;
  for (let J = 0; J < N; J += CH) for (let I = 0; I < N; I += CH) { // tiles, so that only what is on screen is drawn
    const ids = []; let top = -9; for (let j = J; j < Math.min(N, J + CH); j++) for (let i = I; i < Math.min(N, I + CH); i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; ids.push(a, d, b, b, d, e); top = Math.max(top, H[a], H[e]); }
    if (top < -2.55) continue; const g = new T.BufferGeometry(); g.setAttribute('position', PA); g.setAttribute('color', CA); g.setAttribute('normal', NA); g.setIndex(ids);
    const q = CH * CELL / 2; g.boundingSphere = new T.Sphere(new T.Vector3(I * CELL - SIZE / 2 + q, 0, J * CELL - SIZE / 2 + q), q * 1.5); const m = new T.Mesh(g, matte); m.receiveShadow = true; scene.add(m);
  }

  // water
  const sea = new T.Mesh(new T.CircleGeometry(700, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#38b8dc', roughness: .25, transparent: true, opacity: .86 }));
  sea.position.y = -1.0; scene.add(sea);
  const deep = new T.Mesh(new T.CircleGeometry(700, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#2a9fd0' })); deep.position.y = -2.7; scene.add(deep);
  const pond = new T.Mesh(new T.CircleGeometry(POND[2] * .93, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4fc3e6', roughness: .15, transparent: true, opacity: .85 })); pond.position.set(POND[0], .0, POND[1]); scene.add(pond);
  const foamP = [], foamI = [];
  for (let i = 0; i <= 320; i++) { const a = i / 320 * TAU, r = shore(a) - 1; for (const o of [-.35, .45]) foamP.push(Math.cos(a) * (r + o), 0, Math.sin(a) * (r + o)); if (i < 320) foamI.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(foamP, 3)); fg.setIndex(foamI);
  const foam = new T.Mesh(fg, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false })); foam.position.y = -.94; scene.add(foam);

  // roads
  const ribbon = (pts, w, y, color, close, dash) => {
    const p = [], id = [], n = pts.length, m = close ? n + 1 : n;
    for (let i = 0; i < m; i++) {
      const a = pts[close ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[close ? (i + 1) % n : Math.min(n - 1, i + 1)], q = pts[i % n];
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      p.push(q.x + dz / l * w, y, q.z - dx / l * w, q.x - dz / l * w, y, q.z + dx / l * w);
      if (i < m - 1 && !(dash && i % 4 > 1)) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
    const s = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -y * 40, polygonOffsetUnits: -y * 40 })); s.receiveShadow = true; scene.add(s);
  };
  for (const s of SPOKES) ribbon(s, 4.7, .03, '#efe3c4', false);
  for (const l of LOOPS) ribbon(l, 4.9, .035, '#efe3c4', true);
  for (const s of SPOKES) ribbon(s, 4.0, .05, '#6d7180', false);
  for (const l of LOOPS) ribbon(l, 4.2, .055, '#6d7180', true);
  for (const s of SPOKES) ribbon(s.slice(3, -3), .13, .075, '#ffe9a0', false, true);
  for (const l of LOOPS) ribbon(l, .13, .08, '#ffe9a0', true, true);

  // buildings: fronts face the camera (south)
  const place = (b, x, z, w, d, h) => {
    const m = mesh(b, matte.clone()), y = height(x, z);
    m.position.set(x, y - .05, z); scene.add(m);
    boxes.push({ x, z, hw: w / 2, hd: d / 2 }); fades.push({ m, x, z, w, d, h, o: 1 });
  };
  const win = (b, x, y, z, w = 1, h = 1) => b.box('#ffffff', w + .24, h + .24, .12, x, y, z, .04).box('#8fdcf2', w, h, .14, x, y, z + .03, .03).box('#ffffff', .08, h, .16, x, y, z + .04, .01);
  const house = (x, z, wall, roof, door) => {
    const b = new Builder();
    b.box(wall, 6, 3.6, 5, 0, 1.8, 0, .18);
    b.add(new T.CylinderGeometry(3.05, 3.05, 6.9, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), roof, 0, 4.5, 0, 0, 0, 0, 1, .62, 1.15);
    b.box(door, 1.2, 2.1, .16, 0, 1.1, 2.5, .06).ball('#ffd23e', .08, .08, .08, .4, 1.1, 2.62).box('#d8c9ad', 1.7, .2, .9, 0, .15, 2.9, .06);
    win(b, -1.9, 1.95, 2.48); win(b, 1.9, 1.95, 2.48);
    b.box('#c9604e', .7, 1.6, .7, 1.9, 5.3, -.8, .06);
    for (const s of [-1, 1]) b.ball('#4fa83c', .7, .55, .5, s * 2, .4, 3.0);
    place(b, x, z, 6.4, 5.4, 6);
  };
  const shop = (x, z, wall, trim, icon) => {
    const b = new Builder();
    b.box(wall, 7, 4.4, 5, 0, 2.2, 0, .2).box(trim, 7.4, .5, 5.4, 0, 4.5, 0, .14);
    b.box('#8fdcf2', 3.4, 1.8, .14, -1.2, 1.5, 2.5, .06).box(trim, 1.4, 2.4, .16, 2.1, 1.25, 2.5, .06);
    for (let i = 0; i < 8; i++) b.box(i % 2 ? '#ffffff' : trim, .86, .1, 1.3, -3.01 + i * .86, 2.95, 3.0, .03, .42);
    icon(b); place(b, x, z, 7.4, 5.4, 5.5);
  };
  // town, north east
  { const b = new Builder(), red = '#d83a2e';
    b.box(red, 13, 5.6, 7, 0, 2.8, 0, .2).box('#fff6e8', 13.5, .6, 7.5, 0, 5.7, 0, .16);
    for (const x of [-3.8, .6]) { b.box('#fff6e8', 4, 3.9, .16, x, 1.95, 3.5, .08); for (let i = 0; i < 4; i++) b.box('#c9d3da', 3.5, .7, .18, x, .6 + i * .86, 3.53, .06); }
    b.box(red, 3, 9.5, 3, 4.9, 4.75, -1, .16).box('#fff6e8', 3.5, .5, 3.5, 4.9, 9.4, -1, .12).ball('#ffd23e', .8, .9, .8, 4.9, 10.1, -1);
    win(b, 4.9, 6.8, .5, 1.2, 1.2); b.box('#fff6e8', 1.2, 2.2, .16, 4.7, 1.1, 3.5, .05);
    // a flame shield instead of lettering
    b.cyl('#ffd23e', .8, .8, .16, -1.6, 4.85, 3.5, Math.PI / 2).ball('#ff6a2a', .36, .52, .1, -1.6, 4.85, 3.6).ball('#ffd23e', .17, .28, .1, -1.6, 4.7, 3.68);
    place(b, 43, -58, 13.4, 7.4, 10); }
  shop(58, -38, '#ffe2a8', '#ff7a2f', b => b.torus('#e6a85e', .75, .32, 0, 5.7, 1.6).torus('#ff8fc0', .75, .3, 0, 5.7, 1.68));
  shop(57.5, -51, '#bfe6ff', '#2f8fe0', b => b.ball('#e2453b', .85, .85, .85, 0, 5.75, 1.2).box('#ffffff', 1.74, .3, 1.74, 0, 5.75, 1.2, .14));
  // school, north west
  { const b = new Builder();
    b.box('#f3b06a', 15, 4.8, 6.5, 0, 2.4, 0, .2).box('#a94f3a', 15.6, .7, 7.1, 0, 5.0, 0, .2);
    b.box('#f3b06a', 4, 6.6, 7, 0, 3.3, .2, .2).box('#a94f3a', 4.6, .6, 7.6, 0, 6.7, .2, .2).box('#fff6e8', 1.5, 1.5, 1.5, 0, 7.7, 1.5, .1).ball('#ffd23e', .42, .48, .42, 0, 7.7, 2.1).box('#a94f3a', 2, .4, 2, 0, 8.6, 1.5, .1);
    b.box('#3a7fc2', 2.2, 2.6, .16, 0, 1.3, 3.72, .06).cyl('#ffffff', .8, .8, .12, 0, 4.7, 3.7, Math.PI / 2).box('#33343d', .09, .55, .1, 0, 4.9, 3.8, .02).box('#33343d', .4, .09, .1, .17, 4.7, 3.8, .02);
    for (const x of [-6, -4, 4, 6]) win(b, x, 2.3, 3.24, 1.2, 1.7);
    place(b, -45, -58, 15.4, 7, 8); }
  house(-62, -40, '#ffd7d0', '#e0574f', '#3a7fc2'); house(-41, -36, '#d3f0c8', '#4a9c6d', '#ff7a2f'); house(-30, -52, '#fff0c2', '#5579c6', '#e0574f');
  house(28, -46, '#e2d4ff', '#7b5bc4', '#ffb81f');
  // farm, south east
  { const b = new Builder(), red = '#c4392f';
    b.box(red, 9, 5, 8, 0, 2.5, 0, .14);
    b.box('#7a4a3a', 6.2, .3, 9, -2.55, 6.1, 0, .1, 0, 0, .62).box('#7a4a3a', 6.2, .3, 9, 2.55, 6.1, 0, .1, 0, 0, -.62);
    b.add(new T.CylinderGeometry(5.2, 5.2, 7.9, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI), red, 0, 5.6, 0, 0, 0, 0, .95, .42, 1);
    b.box('#ffffff', 3.8, 3.6, .14, 0, 1.8, 4.0, .05).box('#a52d25', 3.4, 3.3, .16, 0, 1.7, 4.03, .04).box('#ffffff', .22, 4.6, .12, 0, 1.75, 4.12, .03, 0, 0, .78).box('#ffffff', .22, 4.6, .12, 0, 1.75, 4.12, .03, 0, 0, -.78);
    b.cyl('#ffffff', .75, .75, .16, 0, 5.5, 4.0, Math.PI / 2).cyl('#33343d', .55, .55, .18, 0, 5.5, 4.02, Math.PI / 2);
    place(b, 50, 44, 9.4, 8.4, 8); }
  { const b = new Builder(); b.cyl('#dfe6ea', 2, 2, 8, 0, 4, 0, 0, 0, 0, 22).ball('#d8544a', 2.02, 1.5, 2.02, 0, 8, 0).torus('#b9c4ca', 2.02, .08, 0, 2, 0, Math.PI / 2).torus('#b9c4ca', 2.02, .08, 0, 4, 0, Math.PI / 2).torus('#b9c4ca', 2.02, .08, 0, 6, 0, Math.PI / 2); place(b, 58, 43, 3.6, 3.6, 9); }
  const deco = new Builder(), D = (f, x, z) => { const s = new Builder(); f(s); for (const p of s.parts) { p[0].translate(x, height(x, z), z); deco.parts.push(p); } };
  for (const [x, z] of [[40, 52], [42.2, 53], [41, 56], [64, 50], [60, 60]]) { D(b => b.cyl('#eec75a', 1, 1, 1.5, 0, .95, 0, 0, 0, Math.PI / 2).torus('#d3a53c', 1, .05, .35, .95, 0, 0, Math.PI / 2).torus('#d3a53c', 1, .05, -.35, .95, 0, 0, Math.PI / 2), x, z); solid(x, z, 1.1); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) D(b => b.ball('#4fae3f', .42, .38, .42, 0, .3, 0, 0, 0, 0, 10).ball(r % 2 ? '#ff8a2b' : '#e8483a', .26, .22, .26, .1, .52, .16, 0, 0, 0, 10), 35 + i * 1.7, 64 + r * 2.1);
  // construction yard crane, south west
  { const b = new Builder(), y = '#ffb81f';
    b.box('#8a8f9b', 4, .6, 4, 0, .3, 0, .1); for (const x of [-.6, .6]) for (const z of [-.6, .6]) b.box(y, .2, 13, .2, x, 6.8, z, .04);
    for (let i = 0; i < 9; i++) b.box(y, 1.7, .12, .12, 0, 1.4 + i * 1.4, .6, .03, 0, 0, i % 2 ? .7 : -.7);
    b.box('#ffffff', 1.9, 1.7, 1.9, 0, 13.4, 0, .2).box('#8fdcf2', 1.4, .9, .1, 0, 13.5, .95, .05).box(y, 13, .4, .5, 4, 14.6, 0, .08).box(y, .4, 2, .4, 0, 15.2, 0, .06).box('#8a8f9b', 1.8, 1.4, 1.4, -3.2, 14.2, 0, .1).box('#33343d', .06, 6, .06, 9.4, 11.5, 0, .02).box('#ff7a2f', 1.6, 1.0, 1.2, 9.4, 8.3, 0, .1);
    place(b, -66, 38, 4, 4, 15); }
  for (const [x, z] of [[-42, 40], [-40.6, 41.4], [-43, 42]]) { D(b => b.cyl('#a9adb8', .95, .95, 1.6, 0, .85, 0, Math.PI / 2, 0, .3).cyl('#5f636e', .7, .7, 1.64, 0, .85, 0, Math.PI / 2, 0, .3), x, z); solid(x, z, 1); }
  // race garage, east shore
  { const b = new Builder(); b.box('#f4f7f8', 9, 3.8, 5, 0, 1.9, 0, .16); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) b.box((i + j) % 2 ? '#33343d' : '#ffffff', .78, .5, .2, -4.3 + i * .78, 3.55 + j * .5, 2.5, .02); b.box('#33343d', 5, 2.8, .1, -1.2, 1.4, 2.48, .05).box('#19b8a6', 9.4, .4, 5.4, 0, 4.2, 0, .12); win(b, 3, 1.7, 2.5, 1.2, 1.2); place(b, TRACK[0], TRACK[1] - 3, 9.4, 5.4, 4.6); }
  // beach, south: umbrellas and castles
  const uc = ['#ff5f57', '#ffd23e', '#3fb6e8', '#ff8fc0', '#5ccf7a'];
  [[-26, 104], [-12, 108], [14, 109], [27, 103], [40, 99], [-39, 102]].forEach(([x, z], i) => {
    z += BZ;
    D(b => { b.cyl('#ffffff', .07, .07, 3, 0, 1.5, 0); for (let k = 0; k < 8; k++) b.add(new T.ConeGeometry(1.8, .8, 3, 1, false, k * TAU / 8, TAU / 8), k % 2 ? '#ffffff' : uc[i % 5], 0, 3, 0); b.box(uc[(i + 2) % 5], 1.2, .06, 2.2, 1.4, .06, .9, .03, 0, .2).ball(uc[(i + 1) % 5], .12, .12, .12, 0, 3.4, 0); }, x, z);
    solid(x, z, .35);
  });
  for (const [x, z] of [[-5, 106 + BZ], [33, 105 + BZ]]) { D(b => { for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cyl('#e9c67e', .4, .48, 1.2, a, .6, c).add(new T.ConeGeometry(.45, .6, 12), '#dfb566', a, 1.5, c); b.box('#eccb87', 2, .9, 2, 0, .45, 0, .1).cyl('#e9c67e', .5, .6, 1.8, 0, .9, 0).box('#ff5f57', .5, .3, .04, .28, 2.5, 0, .01).cyl('#ffffff', .03, .03, 1, 0, 2.2, 0); }, x, z); solid(x, z, 1.5); }
  // benches + flower ring by the pond
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = POND[0] + Math.cos(a) * 10.4, z = POND[1] + Math.sin(a) * 10.4; if (i % 13 < 3) continue; D(b => b.cyl('#4fae3f', .03, .03, .5, 0, .25, 0, 0, 0, 0, 5).ball(uc[i % 5], .2, .1, .2, 0, .52, 0, .4, 0, 0, 8).ball('#fff3b0', .08, .09, .08, 0, .58, .04, 0, 0, 0, 6), x, z); }
  // ---- outer island
  { // finish line and tyre stacks around the race track
    const l = LOOPS[3], p = l[20], q = l[21], h = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const u = (i - 4.5) * .84, w = (j - .5) * .84; D(b => b.box((i + j) % 2 ? '#25262d' : '#ffffff', .84, .06, .84, 0, .16, 0, .01, 0, h), p.x + Math.cos(h) * u + Math.sin(h) * w, p.z - Math.sin(h) * u + Math.cos(h) * w); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = TRACK[0] + Math.cos(a) * 36.5, z = TRACK[1] + Math.sin(a) * 26.5; if (i % 13 === 6 || i % 13 === 0) continue; D(b => { for (let k = 0; k < 3; k++) b.torus(k === 1 ? '#ffffff' : i % 2 ? '#e2453b' : '#2b2b33', .45, .2, 0, .2 + k * .36, 0, Math.PI / 2); }, x, z); solid(x, z, .7); }
  }
  { // big farm: barn, windmill, hay
    const b = new Builder(); b.box('#2f7fc0', 10, 5, 8, 0, 2.5, 0, .14).add(new T.CylinderGeometry(4.6, 4.6, 10.6, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), '#e8edf0', 0, 6.35, 0, 0, 0, 0, 1, .6, 1.1).box('#ffffff', 4.4, 3.8, .14, 0, 1.9, 4, .05).box('#25659b', 4, 3.5, .16, 0, 1.8, 4.03, .04).box('#ffffff', .22, 5, .12, 0, 1.8, 4.12, .03, 0, 0, .84).box('#ffffff', .22, 5, .12, 0, 1.8, 4.12, .03, 0, 0, -.84);
    place(b, FARM[0] - 14, FARM[1] - 20, 10.4, 8.4, 8);
    const m = new Builder(); m.cyl('#fff6e8', 1.5, 2.6, 9, 0, 4.5, 0, 0, 0, 0, 16).add(new T.ConeGeometry(2, 2.2, 16), '#c4392f', 0, 10, 0).box('#7a4a3a', 1.3, 2.2, .3, 0, 1.1, 2.35, .06, -.12); win(m, 0, 5.4, 1.95, .8, .9); const wx = FARM[0] + 14, wz = FARM[1] - 20; place(m, wx, wz, 4.6, 4.6, 11);
    const v = new Builder(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; v.box('#8a5a3a', .22, 5, .14, Math.sin(a) * 2.5, Math.cos(a) * 2.5, 0, .04, 0, 0, -a).box('#ffffff', 1.1, 3.6, .08, Math.sin(a) * 3 + Math.cos(a) * .6, Math.cos(a) * 3 - Math.sin(a) * .6, 0, .04, 0, 0, -a); } v.cyl('#ffd23e', .4, .4, .5, 0, 0, .1, Math.PI / 2);
    vanes = mesh(v, matte); vanes.position.set(wx, 8.6 + height(wx, wz), wz + 2.5); scene.add(vanes);
    for (const [x, z] of [[-2, -19], [1, -18], [-28, -4], [26, 2], [28, -2], [-26, 14]]) { D(b => b.cyl('#eec75a', 1, 1, 1.5, 0, .95, 0, 0, 0, Math.PI / 2).torus('#d3a53c', 1, .05, .35, .95, 0, 0, Math.PI / 2).torus('#d3a53c', 1, .05, -.35, .95, 0, 0, Math.PI / 2), FARM[0] + x, FARM[1] + z); solid(FARM[0] + x, FARM[1] + z, 1.1); }
  }
  // jump park: tyre rings and flags
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = JUMPS[0] + Math.cos(a) * 31, z = JUMPS[1] + Math.sin(a) * 28; if (roadDist(x, z) < 7) continue; D(b => { if (i % 2) for (let k = 0; k < 2; k++) b.torus('#2b2b33', .7, .3, 0, .3 + k * .55, 0, Math.PI / 2); else b.cyl('#ffffff', .08, .08, 4, 0, 2, 0).box(uc[i / 2 % 5], 1.5, .9, .08, .75, 3.5, 0, .03); }, x, z); solid(x, z, i % 2 ? 1 : .3); }
  { // dog park: giant bone, kennels, hydrants, stepping hoops
    const [px, pz] = PARK, w = '#fff3dc';
    D(b => { b.cyl(w, .7, .7, 6, 0, .9, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) b.ball(w, 1.05, 1.05, 1.05, s * 3.1, 1.1, .75).ball(w, 1.05, 1.05, 1.05, s * 3.1, 1.1, -.75); }, px, pz - 8); for (const x of [-3, -1, 1, 3]) solid(px + x, pz - 8, 1.2);
    [[-16, -14, '#e2453b'], [-9, -17, '#2f8fe0'], [9, -17, '#ffb81f'], [16, -14, '#3aa845']].forEach(([x, z, c]) => { D(b => { b.box('#c98b56', 2.6, 1.9, 2.6, 0, .95, 0, .1).add(new T.CylinderGeometry(1.9, 1.9, 3.1, 3, 1).rotateX(-Math.PI / 2), c, 0, 2.45, 0, 0, 0, 0, 1, .62, 1).cyl('#3a2a22', .62, .62, .1, 0, .95, 1.28, Math.PI / 2).box('#3a2a22', 1.24, .95, .1, 0, .5, 1.28, .02).ball(w, .3, .16, .1, 0, 2.3, 1.56); }, px + x, pz + z); solid(px + x, pz + z, 1.7); });
    for (const [x, z] of [[-20, 2], [20, 3], [-6, 18], [12, 16]]) { D(b => b.cyl('#e2231a', .36, .42, 1.1, 0, .6, 0).ball('#e2231a', .38, .34, .38, 0, 1.18, 0).cyl('#ffd23e', .17, .17, 1.05, 0, .8, 0, 0, 0, Math.PI / 2).cyl('#ffd23e', .12, .12, .2, 0, 1.55, 0).cyl('#b81a14', .5, .5, .14, 0, .08, 0), px + x, pz + z); solid(px + x, pz + z, .5); }
  }
  { // snowy north: snowmen and an igloo
    const [sx, sz] = SNOW;
    for (const [x, z] of [[-24, 4], [20, 6], [4, 22], [-12, -26]]) { D(b => b.ball('#ffffff', 1, .92, 1, 0, .8, 0).ball('#ffffff', .72, .68, .72, 0, 2.05, 0).ball('#ffffff', .5, .48, .5, 0, 3.0, 0).add(new T.ConeGeometry(.09, .5, 8), '#ff8a2b', 0, 3, .65, Math.PI / 2).ball('#22252e', .06, .07, .05, -.17, 3.13, .45).ball('#22252e', .06, .07, .05, .17, 3.13, .45).torus('#e2453b', .47, .13, 0, 2.62, 0, Math.PI / 2).cyl('#22252e', .55, .55, .08, 0, 3.4, 0).cyl('#22252e', .36, .36, .6, 0, 3.7, 0), sx + x, sz + z); solid(sx + x, sz + z, 1); }
    D(b => { b.add(new T.SphereGeometry(3.4, 20, 10, 0, TAU, 0, Math.PI / 2), '#f3faff', 0, -.1, 0).cyl('#e3f1fb', 1.4, 1.4, 1.8, 0, .2, 3.3, Math.PI / 2).cyl('#40566b', 1.05, 1.05, .1, 0, .2, 4.2, Math.PI / 2); for (const y of [.8, 1.7, 2.5]) b.torus('#d3e6f4', Math.sqrt(3.4 * 3.4 - y * y), .04, 0, y - .1, 0, Math.PI / 2); }, sx + 24, sz - 14); solid(sx + 24, sz - 14, 3.5); solid(sx + 24, sz - 10.9, 1.4);
  }
  { // campsite
    const [cx, cz] = CAMP; [[-7, -4, '#ff8a2b'], [5, -7, '#2fa7a0'], [11, 1, '#e2453b']].forEach(([x, z, c]) => { D(b => b.add(new T.CylinderGeometry(2.2, 2.2, 4, 3, 1).rotateX(-Math.PI / 2), c, 0, 1.05, 0, 0, 0, 0, 1.05, .95, 1).add(new T.CylinderGeometry(1.5, 1.5, .1, 3, 1).rotateX(-Math.PI / 2), '#3d3530', 0, .72, 2.0, 0, 0, 0, .8, .95, 1), cx + x, cz + z); solid(cx + x, cz + z, 2.2); });
    D(b => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.ball('#9a9fa8', .32, .26, .32, Math.cos(a) * 1.1, .15, Math.sin(a) * 1.1, 0, 0, 0, 8); } for (const a of [.3, 1.4, 2.5]) b.cyl('#7a4b2c', .14, .14, 1.7, 0, .3, 0, 0, a, 1.35, 8); b.add(new T.ConeGeometry(.42, 1.2, 9), '#ff8a1f', 0, .9, 0).add(new T.ConeGeometry(.24, .8, 9), '#ffe05a', .02, .85, .16); }, cx, cz + 3); solid(cx, cz + 3, 1.2);
    for (const [x, z, a] of [[-3.4, 4, .2], [3.2, 5, -.4]]) { D(b => b.cyl('#8a5a3a', .42, .42, 2.6, 0, .4, 0, Math.PI / 2, 0, a), cx + x, cz + z); solid(cx + x, cz + z, .9); }
  }
  { const b = new Builder(); for (let i = 0; i < 6; i++) b.cyl(i % 2 ? '#ffffff' : '#e2453b', 1.75 - i * .13, 1.88 - i * .13, 2, 0, 1 + i * 2, 0, 0, 0, 0, 20); b.cyl('#33343d', 1.7, 1.7, .25, 0, 12.1, 0).cyl('#fff3b8', .85, .85, 1.5, 0, 12.9, 0).add(new T.ConeGeometry(1.3, 1.2, 18), '#e2453b', 0, 14.2, 0).box('#7a4a3a', .9, 1.7, .2, 0, .9, 1.8, .05); place(b, 208, 62, 4, 4, 15); }
  house(-104, 62, '#ffe9a8', '#e0574f', '#2f8fe0'); house(-119, 61, '#d6ecff', '#5579c6', '#ffb81f'); house(118, 14, '#ffd7d0', '#4a9c6d', '#3a7fc2'); house(134, 26, '#fff0c2', '#e0574f', '#3aa845'); house(48, -120, '#e2d4ff', '#7b5bc4', '#ff7a2f'); house(62, -138, '#d3f0c8', '#a94f3a', '#2f8fe0'); house(-196, 34, '#ffe2c4', '#2fa7a0', '#e0574f'); house(-84, -100, '#d6ecff', '#a94f3a', '#ffb81f');
  shop(20, 128, '#ffe2f0', '#ff5a8a', b => b.cyl('#e7a654', .6, .1, 1.5, 0, 5.4, 1.4).ball('#fff1f6', .75, .65, .75, 0, 6.4, 1.4)); shop(150, 34, '#d9f5e4', '#19b8a6', b => b.torus('#2b2b33', .8, .32, 0, 5.8, 1.5).cyl('#e9edf2', .5, .5, .3, 0, 5.8, 1.5, Math.PI / 2));
  { // split the scenery into tiles so that far parts are skipped
    const tiles = new Map(); for (const p of deco.parts) { p[0].computeBoundingSphere(); const c = p[0].boundingSphere.center, k = Math.floor(c.x / 60) + ',' + Math.floor(c.z / 60); if (!tiles.has(k)) tiles.set(k, new Builder()); tiles.get(k).parts.push(p); } for (const b of tiles.values()) scene.add(mesh(b, matte)); }

  // trees and small plants
  const kinds = [
    b => b.cyl('#8a5a3a', .22, .32, 1.7, 0, .8, 0, 0, 0, 0, 9).ball('#4fa83c', 1.45, 1.3, 1.45, 0, 2.6, 0, 0, 0, 0, 12).ball('#62bd49', 1.05, .95, 1.05, .5, 3.3, .3, 0, 0, 0, 12).ball('#5ab544', .95, .85, .95, -.65, 3.05, .35, 0, 0, 0, 12),
    b => { b.cyl('#7d5035', .2, .28, 1.2, 0, .6, 0, 0, 0, 0, 9); for (let i = 0; i < 3; i++) b.add(new T.ConeGeometry(1.5 - i * .35, 1.7, 14), ['#2f8b52', '#37995b', '#42a968'][i], 0, 1.8 + i * 1.0, 0); },
    b => b.cyl('#8a5a3a', .2, .3, 1.7, 0, .8, 0, 0, 0, 0, 9).ball('#ff9fc0', 1.35, 1.15, 1.35, 0, 2.6, 0, 0, 0, 0, 12).ball('#ffb8d2', .95, .85, .95, .55, 3.15, .3, 0, 0, 0, 12).ball('#ffabc9', .9, .8, .9, -.6, 3.0, .4, 0, 0, 0, 12),
    b => { for (let i = 0; i < 5; i++) b.cyl('#b98552', .2, .24, .85, i * .13, .4 + i * .75, 0, 0, 0, -.13, 9); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.ball(i % 2 ? '#4db04a' : '#3f9e45', .3, .1, 1.15, .66 + Math.sin(a) * .95, 3.95, Math.cos(a) * .95, .38, a, 0, 10); } b.ball('#7a4b2c', .2, .2, .2, .75, 3.7, .25, 0, 0, 0, 8).ball('#7a4b2c', .2, .2, .2, .5, 3.7, .2, 0, 0, 0, 8); },
    b => { b.cyl('#7d5035', .2, .28, 1.2, 0, .6, 0, 0, 0, 0, 9); for (let i = 0; i < 3; i++) b.add(new T.ConeGeometry(1.5 - i * .35, 1.7, 14), ['#3f8f68', '#4a9d75', '#58aa82'][i], 0, 1.8 + i, 0).add(new T.ConeGeometry(1.12 - i * .27, 1.26, 14), '#ffffff', 0, 2.06 + i, 0); },
  ].map(f => { const b = new Builder(); f(b); return { g: b.build(), at: [] }; });
  const clear = (x, z, r) => boxes.every(b => Math.abs(b.x - x) > b.hw + r + 1 || Math.abs(b.z - z) > b.hd + r + 1.6) && circles.every(c => Math.hypot(c.x - x, c.z - z) > c.r + r + 2.4) && MOUNDS.every(m => Math.hypot(m[0] - x, m[1] - z) > m[2] + 5) && Math.hypot(x - POND[0], z - POND[1]) > POND[2] + 4 && CARS.every(c => Math.hypot(c[1] - x, c[2] - z) > 7) && Math.hypot(x, z) > 9 && !(Math.abs(x) < 8 && z > 0 && z < 22) && !(x > 32 && x < 52 && z > 60 && z < 74) && Math.hypot(x - JUMPS[0], z - JUMPS[1]) > 36 && Math.hypot(x - PARK[0], z - PARK[1]) > 26 && Math.hypot(x - FARM[0], z - FARM[1]) > 32 && Math.hypot(x - CAMP[0], z - CAMP[1]) > 17 && ((x - TRACK[0]) / 41) ** 2 + ((z - TRACK[1]) / 31) ** 2 > 1;
  let tries = 0;
  const forest = (n, cx, cz, r, k) => { for (let i = 0; i < n && tries < 60000; tries++) { const a = R() * TAU, q = Math.sqrt(R()) * r, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, e = shore(Math.atan2(z, x)) - Math.hypot(x, z); if (e < 16 || roadDist(x, z) < 7 || !clear(x, z, .6)) continue; const s = .85 + R() * .5; kinds[Math.hypot(x - SNOW[0], z - SNOW[1]) < 42 ? 4 : typeof k === 'number' ? k : k[R() * k.length | 0]].at.push([x, z, s]); solid(x, z, .5 * s, true); i++; } };
  forest(26, 0, -106, 34, 1); forest(20, -66, 0, 24, [0, 1]); forest(20, 66, 0, 22, [0, 2]); forest(14, 0, 64, 22, [0, 2]); forest(14, 0, -64, 22, [1, 2]); forest(14, 0, 0, 27, [0, 2]); forest(26, SNOW[0], SNOW[1], 40, 1); forest(34, CAMP[0], CAMP[1], 44, 1); forest(30, 170, 100, 60, [0, 2]); forest(26, -170, 100, 55, [0, 1]); forest(300, 0, 0, 222, [0, 0, 1, 2]);
  for (let i = 0, t = 0; i < 70 && t < 3000; t++) { const a = R() * TAU, q = shore(a) - 7 - R() * 7, x = Math.cos(a) * q, z = Math.sin(a) * q; if (!clear(x, z, 1)) continue; const s = .9 + R() * .5; kinds[3].at.push([x, z, s]); solid(x, z, .4 * s, true); i++; }
  const o = new T.Object3D(), tiled = l => { const m = new Map(); for (const p of l) { const k = Math.floor(p[0] / 56) + ',' + Math.floor(p[1] / 56); m.has(k) ? m.get(k).push(p) : m.set(k, [p]); } return [...m.values()]; };
  for (const k of kinds) for (const at of tiled(k.at)) { const m = new T.InstancedMesh(k.g, matte, at.length); at.forEach(([x, z, s], i) => { o.position.set(x, height(x, z) - .08, z); o.rotation.y = R() * TAU; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); }
  const scatter = (f, n, ok, at = []) => { const b = new Builder(); f(b); const g = b.build(); let t = 0; while (at.length < n && t++ < n * 8) { const x = (R() - .5) * 450, z = (R() - .5) * 450, e = shore(Math.atan2(z, x)) - Math.hypot(x, z); if (e < 16 || DIRT.some(d => Math.hypot(x - d[0], z - d[1]) < d[2] + 5) || Math.hypot(x - SNOW[0], z - SNOW[1]) < 46 || Math.hypot(x - POND[0], z - POND[1]) < 9.5 || roadDist(x, z) < 5.6 || boxes.some(q => Math.abs(q.x - x) < q.hw + .3 && Math.abs(q.z - z) < q.hd + .3)) continue; at.push([x, z]); }
    for (const l of tiled(at)) { const m = new T.InstancedMesh(g, matte, l.length); l.forEach(([x, z], i) => { o.position.set(x, height(x, z) - .02, z); o.rotation.y = R() * TAU; o.scale.setScalar(.8 + R() * .6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, ok(R())); }); m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } };
  const white = new T.Color('#fff'), fc = ['#ffffff', '#ffe05a', '#ff9ec7', '#c3a1ff', '#ff8a6b'].map(c => new T.Color(c));
  scatter(b => { for (const [x, z, a] of [[0, 0, 0], [.16, .06, -.35], [-.15, .05, .35], [.03, -.15, .1]]) b.add(new T.ConeGeometry(.07, .55, 4), '#5fb040', x, .22, z, 0, 0, a); }, 1900, () => white);
  // a wheat field to drive through
  const wheat = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) wheat.push([FARM[0] - 15 + i * 1.2 + R() * .4, FARM[1] - 3 + j * 1.2 + R() * .4]);
  scatter(b => { for (const [x, z, a] of [[0, 0, .05], [.25, .12, -.12], [-.22, .1, .14], [.06, -.24, 0]]) b.add(new T.ConeGeometry(.05, 1.1, 4), '#d9a93a', x, .5, z, 0, 0, a).add(new T.OctahedronGeometry(1), '#f3cf62', x - a * 1.1, 1.12, z, 0, 0, a, .09, .24, .09); }, 0, () => white, wheat);
  scatter(b => { for (const [x, z] of [[0, 0], [.42, .2], [-.3, .34]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(new T.OctahedronGeometry(1), '#ffffff', x + Math.cos(a) * .12, .3, z + Math.sin(a) * .12, 0, -a, 0, .13, .05, .1); } b.add(new T.OctahedronGeometry(1), '#ffd84a', x, .34, z, 0, 0, 0, .08, .06, .08); } }, 760, r => fc[r * 5 | 0]);

  // clouds drift over the sea so that they never hide the play area
  const clouds = new T.Group();
  for (let i = 0; i < 12; i++) { const b = new Builder(), s = 1 + R(); for (let k = 0; k < 5; k++) b.ball('#ffffff', 4 * s + R() * 2, 2.4 * s, 3 * s, (k - 2) * 3.6 * s, R() * 1.4, R() * 2, 0, 0, 0, 12); const m = mesh(b, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#cfe8f5', emissiveIntensity: .35 }), false), a = i / 12 * TAU; m.position.set(Math.cos(a) * 310, 6 + R() * 10, Math.sin(a) * 310); clouds.add(m); }
  scene.add(clouds);
  for (const c of circles) { const m = c.r + 1.7; for (let i = Math.floor((c.x - m) / CC); i <= Math.floor((c.x + m) / CC); i++) for (let j = Math.floor((c.z - m) / CC); j <= Math.floor((c.z + m) / CC); j++) { const k = i * 1000 + j; hash.has(k) ? hash.get(k).push(c) : hash.set(k, [c]); } }
  return { tick(t) { vanes.rotation.z = t * .7; foam.scale.setScalar(1 + Math.sin(t * .9) * .004); foam.position.y = -.94 + Math.sin(t * .9) * .03; clouds.rotation.y = t * .004; } };
}

// parked vehicles: kind, x, z, heading, tint
export const CARS = [
  ['buggy', 3.6, -3.4, .5], ['pickup', -9, -8, -.6],
  ['fire', 40, -49, 0], ['pickup', 57, -30, 1.4, '#ff9a2f'], ['buggy', 66, -40, 0, '#ffd23e'],
  ['bus', -46, -48, 1.57], ['buggy', -57, -33, -.3, '#5ccf7a'],
  ['tractor', 45, 55, -.4], ['pickup', 32, 56, 2.2, '#c4392f'],
  ['dump', -44, 47, 2.4], ['monster', -58, 45, .8], ['monster', 71, 14, .3, '#ff5a8a'],
  ['ice', 5, 103 + BZ, -1.57], ['buggy', 22, 100 + BZ, 1.2, '#3fb6e8'], ['pickup', -30, 98 + BZ, .4, '#5ccf7a'],
  ['race', 121, -52, 0], ['race', 127, -52, 0, '#ef3e36'], ['race', 133, -52, 0, '#ffd23e'],
  ['tractor', 52, 111, .5, '#e2453b'], ['tractor', 94, 122, -2], ['pickup', 72, 103, .3],
  ['monster', -88, 98, .6], ['monster', -63, 141, 2.6, '#ff8a2b'], ['dump', -103, 135, 1.2], ['buggy', -52, 106, -1.4, '#b06bff'],
  ['ice', -134, -34, 0, '#6fc7ff'], ['buggy', -146, -6, 1, '#ffd23e'], ['bus', -118, -8, 2.6],
  ['monster', -34, -122, .4, '#3fb6e8'], ['fire', -4, -126, .3], ['pickup', -30, -160, 1, '#e2453b'],
  ['pickup', -136, -138, -.6, '#8a5a3a'], ['bus', 128, 38, 1.57], ['fire', 196, 72, .3], ['buggy', 198, -40, .4, '#ff8fc0'],
  ['dump', -101, 34, 0], ['ice', 36, 137, -.6, '#ffd23e'], ['race', -6, -100, 1.57, '#b06bff'], ['buggy', 56, -128, .3], ['pickup', -188, 44, .8, '#ffb81f'], ['monster', 60, 182, 1, '#e2453b'],
];

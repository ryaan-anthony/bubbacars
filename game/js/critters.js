// Ducks on the water and little birds all over the island. They only move, chirp and scatter: nothing can hurt them.
import * as T from '../vendor/three.module.min.js';
import { Builder, mesh, matte, damp, wrap } from './geo.js';
import { height, lakeD, LAKE, POND, lakeP, SNOW } from './world.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a);
const LOOK = [['#8d6f52', '#1f7a4d'], ['#ffffff', '#ffffff'], ['#a98a68', '#8b6a48'], ['#ffd84a', '#ffd84a']]; // drake, white duck, hen, duckling

export function makeCritters(scene, free, snd) {
  // ---- ducks
  const ducks = [], add = (n, zone) => { for (let i = 0; i < n; i++) {
    const kind = i % 6 === 0 ? 0 : i % 6 === 1 ? 1 : i % 6 === 2 ? 2 : 3, [c, h] = LOOK[kind], s = kind === 3 ? .52 : 1, g = new T.Group(), b = new Builder();
    b.ball(c, .34, .25, .52, 0, .16, 0, -.08).ball(kind === 0 ? '#e9e2d6' : c, .3, .2, .34, 0, .1, .12).ball(c, .14, .1, .22, 0, .3, -.5, .7).ball(h, .19, .19, .2, 0, .6, .4).ball(h, .12, .2, .13, 0, .42, .33, .3).box('#ff9a2f', .17, .06, .22, 0, .56, .63, .03);
    if (kind === 0) b.torus('#ffffff', .13, .035, 0, .4, .32, Math.PI / 2 - .3);
    for (const q of [-1, 1]) b.ball('#17181c', .034, .04, .03, q * .125, .65, .52);
    g.add(mesh(b, matte)); const wings = [-1, 1].map(q => { const w = new T.Group(); w.position.set(q * .27, .28, 0); w.add(mesh(new Builder().ball(kind === 0 ? '#6f5740' : c, .3, .06, .3, q * .22, 0, -.05), matte)); g.add(w); return w; });
    g.scale.setScalar(s * 1.25); scene.add(g);
    const d = { g, wings, zone, s, h: rand(0, TAU), t: rand(0, 9), fly: 0, cool: 0, lead: kind === 3 ? ducks.filter(o => o.zone === zone && !o.lead)[ducks.filter(o => o.zone === zone && !o.lead).length - 1] : null, n: i };
    [d.x, d.z] = spot(d); d.to = spot(d); ducks.push(d);
  } };
  const spot = d => { if (d.zone === 'pond') { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 5.8; return [POND[0] + Math.cos(a) * r, POND[1] + Math.sin(a) * r]; } for (let i = 0; i < 40; i++) { const p = lakeP(rand(-28, 6), rand(-34, 34)); if (lakeD(...p) < -4) return p; } return lakeP(0, 0); };
  add(7, 'pond'); add(12, 'lake');
  let quackT = 0;
  function duckTick(d, dt, near) {
    const lvl = d.zone === 'pond' ? 0 : LAKE.y; d.t += dt; d.cool -= dt;
    const away = near.find(o => Math.hypot(o.x - d.x, o.z - d.z) < 3.2 + (o.len || 0) + Math.min(3, Math.hypot(o.vx || 0, o.vz || 0) * .25));
    if (away && d.fly <= 0 && d.cool <= 0) { let best = null, bd = 0; for (let i = 0; i < 9; i++) { const p = spot(d), q = Math.hypot(p[0] - away.x, p[1] - away.z), l = Math.hypot(p[0] - d.x, p[1] - d.z); if (l < 18 && q > bd) bd = q, best = p; } if (best) { d.fly = d.dur = .7 + Math.hypot(best[0] - d.x, best[1] - d.z) * .07; d.from = [d.x, d.z]; d.to = best; d.cool = 2; if (quackT <= 0) { snd.quack(d.s); quackT = .35; } } }
    if (d.fly > 0) { d.fly -= dt; const k = 1 - Math.max(0, d.fly / d.dur); d.x = d.from[0] + (d.to[0] - d.from[0]) * k; d.z = d.from[1] + (d.to[1] - d.from[1]) * k; d.h = Math.atan2(d.to[0] - d.from[0], d.to[1] - d.from[1]); d.y = lvl + Math.sin(k * Math.PI) * 1.5; if (d.fly <= 0) d.to = spot(d); }
    else {
      let [tx, tz] = d.to; if (d.lead) { const l = d.lead, k = d.n % 6 - 2; tx = l.x - Math.sin(l.h) * k * .95; tz = l.z - Math.cos(l.h) * k * .95; }
      const dx = tx - d.x, dz = tz - d.z, l = Math.hypot(dx, dz), sp = d.lead ? Math.min(2.2, l * 1.2) : Math.sin(d.t * .4) > -.5 ? .8 : .1; if (l > .4) { d.h += wrap(Math.atan2(dx, dz) - d.h) * Math.min(1, dt * 2.5); d.x += Math.sin(d.h) * sp * dt; d.z += Math.cos(d.h) * sp * dt; } else if (!d.lead) d.to = spot(d);
      d.y = lvl + Math.sin(d.t * 2.3) * .03;
    }
    d.g.position.set(d.x, d.y, d.z); d.g.rotation.set(d.fly > 0 ? -.2 : Math.sin(d.t * 2) * .03, d.h, Math.sin(d.t * 1.7) * .04); const f = d.fly > 0 ? Math.sin(d.t * 34) * .9 : 0; d.wings[0].rotation.z = f - (d.fly > 0 ? 0 : .5); d.wings[1].rotation.z = -f + (d.fly > 0 ? 0 : .5);
  }

  // ---- penguins: they waddle in the snow and belly-slide out of the way
  const pens = []; for (let i = 0; i < 12; i++) {
    const chick = i % 4 === 3, c = chick ? '#8d97a6' : '#262a35', g = new T.Group(), p = new T.Group(), b = new Builder();
    b.ball(c, .36, .52, .34, 0, .62, 0).ball('#ffffff', .29, .44, .2, 0, .57, .18).ball(c, .27, .26, .26, 0, 1.2, .02).ball('#ffffff', .1, .13, .06, -.1, 1.2, .23).ball('#ffffff', .1, .13, .06, .1, 1.2, .23).add(new T.ConeGeometry(.065, .24, 10), '#ff9a2f', 0, 1.13, .36, Math.PI / 2).ball(c, .13, .08, .16, 0, .24, -.32);
    if (!chick) b.ball('#ffc83d', .07, .1, .05, -.23, 1.07, .12).ball('#ffc83d', .07, .1, .05, .23, 1.07, .12);
    for (const q of [-1, 1]) b.ball('#101116', .035, .042, .03, q * .1, 1.22, .28).ball('#ffffff', .012, .012, .01, q * .1 - .01, 1.24, .305).ball('#ff9a2f', .13, .05, .2, q * .15, .06, .12);
    p.add(mesh(b, matte)); const fl = [-1, 1].map(q => { const w = new T.Group(); w.position.set(q * .32, .88, 0); w.add(mesh(new Builder().ball(c, .06, .3, .14, q * .04, -.25, 0), matte)); p.add(w); return w; });
    g.add(p); g.scale.setScalar(chick ? .72 : 1.15); scene.add(g); const a = rand(0, TAU), q = rand(3, 24); pens.push({ g, p, fl, x: SNOW[0] + Math.cos(a) * q, z: SNOW[1] + Math.sin(a) * q, h: rand(0, TAU), t: rand(0, 9), wait: rand(0, 3), slide: 0, lie: 0, vx: 0, vz: 0, s: chick ? .7 : 1 });
  }
  const snowSpot = (x0, z0, r) => { for (let i = 0; i < 24; i++) { const a = rand(0, TAU), q = rand(2, r), x = x0 + Math.cos(a) * q, z = z0 + Math.sin(a) * q; if (Math.hypot(x - SNOW[0], z - SNOW[1]) < 33 && free(x, z, .8)) return [x, z]; } return null; };
  function penTick(d, dt, near) {
    d.t += dt; const m = near.find(o => o.y < 4 && Math.hypot(o.x - d.x, o.z - d.z) < 2.6 + (o.rad || 0) + (o.len || 0) + Math.min(5, Math.hypot(o.vx || 0, o.vz || 0) * .3));
    if (m && d.slide < .5) { // slide away sideways, back toward the middle if it is near the edge of the snow
      let ax = d.x - m.x, az = d.z - m.z, l = Math.hypot(ax, az) || 1; ax /= l; az /= l; const sp = Math.hypot(m.vx || 0, m.vz || 0); if (sp > 3) { const side = (m.vx * az - m.vz * ax) > 0 ? 1 : -1; ax = ax * .5 - m.vz / sp * side; az = az * .5 + m.vx / sp * side; }
      const e = Math.hypot(d.x - SNOW[0], d.z - SNOW[1]) / 33; ax -= (d.x - SNOW[0]) / 33 * e * 1.2; az -= (d.z - SNOW[1]) / 33 * e * 1.2; l = Math.hypot(ax, az) || 1; const v = 8 + sp * .55; d.vx = ax / l * v; d.vz = az / l * v; if (d.slide <= 0 && quackT <= 0) { snd.honkle(d.s); quackT = .5; } d.slide = 1.5; }
    let walk = 0;
    if (d.slide > 0) { d.slide -= dt; const f = Math.exp(-1.5 * dt); d.vx *= f; d.vz *= f; const x = d.x + d.vx * dt, z = d.z + d.vz * dt; if (free(x, z, .4)) { d.x = x; d.z = z; } else { d.vx *= -.6; d.vz *= -.6; } if (Math.hypot(d.vx, d.vz) > .5) d.h = Math.atan2(d.vx, d.vz); }
    else { d.wait -= dt; if (d.to) { const dx = d.to[0] - d.x, dz = d.to[1] - d.z, l = Math.hypot(dx, dz); if (l < .4 || d.wait < -9) { d.to = null; d.wait = rand(1, 5); } else { d.h += wrap(Math.atan2(dx, dz) - d.h) * Math.min(1, dt * 4); const x = d.x + Math.sin(d.h) * .85 * dt, z = d.z + Math.cos(d.h) * .85 * dt; walk = 1; if (free(x, z, .4)) { d.x = x; d.z = z; } else d.to = null; } } else if (d.wait < 0) { d.to = snowSpot(d.x, d.z, 9); d.wait = 0; } }
    d.lie = damp(d.lie, d.slide > .35 ? 1 : 0, 9, dt); d.g.position.set(d.x, height(d.x, d.z) + d.lie * .22, d.z); d.g.rotation.y = d.h;
    d.p.rotation.set(d.lie * 1.4, 0, walk * Math.sin(d.t * 9) * .17 * (1 - d.lie)); d.p.position.y = walk * Math.abs(Math.sin(d.t * 9)) * .04; const f = d.lie * 1.1 + (walk ? .3 + Math.sin(d.t * 9) * .15 : .06 + Math.max(0, Math.sin(d.t * .9) - .93) * 8 * Math.abs(Math.sin(d.t * 16))); d.fl[0].rotation.z = -f; d.fl[1].rotation.z = f;
  }

  // ---- little birds: groups that hop about and take off when someone comes near, and two flocks always on the wing
  const G = 64, PER = 5, SKY = 2, N = (G + SKY) * PER, C = ['#ff6b5e', '#4aa8f0', '#ffd23e', '#f7f7f7', '#8fd16a', '#c79cf5'].map(c => new T.Color(c));
  const bodyG = new Builder().ball('#ffffff', .15, .14, .24, 0, 0, 0, 0, 0, 0, 10).ball('#ffffff', .12, .12, .12, 0, .13, .17, 0, 0, 0, 10).box('#e8e8e8', .1, .03, .22, 0, .03, -.3, .01, .25).add(new T.ConeGeometry(.035, .11, 6), '#e08a2a', 0, .12, .31, Math.PI / 2).ball('#222222', .02, .02, .02, .07, .16, .26, 0, 0, 0, 6).ball('#222222', .02, .02, .02, -.07, .16, .26, 0, 0, 0, 6).build();
  const wingG = q => new Builder().ball('#ffffff', .2, .025, .12, q * .18, 0, 0, 0, 0, 0, 8).build();
  const inst = [bodyG, wingG(-1), wingG(1)].map(g => { const m = new T.InstancedMesh(g, matte, N); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const groups = [], birds = [], land = (x0, z0, a, b) => { for (let i = 0; i < 30; i++) { const t = rand(0, TAU), r = rand(a, b), x = x0 + Math.cos(t) * r, z = z0 + Math.sin(t) * r; if (Math.hypot(x, z) < 300 && lakeD(x, z) > 3 && height(x, z) > -.1 && free(x, z, 1.4)) return [x, z]; } return null; };
  for (let g = 0; g < G + SKY; g++) { const p = g < G ? land(0, 0, 8, 295) || [10, -30] : [0, 0], q = { x: p[0], z: p[1], sky: g >= G ? g - G + 1 : 0, fly: 0 }; groups.push(q); for (let i = 0; i < PER; i++) { const b = { q, i, ox: rand(-1.5, 1.5), oz: rand(-1.5, 1.5), x: p[0], y: 0, z: p[1], h: rand(0, TAU), t: rand(0, 9), hop: rand(0, 2), px: 0, pz: 0 }; birds.push(b); b.c = C[(g + (i > 2)) % 6]; inst.forEach(m => m.setColorAt(birds.length - 1, b.c)); } }
  const o = new T.Object3D(), w = new T.Object3D(); o.add(w); o.rotation.order = 'YXZ';
  let time = 0, first = true;
  return {
    ducks, birds, groups, pens,
    tick(dt, focus, movers) {
      time += dt; quackT -= dt;
      for (const d of ducks) if (first || Math.hypot(d.x - focus.x, d.z - focus.z) < 60) duckTick(d, dt, movers);
      if (first || Math.hypot(SNOW[0] - focus.x, SNOW[1] - focus.z) < 85) for (const d of pens) penTick(d, dt, movers);
      for (const g of groups) {
        if (g.sky) continue;
        if (g.fly <= 0) { const m = movers.find(m => m.y < 4 && Math.hypot(m.x - g.x, m.z - g.z) < 4.2 + (m.len || 0) + Math.min(4, Math.hypot(m.vx || 0, m.vz || 0) * .35)); if (m) { const p = land(g.x, g.z, 22, 42); if (p) { g.from = [g.x, g.z]; g.to = p; g.fly = g.dur = 1 + Math.hypot(p[0] - g.x, p[1] - g.z) / 9; if (Math.hypot(g.x - focus.x, g.z - focus.z) < 22) snd.wings(); } } }
        else { g.fly -= dt; if (g.fly <= 0) { g.fly = 0; g.x = g.to[0]; g.z = g.to[1]; } }
      }
      let i = 0; // only the birds near the view are drawn
      birds.forEach(b => {
        const q = b.q; if (!q.sky && q.fly <= 0 && Math.hypot(q.x - focus.x, q.z - focus.z) > 48) return; b.t += dt; let flap = 0, pitch = 0;
        if (q.sky) { const s = q.sky === 1 ? 1 : -1, a = s * time * .22 + q.sky * 2, k = b.i - 2, cx = focus.x + Math.cos(a) * 36, cz = focus.z - 13 + Math.sin(a * 1.3) * 12, nx = -Math.sin(a) * 36 * s, nz = Math.cos(a * 1.3) * 15.6 * s; b.h = Math.atan2(nx, nz); b.x = cx - Math.sin(b.h) * Math.abs(k) * .9 + Math.cos(b.h) * k * .9; b.z = cz - Math.cos(b.h) * Math.abs(k) * .9 - Math.sin(b.h) * k * .9; b.y = 3.6 + q.sky + Math.sin(b.t * 1.6 + k) * .3 + focus.y; flap = Math.sin(b.t * 15) * (Math.sin(b.t * .9 + k) > -.4 ? 1 : .1); }
        else if (q.fly > 0) { const k = Math.min(1, Math.max(0, (q.dur - q.fly) / q.dur * 1.12 - b.i * .03)), e = k * k * (3 - 2 * k), x = q.from[0] + (q.to[0] - q.from[0]) * e + b.ox + Math.sin(k * 9 + b.i * 2) * .8 * Math.sin(k * Math.PI), z = q.from[1] + (q.to[1] - q.from[1]) * e + b.oz; if (k > 0 && k < 1) b.h = Math.atan2(q.to[0] - q.from[0], q.to[1] - q.from[1]); b.y = height(x, z) + .16 + Math.sin(k * Math.PI) ** .7 * (5 + b.i * .5); b.x = x; b.z = z; flap = k > 0 && k < 1 ? Math.sin(b.t * 30) : 0; pitch = k < .3 && k > 0 ? -.4 : 0; b.on = k > 0 && k < 1; }
        else { b.on = false; b.hop -= dt; if (b.hop < 0) { b.hop = rand(.4, 2.4); if (Math.random() < .6) { b.h = rand(0, TAU); b.jx = Math.max(-1.7, Math.min(1.7, b.ox + Math.sin(b.h) * .5)); b.jz = Math.max(-1.7, Math.min(1.7, b.oz + Math.cos(b.h) * .5)); b.j = .22; } else b.peck = .5; } let up = 0; if (b.j > 0) { b.j -= dt; b.ox = damp(b.ox, b.jx, 12, dt); b.oz = damp(b.oz, b.jz, 12, dt); up = Math.sin(Math.max(0, b.j) / .22 * Math.PI) * .16; } if (b.peck > 0) { b.peck -= dt; pitch = .7 * Math.abs(Math.sin(b.peck * 13)); } b.x = q.x + b.ox; b.z = q.z + b.oz; b.y = height(b.x, b.z) + .16 + up; }
        o.position.set(b.x, b.y, b.z); o.rotation.set(pitch, b.h, 0); o.scale.setScalar(1.35); o.updateMatrix(); inst[0].setMatrixAt(i, o.matrix); const open = q.sky || b.on;
        for (const s of [0, 1]) { const g = s ? 1 : -1; w.position.set(g * .08, .06, 0); w.rotation.set(0, open ? 0 : -g * 1.25, open ? g * flap * .9 : -g * .5); w.updateMatrix(); inst[1 + s].setMatrixAt(i, w.matrixWorld.multiplyMatrices(o.matrix, w.matrix)); }
        for (const m of inst) m.setColorAt(i, b.c); i++;
      });
      for (const m of inst) { m.count = i; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } first = false;
    }
  };
}

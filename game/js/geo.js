// Small modeling kit: add coloured shapes, then merge them into one geometry.
import * as T from '../vendor/three.module.min.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();

export function roundedBox(w, h, d, r = .1, seg = 3) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new T.BoxGeometry(1, 1, 1, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1);
  const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), s = new T.Vector3();
  const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, half = .5 / (seg * 2 + 1);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    s.set(Math.sign(v.x), Math.sign(v.y), Math.sign(v.z));
    // squeeze the grid so that every segment lands on the rounded edge
    v.set(Math.max(0, Math.abs(v.x) - half) * s.x, Math.max(0, Math.abs(v.y) - half) * s.y, Math.max(0, Math.abs(v.z) - half) * s.z);
    const ax = n.getX(i), ay = n.getY(i), az = n.getZ(i);
    const e = .5 - half;
    v.set(ax ? ax : Math.tan(v.x / e * Math.PI / 4), ay ? ay : Math.tan(v.y / e * Math.PI / 4), az ? az : Math.tan(v.z / e * Math.PI / 4)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, bx * s.x + v.x * r, by * s.y + v.y * r, bz * s.z + v.z * r);
  }
  return g;
}

export class Builder {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(P.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), S.set(sx, sy, sz));
    geo = geo.clone().applyMatrix4(M);
    this.parts.push([geo, new T.Color(color)]);
    return this;
  }
  box(c, w, h, d, x, y, z, r = .1, rx = 0, ry = 0, rz = 0) { return this.add(roundedBox(w, h, d, r, 2), c, x, y, z, rx, ry, rz); }
  ball(c, rx, ry, rz, x, y, z, ax = 0, ay = 0, az = 0, q = 18) { return this.add(new T.SphereGeometry(1, q, Math.round(q * .7)), c, x, y, z, ax, ay, az, rx, ry, rz); }
  cyl(c, r1, r2, h, x, y, z, rx = 0, ry = 0, rz = 0, n = 18) { return this.add(new T.CylinderGeometry(r1, r2, h, n), c, x, y, z, rx, ry, rz); }
  torus(c, R, r, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) { return this.add(new T.TorusGeometry(R, r, 8, 24, arc), c, x, y, z, rx, ry, rz); }
  build() {
    let nv = 0, ni = 0;
    for (const [g] of this.parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let v = 0, k = 0;
    for (const [g, c] of this.parts) {
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3);
      for (let i = 0; i < n; i++) { col[(v + i) * 3] = c.r; col[(v + i) * 3 + 1] = c.g; col[(v + i) * 3 + 2] = c.b; }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.array[i] + v;
      else for (let i = 0; i < n; i++) idx[k++] = i + v;
      v += n; g.dispose();
    }
    const o = new T.BufferGeometry();
    o.setAttribute('position', new T.BufferAttribute(pos, 3));
    o.setAttribute('normal', new T.BufferAttribute(nor, 3));
    o.setAttribute('color', new T.BufferAttribute(col, 3));
    o.setIndex(new T.BufferAttribute(idx, 1));
    return o;
  }
}

export const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .05 });
export const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
export const fur = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });

export function mesh(b, mat, shadow = true) {
  const m = new T.Mesh(b.build ? b.build() : b, mat);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

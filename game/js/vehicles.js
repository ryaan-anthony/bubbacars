// Every vehicle is an original toy design with an open spot for a dog to poke out. Forward is +Z.
import * as T from '../vendor/three.module.min.js';
import { Builder, mesh, paint } from './geo.js';

const GLASS = '#bfe9f7', TIRE = '#2b2b33', CHROME = '#e9edf2', LAMP = '#fff3b8', TAIL = '#ff4a3d', SEAT = '#5b3a2b', DARK = '#33343d';

const lamps = (b, x, y, z, r = .15) => { for (const s of [-1, 1]) b.cyl(CHROME, r * 1.25, r * 1.25, .1, s * x, y, z, Math.PI / 2).ball(LAMP, r, r, r * .55, s * x, y, z + .05); return b; };
const tails = (b, x, y, z) => { for (const s of [-1, 1]) b.box(TAIL, .24, .16, .08, s * x, y, z, .04); return b; };
const cockpit = (b, w, d, y, z) => b.box(DARK, w, .08, d, 0, y, z, .04).box(SEAT, w * .82, .62, .2, 0, y + .22, z - d / 2 + .12, .09);
const wheelGuard = (b, c, x, y, z, r, w) => { for (const s of [-1, 1]) b.add(new T.CylinderGeometry(r, r, w, 18, 1, false, 0, Math.PI), c, s * x, y, z, 0, 0, Math.PI / 2); return b; };

export const KINDS = {
  buggy: {
    name: 'Buggy', max: 15, accel: 15, turn: 3.6, mass: 1, len: .8, rad: 1.05, seat: [0, .92, -.2], wheel: [.44, .34, '#ffd23e'], axle: [.92, 1.05, -1.05], act: 'horn', hue: '#ef3e36',
    body(b) {
      const c = '#ef3e36';
      b.box(c, 1.75, .55, 3.3, 0, .72, 0, .26).box(c, 1.6, .32, 1.05, 0, 1.0, 1.0, .16).box(c, 1.6, .3, .7, 0, 1.0, -1.2, .15);
      wheelGuard(b, c, .93, .52, 1.05, .6, .46); wheelGuard(b, c, .93, .52, -1.05, .6, .46);
      cockpit(b, 1.4, 1.35, 1.0, -.2);
      b.box(CHROME, 1.5, .08, .08, 0, 1.52, .36, .03).box(CHROME, .08, .5, .08, .72, 1.28, .42, .03, -.22).box(CHROME, .08, .5, .08, -.72, 1.28, .42, .03, -.22).box(GLASS, 1.36, .36, .04, 0, 1.3, .41, .02, -.22);
      b.box(CHROME, 1.6, .16, .16, 0, .55, 1.68, .08).box(CHROME, 1.6, .16, .16, 0, .55, -1.68, .08).box('#ffffff', .4, .04, 1.0, 0, 1.165, 1.0, .02);
      lamps(b, .56, .85, 1.62); tails(b, .6, .86, -1.63);
    }
  },
  pickup: {
    name: 'Pickup', max: 14, accel: 12, turn: 3, mass: 1.4, len: 1.25, rad: 1.15, seat: [0, 1.2, .1], wheel: [.52, .4, '#ffffff'], axle: [1.0, 1.35, -1.4], act: 'horn', hue: '#2f8fe0',
    body(b) {
      const c = '#2f8fe0';
      b.box(c, 1.95, .6, 4.3, 0, .92, 0, .22).box(c, 1.8, .42, 1.25, 0, 1.3, 1.4, .18);
      wheelGuard(b, c, 1.0, .62, 1.35, .7, .5); wheelGuard(b, c, 1.0, .62, -1.4, .7, .5);
      cockpit(b, 1.55, 1.3, 1.26, .1);
      b.box('#b9804b', 1.6, .08, 1.5, 0, 1.25, -1.3, .02);
      for (const s of [-1, 1]) b.box(c, .16, .5, 1.75, s * .88, 1.4, -1.28, .07);
      b.box(c, 1.9, .5, .16, 0, 1.4, -2.08, .07).box(c, 1.9, .5, .16, 0, 1.4, -.5, .07);
      b.box(GLASS, 1.55, .5, .05, 0, 1.72, .86, .02, -.25).box(c, 1.75, .1, .1, 0, 2.0, .79, .04).box(c, .1, .6, .1, .85, 1.72, .86, .04, -.25).box(c, .1, .6, .1, -.85, 1.72, .86, .04, -.25);
      b.box('#f6c65b', 1.0, .5, .62, .2, 1.5, -1.5, .08, 0, .3).box('#f6c65b', .8, .4, .55, -.4, 1.48, -.95, .08, 0, -.2);
      b.box(CHROME, 1.8, .22, .16, 0, .72, 2.16, .08).box(DARK, .95, .24, .06, 0, 1.08, 2.13, .05).box(CHROME, 1.8, .2, .16, 0, .72, -2.16, .08);
      lamps(b, .72, 1.1, 2.12, .17); tails(b, .78, 1.05, -2.15);
    }
  },
  monster: {
    name: 'Monster truck', max: 15, accel: 13, turn: 3, mass: 2, len: 1.1, rad: 1.5, seat: [0, 2.05, 0], wheel: [.98, .8, '#ffd23e'], axle: [1.3, 1.45, -1.45], act: 'jump', hue: '#7b3fd6',
    body(b) {
      const c = '#7b3fd6', a = '#9be22d';
      b.box(DARK, .7, .3, 3.2, 0, 1.15, 0, .1).cyl(CHROME, .1, .1, 2.6, 0, .98, 1.45, 0, 0, Math.PI / 2).cyl(CHROME, .1, .1, 2.6, 0, .98, -1.45, 0, 0, Math.PI / 2);
      for (const x of [-.45, .45]) for (const z of [-1.2, 1.2]) b.cyl(a, .13, .13, .5, x, 1.38, z);
      b.box(c, 1.95, .62, 4.0, 0, 1.85, 0, .24).box(c, 1.8, .36, 1.2, 0, 2.2, 1.25, .16);
      cockpit(b, 1.5, 1.3, 2.17, 0);
      for (const s of [-1, 1]) b.box(c, .16, .42, 1.4, s * .88, 2.28, -1.2, .07).box(a, .05, .2, 2.7, s * .98, 1.88, .1, .02, 0, 0, 0);
      b.box(c, 1.9, .42, .16, 0, 2.28, -1.9, .07).box(DARK, 1.6, .06, 1.2, 0, 2.18, -1.25, .02);
      b.box(CHROME, .5, .35, .5, 0, 2.5, 1.2, .1);
      for (const x of [-.75, .75]) b.cyl(CHROME, .09, .09, 1.2, x, 2.75, -.72);
      b.box(CHROME, 1.6, .1, .1, 0, 3.32, -.72, .04);
      for (const x of [-.5, 0, .5]) b.cyl(a, .17, .17, .14, x, 3.3, -.66, Math.PI / 2).ball(LAMP, .13, .13, .07, x, 3.3, -.58);
      b.box(GLASS, 1.5, .42, .05, 0, 2.6, .72, .02, -.28).box(CHROME, 1.7, .22, .18, 0, 1.68, 2.05, .08);
      lamps(b, .7, 2.0, 1.98, .17); tails(b, .7, 1.95, -2.0);
    }
  },
  fire: {
    name: 'Fire truck', max: 14, accel: 11, turn: 2.6, mass: 2.4, len: 2.0, rad: 1.3, seat: [0, 1.55, 1.15], wheel: [.58, .42, '#ffffff'], axle: [1.1, 1.75, -1.75], act: 'water', hue: '#e2231a',
    body(b) {
      const c = '#e2231a';
      b.box(c, 2.2, .75, 5.8, 0, 1.05, 0, .22).box(c, 2.1, .4, 1.0, 0, 1.5, 2.25, .16);
      wheelGuard(b, '#ffffff', 1.1, .7, 1.75, .74, .3); wheelGuard(b, '#ffffff', 1.1, .7, -1.75, .74, .3);
      cockpit(b, 1.8, 1.3, 1.46, 1.15);
      b.box(c, 2.15, 1.1, 3.15, 0, 1.9, -1.25, .16).box('#ffffff', 2.24, .22, 5.0, 0, 1.2, -.2, .06);
      for (const s of [-1, 1]) {
        for (const z of [-2.1, -1.25, -.4]) b.box(CHROME, .06, .55, .7, s * 1.08, 1.92, z, .03);
        b.box('#f4f4f4', .1, .12, 4.0, s * .4, 2.68, -.7, .04, .02);
      }
      for (let z = -2.5; z < 1.3; z += .42) b.box('#f4f4f4', .8, .08, .09, 0, 2.68, z, .03);
      b.cyl('#ffd23e', .32, .32, .5, -.78, 2.62, -2.2, 0, 0, Math.PI / 2).cyl(CHROME, .2, .2, .54, -.78, 2.62, -2.2, 0, 0, Math.PI / 2);
      b.cyl(CHROME, .12, .16, .7, .78, 2.75, .05, 1.1).cyl('#ffd23e', .17, .17, .14, .78, 2.92, .4, 1.1);
      b.box(GLASS, 1.8, .5, .05, 0, 1.95, 1.9, .02, -.2).box(CHROME, 1.95, .09, .1, 0, 2.22, 1.86, .03);
      b.box(CHROME, 2.2, .3, .22, 0, .8, 2.95, .1).box(CHROME, .95, .34, .06, 0, 1.22, 2.9, .06).ball('#ffd23e', .2, .2, .16, 0, 1.82, 2.45);
      lamps(b, .78, 1.24, 2.86, .19); tails(b, .85, 1.3, -2.9);
    },
    extra(root, v) { v.beacons = [-1, 1].map(s => { const m = new T.Mesh(new T.SphereGeometry(.17, 12, 8), new T.MeshStandardMaterial({ color: s < 0 ? '#ff5046' : '#4aa3ff', emissive: s < 0 ? '#ff2a1a' : '#1a7bff', emissiveIntensity: .2, roughness: .3 })); m.position.set(s * .85, 2.55, .36); root.add(m); return m; }); }
  },
  dump: {
    name: 'Dump truck', max: 12, accel: 10, turn: 2.6, mass: 2.6, len: 1.6, rad: 1.45, seat: [-0, 1.75, 1.0], wheel: [.74, .55, '#5a5d68'], axle: [1.2, 1.45, -1.45], act: 'tip', hue: '#ffb81f',
    body(b) {
      const c = '#ffb81f';
      b.box(DARK, 1.5, .4, 4.5, 0, .98, 0, .12).box(c, 2.3, .8, 2.0, 0, 1.4, 1.35, .22).box(c, 2.1, .36, .8, 0, 1.86, 1.95, .14);
      wheelGuard(b, c, 1.18, .82, 1.45, .92, .6);
      cockpit(b, 1.7, 1.1, 1.8, 1.0);
      b.box(CHROME, 2.3, .34, .22, 0, .92, 2.4, .1);
      for (const x of [-.5, -.25, 0, .25, .5]) b.box(DARK, .1, .5, .06, x, 1.42, 2.36, .03);
      for (const x of [-.98, .98]) b.cyl(DARK, .09, .09, 1.3, x, 2.4, .42);
      b.box(GLASS, 1.6, .42, .05, 0, 2.2, 1.6, .02, -.2);
      lamps(b, .86, 1.42, 2.34, .19);
    },
    extra(root, v) {
      const g = new T.Group(); g.position.set(0, 1.35, -2.15);
      const b = new Builder(), c = '#ffb81f';
      b.box(c, 2.3, .16, 2.55, 0, 0, 1.28, .06).box(c, .16, .95, 2.55, 1.08, .45, 1.28, .07).box(c, .16, .95, 2.55, -1.08, .45, 1.28, .07).box(c, 2.3, 1.15, .18, 0, .55, 2.5, .08);
      for (const s of [-1, 1]) for (const z of [.4, 1.25, 2.1]) b.box('#e69a00', .1, .85, .16, s * 1.18, .42, z, .04);
      g.add(mesh(b, paint)); v.bed = g;
      v.load = mesh(new Builder().ball('#a8703c', .95, .5, 1.12, 0, .5, 1.3).ball('#94602f', .5, .36, .55, .3, .78, 1.5).ball('#b57e48', .4, .3, .45, -.35, .74, .95), paint); g.add(v.load);
      root.add(g);
    }
  },
  bus: {
    name: 'School bus', max: 12, accel: 9, turn: 2.4, mass: 2.6, len: 2.2, rad: 1.35, seat: [0, 2.3, 1.05], wheel: [.58, .42, '#ffffff'], axle: [1.08, 1.8, -1.8], act: 'stop', hue: '#ffc51f',
    body(b) {
      const c = '#ffc51f';
      b.box(c, 2.3, 1.9, 5.0, 0, 1.75, -.5, .3).box(c, 2.05, .85, 1.3, 0, 1.22, 2.35, .26);
      b.box('#ffffff', 2.0, .12, 4.4, 0, 2.7, -.6, .06);
      for (const s of [-1, 1]) {
        for (let z = -2.4; z < 1.5; z += .82) b.box(GLASS, .06, .62, .62, s * 1.14, 2.08, z, .03);
        b.box(DARK, .06, .1, 4.8, s * 1.15, 1.5, -.5, .02).box(DARK, .06, .1, 4.8, s * 1.15, 1.18, -.5, .02);
      }
      b.box(GLASS, 1.8, .7, .06, 0, 2.08, 1.99, .03).box(GLASS, 1.6, .6, .06, 0, 2.05, -3.0, .03);
      wheelGuard(b, DARK, 1.08, .68, 1.8, .7, .34); wheelGuard(b, DARK, 1.08, .68, -1.8, .7, .34);
      b.torus(DARK, .52, .08, 0, 2.76, 1.05, Math.PI / 2).cyl(DARK, .5, .5, .04, 0, 2.74, 1.05);
      b.box(DARK, 2.2, .28, .2, 0, .75, 3.02, .1).box(DARK, .95, .36, .06, 0, 1.2, 2.99, .05).box(DARK, 2.2, .24, .18, 0, .75, -3.04, .08);
      lamps(b, .72, 1.2, 2.96, .18); tails(b, .82, 1.2, -3.0);
      for (const s of [-1, 1]) b.ball('#ff5a3c', .13, .13, .08, s * .8, 2.58, 1.98).ball('#ff5a3c', .13, .13, .08, s * .8, 2.56, -2.98);
    },
    extra(root, v) {
      const g = new T.Group(); g.position.set(1.17, 1.75, 1.3);
      g.add(mesh(new Builder().cyl('#ffffff', .44, .44, .05, 0, 0, -.5, 0, Math.PI / 8, Math.PI / 2, 8).cyl('#e2231a', .38, .38, .07, 0, 0, -.5, 0, Math.PI / 8, Math.PI / 2, 8).box('#ffffff', .1, .13, .44, 0, 0, -.5, .03), paint));
      root.add(g); v.sign = g;
    }
  },
  race: {
    name: 'Race car', max: 20, accel: 22, turn: 3.6, mass: 1, len: 1.15, rad: 1.05, seat: [0, .62, -.35], wheel: [.48, .5, '#ff7a2f'], axle: [1.0, 1.3, -1.25], act: 'boost', hue: '#19b8a6',
    body(b) {
      const c = '#19b8a6';
      b.box(c, 1.15, .5, 3.6, 0, .6, 0, .24).box(c, .8, .34, 1.4, 0, .58, 1.75, .16).box(c, 1.75, .4, 1.6, 0, .55, -.35, .18);
      cockpit(b, .95, 1.15, .82, -.35);
      b.box('#ff7a2f', 2.1, .1, .5, 0, .38, 2.35, .05).box('#ff7a2f', 2.0, .1, .5, 0, 1.4, -1.95, .05);
      for (const s of [-1, 1]) b.box(c, .1, .4, .6, s * 1.0, .48, 2.35, .04).box(c, .1, .6, .55, s * .95, 1.2, -1.95, .04);
      b.box('#ffffff', .3, .03, 1.5, 0, .765, 1.6, .01).cyl('#ffffff', .34, .34, .04, 0, .865, .75).box('#ff7a2f', .1, .05, .4, 0, .885, .75, .02);
      b.box(c, .7, .45, .9, 0, .95, -1.25, .2).cyl(CHROME, .1, .13, .4, .3, .65, -2.0, Math.PI / 2).cyl(CHROME, .1, .13, .4, -.3, .65, -2.0, Math.PI / 2);
      b.box(DARK, 1.9, .07, .1, 0, .5, 1.3, .03).box(DARK, 1.9, .07, .1, 0, .5, -1.25, .03);
    }
  },
  tractor: {
    name: 'Tractor', max: 11, accel: 9, turn: 3.2, mass: 1.8, len: .9, rad: 1.25, seat: [0, 1.5, -.7], wheel: [.52, .34, '#ffd23e'], rear: [.95, .55], axle: [.92, 1.3, -.8], act: 'puff', hue: '#3aa845',
    body(b) {
      const c = '#3aa845';
      b.box(DARK, .7, .4, 3.0, 0, .85, .2, .12).box(c, 1.05, .8, 1.9, 0, 1.3, .95, .2).box('#ffd23e', 1.09, .1, 1.7, 0, 1.12, .95, .03);
      b.box(c, 1.2, .4, 1.1, 0, 1.15, -.65, .14).box(SEAT, .95, .6, .18, 0, 1.75, -1.2, .08);
      for (const s of [-1, 1]) b.add(new T.CylinderGeometry(1.08, 1.08, .6, 18, 1, false, Math.PI * -.1, Math.PI * .95), c, s * .95, .97, -.8, 0, 0, Math.PI / 2);
      b.cyl(DARK, .08, .08, .9, .3, 2.05, 1.35).cyl(CHROME, .12, .12, .12, .3, 2.5, 1.35);
      for (const y of [1.15, 1.32, 1.49]) b.box(DARK, .7, .07, .05, 0, y, 1.9, .02);
      b.torus(DARK, .24, .045, 0, 1.95, -.1, 1.0).box(CHROME, 1.7, .1, .1, 0, .52, 1.3, .03);
      lamps(b, .4, 1.5, 1.88, .13);
    }
  },
  ice: {
    name: 'Ice cream truck', max: 12, accel: 10, turn: 2.8, mass: 2, len: 1.5, rad: 1.3, seat: [0, 1.5, 1.05], wheel: [.52, .4, '#ff8fc0'], axle: [1.04, 1.45, -1.4], act: 'music', hue: '#ff8fc0',
    body(b) {
      const c = '#ff8fc0', w = '#fff8ee';
      b.box(w, 2.15, .75, 4.6, 0, 1.0, 0, .22).box(c, 2.2, .26, 4.62, 0, .8, 0, .1).box(w, 2.05, .4, .8, 0, 1.4, 1.85, .16);
      b.box(w, 2.15, 1.6, 2.7, 0, 1.95, -.9, .2).box(c, 2.25, .2, 2.8, 0, 2.76, -.9, .09);
      cockpit(b, 1.75, 1.2, 1.4, 1.05);
      wheelGuard(b, c, 1.04, .62, 1.45, .7, .42); wheelGuard(b, c, 1.04, .62, -1.4, .7, .42);
      for (const s of [-1, 1]) {
        b.box('#8ad9e8', .06, .75, 1.6, s * 1.07, 2.05, -.85, .03).box(w, .4, .08, 1.7, s * 1.2, 1.64, -.85, .03);
        for (let i = 0; i < 6; i++) b.box(i % 2 ? '#ffffff' : c, .5, .06, .3, s * 1.26, 2.52, -1.6 + i * .3, .02, 0, 0, s * -.45);
      }
      b.cyl('#e7a654', .4, .08, 1.0, 0, 3.3, -.9).ball('#fff1f6', .46, .4, .46, 0, 3.92, -.9).ball('#ff9fc8', .36, .32, .36, 0, 4.28, -.9).ball('#e2231a', .12, .12, .12, 0, 4.66, -.9);
      b.box(GLASS, 1.75, .45, .05, 0, 1.85, 1.72, .02, -.2).box(CHROME, 2.0, .22, .18, 0, .72, 2.32, .08);
      lamps(b, .76, 1.12, 2.28, .18); tails(b, .8, 1.15, -2.3);
    }
  },
  dozer: {
    name: 'Bulldozer', max: 9, accel: 9, turn: 2.8, mass: 5, len: 1.1, rad: 1.55, seat: [0, 1.75, -.35], axle: [1.1, 1, -1], act: 'blade', hue: '#ff9d1f', top: 4,
    body(b) {
      const c = '#ff9d1f';
      for (const s of [-1, 1]) { b.box(TIRE, .62, .95, 3.5, s * 1.12, .5, -.1, .42); for (let i = 0; i < 9; i++) b.box('#44454f', .66, .07, .16, s * 1.12, .985, -1.4 + i * .33, .02); for (const z of [-1.25, -.5, .3, 1.05]) b.cyl('#8a8f9b', .3, .3, .66, s * 1.12, .47, z, 0, 0, Math.PI / 2).cyl(c, .13, .13, .7, s * 1.12, .47, z, 0, 0, Math.PI / 2); }
      b.box(c, 1.5, .8, 1.7, 0, 1.25, .75, .2).box(c, 1.7, .55, 1.5, 0, 1.1, -.85, .18); cockpit(b, 1.35, 1.05, 1.4, -.45);
      for (const x of [-.7, .7]) b.cyl(DARK, .06, .06, 1.7, x, 2.3, -1.15); b.box(DARK, 1.6, .12, .3, 0, 3.15, -1.15, .05).cyl(DARK, .09, .09, .9, .42, 1.95, 1.1).cyl('#ffb81f', .13, .16, .22, -.62, 3.3, -1.15);
      for (const y of [1.05, 1.25, 1.45]) b.box(DARK, 1.05, .08, .05, 0, y, 1.6, .02); lamps(b, .52, 1.55, 1.55, .12);
    },
    extra(root, v) { const g = new T.Group(); g.position.set(0, .55, .3); g.add(mesh(new Builder().box('#c9ced6', 3.1, 1.15, .22, 0, .05, 1.85, .08, -.12).box('#c9ced6', 3.1, .16, .4, 0, -.48, 1.98, .05).box('#e0861a', .2, .24, 1.9, 1.5, -.05, .9, .06).box('#e0861a', .2, .24, 1.9, -1.5, -.05, .9, .06), paint)); root.add(g); v.blade = g; }
  },
  crane: {
    name: 'Crane truck', max: 11, accel: 8, turn: 2.4, mass: 3, len: 2.1, rad: 1.4, seat: [0, 1.55, 1.9], wheel: [.62, .46, '#ffd23e'], axle: [1.1, 1.9, -1.7], act: 'boom', hue: '#f2542d', top: 5,
    body(b) {
      const c = '#f2542d'; b.box(DARK, 1.7, .42, 5.6, 0, .95, 0, .12).box(c, 2.2, .7, 5.7, 0, 1.25, 0, .2).box(c, 2.1, .4, .8, 0, 1.65, 2.5, .15); wheelGuard(b, c, 1.1, .7, 1.9, .82, .5); wheelGuard(b, c, 1.1, .7, -1.7, .82, .5);
      cockpit(b, 1.75, 1.1, 1.62, 1.8); b.box(GLASS, 1.75, .45, .05, 0, 2.02, 2.4, .02, -.2).box(CHROME, 2.3, .3, .2, 0, .85, 2.9, .1).box('#ffffff', 2.24, .16, 4.4, 0, 1.2, -.4, .05);
      for (const s of [-1, 1]) for (const z of [.6, -2.7]) b.box('#8a8f9b', .5, .2, .24, s * 1.25, .9, z, .05).box('#8a8f9b', .3, .5, .3, s * 1.42, .65, z, .06);
      lamps(b, .8, 1.3, 2.84, .18); tails(b, .85, 1.3, -2.87);
    },
    extra(root, v) {
      const t = new T.Group(); t.position.set(0, 1.62, -1.2); t.add(mesh(new Builder().cyl(DARK, .85, .85, .16, 0, 0, 0).box('#ffb81f', 1.5, .95, 1.5, 0, .55, -.1, .16).box(GLASS, .06, .5, .7, .77, .65, .15, .02), paint));
      const g = new T.Group(); g.position.set(-.1, .9, -.4); const b = new Builder().box('#ffb81f', .5, .5, 3.6, 0, 0, 1.6, .08).box('#ffffff', .36, .36, 3, 0, 0, 4, .06); for (let i = 0; i < 6; i++) b.box(DARK, .53, .1, .16, 0, .23, .3 + i * .55, .02, 0, 0, 0); g.add(mesh(b, paint));
      const h = new T.Group(); h.position.set(0, -.1, 5.4); h.add(mesh(new Builder().cyl(DARK, .03, .03, 1.2, 0, -.6, 0).box('#e2231a', .3, .32, .3, 0, -1.25, 0, .08).torus(CHROME, .16, .05, 0, -1.55, 0, 0, 0, .8, 4.4), paint)); g.add(h); t.add(g); root.add(t); v.boom = g; v.turret = t; v.hook = h;
    }
  },
  plane: {
    name: 'Airplane', max: 19, accel: 10, turn: 2.3, mass: 1.6, len: 1.5, rad: 1.3, seat: [0, 1.32, -.1], axle: [1.2, 1, -1], act: 'roll', hue: '#ff5a4a', top: 4, air: 11, takeoff: 7.5, grip: 5,
    body(b) {
      const c = '#ff5a4a', w = '#fff8ee';
      b.ball(c, .82, .8, 2.5, 0, 1.25, -.1, 0, 0, 0, 24).ball(w, .6, .6, .62, 0, 1.25, 2.05).cyl(CHROME, .16, .2, .4, 0, 1.25, 2.65, Math.PI / 2).ball(c, .34, .34, 1.7, 0, 1.45, -2.2, .12);
      b.box(w, 7.4, .2, 1.45, 0, 1.0, .35, .1).box(c, 1.3, .22, 1.47, 2.95, 1.0, .35, .1).box(c, 1.3, .22, 1.47, -2.95, 1.0, .35, .1).box(w, 2.9, .16, .85, 0, 1.6, -3.25, .08).box(c, .18, 1.35, .95, 0, 2.15, -3.3, .09, -.18).ball('#ffd23e', .1, .34, .34, .09, 2.2, -3.35);
      b.cyl(DARK, .6, .6, .1, 0, 1.94, -.15).torus(w, .6, .09, 0, 1.96, -.15, Math.PI / 2).box(GLASS, .95, .45, .05, 0, 2.15, .5, .03, -.45);
      for (const s of [-1, 1]) b.box(DARK, .12, .7, .16, s * .95, .65, .7, .04).cyl(TIRE, .34, .34, .24, s * .95, .34, .7, 0, 0, Math.PI / 2).cyl('#ffd23e', .16, .16, .27, s * .95, .34, .7, 0, 0, Math.PI / 2).ball(s < 0 ? '#ff3b30' : '#35d06b', .12, .1, .14, s * 3.72, 1.02, .5);
      b.box(DARK, .1, .7, .12, 0, .85, -2.7, .03).cyl(TIRE, .2, .2, .16, 0, .2, -2.8, 0, 0, Math.PI / 2).box(DARK, .1, .8, .1, 0, .6, -2.76, .03);
    },
    extra(root, v) { const p = new T.Group(); p.position.set(0, 1.25, 2.86); p.add(mesh(new Builder().box('#3a3b45', .26, 2.7, .09, 0, 0, 0, .04).box('#ffd23e', .27, .34, .1, 0, 1.18, 0, .04).box('#ffd23e', .27, .34, .1, 0, -1.18, 0, .04).ball('#ffd23e', .2, .2, .3, 0, 0, .06), paint)); root.add(p); v.prop = p; }
  },
  heli: {
    name: 'Helicopter', max: 15, accel: 12, turn: 3.4, mass: 1.5, len: .8, rad: 1.4, seat: [0, 1.32, .55], axle: [1, 1, -1], act: 'twirl', hue: '#2fb6c9', top: 5, air: 9, grip: 2.6,
    body(b) {
      const c = '#2fb6c9', w = '#fff8ee';
      b.ball(c, 1.12, 1.0, 1.5, 0, 1.45, .1, 0, 0, 0, 26).ball(w, 1.0, .55, 1.4, 0, 1.0, .15, 0, 0, 0, 22).cyl(DARK, .72, .72, .1, 0, 2.12, .58).torus(w, .72, .09, 0, 2.14, .58, Math.PI / 2, 0, 0).ball(GLASS, .8, .42, .5, 0, 1.75, 1.22);
      b.cyl(c, .17, .36, 3, 0, 1.65, -2.4, Math.PI / 2 - .06).box(c, .14, 1.15, .7, 0, 2.15, -3.75, .07, -.25).box(w, 1.3, .1, .45, 0, 1.75, -3.55, .05).ball('#ffd23e', .06, .2, .2, .1, 2.3, -3.8);
      b.box(c, .7, .5, .9, 0, 2.45, -.55, .16).cyl(CHROME, .09, .12, .95, 0, 3.05, -.55);
      for (const s of [-1, 1]) { b.cyl(DARK, .08, .08, 3, s * .95, .12, .1, Math.PI / 2).ball(DARK, .1, .1, .2, s * .95, .2, 1.6, -.6); for (const z of [-.6, .8]) b.cyl(DARK, .055, .055, .75, s * .82, .45, z, 0, 0, s * .32); b.ball('#ffd23e', .06, .28, .28, s * 1.08, 1.5, -.35); }
      b.ball(LAMP, .17, .14, .12, 0, .95, 1.5);
    },
    extra(root, v) {
      const p = new T.Group(); p.position.set(0, 3.5, -.55); const b = new Builder().cyl(DARK, .2, .2, .2, 0, 0, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.box('#3a3b45', .3, .05, 2.6, Math.sin(a) * 1.4, .05, Math.cos(a) * 1.4, .02, 0, a, 0).box('#ffd23e', .31, .055, .4, Math.sin(a) * 2.5, .05, Math.cos(a) * 2.5, .02, 0, a, 0); } p.add(mesh(b, paint)); root.add(p); v.rotor = p;
      const t = new T.Group(); t.position.set(.18, 2.2, -3.85); t.add(mesh(new Builder().box('#3a3b45', .05, 1.2, .13, 0, 0, 0, .02).box('#3a3b45', .05, .13, 1.2, 0, 0, 0, .02), paint)); root.add(t); v.tailRotor = t;
    }
  },
  balloon: {
    name: 'Hot air balloon', max: 7, accel: 4, turn: 1.6, mass: 1.2, len: 0, rad: 1.2, seat: [0, .75, 0], axle: [.8, 1, -1], act: 'burn', hue: '#b9804b', top: 3.3, air: 12, grip: 1.2, quiet: true,
    body(b) {
      const t = '#b9804b'; b.box(t, 1.9, 1.15, 1.9, 0, .68, 0, .14).box('#8a5a34', 2.02, .2, 2.02, 0, 1.25, 0, .09); for (let i = 0; i < 4; i++) b.box('#a26d3c', 1.93, .07, 1.93, 0, .32 + i * .25, 0, .03);
      for (const x of [-.85, .85]) for (const z of [-.85, .85]) b.cyl('#6b4a30', .035, .035, 3.4, x * 1.03, 2.95, z * 1.03).ball('#e9c67e', .2, .26, .2, x * 1.2, .85, z * .4);
      b.box(CHROME, 1.0, .1, .3, 0, 3.75, -.2, .04).cyl(CHROME, .2, .15, .35, 0, 3.95, -.2);
      const cs = ['#ff5f57', '#ffd23e', '#3fb6e8', '#ffffff', '#5ccf7a', '#ff8fc0'], pts = [[.95, 4.6], [1.6, 5.4], [2.9, 6.9], [3.75, 8.4], [4.0, 9.8], [3.6, 11.2], [2.6, 12.3], [1.2, 12.95], [.02, 13.1]].map(p => new T.Vector2(...p));
      for (let i = 0; i < 12; i++) b.add(new T.LatheGeometry(pts, 3, i * Math.PI / 6, Math.PI / 6), cs[i % 6]); b.torus('#e2453b', .97, .09, 0, 4.6, 0, Math.PI / 2);
    },
    extra(root, v) { v.flame = new T.Mesh(new T.ConeGeometry(.26, 1.2, 12), new T.MeshBasicMaterial({ color: '#ffb52e' })); v.flame.position.set(0, 4.7, -.2); v.flame.visible = false; root.add(v.flame); }
  },
  paddle: {
    name: 'Paddle boat', max: 6.5, accel: 6, turn: 2.4, mass: 1.3, len: .75, rad: 1.15, seat: [0, .72, -.2], axle: [1, 1, -1], act: 'quack', hue: '#ffd84a', top: 4, boat: true, grip: 2.6, quiet: true,
    body(b) {
      const c = '#ffd84a'; b.ball(c, 1.25, .62, 1.95, 0, .42, 0, 0, 0, 0, 26).torus('#ffffff', .82, .14, 0, .9, -.2, Math.PI / 2).cyl(DARK, .8, .8, .1, 0, .86, -.2).ball(c, .55, .26, .6, 0, .85, -1.75, .7);
      b.ball(c, .4, .75, .42, 0, 1.15, 1.35, .15).ball(c, .56, .52, .56, 0, 1.95, 1.45).ball('#ff8a2b', .3, .1, .36, 0, 1.85, 2.02).ball('#ff8a2b', .24, .07, .28, 0, 1.75, 1.98); for (const s of [-1, 1]) b.ball('#1c1b20', .085, .1, .06, s * .28, 2.1, 1.9).ball('#ffffff', .03, .03, .03, s * .28 - .02, 2.14, 1.96).ball('#ffc21f', .16, .36, .85, s * 1.17, .66, -.25, 0, 0, s * .2);
    },
    extra(root, v) { v.paddles = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .5, .35, -1.95); const b = new Builder(); for (let i = 0; i < 4; i++) b.box('#ffffff', .5, .85, .08, 0, 0, 0, .03, i * Math.PI / 4); p.add(mesh(b, paint)); root.add(p); return p; }); }
  },
  jetski: {
    name: 'Jet ski', max: 17, accel: 18, turn: 3.6, mass: .8, len: .75, rad: .8, seat: [0, .85, -.35], axle: [.5, 1, -1], act: 'jet', hue: '#7bdc3a', top: 3, boat: true, grip: 2.2,
    body(b) {
      const c = '#7bdc3a', w = '#ffffff'; b.ball(w, .72, .42, 1.8, 0, .2, 0, 0, 0, 0, 22).ball(c, .66, .4, 1.6, 0, .45, .12, 0, 0, 0, 22).ball(c, .48, .4, .8, 0, .72, .9, -.2).box(DARK, .55, .26, 1.3, 0, .82, -.5, .12).box('#e2453b', .16, .05, 1, 0, 1.1, .85, .02, .3);
      b.cyl(DARK, .07, .07, .6, 0, 1.25, .5, .5).cyl(DARK, .055, .055, 1.05, 0, 1.5, .37, 0, 0, Math.PI / 2).ball(GLASS, .4, .26, .08, 0, 1.32, .82, -.5).cyl(DARK, .16, .2, .3, 0, .22, -1.7, Math.PI / 2);
    }
  },
  boat: {
    name: 'Speedboat', max: 14, accel: 11, turn: 2.5, mass: 1.8, len: 1.4, rad: 1.2, seat: [0, .95, -.25], axle: [.9, 1, -1], act: 'horn', hue: '#2f6fe0', top: 3.4, boat: true, grip: 2.2,
    body(b) {
      const c = '#2f6fe0', w = '#ffffff'; b.box(w, 2.1, .7, 3.4, 0, .45, -.7, .26).ball(w, 1.05, .38, 2.0, 0, .45, 1.0, 0, 0, 0, 24).box(c, 2.18, .22, 3.4, 0, .68, -.7, .1).ball(c, 1.09, .13, 2.05, 0, .69, 1.0, 0, 0, 0, 24);
      b.box('#c98b56', 1.5, .06, 1.9, 0, .84, -.8, .02).box(SEAT, 1.3, .55, .2, 0, 1.05, -.85, .08).box('#ff5f57', 1.5, .3, .5, 0, .98, -1.75, .1).box(GLASS, 1.6, .5, .05, 0, 1.12, .62, .03, -.5).box(CHROME, 1.7, .07, .07, 0, 1.33, .5, .03);
      b.box(DARK, .5, .75, .5, 0, 1.0, -2.55, .14).box(c, .54, .2, .54, 0, 1.42, -2.55, .08).box(DARK, .2, .8, .2, 0, .3, -2.6, .05).cyl(w, .03, .03, 1.3, .8, 1.6, -2.1).box('#ff5f57', .5, .3, .04, .54, 2.1, -2.1, .01).ball('#ff4a3d', .08, .06, .1, -.3, .84, 2.4).ball('#35d06b', .08, .06, .1, .3, .84, 2.4);
    }
  },
};

const wheelCache = {};
function wheelGeo(r, w, hub, knob) {
  const k = [r, w, hub].join();
  if (wheelCache[k]) return wheelCache[k];
  const b = new Builder(), Z = Math.PI / 2;
  b.cyl(TIRE, r, r, w * .7, 0, 0, 0, 0, 0, Z, 22).cyl(TIRE, r * .93, r * .93, w, 0, 0, 0, 0, 0, Z, 22);
  b.cyl(hub, r * .58, r * .58, w * 1.04, 0, 0, 0, 0, 0, Z, 18).cyl('#ffffff', r * .2, r * .24, w * 1.14, 0, 0, 0, 0, 0, Z, 10);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.cyl(TIRE, r * .09, r * .09, w * 1.06, 0, Math.sin(a) * r * .4, Math.cos(a) * r * .4, 0, 0, Z, 6); }
  if (knob) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; b.add(new T.BoxGeometry(w * .86, r * .14, r * .2), TIRE, 0, Math.sin(a) * r, Math.cos(a) * r, -a + Z); }
  return wheelCache[k] = b.build();
}

const bodyCache = {};
export function makeVehicle(kind, tint) {
  const K = KINDS[kind], root = new T.Group(), tilt = new T.Group(), sus = new T.Group();
  root.add(tilt); tilt.add(sus);
  const v = { kind, K, root, tilt, sus, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, h: 0, spd: 0, mass: K.mass, rad: K.rad, len: K.len, air: false, pitch: 0, roll: 0, sq: 0, sqv: 0, lean: 0, steer: 0, driver: null, actT: 0, spin: 0 };
  let g = bodyCache[kind + (tint || '')];
  if (!g) {
    const b = new Builder(); K.body(b);
    if (tint) for (const p of b.parts) if ('#' + p[1].getHexString() === K.hue) p[1].set(tint);
    g = bodyCache[kind + (tint || '')] = b.build();
  }
  sus.add(mesh(g, paint));
  K.extra?.(sus, v);
  const [r, w, hub] = K.wheel || [], [ax, zf, zr] = K.axle, [rr, rw] = K.rear || [r, w], knob = kind === 'monster' || kind === 'tractor' || kind === 'dump' || kind === 'crane';
  if (K.air) v.alt = v.av = v.thr = 0;
  v.wheels = !K.wheel ? [] : [[-ax, zf, r, w], [ax, zf, r, w], [-ax, zr, rr, rw], [ax, zr, rr, rw]].map(([x, z, R, W], i) => {
    const s = new T.Group(), m = mesh(wheelGeo(R, W, hub, knob), paint);
    s.position.set(x, R, z); s.add(m); tilt.add(s); return { s, m, R, front: i < 2 };
  });
  v.seat = new T.Group(); v.seat.position.set(...K.seat); sus.add(v.seat);
  return v;
}

import * as T from '../vendor/three.module.min.js';
import { Builder, mesh, fur, damp } from './geo.js';

export const BUBBA = { coat: '#d9964a', soft: '#fff1da', ear: '#a9642b', collar: '#e23b3b', patch: '#a9642b', ears: 'floppy' };
export const PALS = [
  { coat: '#ffffff', soft: '#ffffff', ear: '#2f2d33', collar: '#2f8fe0', patch: '#2f2d33', ears: 'floppy', spots: '#2f2d33' },
  { coat: '#7d8796', soft: '#ffffff', ear: '#59616f', collar: '#ffb81f', ears: 'pointy', mask: true },
  { coat: '#6b4128', soft: '#a8714a', ear: '#4b2b19', collar: '#38c172', ears: 'floppy' },
  { coat: '#f3d9b1', soft: '#fffaf0', ear: '#e4bd87', collar: '#e052a0', ears: 'fluffy' },
  { coat: '#33313a', soft: '#d58a49', ear: '#25232b', collar: '#ff7a2f', ears: 'pointy' },
  { coat: '#e8762c', soft: '#fff6ea', ear: '#c75c1a', collar: '#25b3b8', ears: 'pointy' },
  { coat: '#fffaf0', soft: '#ffffff', ear: '#c98246', collar: '#7b3fd6', patch: '#c98246', ears: 'floppy', spots: '#c98246' },
  { coat: '#a9a4ad', soft: '#d9d5dc', ear: '#8b8691', collar: '#ff5f57', ears: 'fluffy' },
];
const DARK = '#1f1a1c';

export function makeDog(b) {
  const root = new T.Group(), pose = new T.Group(); root.add(pose);

  const body = new Builder()
    .ball(b.coat, .36, .35, .54, 0, 0, 0)
    .ball(b.soft, .28, .27, .36, 0, -.06, .24);
  if (b.spots) body.ball(b.spots, .16, .1, .17, .2, .22, -.12, 0, 0, -.7).ball(b.spots, .15, .1, .14, -.24, .14, -.3, 0, 0, .9);
  const bodyM = mesh(body, fur); bodyM.position.set(0, .62, 0); pose.add(bodyM);

  const head = new T.Group(); pose.add(head);
  const h = new Builder()
    .ball(b.coat, .46, .43, .42, 0, 0, 0, 0, 0, 0, 24)
    .ball(b.coat, .2, .17, .17, .22, -.13, .2).ball(b.coat, .2, .17, .17, -.22, -.13, .2)
    .ball(b.soft, .15, .13, .15, .085, -.15, .42).ball(b.soft, .15, .13, .15, -.085, -.15, .42)
    .ball(b.soft, .13, .1, .13, 0, -.24, .37)
    .ball(b.soft, .085, .24, .1, 0, .17, .345, -.42)
    .ball('#f0707e', .06, .03, .1, 0, -.245, .49, .5)
    .ball(DARK, .085, .062, .06, 0, -.06, .555)
    .ball('#ffffff', .02, .012, .012, -.02, -.022, .6);
  if (b.patch) h.ball(b.patch, .15, .17, .07, .19, .06, .325, -.12, .48, 0);
  if (b.mask) h.ball(b.soft, .13, .12, .07, .17, .0, .345, -.1, .45).ball(b.soft, .13, .12, .07, -.17, .0, .345, -.1, -.45);
  if (b.ears === 'fluffy') h.ball(b.soft, .24, .18, .22, 0, .4, .02).ball(b.soft, .15, .13, .15, .16, .36, .1).ball(b.soft, .15, .13, .15, -.16, .36, .1);
  h.torus(b.collar, .29, .055, 0, -.36, -.06, Math.PI / 2 - .25).ball('#ffd23e', .07, .07, .03, 0, -.46, .24);
  head.add(mesh(h, fur));

  // eyes: brown iris, big pupil, two catch-lights; they blink and look around
  const eyes = new T.Group(); head.add(eyes); eyes.position.set(0, .055, 0);
  const eb = new Builder();
  for (const s of [-1, 1]) {
    eb.ball('#5a3119', .073, .083, .05, s * .175, 0, .372, 0, s * .4).ball('#120c0c', .052, .062, .04, s * .177, 0, .39, 0, s * .4)
      .ball('#ffffff', .023, .025, .014, s * .177 - .022, .03, .428).ball('#ffffff', .011, .011, .01, s * .177 + .022, -.024, .426);
  }
  const eyeM = mesh(eb, new T.MeshStandardMaterial({ vertexColors: true, roughness: .12 }), false); eyes.add(eyeM);
  const bb = new Builder();
  for (const s of [-1, 1]) bb.ball(b.ear, .062, .02, .022, s * .17, .19, .36, 0, s * .4, s * -.22);
  const brows = mesh(bb, fur, false); head.add(brows);

  const ears = [-1, 1].map(s => {
    const g = new T.Group(), e = new Builder();
    if (b.ears === 'pointy') {
      g.position.set(s * .25, .3, -.02);
      e.cyl(b.ear, .015, .17, .4, 0, .16, 0, 0, 0, 0, 14).cyl('#f0b6a6', .01, .1, .28, 0, .13, .07, .05, 0, 0, 12);
      g.rotation.z = -s * .28;
    } else {
      g.position.set(s * .36, .24, -.02);
      e.ball(b.ear, .1, .3, .19, s * .1, -.2, .03, 0, 0, s * .22);
    }
    g.add(mesh(e, fur)); g.userData.z = g.rotation.z; head.add(g); return g;
  });

  const tail = new T.Group(); tail.position.set(0, .82, -.46); pose.add(tail);
  tail.add(mesh(new Builder().ball(b.coat, .085, .24, .085, 0, .17, -.05, -.35).ball(b.soft, .07, .09, .07, 0, .36, -.12), fur));

  const legs = [[-.2, .3], [.2, .3], [-.2, -.3], [.2, -.3]].map(([x, z]) => {
    const g = new T.Group(); g.position.set(x, .48, z); pose.add(g);
    g.add(mesh(new Builder().cyl(b.coat, .115, .1, .42, 0, -.2, 0, 0, 0, 0, 12).ball(b.soft, .13, .09, .16, 0, -.4, .04), fur));
    return g;
  });

  const d = { root, pose, head, ears, tail, legs, eyes, brows, bodyM, t: Math.random() * 9, blink: 2, look: 0, lookT: 0, seated: false, happy: 0, flap: 0 };
  d.sit = on => {
    d.seated = on;
    legs[2].visible = legs[3].visible = tail.visible = !on;
    if (on) {
      bodyM.position.set(0, .2, 0); bodyM.rotation.x = -1.2; head.position.set(0, .92, .12);
      legs[0].position.set(-.2, .42, .24); legs[1].position.set(.2, .42, .24);
      legs[0].rotation.x = legs[1].rotation.x = -1.15;
    } else {
      bodyM.position.set(0, .62, 0); bodyM.rotation.x = 0; head.position.set(0, 1.1, .5);
      legs[0].position.set(-.2, .48, .3); legs[1].position.set(.2, .48, .3);
    }
  };
  d.sit(false);
  // speed: 0..1, turn: -1..1
  d.update = (dt, speed, turn = 0) => {
    d.t += dt * (d.seated ? 1 : 1 + speed * 1.4);
    d.happy = Math.max(0, d.happy - dt);
    const w = Math.sin(d.t * 11);
    if (d.seated) {
      head.rotation.z = damp(head.rotation.z, turn * .28, 6, dt);
      head.rotation.y = damp(head.rotation.y, turn * .5 + (speed < .1 ? d.look : 0), 6, dt);
      head.position.y = .92 + Math.sin(d.t * 9) * .012 + d.happy * Math.abs(Math.sin(d.t * 12)) * .12;
      d.flap = damp(d.flap, speed, 4, dt);
    } else {
      const run = speed;
      legs[0].rotation.x = w * run * .95; legs[3].rotation.x = w * run * .95;
      legs[1].rotation.x = -w * run * .95; legs[2].rotation.x = -w * run * .95;
      pose.position.y = Math.abs(w) * run * .17;
      pose.rotation.x = Math.sin(d.t * 11 + 1) * run * .07;
      head.rotation.x = -pose.rotation.x * .7 + Math.sin(d.t * 2) * .03;
      head.rotation.y = damp(head.rotation.y, run < .1 ? d.look : 0, 5, dt);
      head.rotation.z = damp(head.rotation.z, run < .1 ? d.look * .35 : 0, 5, dt);
      d.flap = damp(d.flap, run * .55, 6, dt);
      tail.rotation.z = Math.sin(d.t * (run > .1 ? 14 : 9)) * .6;
    }
    ears.forEach((e, i) => {
      const s = i ? 1 : -1;
      e.rotation.z = e.userData.z + s * d.flap * (b.ears === 'pointy' ? .15 : 1.0 + Math.sin(d.t * 19 + i) * .22);
      e.rotation.x = -d.flap * .55;
    });
    d.blink -= dt; if (d.blink < -.13) d.blink = 1.4 + Math.random() * 3.5;
    eyes.scale.y = d.blink < 0 ? .12 : 1;
    brows.position.y = damp(brows.position.y, d.happy > 0 ? .05 : Math.abs(d.look) * .04, 8, dt);
    d.lookT -= dt; if (d.lookT < 0) { d.lookT = 1 + Math.random() * 2.5; d.look = Math.random() < .4 ? 0 : (Math.random() - .5) * 1.3; }
  };
  return d;
}

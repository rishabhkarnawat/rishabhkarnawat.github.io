// Assemblies used by more than one machine.
import { THREE, S, TAU, rad, mix, MAT, heat, turned, casing, solid, still, copies, blade, gearShape, extruded, meshed, bolt, inWindow } from './kit.js';
import CYCLE from './cycle.json';

export const shut = (a) => !inWindow(a, rad(1));

// Sun, planets and ring. `each(i)` gives the part a planet belongs to.
export function gearset(p, { sun = 24, planet = 18, m = 0.03, wide = 0.26, y = 0, planets = 4, each = () => p, color = () => S.accent, holes } = {}) {
  const ring = sun + planet * 2, R = ((sun + planet) * m) / 2;
  const g = (geo, mat, to = p) => { const x = solid(to, geo, mat); x.position.y = y; return x; };
  const S = g(extruded(gearShape(sun, m, { bore: m * 4 }), wide), MAT.steel(p));
  const P = [];
  for (let i = 0; i < planets; i += 1) {
    const to = each(i), x = g(extruded(gearShape(planet, m, { bore: m * 3.1, holes }), wide), MAT.shell(to, { side: THREE.FrontSide, color: color(i) }), to);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(m * 3.05, m * 3.05, wide * 1.5, 40), MAT.steel(to));
    pin.castShadow = pin.receiveShadow = true; x.add(pin); P.push(x);
  }
  g(extruded(gearShape(ring, m, { inner: true, rim: (ring * m) / 2 + m * 2.8 }), wide, 0.012, 110), MAT.dark(p, { roughness: 0.34 })).rotation.y = Math.PI / ring;
  return {
    R,
    // the sun turns, the ring is fixed; planet angles come from the tooth contact, not from a guess
    turn(a) {
      const c = (a * sun) / (sun + ring);
      S.rotation.y = a;
      P.forEach((x, i) => {
        const th = c + (i / planets) * TAU;
        x.position.set(Math.sin(th) * R, y, Math.cos(th) * R);
        x.rotation.y = meshed(a, sun, th, planet);
      });
      return c;
    },
  };
}

export function bearing(p, { r = 0.46, ball = 0.082, n = 8, y = 0, wide = 0.2, cut = false } = {}) {
  const race = (a, b, dir) => {
    const s = [[a, y - wide / 2], [b, y - wide / 2], [b, y + wide / 2], [a, y + wide / 2]], g = [];
    for (let k = 0; k <= 10; k += 1) { const t = mix(-0.82, 0.82, k / 10); g.push([r + dir * ball * 1.04 * Math.cos(t), y + ball * 1.04 * Math.sin(t)]); }
    return dir > 0 ? [s[0], s[1], s[2], s[3], ...g.reverse()] : [s[0], ...[s[1]], ...g, s[2], s[3]];
  };
  const outer = race(r + ball * 0.5, r + ball * 1.9, 1), inner = race(r - ball * 1.9, r - ball * 0.5, -1);
  casing(p, outer, { cutAway: cut, shell: MAT.steel(p, { side: THREE.DoubleSide }) });
  const I = solid(p, turned(inner), MAT.steel(p));
  const balls = new THREE.Group(); balls.position.y = y; p.group.add(balls);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU, b = new THREE.Mesh(new THREE.SphereGeometry(ball, 16, 12), MAT.steel(p, { roughness: 0.08, metalness: 1, color: S.steel }));
    b.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); b.castShadow = b.receiveShadow = true; balls.add(b);
  }
  return { turn(a) { I.rotation.y = a; balls.rotation.y = a * 0.42; } };
}

// A bladed row as one solid.
export function row({ r0, r1, y, n, chord, T, root, tip, camber = 0.09, keep, phase = 0, flip = 1 }) {
  const g = blade({ r0, r1, chord, root: root * flip, tip: tip * flip, camber: camber * flip });
  return copies(g, n, { y, keep, phase, color: heat(T) });
}

export function flange(p, r, y, n) {
  casing(p, [[r - 0.03, y - 0.03], [r + 0.095, y - 0.03], [r + 0.095, y + 0.03], [r - 0.03, y + 0.03]], { seg: 128 });
  still(p, copies(bolt(0.018, 0.034), n, { r: r + 0.052, y: y + 0.03, keep: (a) => !inWindow(a, rad(2)), phase: 0.04 }), (p.dark ||= MAT.dark(p)));
}

// Four turbine stages that grow as the gas expands, with their casing.
export function expansion({ shell, spool, stage, t0, t1 }) {
  const tip = (u) => mix(1.0, 1.42, u ** 1.1), hub = (u) => mix(0.76, 0.66, u), T = CYCLE.turb, turning = [];
  const body = [[0.2, t0 - 0.02]], inside = [], outside = [];
  for (let i = 0; i < 4; i += 1) {
    const p = stage(i), u = (i + 0.24) / 4, v = (i + 0.7) / 4, y = mix(t0, t1, v), chord = mix(0.15, 0.2, u);
    still(p, row({ r0: hub(u) - 0.02, r1: tip(u) + 0.02, y: mix(t0, t1, u), n: 40 + i * 4, chord: chord * 1.12, T: T[i], root: -0.5, tip: -0.62, camber: -0.16, keep: shut }), MAT.blade(p, T[i]));
    turning.push(solid(p, row({ r0: hub(v) - 0.01, r1: tip(v) - 0.015, y, n: 58 - i * 4, chord, T: T[i + 1] + 60, root: 0.35, tip: 0.95, camber: 0.17 }), MAT.blade(p, T[i + 1] + 60)));
    body.push([hub(v) - 0.16, y - 0.19], [hub(v) - 0.08, y - 0.1], [hub(v), y - 0.1], [hub(v), y + 0.1], [hub(v) - 0.08, y + 0.1], [hub(v) - 0.16, y + 0.15]);
  }
  body.push([0.2, t1 + 0.06]);
  turning.push(solid(spool, turned(body, { seg: 128 }), MAT.steel(spool, { color: S.dim, roughness: 0.32 })));
  for (let k = 0; k <= 12; k += 1) { const u = k / 12, y = mix(t0, t1 + 0.04, u); inside.push([tip(u) + 0.015, y]); outside.push([tip(u) + 0.13, y]); }
  casing(shell, [...inside, ...outside.reverse()], { seg: 128 });
  flange(shell, 1.12, t0 + 0.01, 44); flange(shell, 1.53, t1 + 0.02, 48);
  [0.33, 0.62].forEach((u) => { const r = tip(u) + 0.12, y = mix(t0, t1, u); casing(shell, [[r, y - 0.03], [r + 0.055, y - 0.024], [r + 0.055, y + 0.024], [r, y + 0.03]]); });
  return turning;
}

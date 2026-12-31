// Provisioned: a watch movement. Spring barrel, gear train, escapement and a balance that swings.
import { THREE, S, TAU, rad, mix, clamp, ease, part, MAT, turned, solid, gearShape, extruded, meshed, mergeGeometries } from './kit.js';

const plain = (g) => { const x = g.index ? g.toNonIndexed() : g; x.deleteAttribute('uv'); return x; };
const join = (list) => mergeGeometries(list.map(plain));
const M = 0.032;
// a thin wheel with spokes
function wheel(teeth, spokes, thick) {
  const s = gearShape(teeth, M, { bore: 0.05 }), rim = (teeth * M) / 2 - 0.1, hub = 0.13, half = 0.045;
  for (let k = 0; k < spokes; k += 1) {
    const a0 = (k / spokes) * TAU, a1 = ((k + 1) / spokes) * TAU, h = new THREE.Path(), o = half / rim, i = Math.min(half / hub, 0.45);
    h.absarc(0, 0, rim, a0 + o, a1 - o, false); h.absarc(0, 0, hub, a1 - i, a0 + i, true); h.closePath(); s.holes.push(h);
  }
  return extruded(s, thick, 0.008, 20);
}
const pin = (r, y0, y1) => turned([[0, y0], [r, y0], [r, y1], [0, y1]], { seg: 28 });

export default function watch() {
  const plate = part('plate'), train = part('train'), bridges = part('bridges'), swing = part('balance');
  // places on the plate: [right, up]. A wheel meets the small pinion on the next staff.
  const step = ([x, y], d, a) => [x + Math.cos(rad(a)) * d, y + Math.sin(rad(a)) * d];
  const T = { barrel: 56, centre: 46, third: 40, fourth: 36 }, P = 12, dist = (n) => ((n + P) * M) / 2;
  const b = [-0.86, 0.74], c = step(b, dist(T.barrel), -44), d = step(c, dist(T.centre), 52), f = step(d, dist(T.third), -24), e = step(f, dist(T.fourth), -98), bal = [-0.12, -0.92];
  const put = (m, [x, y]) => { m.position.x = -y; m.position.z = x; return m; };
  const toward = (p, q) => Math.atan2(-(q[1] - p[1]), q[0] - p[0]); // direction from one staff to another

  // ---- plate and case
  const disc = new THREE.Shape().absarc(0, 0, 2.0, 0, TAU, false);
  [[c, 0.2], [e, 0.16], [[1.25, -1.1], 0.3], [[-1.35, -0.5], 0.24]].forEach(([[x, y], r]) => disc.holes.push(new THREE.Path().absarc(-y, x, r, 0, TAU, true)));
  solid(plate, extruded(disc, 0.12, 0.015, 90).translate(0, 0.42, 0), MAT.shell(plate, { side: THREE.FrontSide }));
  solid(plate, turned([[2.02, -0.24], [2.2, -0.24], [2.25, -0.19], [2.25, 0.46], [2.2, 0.5], [2.02, 0.5], [2.02, 0.36], [2.08, 0.34], [2.08, -0.16], [2.02, -0.2]], { seg: 160 }), MAT.shell(plate, { side: THREE.FrontSide, roughness: 0.3 }));
  const crown = solid(plate, extruded(gearShape(26, 0.022, {}), 0.3, 0.02, 12).rotateX(Math.PI / 2), MAT.steel(plate)); crown.position.set(0, 0.12, 2.56);
  solid(plate, new THREE.CylinderGeometry(0.075, 0.075, 0.3, 24).rotateX(Math.PI / 2).translate(0, 0.12, 2.32), MAT.dark(plate));

  // ---- the train: each staff carries a wheel and a pinion, at its own height
  const staff = (at, teeth, spokes, y, py) => put(solid(train, join([
    teeth ? wheel(teeth, spokes, 0.055).translate(0, y, 0) : pin(0.02, 0, 0.01),
    ...(py === undefined ? [] : [extruded(gearShape(P, M, {}), 0.13, 0.008, 8).translate(0, py, 0)]), pin(0.045, -0.12, 0.38),
  ]), MAT.steel(train, { color: S.steel })), at);
  const barrel = put(solid(train, join([
    extruded(gearShape(T.barrel, M, { holes: { n: 3, r: 0.13, at: 0.5 } }), 0.08, 0.01, 40).translate(0, 0.27, 0),
    turned([[0, 0.02], [0.72, 0.02], [0.75, 0.05], [0.75, 0.25], [0, 0.25]], { seg: 90 }), pin(0.16, -0.1, 0.34),
  ]), MAT.steel(train, { color: S.shell, roughness: 0.3 })), b);
  const S2 = staff(c, T.centre, 5, 0.13, 0.27), S3 = staff(d, T.third, 5, 0.23, 0.13), S4 = staff(f, T.fourth, 4, 0.09, 0.23);
  const hook = new THREE.Shape(), N = 15;
  for (let k = 0; k < N; k += 1) { const a = (k / N) * TAU, w = TAU / N, q = (r, x) => [Math.sin(a + x * w) * r, Math.cos(a + x * w) * r]; hook[k ? 'lineTo' : 'moveTo'](...q(0.31, 0)); hook.lineTo(...q(0.42, 0.1)); hook.lineTo(...q(0.42, 0.2)); hook.lineTo(...q(0.3, 0.42)); }
  hook.closePath(); for (let k = 0; k < 4; k += 1) { const a = ((k + 0.5) / 4) * TAU; hook.holes.push(new THREE.Path().absarc(Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.07, 0, TAU, true)); }
  const escape = put(solid(train, join([extruded(hook, 0.05, 0.006, 16).translate(0, 0.14, 0), extruded(gearShape(P, M, {}), 0.12, 0.008, 8).translate(0, 0.09 + 0.02, 0), pin(0.04, -0.12, 0.38)]), MAT.steel(train, { roughness: 0.16 })), e);

  // ---- bridges: a slim arm from the rim to each staff, a screw at one end and a jewel at the other
  const arm = ([x, y], from, wide = 0.15, eye = 0.17) => {
    const r0 = [Math.cos(rad(from)) * 1.86, Math.sin(rad(from)) * 1.86], L = Math.hypot(x - r0[0], y - r0[1]), s = new THREE.Shape();
    s.absarc(0, 0, eye, Math.PI * 0.8, Math.PI * 0.2, false); s.lineTo(wide * 0.8, L - 0.05); s.absarc(0, L, 0.15, 0, Math.PI, false); s.closePath();
    s.holes.push(new THREE.Path().absarc(0, 0, 0.075, 0, TAU, true));
    const body = solid(bridges, extruded(s, 0.09, 0.022, 28).rotateY(toward([x, y], r0)), MAT.steel(bridges, { color: S.dim, roughness: 0.3 })); put(body, [x, y]); body.position.y = -0.2;
    const post = solid(bridges, pin(0.13, -0.16, 0.36), MAT.dark(bridges)); put(post, r0);
    const screw = solid(bridges, join([turned([[0, -0.3], [0.09, -0.3], [0.1, -0.29], [0.1, -0.24], [0, -0.24]], { seg: 28 })]), MAT.steel(bridges, { roughness: 0.12 })); put(screw, r0);
    const slot = solid(bridges, new THREE.BoxGeometry(0.17, 0.012, 0.022), MAT.dark(bridges, { color: S.dark }), false); put(slot, r0); slot.position.y = -0.302; slot.rotation.y = from;
    const jewel = solid(bridges, turned([[0.022, -0.225], [0.07, -0.225], [0.074, -0.2], [0.022, -0.17]], { seg: 28 }), MAT.shell(bridges, { color: S.accent, roughness: 0.08, metalness: 0, clearcoat: 1, side: THREE.FrontSide })); put(jewel, [x, y]);
  };
  arm(b, 142, 0.2, 0.24); arm(c, 205); arm(d, 62); arm(f, 20); arm(e, -28);

  // ---- balance and hairspring
  const rim = [turned([[0.66, 0.02], [0.75, 0.02], [0.75, 0.13], [0.66, 0.13]], { seg: 120 }), pin(0.06, -0.12, 0.38), turned([[0, 0.0], [0.13, 0.0], [0.13, 0.05], [0, 0.05]], { seg: 32 })];
  for (let k = 0; k < 3; k += 1) rim.push(new THREE.BoxGeometry(0.075, 0.06, 0.62).translate(0, 0.075, 0.36).rotateY((k / 3) * TAU));
  for (let k = 0; k < 12; k += 1) rim.push(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 12).rotateX(Math.PI / 2).translate(0, 0.075, 0.79).rotateY(((k + 0.5) / 12) * TAU));
  const balance = put(solid(swing, join(rim), MAT.steel(swing, { color: S.steel, roughness: 0.14 })), bal);
  const coil = []; for (let k = 0; k <= 260; k += 1) { const t = k / 260, a = t * 7 * TAU, r = 0.12 + t * 0.4; coil.push(new THREE.Vector3(Math.sin(a) * r, -0.055, Math.cos(a) * r)); }
  const hair = put(solid(swing, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 300, 0.0075, 4), MAT.steel(swing, { roughness: 0.1 }), false), bal);
  arm(bal, -118, 0.19, 0.19);

  return {
    parts: [plate, train, bridges, swing], reach: 2.6, wide: 8.4, high: 7, yaw: 1.08, pitch: 0.2, sway: 0.1, floor: [2.8, 3.2, -2.7], tall: { yaw: 1.08, pitch: 0.2, wide: 5.6, high: 5.6 },
    tick({ t, open, born }) {
      // the balance swings; each half swing lets the escape wheel move on by half a tooth
      const beat = t * 1.6, k = Math.floor(beat), go = ease(clamp((beat - k) * 5));
      balance.rotation.y = Math.cos(beat * Math.PI) * 2.3; hair.rotation.y = balance.rotation.y * 0.12; hair.scale.setScalar(1 + 0.05 * Math.cos(beat * Math.PI)); hair.scale.y = 1;
      const a = ((k + go) / (N * 2)) * TAU;
      escape.rotation.y = a;
      S4.rotation.y = meshed(a, P, toward(e, f), T.fourth);
      S3.rotation.y = meshed(S4.rotation.y, P, toward(f, d), T.third);
      S2.rotation.y = meshed(S3.rotation.y, P, toward(d, c), T.centre);
      barrel.rotation.y = meshed(S2.rotation.y, P, toward(c, b), T.barrel);
      const rise = (i) => (1 - ease(clamp(born * 1.5 - i * 0.12))) * 1.6;
      plate.group.scale.setScalar(mix(0.92, 1, ease(born)));
      train.group.position.y = -rise(1) - open * 0.55; swing.group.position.y = -rise(2) - open * 1.15; bridges.group.position.y = -rise(3) - open * 1.75;
      crown.rotation.z = t * 0.15;
    },
  };
}

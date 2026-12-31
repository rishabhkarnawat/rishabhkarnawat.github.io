// Portfolio: a four-cylinder engine with its block taken away. One cylinder for each holding.
// The crank turns; every rod, piston and valve is worked out from its angle.
import { THREE, TAU, rad, mix, clamp, ease, part, MAT, turned, faces, solid, gearShape, extruded, mergeGeometries } from './kit.js';

const THROW = 0.36, ROD = 1.18, PITCH = 0.98, FIRE = [0, Math.PI, Math.PI, 0];
const plain = (g) => { const x = g.index ? g.toNonIndexed() : g; x.deleteAttribute('uv'); return x; };
const join = (list) => mergeGeometries(list.map(plain));
// something turned round the crank axis, stood up so that its axis points upwards
const upright = (g) => g.rotateZ(Math.PI / 2);

export default function engine() {
  const base = part('base'), set = [0, 1, 2, 3].map((i) => part(String(i))), at = (i) => (i - 1.5) * PITCH;
  const up0 = 0.95; // the whole engine is moved down by this much, so that it sits in the middle

  // ---- crankshaft
  const web = new THREE.Shape();
  web.absarc(-THROW, 0, 0.2, rad(60), rad(300), false);
  web.absarc(0.05, 0, 0.47, rad(-78), rad(78), false);
  const bits = [turned([[0, -2.55], [0.13, -2.55], [0.15, -2.52], [0.15, -2.1], [0, -2.1]], { seg: 48 })];
  for (let k = 0; k <= 4; k += 1) { const y = (k - 2) * PITCH; bits.push(turned([[0, y - 0.17], [0.17, y - 0.17], [0.17, y + 0.17], [0, y + 0.17]], { seg: 48 })); }
  const throws = set.map((_, i) => {
    const y = at(i), g = join([
      extruded(web, 0.13, 0.02, 32).translate(0, -0.25, 0), extruded(web, 0.13, 0.02, 32).translate(0, 0.25, 0),
      turned([[0, -0.2], [0.135, -0.2], [0.135, 0.2], [0, 0.2]], { seg: 40 }).translate(-THROW, 0, 0),
    ]);
    return g.rotateY(FIRE[i]).translate(0, y, 0);
  });
  const crank = solid(base, join([...bits, ...throws]), MAT.steel(base));
  const wheel = solid(base, join([
    extruded(gearShape(72, 0.026, { bore: 0.3, holes: { n: 6, r: 0.13, at: 0.6 } }), 0.2, 0.015, 60).translate(0, 2.28, 0),
    turned([[0, 2.0], [0.34, 2.0], [0.34, 2.45], [0, 2.45]], { seg: 60 }),
  ]), MAT.dark(base));
  const pulley = solid(base, turned([[0.1, -2.5], [0.52, -2.5], [0.52, -2.44], [0.44, -2.4], [0.52, -2.36], [0.44, -2.32], [0.52, -2.28], [0.52, -2.2], [0.1, -2.2]], { seg: 90 }), MAT.dark(base));

  // ---- camshaft, driven at half speed
  const CAM = 2.72, lobe = new THREE.Shape();
  for (let k = 0; k <= 60; k += 1) { const a = (k / 60) * TAU, r = 0.115 + 0.12 * Math.max(0, Math.cos(a)) ** 3; lobe[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const phase = (i, j) => FIRE[i] / 2 + (i > 1 ? Math.PI : 0) + j * 1.9;
  const cam = solid(base, join([
    turned([[0, -2.35], [0.075, -2.35], [0.075, 1.85], [0, 1.85]], { seg: 32 }),
    extruded(gearShape(30, 0.032, { holes: { n: 5, r: 0.085, at: 0.28 } }), 0.12, 0.012, 24).translate(0, -2.3, 0),
    ...set.flatMap((_, i) => [0, 1].map((j) => extruded(lobe, 0.12, 0.01, 8).rotateY(phase(i, j)).translate(0, at(i) + (j ? 0.19 : -0.19), 0))),
  ]), MAT.steel(base));

  // ---- cylinders: rod, piston, cut liner, two valves
  const rodShape = new THREE.Shape();
  rodShape.absarc(0, 0, 0.215, rad(65), rad(115), true);
  rodShape.lineTo(-0.062, ROD - 0.12); rodShape.absarc(0, ROD, 0.135, rad(240), rad(-60), true); rodShape.lineTo(0.09, 0.2);
  const rodGeo = extruded(rodShape, 0.17, 0.025, 28);
  const head = upright(turned([[0, 0.24], [0.385, 0.24], [0.4, 0.225], [0.4, 0.19], [0.375, 0.19], [0.375, 0.16], [0.4, 0.16], [0.4, 0.11], [0.375, 0.11], [0.375, 0.08], [0.4, 0.08], [0.4, -0.2], [0.34, -0.2], [0.34, 0.04], [0, 0.08]], { seg: 90 }));
  const wall = [[0.41, 0.92], [0.5, 0.92], [0.5, 1.02], [0.56, 1.02], [0.56, 1.08], [0.5, 1.08]];
  for (let k = 0; k < 6; k += 1) { const y = 1.16 + k * 0.13; wall.push([0.5, y], [0.6, y], [0.6, y + 0.045], [0.5, y + 0.045]); }
  wall.push([0.5, 1.96], [0.62, 1.96], [0.62, 2.06], [0.41, 2.06]);
  const FROM = rad(48), SWEEP = rad(232);
  const spring = (() => { const pts = []; for (let k = 0; k <= 60; k += 1) { const t = k / 60, a = t * 5 * TAU; pts.push(new THREE.Vector3(-(2.16 + t * 0.3), Math.cos(a) * 0.085, Math.sin(a) * 0.085)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.014, 5); })();
  const valveGeo = upright(join([turned([[0, 1.98], [0.15, 1.98], [0.155, 2.0], [0.05, 2.07], [0.028, 2.14], [0.028, 2.48], [0.09, 2.48], [0.09, 2.52], [0, 2.52]], { seg: 32 })]));
  const cyl = set.map((p, i) => {
    const y = at(i);
    const rod = solid(p, rodGeo, MAT.steel(p)), piston = solid(p, head, MAT.steel(p));
    piston.position.y = y;
    const liner = solid(p, upright(turned(wall, { from: FROM, sweep: SWEEP, seg: 110 })), MAT.shell(p)); liner.position.y = y;
    const cut = solid(p, upright(faces(wall, [FROM, FROM + SWEEP])), MAT.cut(p), false); cut.position.y = y;
    const valves = [-0.19, 0.19].map((d) => { const v = solid(p, valveGeo, MAT.steel(p)), s = solid(p, spring, MAT.dark(p)); v.position.y = s.position.y = y + d; return v; });
    return { rod, piston, valves, y };
  });
  [base, ...set].forEach((p) => { p.group.position.x = up0; });

  return {
    parts: [base, ...set], reach: 3, wide: 8.8, high: 6.4, yaw: 0.62, pitch: 0.24, sway: 0.09, floor: [6, 3, -1.9], tall: { yaw: 0.86, pitch: 0.26, wide: 5.6, high: 5.4 },
    tick({ t, open, born }) {
      const a = t * 1.5;
      crank.rotation.y = wheel.rotation.y = pulley.rotation.y = a; cam.rotation.y = a / 2;
      cam.position.x = -CAM - open * 0.5; crank.position.x = 0;
      cyl.forEach((c, i) => {
        // pin position; at angle 0 it is at the top, and "up" is -x
        const th = a + FIRE[i], up = THROW * Math.cos(th), side = THROW * Math.sin(th), top = up + Math.sqrt(ROD * ROD - side * side);
        c.rod.position.set(-up, c.y, side);
        c.rod.rotation.y = Math.atan2(-(top - up), -side);
        c.piston.position.x = -top;
        c.valves.forEach((v, j) => { v.position.x = 0.12 * Math.max(0, Math.cos(a / 2 + phase(i, j) - Math.PI / 2)) ** 3; });
      });
      set.forEach((p, i) => {
        const e = 1 - ease(clamp(born * 1.5 - i * 0.1));
        p.group.position.x = up0 - e * 1.6 - open * 0.3; p.group.position.y = open * (i - 1.5) * 0.3;
      });
      base.group.scale.setScalar(mix(0.92, 1, ease(born)));
    },
  };
}

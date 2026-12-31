// The whole machine: a cold-end-drive gas turbine, cut open.
// Air enters on the left, is squeezed through twelve stages, burnt, expanded
// through four turbine stages and thrown out on the right. Colours follow the
// temperature at each stage, worked out with Cantera (see ../cycle.py).
import { THREE, S, still, TAU, rad, mix, clamp, ease, part, MAT, heat, glow, turned, casing, solid, copies, blade, gearShape, extruded, meshed, bolt, OPEN_FROM, OPEN_TO, mergeGeometries } from './kit.js';
import { shut, gearset, bearing, row, flange, expansion } from './assemblies.js';
import CYCLE from './cycle.json';

const STAGES = 12;

const smooth = (pts, k = 6) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(k * (pts.length - 1)).map((v) => [v.x, v.y]);

export default function turbine() {
  const gear = part('projects'), inlet = part('x'), comp = part('writing'), burn = part('provisioned'), turb = part('portfolio'), out = part('quotes'), train = part('play'), shaft = part('shaft');
  const rotors = [], spun = [];

  // ---- compressor -------------------------------------------------------
  const y0 = -2.45, y1 = 0.35, tipAt = (u) => mix(1.1, 0.9, u ** 0.8), hubAt = (u) => mix(0.56, 0.745, u ** 0.75);
  const drum = [[0.2, y0 - 0.12], [0.5, y0 - 0.12]];
  for (let i = 0; i < STAGES; i += 1) {
    const u = (i + 0.25) / STAGES, v = (i + 0.75) / STAGES, du = 0.42 / STAGES;
    const T = CYCLE.comp[Math.round(((i + 1) / STAGES) * (CYCLE.comp.length - 1))];
    const yr = mix(y0, y1, u), ys = mix(y0, y1, v), chord = mix(0.17, 0.1, u);
    drum.push([hubAt(u), mix(y0, y1, u - du * 0.62)], [hubAt(u), mix(y0, y1, u + du * 0.62)], [hubAt(v) - 0.05, mix(y0, y1, v - du * 0.52)], [hubAt(v) - 0.05, mix(y0, y1, v + du * 0.52)]);
    spun.push(row({ r0: hubAt(u) - 0.01, r1: tipAt(u) - 0.012, y: yr, n: Math.round(mix(26, 52, u)), chord, T, root: 0.62, tip: 1.08 }));
    still(comp, row({ r0: hubAt(v) - 0.02, r1: tipAt(v) + 0.01, y: ys, n: Math.round(mix(30, 58, u)), chord: chord * 0.86, T: T + 12, root: -0.5, tip: -0.42, camber: -0.08, keep: shut, phase: 0.03 }), (comp.vane ||= MAT.blade(comp)));
  }
  drum.push([0.66, y1 + 0.02], [0.2, y1 + 0.02]);
  rotors.push(solid(comp, mergeGeometries(spun), MAT.blade(comp)), solid(comp, turned(drum, { seg: 112 }), MAT.steel(comp, { color: S.dim, roughness: 0.34 })));

  const caseIn = [], caseOut = [];
  for (let k = 0; k <= 24; k += 1) { const u = k / 24, y = mix(y0 - 0.14, y1 + 0.06, u); caseIn.push([tipAt(u) + 0.012, y]); caseOut.push([tipAt(u) + 0.085, y]); }
  casing(comp, [...caseIn, ...caseOut.reverse()], { seg: 112 });
  const ribs = [];
  for (let i = 1; i < STAGES; i += 1) { const u = (i + 0.0) / STAGES; if (i === 5) continue; ribs.push(u); }
  ribs.forEach((u) => { const r = tipAt(u) + 0.08, y = mix(y0, y1, u); casing(comp, [[r, y - 0.018], [r + 0.04, y - 0.014], [r + 0.04, y + 0.014], [r, y + 0.018]]); });
  flange(comp, tipAt(5 / 12) + 0.07, mix(y0, y1, 5 / 12), 40);
  // stem and ring that turn the first rows of guide vanes
  for (let i = 0; i < 4; i += 1) {
    const u = (i + 0.72) / STAGES, r = tipAt(u) + 0.08, y = mix(y0, y1, u);
    still(comp, copies(new THREE.CylinderGeometry(0.014, 0.018, 0.11, 6).rotateX(Math.PI / 2), 36, { r: r + 0.05, y, keep: shut }), (comp.steel ||= MAT.steel(comp)));
    hoop(comp, r + 0.105, y + 0.03, 0.012);
  }

  // ---- inlet and front bearing -----------------------------------------
  const lip = smooth([[1.115, y0 - 0.14], [1.13, y0 - 0.36], [1.24, y0 - 0.6], [1.5, y0 - 0.77], [1.72, y0 - 0.74]]);
  casing(inlet, [...lip, ...smooth([[1.75, y0 - 0.69], [1.52, y0 - 0.7], [1.3, y0 - 0.54], [1.2, y0 - 0.34], [1.185, y0 - 0.14]])], { seg: 128 });
  flange(inlet, 1.18, y0 - 0.16, 40);
  const hub = smooth([[0.55, y0 - 0.14], [0.55, y0 - 0.4], [0.5, y0 - 0.66], [0.4, y0 - 0.84]]);
  casing(inlet, [...hub, ...hub.map(([r, y]) => [r - 0.055, y]).reverse()]);
  still(inlet, copies(blade({ r0: 0.53, r1: 1.16, chord: 0.3, tipChord: 0.34, root: 0.02, tip: 0.02, camber: 0, thick: 0.2 }), 9, { y: y0 - 0.36, keep: shut, phase: 0.2, color: heat(288) }), MAT.blade(inlet));
  const ballrace = bearing(inlet, { r: 0.36, ball: 0.066, n: 12, y: y0 - 0.44, wide: 0.17, cut: true });

  // ---- combustor --------------------------------------------------------
  const b0 = y1 + 0.06, b1 = 1.95;
  const caseLine = smooth([[0.985, b0], [1.06, b0 + 0.12], [1.3, b0 + 0.36], [1.34, b0 + 0.6], [1.34, b0 + 1.1], [1.24, b0 + 1.38], [1.12, b1]]);
  casing(burn, [...caseLine, ...caseLine.map(([r, y]) => [r - 0.075, y]).reverse()], { seg: 128 });
  flange(burn, 0.99, b0 + 0.012, 40); flange(burn, 1.13, b1 - 0.02, 44);
  casing(burn, [...smooth([[0.7, b0], [0.66, b0 + 0.3], [0.66, b0 + 1.1], [0.7, b1]]), ...smooth([[0.655, b1], [0.61, b0 + 1.1], [0.61, b0 + 0.3], [0.65, b0]])]);
  const linerO = smooth([[0.99, b0 + 0.36], [1.12, b0 + 0.46], [1.14, b0 + 0.72], [1.11, b0 + 1.05], [1.02, b1 - 0.03]]);
  const linerI = smooth([[0.97, b0 + 0.36], [0.83, b0 + 0.46], [0.79, b0 + 0.72], [0.77, b0 + 1.05], [0.755, b1 - 0.03]]);
  const skin = (pts, d) => [...pts, ...pts.map(([r, y]) => [r + d, y]).reverse()];
  const flame = MAT.shell(burn, { color: heat(1300), roughness: 0.5, clearcoat: 0.2, ...glow(1550) });
  casing(burn, skin(linerO, 0.02), { shell: flame, seg: 112 });
  casing(burn, skin(linerI, -0.02), { shell: flame, seg: 112 });
  [[linerO, 0.62, 1], [linerO, 0.86, 1], [linerI, 0.62, -1], [linerI, 0.86, -1]].forEach(([l, t, s], i) => {
    const [r, y] = l[Math.round(t * (l.length - 1) * 0.8)];
    still(burn, copies(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10).rotateX(Math.PI / 2), 44, { r: r + s * 0.012, y, keep: shut, phase: i * 0.07 }), (burn.hole ||= MAT.dark(burn, { color: '#0c0b0b' })));
  });
  const stem = mergeGeometries([
    new THREE.CylinderGeometry(0.035, 0.035, 0.46, 14).rotateX(Math.PI / 2).translate(0, 0, 1.24).toNonIndexed(),
    new THREE.CylinderGeometry(0.085, 0.085, 0.05, 18).rotateX(Math.PI / 2).translate(0, 0, 1.38).toNonIndexed(),
    new THREE.CylinderGeometry(0.05, 0.075, 0.2, 18).translate(0, 0.08, 0.98).toNonIndexed(),
    new THREE.CylinderGeometry(0.028, 0.028, 0.12, 12).rotateX(Math.PI / 2).translate(0, 0, 1.05).toNonIndexed(),
  ]);
  still(burn, copies(stem, 18, { y: b0 + 0.3, keep: shut, phase: 0.1 }), MAT.steel(burn));
  hoop(burn, 1.47, b0 + 0.3, 0.035, MAT.steel(burn, { color: S.accent }));

  // ---- turbine ----------------------------------------------------------
  const t1 = 3.4;
  rotors.push(...expansion({ shell: turb, spool: turb, stage: () => turb, t0: b1 + 0.02, t1 }));

  // ---- exhaust ----------------------------------------------------------
  const e0 = t1 + 0.06, wall = smooth([[1.44, e0], [1.52, e0 + 0.5], [1.68, e0 + 1.1], [1.82, e0 + 1.5]]);
  casing(out, [...wall, ...wall.map(([r, y]) => [r + 0.06, y]).reverse()], { seg: 128 });
  flange(out, 1.52, e0 + 0.015, 48);
  casing(out, [[1.87, e0 + 1.42], [1.95, e0 + 1.42], [1.95, e0 + 1.5], [1.87, e0 + 1.5]]);
  const cone = smooth([[0.62, e0 + 0.02], [0.6, e0 + 0.3], [0.44, e0 + 0.8], [0.16, e0 + 1.25], [0.0, e0 + 1.34]]);
  solid(out, turned([[0, e0 + 0.02], ...cone], { seg: 120 }), MAT.shell(out, { color: S.dim, side: THREE.FrontSide }));
  still(out, copies(blade({ r0: 0.55, r1: 1.5, chord: 0.36, tipChord: 0.42, root: 0, tip: 0, camber: 0, thick: 0.18 }), 7, { y: e0 + 0.34, keep: shut, phase: 0.35, color: heat(860) }), MAT.blade(out));

  // ---- shaft, gearbox, accessory gears ----------------------------------
  const spine = solid(shaft, turned([[0, -4.62], [0.12, -4.62], [0.12, -4.02], [0.2, -4.0], [0.2, -3.79], [0.36, -3.77], [0.36, -3.7], [0.2, -3.68], [0.2, -3.1], [0.235, -3.08], [0.235, 3.5], [0, 3.5]]), MAT.steel(shaft));
  const couple = solid(shaft, copies(bolt(0.028, 0.06), 10, { r: 0.29, y: -3.7 }), MAT.dark(shaft));
  const G = -4.3;
  const set = gearset(gear, { y: G, wide: 0.3, m: 0.0305 });
  casing(gear, [[0.99, G - 0.24], [1.1, G - 0.24], [1.1, G + 0.24], [0.4, G + 0.34], [0.26, G + 0.34], [0.26, G + 0.27], [0.99, G + 0.17]], { seg: 140 });
  flange(gear, 1.08, G - 0.22, 36);
  const teeth = [30, 16, 22], TO = [0, 0.62, 1.15], m = 0.034, A = -3.5, gears = [];
  let at = [0, 0];
  teeth.forEach((n, i) => {
    if (i) { const d = ((n + teeth[i - 1]) * m) / 2; at = [at[0] + Math.sin(TO[i]) * d, at[1] + Math.cos(TO[i]) * d]; }
    const g = new THREE.Mesh(extruded(gearShape(n, m, { bore: i ? 0.06 : 0.19 }), 0.13), MAT.shell(train, { side: THREE.FrontSide, color: [S.dim, S.accent, S.ramp[0]][i] }));
    g.position.set(at[0], A, at[1]); g.castShadow = g.receiveShadow = true; train.group.add(g);
    if (i) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.3, 20), MAT.steel(train)); pin.position.set(at[0], A, at[1]); pin.castShadow = true; train.group.add(pin); }
    gears.push(g);
  });
  // the plate those gears run on
  const plate = new THREE.Shape(), c = new THREE.Vector2(...at), dir = c.angle();
  plate.absarc(0, 0, 0.5, dir + Math.PI / 2, dir - Math.PI / 2, false);
  plate.absarc(c.x, c.y, 0.3, dir - Math.PI / 2, dir + Math.PI / 2, false);
  plate.holes.push(new THREE.Path().absarc(0, 0, 0.24, 0, TAU, true));
  solid(train, extruded(plate, 0.05).translate(0, A + 0.15, 0), MAT.shell(train, { side: THREE.FrontSide }));

  function hoop(p, r, y, w, mat) {
    const g = new THREE.TorusGeometry(r, w, 10, 140, TAU - (OPEN_TO - OPEN_FROM) - rad(2)).rotateX(Math.PI / 2).rotateY(OPEN_FROM - rad(1) - Math.PI / 2).translate(0, y, 0);
    still(p, g, mat || (p.steel ||= MAT.steel(p)));
  }

  const slide = new Map([[gear, -1.5], [train, -1.05], [inlet, -0.62], [comp, 0], [burn, 0.62], [turb, 1.25], [out, 1.95], [shaft, 0]]);
  return {
    parts: [gear, train, inlet, comp, burn, turb, out, shaft],
    reach: 5, wide: 14.4, high: 9.3, yaw: 0.52, pitch: 0.26, sway: 0.07, floor: [8, 3, -2.75], lift: 0.3, tall: { yaw: 0.98, pitch: 0.34, wide: 9.2, high: 6.8 },
    tick({ t, open, born }) {
      const a = t * 0.9;
      rotors.forEach((r) => { r.rotation.y = a; });
      spine.rotation.y = a; couple.rotation.y = a;
      ballrace.turn(a); set.turn(a);
      gears.forEach((g, i) => { g.rotation.y = i ? meshed(gears[i - 1].rotation.y, teeth[i - 1], TO[i], teeth[i]) : a; });
      let i = 0;
      slide.forEach((d, p) => {
        const come = 1 - ease(clamp(born * 1.7 - i * 0.09)); i += 1;
        p.group.position.y = d * open * 1.1 + Math.sign(d || 0.001) * come * 2.2;
        p.group.scale.setScalar(mix(1, 0.9, come));
      });
    },
  };
}

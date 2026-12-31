// One part for each page, taken from the turbine on the home page.
// Every item in that page's list is a working piece: point at it and the rest fades.
import { THREE, S, TAU, rad, mix, clamp, ease, part, MAT, heat, turned, faces, casing, solid, around, copies, blade, gearShape, extruded, meshed, bolt, mergeGeometries } from './kit.js';
import { gearset, flange } from './assemblies.js';

const items = (n) => Array.from({ length: n }, (_, i) => part(String(i)));
const arrive = (parts, born, from) => parts.forEach((p, i) => { p.group.scale.setScalar(mix(0.86, 1, ease(clamp(born * 1.6 - i * 0.08)))); p.group.position.y = from(p, i) * (1 - ease(clamp(born * 1.6 - i * 0.08))); });

// Writing: compressor discs, one for each essay, each smaller and warmer than the last.
export function spool(n = 4) {
  const discs = items(n), shaft = part('shaft'), turning = [], gap = 0.98;
  discs.forEach((p, i) => {
    const u = i / Math.max(1, n - 1), y = (i - (n - 1) / 2) * gap, r = 0.74;
    turning.push(
      row4(p, { r0: r - 0.02, r1: mix(1.72, 1.34, u), y, n: Math.round(mix(22, 34, u)), chord: mix(0.44, 0.27, u), T: mix(300, 744, u) }),
      solid(p, turned([[0.24, -0.2], [0.36, -0.2], [0.4, -0.055], [0.62, -0.045], [0.68, -0.19], [r, -0.19], [r, 0.19], [0.68, 0.19], [0.62, 0.045], [0.4, 0.055], [0.36, 0.2], [0.24, 0.2]].map(([a, b]) => [a, y + b]), { seg: 140 }), MAT.steel(p)),
      solid(p, copies(bolt(0.028, 0.05), 12, { r: 0.5, y: y - 0.105 }), MAT.dark(p)),
    );
  });
  const L = ((n - 1) / 2) * gap;
  turning.push(solid(shaft, turned([[0, -L - 0.95], [0.15, -L - 0.95], [0.17, -L - 0.92], [0.17, -L - 0.5], [0.235, -L - 0.48], [0.235, L + 0.5], [0.17, L + 0.52], [0.17, L + 0.9], [0, L + 0.9]]), MAT.steel(shaft)));
  turning.push(solid(shaft, new THREE.CylinderGeometry(0.31, 0.31, 0.16, 6).translate(0, -L - 0.32, 0), MAT.dark(shaft)));
  for (let i = 0; i < n - 1; i += 1) {
    const y = (i - (n - 1) / 2) * gap, c = [];
    [0.2, 0.38, 0.38, 0.41, 0.41, 0.44, 0.44, 0.47, 0.47, 0.5, 0.5, 0.53, 0.53, 0.56, 0.56, 0.78].forEach((d, k) => c.push([k % 4 === 1 || k % 4 === 2 ? 0.7 : 0.7 + (k > 2 && k < 14 ? 0.045 : 0), y + d]));
    turning.push(solid(shaft, turned([...c, [0.64, y + 0.78], [0.64, y + 0.2]]), MAT.steel(shaft, { color: S.dim })));
  }
  return {
    parts: [...discs, shaft], reach: 3.4, wide: 9, high: 6.9, yaw: 0.86, pitch: 0.24, sway: 0.08, floor: [5.4, 3.2, -2.3], tall: { yaw: 1.0, pitch: 0.28, wide: 5.7, high: 5.4 },
    tick({ t, open, born }) {
      turning.forEach((r) => { r.rotation.y = t * 0.5; });
      arrive(discs, born, (p, i) => (i - (n - 1) / 2) * 1.3);
      discs.forEach((p, i) => { p.group.position.y += (i - (n - 1) / 2) * 0.5 * open; });
    },
  };
}
const row4 = (p, { r0, r1, y, n, chord, T }) => solid(p, copies(blade({ r0, r1, chord, root: 0.55, tip: 1.05, camber: 0.1, span: 7, around: 10 }), n, { y, color: heat(T) }), MAT.blade(p));

// On X: a ball bearing, one ball for each post.
export function bearing(n = 8) {
  const race = part('race'), balls = items(n), r = 1.42, b = 0.41, w = 0.52;
  const groove = (dir) => Array.from({ length: 17 }, (_, k) => { const t = mix(-0.86, 0.86, k / 16); return [r + dir * b * 1.02 * Math.cos(t), b * 1.02 * Math.sin(t)]; });
  const c = 0.05;
  casing(race, [[r + 0.2, -w], [r + 0.76 - c, -w], [r + 0.76, -w + c], [r + 0.76, w - c], [r + 0.76 - c, w], [r + 0.2, w], ...groove(1).reverse()], { shell: MAT.shell(race), seg: 180 });
  const inner = solid(race, turned([[r - 0.2, -w], ...groove(-1), [r - 0.2, w], [r - 0.74 + c, w], [r - 0.74, w - c], [r - 0.74, -w + c], [r - 0.74 + c, -w]], { seg: 160 }), MAT.shell(race, { side: THREE.FrontSide, color: heat(400) }));
  // the cage that keeps the balls apart
  const web = [[r - 0.09, -0.3], [r + 0.09, -0.3], [r + 0.09, 0.3], [r - 0.09, 0.3]], free = Math.asin((b + 0.035) / r) * 2.02, cage = [];
  for (let i = 0; i < n; i += 1) {
    const from = (i / n) * TAU + free / 2, sweep = TAU / n - free;
    cage.push(turned(web, { from, sweep, seg: 160 }).toNonIndexed(), faces(web, [from, from + sweep]).toNonIndexed());
  }
  [-1, 1].forEach((s) => cage.push(turned([[r - 0.09, s * 0.29], [r + 0.09, s * 0.29], [r + 0.09, s * 0.36], [r - 0.09, s * 0.36]], { seg: 160 }).toNonIndexed()));
  cage.forEach((g) => g.deleteAttribute('uv'));
  const ring = solid(race, mergeGeometries(cage), MAT.shell(race, { color: S.accent }));
  balls.forEach((p, i) => {
    const a = (i / n) * TAU;
    const m = solid(p, new THREE.SphereGeometry(b, 36, 24), MAT.steel(p, { color: S.steel, metalness: 1, roughness: 0.1 }));
    m.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
  });
  let angle = 0, front = null;
  return {
    parts: [race, ...balls], reach: 2.6, wide: 9, high: 7.6, yaw: 0.78, pitch: 0.26, sway: 0.1, floor: [3.4, 2.6, -2.55], tall: { yaw: 0.8, pitch: 0.26, wide: 5.0, high: 5.4 },
    // roll the chosen ball round to the opening, where it can be seen
    point(name) { front = balls.some((p) => p.name === name) ? rad(-48) - (name / n) * TAU : null; },
    tick({ dt, open, born, calm }) {
      if (front === null) angle += calm ? 0 : dt * 0.26;
      else angle += (front + Math.round((angle - front) / TAU) * TAU - angle) * (calm ? 1 : 1 - Math.exp(-dt * 4));
      inner.rotation.y = angle * 2.4; ring.rotation.y = angle;
      balls.forEach((p) => { p.group.rotation.y = angle; p.group.position.y = -1.25 * open; });
      ring.position.y = -1.25 * open; inner.position.y = -2.3 * open;
      race.group.scale.setScalar(mix(0.9, 1, ease(born)));
      balls.forEach((p, i) => p.group.scale.setScalar(mix(1.9, 1, ease(clamp(born * 1.5 - i * 0.05)))));
    },
  };
}

// Projects: the gearbox. Sun in the middle, one planet for each project.
export function gearbox(n = 4) {
  const box = part('box'), planets = items(n), m = 0.066;
  const set = gearset(box, { planets: n, m, wide: 0.62, each: (i) => planets[i], color: (i) => S.four[i % 4], holes: { n: 6, r: 0.082, at: 0.36 } });
  const R = 2.17;
  casing(box, [[R, -0.46], [R + 0.16, -0.46], [R + 0.16, 0.5], [0.95, 0.86], [0.62, 0.9], [0.62, 1.2], [0.5, 1.2], [0.5, 0.78], [0.9, 0.74], [R, 0.4]], { seg: 200 });
  flange(box, R + 0.14, -0.43, 40);
  // the carrier behind the planets, and the two shafts
  const arm = new THREE.Shape();
  for (let k = 0; k <= 160; k += 1) { const a = (k / 160) * TAU, q = 1.02 + 0.62 * Math.pow(Math.abs(Math.cos((a * n) / 2)), 3); arm[k ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); }
  const carrier = solid(box, mergeGeometries([extruded(arm, 0.14, 0.03).translate(0, 0.5, 0), turned([[0, 0.5], [0.4, 0.5], [0.4, 1.75], [0.36, 1.8], [0, 1.8]]).toNonIndexed()].map((g) => { g.deleteAttribute('uv'); return g; })), MAT.steel(box, { color: S.dim }));
  const input = solid(box, turned([[0, -1.35], [0.2, -1.35], [0.225, -1.32], [0.225, -0.5], [0.255, -0.48], [0.255, 0.36], [0, 0.36]]), MAT.steel(box));
  const key = solid(box, new THREE.BoxGeometry(0.09, 0.5, 0.09).translate(0, -1.0, 0.235), MAT.dark(box)); 
  return {
    parts: [box, ...planets], reach: 3, wide: 10, high: 8.6, yaw: 0.92, pitch: 0.24, sway: 0.09, floor: [4.2, 3, -2.85], tall: { yaw: 0.95, pitch: 0.24, wide: 5.5, high: 5.9 },
    tick({ t, open, born }) {
      const a = t * 0.7, c = set.turn(a);
      input.rotation.y = a; key.rotation.y = a; carrier.rotation.y = c;
      box.group.scale.setScalar(mix(0.9, 1, ease(born)));
      planets.forEach((p, i) => { const e = ease(clamp(born * 1.4 - i * 0.1)); p.group.position.y = -2.2 * (1 - e) - 1.3 * open; });
    },
  };
}

// Play: the accessory gears, one for each game.
export function gears() {
  const plate = part('plate'), g = items(4), m = 0.082, teeth = [30, 18, 24, 14], from = [0, 0, 1, 2], to = [0, rad(-38), rad(48), rad(120)], at = [[0, 0]], wide = 0.34;
  for (let i = 1; i < 4; i += 1) { const d = ((teeth[i] + teeth[from[i]]) * m) / 2, [x, z] = at[from[i]]; at.push([x + Math.sin(to[i]) * d, z + Math.cos(to[i]) * d]); }
  const cx = (Math.min(...at.map(([x], i) => x - teeth[i] * m / 2)) + Math.max(...at.map(([x], i) => x + teeth[i] * m / 2))) / 2;
  const cz = (Math.min(...at.map(([, z], i) => z - teeth[i] * m / 2)) + Math.max(...at.map(([, z], i) => z + teeth[i] * m / 2))) / 2;
  const mesh = g.map((p, i) => {
    const rp = (teeth[i] * m) / 2, x = at[i][0] - cx, z = at[i][1] - cz;
    const w = solid(p, extruded(gearShape(teeth[i], m, { bore: 0.15, holes: i === 3 ? undefined : { n: [6, 5, 5][i], r: rp * 0.17, at: rp * 0.56 } }), wide, 0.02), MAT.shell(p, { side: THREE.FrontSide, color: S.four[i] }));
    w.position.set(x, 0, z);
    const pin = solid(plate, turned([[0, -0.32], [0.12, -0.32], [0.145, -0.29], [0.145, 0.3], [0, 0.3]]), MAT.steel(plate));
    pin.position.set(x, 0, z);
    const seat = solid(plate, turned([[0, 0.24], [rp * 0.62, 0.24], [rp * 0.62, 0.36], [0, 0.36]]), MAT.shell(plate, { side: THREE.FrontSide }));
    seat.position.set(x, 0, z);
    return w;
  });
  // straight arms join the four seats
  for (let i = 1; i < 4; i += 1) {
    const [x0, z0] = at[from[i]], [x1, z1] = at[i], L = Math.hypot(x1 - x0, z1 - z0);
    const arm = solid(plate, new THREE.BoxGeometry(0.42, 0.1, L), MAT.shell(plate, { side: THREE.FrontSide }));
    arm.position.set((x0 + x1) / 2 - cx, 0.31, (z0 + z1) / 2 - cz); arm.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  }
  return {
    parts: [plate, ...g], reach: 3, wide: 10, high: 8, yaw: 1.05, pitch: 0.2, sway: 0.1, floor: [3.2, 4.4, -2.75], tall: { yaw: 1.15, pitch: 0.2, wide: 6, high: 6 },
    tick({ t, open, born }) {
      const a = [t * 0.5];
      for (let i = 1; i < 4; i += 1) a[i] = meshed(a[from[i]], teeth[from[i]], to[i], teeth[i]);
      mesh.forEach((x, i) => { x.rotation.y = a[i]; });
      g.forEach((p, i) => { p.group.position.y = -1.8 * (1 - ease(clamp(born * 1.5 - i * 0.12))) - open * (0.5 + i * 0.35); });
      plate.group.scale.setScalar(mix(0.92, 1, ease(born)));
    },
  };
}

// Quotes: one turbine wheel, one blade for each quote. The quote on show is the bright blade at the top.
export function wheel(n = 28) {
  const p = part('wheel'), PALE = heat(288), HOT = new THREE.Color(S.accent), r = 1.12;
  const blades = around(p, blade({ r0: r - 0.03, r1: 2.25, chord: 0.46, tipChord: 0.42, root: 0.3, tip: 0.95, camber: 0.15, thick: 0.13, span: 7, around: 10 }), MAT.blade(p), n, PALE);
  const turning = [blades,
    solid(p, turned([[0.3, -0.42], [0.46, -0.42], [0.52, -0.12], [0.9, -0.1], [1.0, -0.26], [r, -0.26], [r, 0.26], [1.0, 0.26], [0.9, 0.1], [0.52, 0.12], [0.46, 0.42], [0.3, 0.42]], { seg: 180 }), MAT.steel(p)),
    solid(p, copies(bolt(0.036, 0.07), 14, { r: 0.71, y: -0.17 }), MAT.dark(p)),
    solid(p, turned([[0, -0.75], [0.22, -0.75], [0.26, -0.7], [0.29, -0.4], [0.29, 1.5], [0.24, 1.55], [0, 1.55]]), MAT.steel(p))];
  let now = -1, angle = 0, aim = 0;
  return {
    parts: [p], reach: 2.7, wide: 9.6, high: 8.6, yaw: 1.02, pitch: 0.2, sway: 0.1, floor: [2.6, 3, -2.75], tall: { yaw: 1.0, pitch: 0.2, wide: 5.2, high: 5.3 },
    set(i) {
      if (now >= 0) blades.setColorAt(now, PALE);
      now = i; blades.setColorAt(i, HOT); blades.instanceColor.needsUpdate = true;
      const at = -Math.PI / 2 - (i / n) * TAU; // blade i to the top
      aim = at + Math.round((aim - at) / TAU) * TAU;
    },
    tick({ dt, born, calm }) {
      if (now < 0 && !calm) aim += dt * 0.35; // no quote yet: it just turns
      angle += (aim - angle) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
      turning.forEach((x) => { x.rotation.y = angle; });
      p.group.scale.setScalar(mix(0.9, 1, ease(born)));
    },
  };
}

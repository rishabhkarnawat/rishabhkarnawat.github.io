// Shared pieces for every machine: materials, solids, blades, gears.
// Everything is modelled around the Y axis, then an axle group turns Y into X.
// Approach learned from AirsupHQ/machine-skill (MIT): closed solids, cambered
// aerofoil blades, painted section faces. The code here is written for this site.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const rad = (d) => (d * Math.PI) / 180;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);

// The window cut in every casing: from just past the top round to the front.
export const OPEN_FROM = rad(-112);
export const OPEN_TO = rad(8);
export const inWindow = (a, pad = 0) => {
  const x = ((a - OPEN_FROM + pad) % TAU + TAU) % TAU;
  return x < OPEN_TO - OPEN_FROM + pad * 2;
};

// ---------------------------------------------------------------- colour
// Every machine is plain steel in four shades. The colour comes from the lights in stage.js,
// and from the turbine's hot end, which glows. dress() puts on a machine's set before it is
// built. ramp is the blades from cold to hot, at 288, 570, 744, 1050 and 1550 K.
const STEEL = '#d9dce1', TITANIUM = '#a7abb2', GUN = '#7d828b', DARK = '#50545c', EMBER = '#ff9a55', RUBY = '#c4102f';
const PLAIN = { steel: STEEL, dim: '#b4b8bf', dark: DARK, shell: GUN, cut: TITANIUM, accent: STEEL, ramp: [TITANIUM, TITANIUM, STEEL, '#e8e2da', EMBER], four: [STEEL, TITANIUM, GUN, DARK] };
const COLOURS = {
  turbine: { shell: TITANIUM },
  portfolio: { shell: TITANIUM, cut: STEEL },
  provisioned: { shell: DARK, accent: RUBY },
  quotes: { accent: '#ff5a1f' },
};
export const S = {};
let RAMP;
export function dress(name) {
  Object.assign(S, PLAIN, COLOURS[name]);
  RAMP = [288, 570, 744, 1050, 1550].map((t, i) => [t, new THREE.Color(S.ramp[i])]);
}
export function heat(T) {
  let i = 0;
  while (i < RAMP.length - 2 && T > RAMP[i + 1][0]) i += 1;
  const [t0, a] = RAMP[i], [t1, b] = RAMP[i + 1];
  return a.clone().lerp(b, clamp((T - t0) / (t1 - t0)));
}

// ---------------------------------------------------------------- materials
// Each part owns one `fade` value. A faded part lets the page show through it.
// Metal mirrors the room. The room is close, so its lights slide across a flat face, and
// where the sun's shadow falls the reflections are dimmed too. Both give the metal depth.
export function part(name) {
  const group = new THREE.Group();
  group.name = name;
  return { name, group, fade: { value: 0 }, still: [] };
}
export function material(p, color, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0, envMapIntensity: 1, blending: THREE.NoBlending, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.uFade = p.fade;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFade;')
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', '$& reflectVec += (cameraPosition - vViewPosition) * 0.07;'))
      .replace('#include <aomap_fragment>', 'float shade = mix(0.34, 1.0, getShadowMask()); reflectedLight.indirectSpecular *= shade; reflectedLight.indirectDiffuse *= shade;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance *= vColor.r;\n#endif')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat keep = 1.0 - uFade; gl_FragColor = vec4(gl_FragColor.rgb * keep, keep);');
  };
  m.customProgramCacheKey = () => 'fade';
  return m;
}
export const MAT = {
  shell: (p, o) => material(p, S.shell, { metalness: 0.86, roughness: 0.3, side: THREE.DoubleSide, ...o }),
  cut: (p, o) => material(p, S.cut, { metalness: 0.8, roughness: 0.42, side: THREE.DoubleSide, ...o }),
  steel: (p, o) => material(p, S.steel, { metalness: 0.95, roughness: 0.2, ...o }),
  dark: (p, o) => material(p, S.dark, { metalness: 0.8, roughness: 0.34, ...o }),
  blade: (p, T) => material(p, '#ffffff', { metalness: 0.9, roughness: 0.24, vertexColors: true, ...glow(T) }),
};
// Metal above about 1000 K gives off its own light. The stage sets how much of it shows.
export const glow = (T) => (T > 1000 ? { emissive: '#ff3a08', emissiveIntensity: 0, userData: { glow: clamp((T - 1000) / 550) } } : {});

// ---------------------------------------------------------------- solids
// Closed profile [[r, y], ...] turned round the axis. Sharp corners stay sharp.
export function turned(profile, { from = 0, sweep = TAU, seg = 120 } = {}) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  let area = 0;
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a.x * b.y - b.x * a.y; });
  if (area < 0) pts.reverse();
  const n = pts.length, line = [];
  for (let i = 0; i < n; i += 1) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
    const turn = b.clone().sub(a).normalize().dot(c.clone().sub(b).normalize());
    line.push(b.clone());
    if (turn < Math.cos(rad(28))) line.push(b.clone());
  }
  line.push(pts[0].clone());
  return new THREE.LatheGeometry(line, Math.max(10, Math.round((Math.min(seg, 72) * sweep) / TAU)), from, sweep);
}
// The two flat faces left where a casing was cut.
export function faces(profile, angles) {
  const s = new THREE.Shape(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  return mergeGeometries(angles.map((a) => new THREE.ShapeGeometry(s, 1).rotateY(a - Math.PI / 2)));
}
export function shaded(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) { const v = fn(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = v; c[i * 3 + 1] = v; c[i * 3 + 2] = v; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
// Pieces that never move on their own are kept in p.still and joined by settle(),
// so the graphics chip draws a few large solids and not hundreds of small ones.
export const still = (p, geo, mat) => p.still.push([geo, mat]);
export function casing(p, profile, { cutAway = true, shell, seg } = {}) {
  const opt = cutAway ? { from: OPEN_TO, sweep: TAU - (OPEN_TO - OPEN_FROM), seg } : { seg };
  still(p, turned(profile, opt), shell || (p.shell ||= MAT.shell(p)));
  if (cutAway) still(p, faces(profile, [OPEN_FROM, OPEN_TO]), (p.cut ||= MAT.cut(p)));
}
export function settle(p) {
  const by = new Map();
  p.still.forEach(([g, m]) => by.set(m, [...(by.get(m) || []), g]));
  by.forEach((list, m) => solid(p, mergeGeometries(list), m));
}
export function solid(p, geo, mat, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = true;
  p.group.add(m);
  return m;
}
// n copies round the axis, joined into one solid. keep(angle) drops the ones that would hang in the window.
export function copies(geo, n, { phase = 0, keep, color, y = 0, r = 0 } = {}) {
  const list = [], m = new THREE.Matrix4();
  for (let i = 0; i < n; i += 1) {
    const a = phase + (i / n) * TAU;
    if (!keep || keep(a)) list.push(geo.clone().applyMatrix4(m.makeRotationY(a).setPosition(Math.sin(a) * r, y, Math.cos(a) * r)));
  }
  const g = mergeGeometries(list), c = g.attributes.color;
  if (color && c) for (let i = 0; i < c.count; i += 1) c.setXYZ(i, c.getX(i) * color.r, c.getY(i) * color.g, c.getZ(i) * color.b);
  return g;
}
// The same as one instanced mesh, for a wheel whose blades change colour one by one.
export function around(p, geo, mat, n, color) {
  const m = new THREE.InstancedMesh(geo, mat, n), at = new THREE.Matrix4();
  for (let i = 0; i < n; i += 1) { m.setMatrixAt(i, at.makeRotationY((i / n) * TAU)); m.setColorAt(i, color); }
  m.castShadow = m.receiveShadow = true;
  p.group.add(m);
  return m;
}

// ---------------------------------------------------------------- blades
// A cambered four-digit aerofoil, twisted from root to tip. Span along +Z
// (outwards at angle 0), chord along Y (the axis).
export function blade({ r0, r1, chord, tipChord = chord * 0.86, root = 0.5, tip = 1.0, camber = 0.09, thick = 0.1, span = 4, around: nC = 7 }) {
  const pos = [], idx = [], ring = nC * 2 - 2;
  for (let s = 0; s <= span; s += 1) {
    const u = s / span, r = mix(r0, r1, u), c = mix(chord, tipChord, u), a = mix(root, tip, u), tk = mix(thick, thick * 0.6, u);
    for (let k = 0; k < ring; k += 1) {
      const top = k < nC, j = top ? k : ring - k, x = (1 - Math.cos((j / (nC - 1)) * Math.PI)) / 2;
      const th = 5 * tk * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) + 0.004;
      const yy = (4 * camber * x * (1 - x) + (top ? th : -th)) * c, xx = (x - 0.45) * c;
      pos.push(xx * Math.sin(a) + yy * Math.cos(a), xx * Math.cos(a) - yy * Math.sin(a), r);
    }
  }
  for (let s = 0; s < span; s += 1) for (let k = 0; k < ring; k += 1) {
    const a = s * ring + k, b = s * ring + ((k + 1) % ring);
    idx.push(a, b, a + ring, b, b + ring, a + ring);
  }
  const base = span * ring;
  for (let k = 1; k < ring - 1; k += 1) idx.push(base, base + k, base + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // darker towards the root, where light does not reach
  return shaded(g, (x, y, z) => mix(0.5, 1, clamp(((z - r0) / (r1 - r0)) * 1.35) ** 0.8));
}

// ---------------------------------------------------------------- gears
export function gearShape(teeth, module, { inner = false, bore = 0, rim = 0, holes } = {}) {
  const rp = (teeth * module) / 2, ra = rp + module * (inner ? 1.2 : 0.95), rf = rp - module * (inner ? 0.95 : 1.2), pts = [];
  const da = TAU / teeth, half = (r) => { const t = (r - rf) / (ra - rf); return da * (inner ? mix(0.36, 0.17, t) : mix(0.33, 0.13, t)) * (1 + 0.16 * Math.sin(Math.PI * t)); };
  // an outside gear has teeth at i*da; an inside one has gaps there
  for (let i = 0; i < teeth; i += 1) {
    const c = i * da;
    for (let k = 0; k <= 5; k += 1) { const r = mix(rf, ra, k / 5); pts.push([r, c - half(r)]); }
    for (let k = 5; k >= 0; k -= 1) { const r = mix(rf, ra, k / 5); pts.push([r, c + half(r)]); }
  }
  const xy = pts.map(([r, a]) => new THREE.Vector2(r * Math.sin(a), r * Math.cos(a)));
  let s;
  if (inner) { s = new THREE.Shape().absarc(0, 0, rim, 0, TAU, false); s.holes.push(new THREE.Path(xy)); }
  else { s = new THREE.Shape(xy); if (bore) s.holes.push(new THREE.Path().absarc(0, 0, bore, 0, TAU, true)); }
  if (holes) for (let i = 0; i < holes.n; i += 1) { const a = (i / holes.n) * TAU; s.holes.push(new THREE.Path().absarc(Math.sin(a) * holes.at, Math.cos(a) * holes.at, holes.r, 0, TAU, true)); }
  return s;
}
// Extruded along Y, centred, with angle 0 pointing at +Z like everything else.
export function extruded(shape, depth, bevel = 0.012, curve = 14) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: 1, curveSegments: Math.min(curve, 40) });
  g.translate(0, 0, -depth / 2 + bevel);
  return g.rotateX(Math.PI / 2);
}
// Angle a second gear must sit at to mesh with the first, seen in direction `at`.
export const meshed = (a, n, at, n2) => at + Math.PI - ((0.5 - ((at - a) * n) / TAU) * TAU) / n2;
export const bolt = (size, h) => mergeGeometries([
  new THREE.CylinderGeometry(size * 1.35, size * 1.35, h * 0.25, 8).translate(0, h * 0.125, 0).toNonIndexed(),
  new THREE.CylinderGeometry(size, size, h, 6).translate(0, h / 2, 0).toNonIndexed(),
]);
export { THREE, mergeGeometries };

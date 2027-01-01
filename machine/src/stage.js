// One canvas and one set of lights. It holds either a single machine or a ring of them.
// In a ring the machines circle slowly. Click one and it glides to the middle, grows and opens up.
import * as THREE from 'three';
import { clamp, mix, rad, settle, TAU } from './kit.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const isWhite = () => document.documentElement.classList.contains('white');

// Two sets of studio lights, for the white page and the black one. The main lights are
// neutral. A cool one behind on the left and a warm one on the right colour the edges.
// Each panel is [width, height, x, y, z, brightness], and brightness can be a colour.
const LIGHT = {
  white: { room: 0.5, floor: 0.36, env: 1.05, sun: 2.2, glow: 0.6, exposure: 0.95,
    panels: [[14, 6, 0, 14, 5, 3], [9, 18, -13, 3, 5, [2.4, 2.5, 2.8]], [4, 20, -8, 1, -12, [0.4, 1.1, 3.8]], [16, 4, -5, 12, -9, [0.5, 1.2, 3.6]],
      [4, 20, 13, 1, 4, [5, 1.8, 0.5]], [16, 4, 6, -11, 6, [1.6, 0.6, 0.2]], [3, 18, 7, 2, 13, 0.08], [2.5, 18, -5, 2, 14, 0.1], [1.8, 16, 1, 2, 15, 1.6]] },
  dark: { room: 0.11, floor: 0.14, env: 1.25, sun: 2, glow: 1, exposure: 1,
    panels: [[14, 5, 0, 14, 5, 3.6], [9, 18, -13, 3, 5, [2.3, 2.5, 3]], [4, 20, -8, 1, -12, [0.6, 1.6, 6.5]], [16, 4, -5, 12, -9, [0.6, 1.6, 6]],
      [4, 20, 13, 1, 4, [8, 2.8, 0.6]], [16, 4, 6, -11, 6, [2.2, 0.7, 0.25]], [1.8, 16, 1, 2, 15, 1.6]] },
};
function studio(renderer, L) {
  const s = new THREE.Scene(), lamp = (k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...(k.length ? k : [k, k, k])), side: THREE.DoubleSide });
  const dome = new THREE.SphereGeometry(30, 32, 16), at = dome.attributes.position.array;
  dome.setAttribute('color', new THREE.BufferAttribute(at.map((v, i) => L.room * (1 + 0.75 * at[i - (i % 3) + 1] / 30)), 3)); // lighter above
  s.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  [...L.panels, [30, 30, 0, -14, 0, L.floor]].forEach(([w, h, x, y, z, k]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lamp(k));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  });
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.025);
  pm.dispose();
  return rt.texture;
}

let blob;
function floorShadow(w, d, y) {
  if (!blob) {
    blob = document.createElement('canvas'); blob.width = blob.height = 256;
    const g = blob.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 0.3], [0.35, 0.17], [0.7, 0.04], [1, 0]].forEach(([t, a]) => r.addColorStop(t, `rgba(0,0,0,${a})`));
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1;
  return m;
}

// A value with weight: it speeds up and slows down softly, however fast the screen refreshes.
class Glide {
  constructor(x, time) { this.x = x; this.to = x; this.v = 0; this.time = time; }
  step(dt, calm) {
    if (calm) { this.x = this.to; this.v = 0; return this.x; }
    const w = 2 / this.time, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k), d = this.x - this.to, t = (this.v + w * d) * dt;
    this.v = (this.v - w * t) * e;
    this.x = this.to + (d + t) * e;
    return this.x;
  }
}

const FOV = 20, TALL = 10; // the picture is always ten units high
const FAR = TALL / 2 / Math.tan(rad(FOV / 2));

export function mount(el, list, { opened, enter } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps strong colours strong
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  el.prepend(canvas);

  const ring = list.length > 1;
  const scene = new THREE.Scene(), world = new THREE.Group();
  scene.add(world);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  camera.position.z = FAR;
  const sun = new THREE.DirectionalLight('#ffffff');
  sun.position.set(-7, 19, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 50;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.035; sun.shadow.radius = 4;
  scene.add(sun);

  // What the visitor points at or opens is painted a second time on top, so nothing that is
  // fading away in front of it can cut a hole in it. `on` goes from 0 to 1, so it never pops.
  const FRONT = 1;
  sun.layers.enable(FRONT);
  function draw(front = []) {
    camera.layers.set(0);
    renderer.render(scene, camera);
    if (!front.length) return;
    front.forEach(({ group, parts, on }) => {
      group.traverse((o) => { o.layers.enable(FRONT); if (o.material) { o.material.blending = THREE.CustomBlending; o.material.blendSrc = THREE.OneFactor; o.material.blendDst = THREE.OneMinusSrcAlphaFactor; } });
      parts.forEach((p) => { p.fade.value = 1 - (1 - p.fade.value) * on; });
    });
    renderer.autoClear = false; renderer.clearDepth();
    camera.layers.set(FRONT);
    renderer.render(scene, camera);
    renderer.autoClear = true;
    front.forEach(({ group }) => group.traverse((o) => { o.layers.disable(FRONT); if (o.material) o.material.blending = THREE.NoBlending; }));
  }

  // ---- machines
  const crew = [];
  function join(name, machine) {
    const root = new THREE.Group(), holder = new THREE.Group(), axle = new THREE.Group();
    axle.rotation.z = -Math.PI / 2;
    machine.parts.forEach((p) => { settle(p); axle.add(p.group); p.glide = new Glide(0, 0.32); p.front = new Glide(0, 0.2); });
    holder.add(axle); root.add(holder); world.add(root);
    machine.tick({ t: 0, dt: 0, open: 0, born: 1, calm: true });
    holder.rotation.set(machine.pitch, machine.yaw, 0);
    const box = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
    // how much room it takes when opened, on a wide screen and on a tall one: the caption goes right under it
    machine.tick({ t: 0, dt: 0, open: 0.9, born: 1, calm: true });
    const room = !ring ? null : [machine, { ...machine, ...machine.tall }].map((pose) => { holder.rotation.set(pose.pitch, pose.yaw, 0); return new THREE.Box3().setFromObject(holder, true); });
    machine.tick({ t: 0, dt: 0, open: 0, born: 1, calm: true });
    const under = floorShadow(...machine.floor);
    root.add(under);
    const solids = [];
    holder.traverse((m) => { if (m.castShadow) solids.push(m); });
    crew.push({
      name, machine, root, holder, under, solids, room, casting: true, t: crew.length * 7,
      small: Math.min(1.68 / Math.sqrt(box.x * box.y), 2.6 / box.x),
      near: new Glide(ring ? 0 : 1, 0.56), open: new Glide(0, 0.6), hide: new Glide(ring ? 1 : 0, 0.5), front: new Glide(0, 0.12), lift: new Glide(ring ? 0.62 : 1, 0.28),
      yaw: new Glide(0, 0.16), pitch: new Glide(0, 0.16),
    });
  }

  // ---- state
  const spin = new Glide(0, 0.5), pace = new Glide(0, 0.8), away = new Glide(ring ? 1 : 0, 0.7), tilt = [new Glide(0, 0.5), new Glide(0, 0.5)];
  let chosen = ring ? -1 : 0, over = -1, picked = null, index = null, born = 0, ready = false, box = null, tall = false, below = 0;
  let seen = true, last = 0, raf = 0, drag = null, beats = 0, spent = 0, level = 0, restful = 0;
  const covered = () => document.body.matches('.game-open, .quotes-open') && !el.closest('[role="dialog"]');
  const slot = () => TAU / crew.length;

  function size() {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    box = r; tall = r.width < r.height * 1.15 || r.width < 700;
    below = ring ? Math.max(0, -parseFloat(getComputedStyle(el).marginBottom)) : 0; // on a phone the picture runs on behind the menu
    // a slow graphics chip gets fewer pixels
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [r.width < 700 ? 2 : 1.75, 1.3, 1][level]));
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    crew.forEach((c) => { c.fit = fit(c); });
    foot();
    wake();
  }
  const poseOf = (m) => (tall ? { ...m, lift: 0, ...m.tall } : m);
  // how large a machine is when opened, and how high it sits. In the ring it leaves room for the caption under it.
  function fit(c) {
    const pose = poseOf(c.machine), big = TALL / Math.max(pose.high, pose.wide / camera.aspect), lift = (pose.lift || 0) * big;
    if (!ring) return { big, lift, side: 0 };
    const b = c.room[tall ? 1 : 0], low = -Math.min(b.min.y, c.machine.floor[2]) * 0.91, top = b.max.y * 0.91, free = TALL * (1 - 84 / box.height);
    const k = Math.min(big, free / (low + top), tall ? (TALL * camera.aspect * 0.9) / (b.max.x - b.min.x) / 0.91 : big);
    return { big: k, lift: Math.max(lift, TALL / 2 - free + low * k), side: tall ? -(b.min.x + b.max.x) * 0.455 * k : 0 }; // on a phone, in the middle
  }
  // the opened machine on the page, in pixels from the middle of the box
  function place(c) {
    const px = box.height / TALL, k = c.fit.big * 0.91 * px, b = c.room[tall ? 1 : 0], x = c.fit.side * px, y = c.fit.lift * px;
    return { left: x + b.min.x * k, right: x + b.max.x * k, top: -y - b.max.y * k, bottom: -y - (isWhite() ? Math.min(b.min.y, c.machine.floor[2]) : b.min.y) * k }; // on white, under the shadow
  }
  function foot() {
    if (!ring || chosen < 0) return;
    el.style.setProperty('--foot', `${Math.round(box.height / 2 + place(crew[chosen]).bottom + 14)}px`);
  }

  function frame(now) {
    raf = 0;
    if (!ready || !box) return;
    if (covered()) { setTimeout(wake, 250); return; }
    if (!born) born = now;
    const real = (now - last) / 1000, dt = Math.min(0.04, real || 0.016), calm = still.matches;
    last = now;
    watchPace(real);
    const wide = TALL * camera.aspect, stacked = box.height < innerHeight * 0.9;
    // smaller in a short window, where the words need the room; larger when the words are above and below it
    const snug = tall ? 1 : stacked ? Math.min(1.5, wide / 17) : clamp((box.height - 200) / 560, 0.6, 1);
    // on a phone the ring is seen from closer, large in front and small at the back, and stays above the menu
    const shift = (below / box.height) * TALL, high = TALL - shift, size = Math.min(wide * 0.205, high * 0.245);
    const R = tall ? wide * 0.405 : stacked ? 5 * snug : Math.min(wide * 0.272, 5) * mix(0.6, 1, snug), V = tall ? Math.min((high * 0.9 - size) / 2, high * 0.31) : 1.36 * snug;

    const pick = ring && picked ? crew.findIndex((c) => c.name === picked) : -1;
    if (ring) {
      pace.to = chosen >= 0 || over >= 0 || pick >= 0 || drag ? 0 : 0.13;
      if (pick >= 0 && chosen < 0) { const at = -pick * slot(); spin.to = at + Math.round((spin.to - at) / TAU) * TAU; }
      spin.to += pace.step(dt, calm) * (calm ? 0 : dt);
      spin.step(dt, calm); away.to = chosen >= 0 ? 1 : 0; away.step(dt, calm);
    }
    tilt.forEach((g) => g.step(dt, calm));
    world.rotation.set(tilt[1].x, tilt[0].x, 0);

    // when one closes, the rest wait until it is most of the way home
    const busy = crew.some((c, i) => i !== chosen && c.near.x > 0.35), front = [];
    let closest = 0;
    crew.forEach((c, i) => {
      const m = c.machine, pose = poseOf(m), mine = i === chosen;
      c.near.to = mine ? 1 : 0;
      // even spacing along the flat path: quicker round the sides, slower across the front
      const f = clamp(c.near.step(dt, calm)), turn = spin.x + i * slot(), a = turn - (tall ? 0.08 : 0.2) * Math.sin(turn * 2), ahead = Math.cos(a), g = away.x * (1 - f);
      closest = Math.max(closest, f);
      if (ring) { const u = clamp((f - 0.45) / 0.55); c.open.to = mine ? 0.9 * u * u * (3 - 2 * u) : 0; } // it starts to open while it is still arriving
      c.open.step(dt, calm);

      let hide = 0;
      if (pick >= 0 && pick !== i) hide = 0.82;
      const gone = !mine && (chosen >= 0 || (busy && c.near.x < 0.35));
      if (gone || (ring && !calm && now - born < i * 110)) hide = 1; // on arrival they come in one by one
      c.hide.time = gone ? 0.2 : 0.38; c.hide.to = hide; c.hide.step(dt, calm);
      const shown = clamp(c.hide.x);
      c.root.visible = shown < 0.985;
      c.lift.to = hide === 1 ? 0.62 : i === over && chosen < 0 ? 1.12 : 1; c.lift.step(dt, calm);
      if (!c.root.visible) return;
      // the faint ones at the back do without shadows
      const casting = shown < 0.5;
      if (casting !== c.casting) { c.casting = casting; c.solids.forEach((s) => { s.castShadow = casting; }); }

      const spread = 1 + g * 0.55, big = c.fit.big * (ring ? 1 - 0.1 * c.open.x : 1), deep = tall ? mix(0.6, 1.5, ((ahead + 1) / 2) ** 1.4) : 0;
      c.span = (tall ? (size / 1.68) * deep : snug * mix(0.82, 1.12, (ahead + 1) / 2)) * c.lift.x;
      const little = c.small * c.span;
      // nearer machines swing wider than the far ones, so neighbours do not touch
      c.root.position.set(Math.sin(a) * R * (tall ? deep : 1 + 0.27 * ahead) * spread * (1 - f) + c.fit.side * f, mix((tall ? size / 4 + shift / 2 : stacked ? 0 : mix(1.15, 0.74, snug)) - ahead * V * spread, c.fit.lift, f), ahead * 3.2 * (1 - f));
      c.root.scale.setScalar(Math.exp(mix(Math.log(little), Math.log(big), f)));

      if (!drag || !mine) c.pitch.to *= Math.exp(-dt * 0.9);
      if (!mine) c.yaw.to = 0;
      if (!calm) c.t += dt;
      const sway = Math.sin(c.t * 0.22) * mix(0.32, m.sway, f);
      c.holder.rotation.set(mix(m.pitch, pose.pitch, f) + c.pitch.step(dt, calm), mix(m.yaw, pose.yaw, f) + sway + c.yaw.step(dt, calm), 0);

      const known = !ring && m.parts.some((p) => p.name === picked);
      m.parts.forEach((p) => { p.glide.to = known && p.name !== picked ? 0.86 : 0; p.fade.value = 1 - (1 - shown) * (1 - p.glide.step(dt, calm)); });
      c.under.material.opacity = (1 - shown) * f;
      c.front.to = mine || f > 0.02 || pick === i ? 1 : 0;
      if (ring && c.front.step(dt, calm) > 0.01) front.push({ group: c.holder, parts: m.parts, on: clamp(c.front.x) });
      m.parts.forEach((p) => { p.front.to = known && p.name === picked ? 1 : 0; if (p.front.step(dt, calm) > 0.01) front.push({ group: p.group, parts: [p], on: clamp(p.front.x) }); });
      m.tick({ t: c.t, dt, open: c.open.x, born: ring || calm ? 1 : clamp((now - born) / 1700), calm });
    });

    // the light closes in on the chosen machine, for finer shadows
    const s = sun.shadow.camera, reach = mix(7, 5, closest);
    if (Math.abs(s.right - reach) > 0.02) { Object.assign(s, { left: -reach, right: reach, top: reach, bottom: -reach }); s.updateProjectionMatrix(); }
    draw(ring && !crew.some((c) => c.root.visible && !front.some((x) => x.group === c.holder)) ? [] : front); // alone, it needs no second coat
    if (seen && (!calm || (restful += 1) < 4)) next();
  }
  // where a place in the ring shows on the page, in pixels from the middle of the box
  const v = new THREE.Vector3();
  function spot(p) {
    v.copy(p).applyEuler(world.rotation);
    const near = FAR / (FAR - v.z), px = (box.height / TALL) * near;
    return { x: v.x * px, y: -v.y * px, z: v.z, near };
  }
  const next = () => { if (!raf && seen) raf = requestAnimationFrame(frame); };
  function wake() { restful = 0; next(); }

  // Keep it smooth: if frames come late, draw fewer pixels, and at last leave out shadows.
  function watchPace(real) {
    if (level > 2 || real > 0.25) return;
    beats += 1; if (beats > 30) spent += real;
    if (beats < 90) return;
    if (spent / 60 > 0.0215) { level += 1; if (level > 2) sun.castShadow = false; else size(); }
    beats = 0; spent = 0;
  }

  // ---- white page or dark page
  const room = {};
  function theme() {
    const name = isWhite() ? 'white' : 'dark', L = LIGHT[name];
    if (box) foot();
    scene.environment = room[name] = room[name] || studio(renderer, L);
    scene.environmentIntensity = L.env;
    renderer.toneMappingExposure = L.exposure;
    sun.intensity = L.sun;
    crew.forEach((c) => {
      c.under.visible = name === 'white';
      c.holder.traverse((m) => { if (m.material?.userData.glow) m.material.emissiveIntensity = m.material.userData.glow * L.glow; });
    });
    wake();
  }

  // ---- pointer
  function hit(e) {
    if (!ring || !box) return -1;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (chosen >= 0) { const p = place(crew[chosen]); return x > p.left && x < p.right && y > p.top && y < p.bottom ? chosen : -1; }
    let best = -1, depth = -9;
    crew.forEach((c, i) => {
      if (!c.root.visible || c.hide.x > 0.9) return;
      const at = spot(c.root.position);
      if (Math.hypot(x - at.x, (y - at.y) * 1.1) < 1.1 * c.span * at.near * (r.height / TALL) && at.z > depth) { best = i; depth = at.z; }
    });
    return best;
  }
  function choose(i) {
    chosen = i; over = -1; foot();
    crew.forEach((c, k) => { if (k !== i) { c.yaw.to = 0; c.pitch.to = 0; } });
    opened?.(i < 0 ? null : crew[i].name);
    el.classList.remove('is-over');
    wake();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, y: e.clientY, far: 0, vx: 0, vy: 0, at: e.timeStamp, touch: e.pointerType !== 'mouse' };
    if (!drag.touch) canvas.setPointerCapture(e.pointerId);
    spin.time = 0.12; crew.forEach((c) => { c.yaw.time = 0.12; c.pitch.time = 0.12; });
    el.classList.add('is-held'); wake();
  });
  addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType !== 'mouse') return;
      tilt[0].to = (e.clientX / innerWidth - 0.5) * 0.1; tilt[1].to = (e.clientY / innerHeight - 0.5) * 0.07;
      const now = e.target === canvas ? hit(e) : -1;
      if (now !== over) { over = now; el.classList.toggle('is-over', over >= 0); opened?.(chosen >= 0 ? crew[chosen].name : null, over >= 0 ? crew[over].name : null); }
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, ms = Math.max(1, e.timeStamp - drag.at);
    Object.assign(drag, { x: e.clientX, y: e.clientY, at: e.timeStamp, far: drag.far + Math.abs(dx) + Math.abs(dy), vx: mix(drag.vx, dx / ms, 0.35), vy: mix(drag.vy, dy / ms, 0.35) });
    turn(dx, drag.touch ? 0 : dy);
  });
  function turn(dx, dy) {
    if (chosen < 0) spin.to += dx / ((box.height / TALL) * Math.min(TALL * camera.aspect * 0.3, 5.2));
    else { const c = crew[chosen]; c.yaw.to += dx * 0.0072; c.pitch.to = clamp(c.pitch.to + dy * 0.0045, -0.9, 0.9); }
    wake();
  }
  function drop(e) {
    if (!drag) return;
    const d = drag, tap = d.far < 6 && e.type === 'pointerup';
    drag = null; el.classList.remove('is-held');
    // let go and it runs on, then slows down by itself
    spin.time = 0.7; crew.forEach((c) => { c.yaw.time = 0.7; c.pitch.time = 0.7; });
    if (tap) {
      if (!ring) crew[0].open.to = crew[0].open.to ? 0 : 1;
      else { const at = hit(e); if (chosen >= 0 && at === chosen) enter(crew[at].name); else choose(at); } // once opens it, twice goes there
    } else if (e.timeStamp - d.at < 60) turn(d.vx * 260, d.touch ? 0 : d.vy * 160);
    wake();
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && ring && chosen >= 0 && !covered()) choose(-1); }, true); // before a dialog on top hears it and closes

  new ResizeObserver(size).observe(el);
  const awake = () => { last = performance.now(); beats = 0; spent = 0; wake(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting && !document.hidden; awake(); }).observe(el);
  document.addEventListener('visibilitychange', () => { seen = !document.hidden; awake(); });
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // Build one machine at a time, so the page never freezes, and show them when all is ready.
  (async () => {
    for (const [name, make] of list) { join(name, make()); await new Promise((r) => { setTimeout(r); }); }
    if (index !== null) crew[0].machine.set(index);
    theme(); size();
    await renderer.compileAsync(scene, camera);
    ready = true; el.classList.add('is-on'); awake();
  })();

  let letGo = 0;
  return {
    scene, camera, renderer, draw, crew, spin, choose,
    enter() { enter(crew[chosen].name); },
    get chosen() { return chosen; },
    get picked() { return picked; },
    // a short wait before letting go, so moving between two links does not flicker
    pick(name) {
      clearTimeout(letGo);
      const set = () => { picked = name; if (!ring) crew[0]?.machine.point?.(name); wake(); };
      if (name === null) letGo = setTimeout(set, 140); else set();
    },
    set(i) { index = i; crew[0]?.machine.set(i); wake(); },
  };
}

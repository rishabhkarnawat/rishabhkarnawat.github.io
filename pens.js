/* Coloured pens. Every mark is a list of points that is turned into a line of
   ink with a little wobble and pressure, and drawn the way a hand would draw it. */
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const node = (name, attrs = {}) => {
    const el = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  };

  /* ── Ink ──────────────────────────────────────────────────────── */

  // Smooth random numbers between -1 and 1: the same seed always gives the same hand.
  const noise = (seed) => (x) => {
    const at = (i) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
    const i = Math.floor(x); const f = x - i; const u = f * f * (3 - 2 * f);
    return at(i) + (at(i + 1) - at(i)) * u;
  };

  // A path of M, L, C and Z to points that sit 2.5 apart along it
  const sample = (d) => {
    const pts = []; let at = [0, 0]; let first = at;
    const to = (p) => { pts.push(p); at = p; };
    (d.match(/[MLCZ][^MLCZ]*/g)).forEach((part) => {
      const v = (part.match(/-?[\d.]+(?:e[-+]?\d+)?/g) || []).map(Number);
      if (part[0] === 'Z') to(first);
      for (let i = 0; i < v.length; i += part[0] === 'C' ? 6 : 2) {
        if (part[0] !== 'C') { to([v[i], v[i + 1]]); if (part[0] === 'M') first = at; continue; }
        const [x, y] = at; const [a, b, c, e, f, g] = v.slice(i, i + 6);
        const n = Math.ceil((Math.hypot(a - x, b - y) + Math.hypot(c - a, e - b) + Math.hypot(f - c, g - e)) / 3) + 1;
        for (let k = 1; k <= n; k += 1) {
          const t = k / n; const u = 1 - t;
          pts.push([u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * f, u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * g]);
        }
        at = [f, g];
      }
    });
    const gaps = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const length = gaps.reduce((a, b) => a + b, 0); const n = Math.max(2, Math.ceil(length / 2.5));
    const out = [pts[0]]; let i = 0; let passed = 0;
    for (let k = 1; k < n; k += 1) {
      const want = (length * k) / n;
      while (passed + gaps[i] < want) { passed += gaps[i]; i += 1; }
      const t = (want - passed) / gaps[i];
      out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
    }
    return [...out, pts[pts.length - 1]];
  };

  // A smooth line through a few points
  const through = (pts) => {
    let d = `M${pts[0]}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [a, b, c, e] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
      d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
    }
    return d;
  };

  // Back-and-forth shading inside a shape
  const shade = (d, angle, gap, seed) => {
    const a = (angle * Math.PI) / 180; const cos = Math.cos(a); const sin = Math.sin(a); const rnd = noise(seed);
    const pts = sample(d).map(([x, y]) => [x * cos + y * sin, y * cos - x * sin]);
    const ys = pts.map((p) => p[1]); const end = Math.max(...ys);
    const out = [];
    for (let y = Math.min(...ys) + gap * 0.6, k = 0; y < end; y += gap / 2, k += 1) {
      const xs = [];
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if ((p[1] <= y) !== (q[1] <= y)) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); });
      if (!xs.length) continue;
      const x = k % 2 ? Math.max(...xs) - 2.5 + rnd(k) * 3 : Math.min(...xs) + 2.5 + rnd(k) * 3;
      out.push([x * cos - y * sin, x * sin + y * cos]);
    }
    return through(out);
  };

  // Points to a line of ink: its two edges, ready to be drawn up to any point
  const ink = (pen, width, pts, seed, { flat = false, wobble = 0.7 } = {}) => {
    const [nx, ny, nw] = [noise(seed), noise(seed + 50), noise(seed + 90)];
    const n = pts.length - 1;
    const line = pts.map(([x, y], i) => [x + nx(i / 11) * wobble, y + ny(i / 11) * wobble]);
    const left = []; const right = []; const half = [];
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)]; const b = line[Math.min(n, i + 1)];
      const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1;
      const press = flat ? 1 : (0.84 + 0.2 * nw(i / 16)) * Math.min(1, 0.6 + i / 8) * Math.min(1, 0.45 + (n - i) / 9);
      const h = (width / 2) * press;
      half.push(h);
      left.push([p[0] - (dy / len) * h, p[1] + (dx / len) * h]);
      right.push([p[0] + (dy / len) * h, p[1] - (dx / len) * h]);
    });
    const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    return {
      pen,
      time: (n * 2.5) / (width > 3.2 ? 1500 : 560) + 0.05,
      upTo(t) {
        const k = Math.max(1, Math.round(n * t)); const cap = flat ? 'L' : `A${half[k].toFixed(1)} ${half[k].toFixed(1)} 0 0 0 `;
        return `M${left.slice(0, k + 1).map(f).join('L')}${cap}${f(right[k])}L${right.slice(0, k).reverse().map(f).join('L')}${flat ? '' : `A${half[0].toFixed(1)} ${half[0].toFixed(1)} 0 0 0 ${f(left[0])}`}Z`;
      },
    };
  };

  // Put lines of ink into an <svg>, one after the other
  const draw = (svg, lines, { now = false, pace = 1 } = {}) => {
    const paths = lines.map((line) => svg.appendChild(node('path', { class: `ink ink-${line.pen}` })));
    const finish = () => lines.forEach((line, i) => paths[i].setAttribute('d', line.upTo(1)));
    if (now || still) { finish(); return Promise.resolve(); }
    return new Promise((done) => {
      let i = 0; let start = null;
      const step = (t) => {
        if (i < lines.length && !paths[i].isConnected) return;
        start ??= t;
        let passed = ((t - start) / 1000) * pace;
        while (i < lines.length && passed >= lines[i].time) {
          paths[i].setAttribute('d', lines[i].upTo(1));
          passed -= lines[i].time; start += (lines[i].time * 1000) / pace; i += 1;
        }
        if (i === lines.length) { done(); return; }
        const k = passed / lines[i].time;
        paths[i].setAttribute('d', lines[i].upTo(k * (2 - k)));
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  /* ── Drawings ─────────────────────────────────────────────────── */
  // [width, height, main pen, strokes]. A stroke is [pen, line] or, for shading, [pen, shape, angle, gap].

  const ring = (x, y, rx, ry = rx, from = -100) => through(Array.from({ length: 15 }, (_, i) => {
    const a = ((from + i * 27) * Math.PI) / 180; return [x + Math.cos(a) * rx * (1 + i * 0.002), y + Math.sin(a) * ry * (1 + i * 0.002)];
  }));
  const loops = (x0, x1, y, r, turns) => through(Array.from({ length: turns * 8 + 1 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2; return [x0 + ((x1 - x0) * i) / (turns * 8) + Math.sin(a) * r * 0.75, y - Math.cos(a + 0.5) * r];
  }));
  const wave = (x0, x1, y, r, turns) => through(Array.from({ length: turns * 2 + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / (turns * 2), y + (i % 2 ? r : -r)]));
  const turned = (strokes, x, y, angle) => strokes.map((s) => [...s.slice(0, 2), s[2] ?? null, s[3] ?? null, [x, y, angle]]);
  const mirrored = (strokes, width) => strokes.map((s) => [s[0], s[1].replace(/([ML]|C|,| |^)(-?[\d.]+) (-?[\d.]+)/g, (_, c, x, y) => `${c}${width - x} ${y}`), ...s.slice(2)]);

  const TOWER = [
    ['violet', 'M72 172 L71 74 L66 74 L66 65 L106 65 L106 74 L101 74 L102 172'],
    ['violet', 'M67 65 L86 40 L105 65'],
    ['violet', 'M79 172 L79 142 C79 128 94 128 94 142 L94 172'],
    ['violet', 'M81 102 L81 92 C82 84 91 84 92 92 L92 102 L81 102'],
    ['violet', 'M71 108 L34 108 L34 172'],
    ['violet', 'M30 108 L30 99 L42 99 L42 108'],
    ['violet', 'M44 172 L44 146 C45 130 61 130 62 146 L62 172'],
  ];

  const DRAWINGS = {
    /* Home */
    gates: [240, 186, 'violet', [
      ['orange', 'M8 96 C0 70 22 48 42 58 C48 34 78 34 84 54 L72 104 L30 106 Z', -35, 8],
      ['green', 'M232 96 C240 70 218 48 198 58 C192 34 162 34 156 54 L168 104 L210 106 Z', 35, 8],
      ...TOWER, ...mirrored(TOWER, 240),
      ['violet', 'M108 174 C112 158 116 146 117 132'], ['violet', 'M132 174 C128 158 125 146 124 132'],
      ['violet', 'M12 175 C60 172 90 177 106 175'], ['violet', 'M134 175 C170 173 200 177 230 174'],
    ]],
    chart: [240, 180, 'green', [
      ['blue', 'M16 12 C18 60 15 120 18 166 C80 169 160 164 232 167'],
      ...[[40, 118, 30, 'red'], [68, 104, 34, 'green'], [96, 108, 26, 'red'], [124, 80, 42, 'green'], [152, 62, 40, 'green'], [180, 70, 24, 'red'], [208, 32, 46, 'green']].flatMap(([x, y, h, pen]) => [
        [pen, `M${x} ${y - 13} L${x} ${y}`], [pen, `M${x - 8} ${y} L${x + 8} ${y} L${x + 8} ${y + h} L${x - 8} ${y + h} L${x - 8} ${y - 1}`],
        [pen, `M${x - 8} ${y} L${x + 8} ${y} L${x + 8} ${y + h} L${x - 8} ${y + h} Z`, -35, 7], [pen, `M${x} ${y + h} L${x} ${y + h + 12}`]]),
    ]],
    heart: [200, 170, 'red', [
      ['pink', 'M100 156 C60 128 22 98 24 62 C26 30 72 18 100 54 C126 16 176 30 176 64 C176 98 140 128 100 156 Z', -40, 9],
      ['red', 'M101 58 C74 18 26 28 24 62 C22 98 60 126 100 158 C142 126 178 98 176 62 C174 28 126 16 99 60'],
      ['red', 'M42 62 C42 50 50 42 62 42'],
    ]],

    /* The seven words */
    pen: [240, 180, 'blue', [
      ['blue', loops(16, 92, 142, 13, 5)],
      ...turned([
        ['orange', 'M-11 -52 L-12 -96 L12 -96 L11 -52 Z', 30, 7],
        ['blue', 'M0 0 C-7 -10 -10 -20 -8 -32 L8 -32 C10 -20 7 -10 0 0'], ['blue', 'M0 -3 L0 -20'], ['blue', ring(0, -22, 2.2)],
        ['blue', 'M-8 -32 L-11 -50 L11 -50 L8 -32'],
        ['blue', 'M-11 -50 C-14 -84 -13 -124 -9 -152 C-6 -161 6 -161 9 -152 C13 -124 14 -84 11 -50'],
        ['blue', 'M-13 -96 C-4 -93 4 -93 13 -96'], ['blue', 'M-13 -103 C-4 -100 4 -100 13 -103'],
        ['blue', 'M13 -103 C20 -106 20 -112 19 -120 L17 -146 C16 -150 12 -150 11 -146'],
      ], 101, 153, 44),
      ['orange', 'M20 170 C70 166 130 172 200 167'],
    ]],
    bubbles: [240, 180, 'violet', [
      ['violet', 'M52 104 C22 100 14 80 16 60 C18 28 58 16 100 16 C146 16 176 30 176 60 C176 92 146 104 102 105 C94 105 86 105 80 104 C74 118 62 128 44 132 C52 122 54 114 52 103'],
      ['violet', wave(46, 144, 46, 3.5, 6)], ['violet', wave(44, 150, 62, 3.5, 7)], ['violet', wave(46, 112, 78, 3.5, 4)],
      ['pink', 'M140 112 C160 108 190 112 210 116 C234 122 236 148 214 156 L218 174 L196 160 C170 164 136 162 126 146 C120 132 126 116 142 112 Z', -35, 8],
      ['pink', 'M142 111 C170 106 200 108 218 118 C236 130 232 150 214 156 C214 164 216 170 222 176 C210 174 202 168 197 160 C168 164 138 162 127 148 C118 132 126 114 146 110'],
      ['violet', ring(158, 135, 3)], ['violet', ring(177, 136, 3)], ['violet', ring(196, 136, 3)],
    ]],
    crane: [240, 186, 'orange', [
      ['blue', 'M14 176 C80 173 160 179 230 175'],
      ['blue', 'M76 175 L77 46'], ['blue', 'M96 175 L95 46'],
      ['blue', 'M76 172 L95 154 L77 136 L95 118 L77 100 L95 82 L77 64 L95 48'],
      ['blue', 'M26 46 L228 45'], ['blue', 'M95 57 L222 55 L228 45'],
      ['blue', 'M95 46 L108 56 L121 46 L134 56 L147 46 L160 56 L173 46 L186 55 L199 46 L212 55 L226 46'],
      ['blue', 'M77 46 L86 14 L95 46'], ['blue', 'M86 15 L28 45'], ['blue', 'M86 15 L176 45'],
      ['red', 'M26 48 L52 48 L52 72 L26 72 Z', -40, 6], ['blue', 'M26 47 L26 72 L52 72 L52 47'],
      ['blue', 'M97 60 L114 60 L116 78 L97 78'],
      ['blue', 'M182 56 L182 84'], ['blue', 'M182 84 L164 98'], ['blue', 'M182 84 L201 98'],
      ['orange', 'M160 98 L206 98 L206 126 L160 126 Z', -38, 7], ['orange', 'M160 98 L206 98 L205 127 L160 126 L160 97'],
      ['green', 'M136 148 L176 148 L176 175 L136 175 Z', 38, 7], ['green', 'M136 175 L136 148 L177 148 L177 175'],
      ['violet', 'M180 148 L222 148 L222 175 L180 175 Z', -38, 7], ['violet', 'M180 175 L180 147 L222 148 L222 175'],
    ]],
    sapling: [220, 186, 'green', [
      ['orange', ring(112, 128, 46, 11, 0)], ['orange', 'M66 129 L67 142 C76 156 148 156 158 142 L158 128'], ['orange', 'M70 148 L71 160 C80 174 152 174 161 160 L161 146'],
      ['orange', 'M84 140 L84 148 M96 143 L96 151 M110 144 L110 152 M124 143 L124 151 M138 140 L138 148 M90 160 L90 167 M104 162 L104 170 M120 162 L120 170 M136 160 L136 167'],
      ['green', 'M112 129 C108 106 116 84 111 46'],
      ['green', 'M111 92 C90 92 70 80 62 56 C88 56 108 68 111 92 Z', -30, 7], ['green', 'M111 92 C90 92 70 80 62 56 C88 54 108 68 111 93'], ['green', 'M110 90 C96 78 86 70 74 63'],
      ['green', 'M113 74 C116 50 136 34 166 32 C164 58 142 76 113 74 Z', 30, 7], ['green', 'M113 75 C116 50 136 34 167 31 C164 58 142 76 112 74'], ['green', 'M114 73 C128 60 138 52 152 42'],
      ['green', 'M111 46 C98 36 98 20 108 6 C122 18 124 36 111 46'],
    ]],
    car: [240, 150, 'red', [
      ['red', 'M18 104 C20 86 44 82 72 74 L160 76 C190 80 222 84 226 100 L224 118 L206 118 C202 98 166 98 162 120 L84 120 C80 98 46 98 40 120 L20 116 Z', -30, 8],
      ['blue', 'M40 120 C26 120 16 116 15 104 C15 90 24 83 40 79 C54 76 62 74 72 68 C84 52 100 42 124 42 C146 42 156 54 168 69 C192 72 214 76 224 86 C232 94 230 112 224 118 C218 121 212 120 207 120'],
      ['blue', 'M86 121 L161 121'],
      ['blue', 'M80 69 C92 55 104 49 122 49 C138 49 148 57 158 69 C132 72 104 72 80 69'], ['blue', 'M118 49 L116 71'],
      ['blue', 'M112 73 C110 90 110 106 114 119'], ['blue', 'M160 71 C160 86 156 96 155 104'], ['blue', 'M118 83 L129 83'],
      ['blue', ring(216, 92, 6, 7)], ['blue', 'M224 108 L233 108'], ['blue', 'M8 108 L17 108'],
      ['blue', ring(63, 120, 21)], ['blue', ring(63, 120, 9)], ['blue', ring(184, 120, 21)], ['blue', ring(184, 120, 9)],
      ['blue', 'M63 102 L63 111 M81 120 L72 120 M63 138 L63 129 M45 120 L54 120 M184 102 L184 111 M202 120 L193 120 M184 138 L184 129 M166 120 L175 120'],
      ['orange', 'M4 143 C70 140 160 146 236 142'],
    ]],
    gamepad: [240, 170, 'pink', [
      ['blue', 'M120 58 C118 44 136 40 131 26 C127 14 142 8 156 14'],
      ['pink', 'M66 62 C90 54 150 54 174 62 C200 66 214 96 220 128 C222 152 200 156 186 140 C176 126 168 120 156 120 L84 120 C72 120 64 126 54 140 C40 156 18 152 20 128 C26 96 40 66 66 62 Z', -38, 9],
      ['blue', 'M68 61 C90 54 150 54 172 61 C200 66 214 96 220 128 C224 152 202 158 186 140 C176 126 168 120 156 120 L84 120 C72 120 64 126 54 140 C38 158 16 152 20 128 C26 96 40 66 70 60'],
      ['blue', 'M62 76 L72 76 L72 86 L82 86 L82 96 L72 96 L72 106 L62 106 L62 96 L52 96 L52 86 L62 86 L62 75'],
      ['red', ring(182, 91, 5.5)], ['green', ring(170, 79, 5.5)], ['orange', ring(170, 103, 5.5)], ['violet', ring(158, 91, 5.5)],
      ['blue', 'M106 84 L114 84 M126 84 L134 84'],
    ]],
    marks: [220, 170, 'orange', [
      ...[0, 88].flatMap((x) => {
        const d = `M${x + 84} 10 C${x + 50} 20 ${x + 22} 46 ${x + 22} 80 C${x + 22} 98 ${x + 35} 110 ${x + 51} 110 C${x + 68} 110 ${x + 79} 98 ${x + 79} 83 C${x + 79} 67 ${x + 66} 58 ${x + 52} 60 C${x + 54} 42 ${x + 66} 28 ${x + 88} 19 L${x + 84} 9`;
        return [[x ? 'violet' : 'orange', `${d} Z`, x ? 35 : -35, 8], [x ? 'violet' : 'orange', d]];
      }),
      ['blue', wave(26, 186, 130, 4, 10)], ['blue', wave(28, 128, 150, 4, 6)],
    ]],

    /* Essays */
    tangle: [240, 184, 'red', [
      ['blue', 'M78 180 C80 166 76 158 66 157 C54 156 50 150 51 140 C51 135 47 134 47 130 C47 127 49 126 48 123 C42 122 36 120 37 116 C40 108 48 100 50 90 C50 84 48 80 50 72 C56 34 92 14 128 18 C168 22 190 54 184 92 C180 116 166 128 164 148 C163 160 166 170 170 180'],
      ['red', through(Array.from({ length: 74 }, (_, i) => [118 + Math.sin(i * 1.93) * 44 * (0.55 + 0.45 * Math.sin(i * 0.37)), 70 + Math.cos(i * 1.61) * 36 * (0.6 + 0.4 * Math.cos(i * 0.53))]))],
      ['red', 'M160 74 C186 60 196 82 210 74 C220 68 226 72 236 71'],
      ['blue', 'M66 96 C71 92 77 92 82 95'],
    ]],
    bulb: [220, 190, 'orange', [
      ...turned([
        ['orange', 'M-9 22 C-10 10 -26 0 -26 -20 C-26 -38 -14 -48 0 -48 C14 -48 26 -38 26 -20 C26 0 10 10 9 22 Z', -30, 8],
        ['orange', 'M-9 24 C-10 10 -26 0 -26 -20 C-26 -38 -14 -49 0 -49 C14 -49 27 -38 26 -20 C26 0 10 10 9 24'],
        ['blue', 'M-5 20 L-8 -6 L-3 -12 L0 -4 L3 -12 L8 -6 L5 20'], ['blue', 'M-10 26 L10 26 M-10 33 L10 33 M-8 40 L8 40'],
        ['orange', 'M-40 -22 L-54 -24 M-32 -46 L-42 -58 M0 -60 L0 -76 M32 -46 L43 -57'],
      ], 122, 62, 24),
      ['blue', 'M62 92 C62 82 158 82 158 92 C158 103 62 103 62 92'],
      ['blue', 'M62 94 L76 178 C90 185 130 185 144 178 L158 94'],
      ['blue', 'M84 102 L92 181 M110 104 L110 184 M136 102 L128 181'], ['blue', 'M66 122 C90 130 130 130 153 122'], ['blue', 'M71 148 C92 156 128 156 149 148'],
    ]],
    lens: [230, 186, 'green', [
      ['blue', 'M44 176 L44 14 L150 14 L150 64'], ['blue', 'M44 176 L54 167 L64 176 L74 167 L84 176 L94 167 L104 176 L114 167 L124 176 L134 167 L142 174'],
      ['blue', 'M58 34 L100 34 M58 54 L112 54 M58 74 L96 74 M58 94 L88 94 M58 114 L86 114 M58 134 L94 134 M118 34 L136 34 M126 54 L138 54'],
      ['green', 'M138 74 C164 74 180 92 180 114 C180 138 162 154 140 154 C116 154 100 136 100 114 C100 92 116 74 138 74 Z', -35, 12],
      ['red', ring(140, 114, 41)], ['red', ring(140, 114, 36)],
      ['red', 'M170 143 L176 137 L210 168 C214 174 206 182 200 178 L170 144'],
      ['red', 'M118 104 C120 96 126 91 133 89'],
    ]],
    cake: [220, 190, 'pink', [
      ['orange', 'M82 74 L82 44 L75 50'], ['orange', 'M82 74 L82 43'], ['violet', 'M138 56 C136 66 120 66 120 54 C120 42 137 42 138 54 C139 64 134 70 128 75'],
      ['red', 'M82 36 C75 30 78 22 83 12 C89 22 90 30 82 36'], ['red', 'M129 36 C122 30 125 22 130 12 C136 22 137 30 129 36'],
      ['pink', 'M48 82 L172 82 L172 104 C160 118 150 104 142 112 C132 124 122 106 112 112 C100 122 90 104 80 112 C68 120 56 106 48 106 Z', -35, 7],
      ['blue', ring(110, 82, 63, 10, 180)],
      ['pink', 'M47 84 L47 104 C54 118 66 104 76 112 C88 122 98 104 110 112 C122 122 130 104 142 112 C154 120 164 106 173 104 L173 84'],
      ['blue', 'M47 106 L48 158 C70 172 150 172 172 158 L173 106'], ['green', wave(52, 168, 142, 5, 9)],
      ['blue', 'M28 168 C40 186 180 186 192 168 C180 174 176 170 172 164 M28 168 C36 174 42 170 48 164'],
    ]],
    phone: [150, 190, 'violet', [
      ['yellow', 'M40 30 L110 30 L110 156 L40 156 Z', -40, 11],
      ['violet', 'M44 12 C34 12 32 18 32 26 L32 166 C32 174 36 179 44 179 L106 179 C115 179 118 174 118 166 L118 26 C118 16 114 12 106 12 L42 12'],
      ['violet', 'M66 21 L84 21'], ['red', ring(75, 84, 25, 15)], ['violet', ring(75, 84, 8)], ['violet', ring(75, 84, 2)],
      ['red', 'M53 72 L47 64 M64 67 L60 58 M76 65 L76 55 M88 67 L92 58 M98 73 L104 65'], ['violet', 'M50 120 L100 120 M50 134 L86 134'],
    ]],
    fish: [230, 130, 'blue', [
      ['orange', 'M52 64 C76 32 128 30 162 62 C130 98 78 96 52 64 Z', -35, 8],
      ['blue', 'M166 62 C132 28 78 30 50 64 C80 98 132 98 166 62'], ['blue', 'M162 62 L200 38 C192 54 192 72 200 88 L160 63'],
      ['blue', ring(76, 57, 3.5)], ['blue', 'M94 46 C102 56 102 72 94 82'], ['blue', 'M114 54 C118 58 118 64 114 68 M130 54 C134 58 134 64 130 68'],
      ['blue', ring(34, 42, 4)], ['blue', ring(24, 26, 5.5)], ['blue', wave(20, 216, 114, 4, 8)],
    ]],
    shovel: [150, 190, 'orange', [
      ...turned([
        ['blue', 'M-15 -84 L15 -84 L17 -72 L-17 -72 L-15 -85'], ['blue', 'M-4 -72 L-4 22 M4 -72 L4 22'],
        ['orange', 'M-24 26 L24 26 C26 56 14 78 0 88 C-14 78 -26 56 -24 26 Z', -35, 8],
        ['orange', 'M-25 24 L25 24 C27 56 14 78 0 89 C-14 78 -27 56 -25 23'], ['orange', 'M0 30 L0 70'],
      ], 72, 88, 18),
      ['green', 'M12 176 C30 158 44 168 58 176 M74 178 C92 162 116 162 138 177'],
    ]],
    slope: [230, 160, 'green', [
      ['blue', 'M18 12 C20 56 17 108 20 146 C90 149 150 144 222 147'],
      ['green', 'M30 132 C80 126 130 92 206 22'], ['green', ring(207, 21, 4.5)],
      ['red', 'M30 132 C70 124 104 110 140 108 C168 106 190 107 212 106'], ['red', ring(213, 106, 4.5)],
    ]],
    clock: [170, 170, 'blue', [
      ['yellow', ring(85, 88, 52), -35, 12], ['blue', ring(85, 88, 62)], ['blue', ring(85, 88, 56, 56, 40)],
      ['blue', 'M85 38 L85 48 M135 88 L125 88 M85 138 L85 128 M35 88 L45 88'], ['red', 'M85 88 L85 56'], ['red', 'M85 88 L110 100'], ['red', ring(85, 88, 3)],
      ['blue', 'M48 36 C36 30 24 38 24 50 M122 36 C134 30 146 38 146 50'],
    ]],
    pie: [170, 170, 'orange', (() => {
      const pens = ['red', 'orange', 'yellow', 'green', 'blue', 'violet', 'pink'];
      const at = (a, r) => [85 + Math.cos(a) * r, 85 + Math.sin(a) * r].map((v) => v.toFixed(1)).join(' ');
      const turn = (Math.PI * 2) / 7;
      return [
        ...pens.map((pen, i) => { const a = -Math.PI / 2 + i * turn; return [pen, `M85 85 L${[0, 0.25, 0.5, 0.75, 1].map((f) => at(a + turn * f, 62)).join('L')} Z`, i * 51 - 20, 8]; }),
        ['blue', ring(85, 85, 66)], ...pens.map((_, i) => ['blue', `M85 85 L${at(-Math.PI / 2 + i * turn, 66)}`]),
      ];
    })()],

    /* Portfolio */
    rickshaw: [240, 176, 'green', [
      ['yellow', 'M58 60 C80 38 150 36 178 56 L182 70 L54 72 Z', -35, 8],
      ['green', 'M48 104 L150 104 L154 134 L96 140 C92 122 64 120 54 136 L46 130 Z', 35, 8],
      ['blue', 'M54 72 C56 56 74 42 112 41 C150 40 172 46 180 62 C181 66 182 69 182 72 L52 73'],
      ['blue', 'M54 73 C48 92 45 112 46 132'], ['blue', 'M181 72 L196 106'], ['blue', 'M116 72 L114 103'], ['blue', 'M46 103 L150 103 C154 112 156 124 156 138'],
      ['blue', 'M196 106 C210 108 216 120 214 134 C208 124 188 122 180 140 L102 140'], ['blue', 'M196 106 C184 104 170 106 168 116 L166 139'],
      ['blue', 'M176 92 L190 90 M183 91 L187 104'], ['blue', ring(208, 114, 4)],
      ['blue', ring(74, 146, 19)], ['blue', ring(74, 146, 7)], ['blue', ring(197, 147, 17)], ['blue', ring(197, 147, 6)],
      ['orange', 'M16 167 C80 164 160 170 230 166'],
    ]],
    torch: [180, 190, 'orange', [
      ['orange', 'M88 78 C58 72 52 46 72 26 C74 38 82 38 84 28 C86 18 92 10 102 4 C100 18 114 24 120 40 C126 60 112 76 92 78 Z', -35, 8],
      ['red', 'M86 79 C56 72 50 46 72 25 C74 38 82 38 84 28 C86 18 92 10 103 3 C100 18 114 24 120 40 C126 62 112 77 90 79'],
      ['red', 'M88 76 C78 66 82 56 92 46 C94 56 104 62 96 76'],
      ['green', 'M56 82 L124 82 L116 104 L64 104 Z', 35, 7], ['green', 'M54 81 L126 81 L117 104 L64 104 L54 81'], ['green', 'M72 104 L76 120 L104 120 L108 104'],
      ['green', 'M78 120 L84 184 M102 120 L96 184'], ['green', 'M80 138 L101 138 M82 156 L99 156'],
      ['orange', 'M34 50 L18 46 M42 24 L30 12 M138 26 L150 14 M146 52 L162 50'],
    ]],
    rocket: [210, 190, 'red', [
      ...turned([
        ['orange', 'M-12 52 C-20 70 -8 78 0 96 C8 78 20 70 12 52 Z', 80, 7], ['orange', 'M-12 54 C-22 70 -8 80 0 98 C8 80 22 70 12 54'],
        ['red', 'M-22 10 C-40 22 -42 40 -38 56 L-18 44 Z', -40, 7], ['red', 'M22 10 C40 22 42 40 38 56 L18 44 Z', 40, 7],
        ['blue', 'M0 -76 C-26 -50 -30 0 -18 48 L18 48 C30 0 26 -50 0 -76'], ['red', 'M-22 10 C-42 22 -43 40 -38 57 L-18 44'], ['red', 'M22 10 C42 22 43 40 38 57 L18 44'],
        ['blue', 'M-18 -44 C-6 -40 6 -40 18 -44'], ['blue', ring(0, -16, 10)], ['violet', ring(0, -16, 6)], ['blue', 'M-15 52 L15 52'],
      ], 112, 84, 32),
      ['violet', 'M30 40 L30 54 M23 47 L37 47 M176 124 L176 138 M169 131 L183 131 M58 14 L58 22 M54 18 L62 18'], ['blue', ring(186, 60, 3)],
    ]],
    factory: [240, 180, 'orange', [
      ['blue', 'M178 58 C160 50 168 34 184 40 C184 22 210 20 212 34 C230 26 242 44 226 52 M196 44 C192 38 200 32 205 38 C207 42 203 46 200 44 M200 16 C200 8 212 6 215 13 C224 9 230 18 223 22'],
      ['red', 'M166 64 L188 64 L190 110 L164 110 Z', -35, 7], ['red', 'M164 112 L166 64 L188 64 L191 112'], ['red', 'M166 75 L188 75'],
      ['orange', 'M26 112 L26 84 L62 110 L62 84 L98 110 L98 84 L136 112 L212 112 L212 166 L26 166 Z', -35, 10],
      ['blue', 'M26 168 L26 82 L62 110 L62 82 L98 110 L98 82 L136 111 L213 111 L213 168'],
      ['blue', 'M44 126 L64 126 L64 142 L44 142 L44 125 M80 126 L100 126 L100 142 L80 142 L80 125 M180 126 L198 126 L198 142 L180 142 L180 125'],
      ['blue', 'M126 168 L126 130 C130 124 152 124 156 130 L156 168'], ['blue', 'M10 168 C80 165 160 171 232 167'],
    ]],

    /* Projects */
    mountains: [240, 170, 'green', [
      ['green', 'M14 146 L78 44 L128 128 L150 92 L222 146 Z', -50, 10],
      ['blue', 'M12 148 L78 42 L134 138'], ['blue', 'M112 104 L152 60 L226 148'], ['blue', 'M58 74 L70 82 L78 72 L88 84 L97 74'], ['blue', 'M136 78 L148 84 L156 76 L168 82'],
      ['orange', ring(196, 32, 14)], ['orange', 'M196 10 L196 4 M214 18 L220 12 M220 34 L228 34 M178 16 L172 10'],
      ['red', 'M30 164 C60 156 96 164 92 150 C88 138 122 144 118 130 C116 120 104 118 98 110'], ['red', 'M98 110 L98 86 L114 92 L98 98'],
    ]],
    band: [220, 180, 'red', [
      ['violet', 'M84 50 L136 50 L136 8 L84 8 Z', 35, 9], ['violet', 'M84 128 L136 128 L136 172 L84 172 Z', 35, 9],
      ['blue', 'M82 50 L84 6 M138 50 L136 6 M82 130 L84 174 M138 130 L136 174'],
      ['blue', 'M84 48 L138 48 C148 48 152 54 152 62 L152 118 C152 127 147 132 138 132 L82 132 C72 132 68 127 68 118 L68 62 C68 53 73 48 86 48'],
      ['red', 'M6 92 L74 92 L86 76 L100 112 L114 64 L126 100 L134 92 L214 92'],
    ]],
    suitcase: [220, 180, 'orange', [
      ['orange', 'M30 62 L190 62 L190 158 L30 158 Z', -35, 11],
      ['blue', 'M40 60 L180 60 C188 60 192 64 192 72 L192 150 C192 158 188 161 180 161 L40 161 C32 161 28 158 28 150 L28 72 C28 64 32 60 42 60'],
      ['blue', 'M84 60 L84 44 C84 36 88 34 94 34 L126 34 C132 34 136 36 136 44 L136 60'], ['blue', 'M60 61 L60 160 M160 61 L160 160'],
      ['red', ring(110, 92, 15, 11)], ['green', 'M86 122 L126 116 L130 134 L90 140 L86 121'], ['violet', 'M142 84 L148 96 L134 96 L142 83'],
      ['blue', 'M50 161 L50 170 M170 161 L170 170'],
    ]],

    /* Games */
    type: [64, 52, 'blue', [['orange', 'M10 10 L54 10 L54 40 L10 40 Z', -35, 7], ['blue', 'M14 6 L50 6 C56 6 58 9 58 14 L58 38 C58 44 56 46 50 46 L14 46 C8 46 6 44 6 38 L6 14 C6 8 8 6 15 6'], ['blue', 'M18 35 L26 16 L34 35 M21 29 L31 29'], ['blue', 'M50 24 L50 35 M50 29 C50 21 39 22 39 29 C39 37 50 37 50 29']]],
    run: [64, 52, 'red', [['blue', 'M2 45 C20 43 40 47 62 44'], ['red', ring(20, 18, 7), -35, 6], ['red', ring(20, 18, 8)], ['blue', 'M38 44 L38 26 C39 22 46 22 47 26 L47 44'], ['red', 'M4 32 C6 28 8 25 11 23']]],
    snake: [64, 52, 'green', [['green', 'M6 40 C6 28 20 28 22 36 C24 46 38 46 38 34 C38 22 22 24 22 14 C22 4 44 4 46 14'], ['green', 'M6 44 C14 32 16 36 19 42 C26 52 44 48 42 34 C42 20 28 22 27 15 C28 9 40 9 42 15 C43 19 47 19 47 14'], ['red', ring(56, 28, 4)]]],
    compound: [64, 52, 'violet', [['violet', 'M6 6 L28 6 L28 26 L6 26 Z', -35, 6], ['orange', 'M36 6 L58 6 L58 26 L36 26 Z', 35, 6], ['violet', 'M6 6 L28 6 L28 25 L6 25 L6 5'], ['orange', 'M36 6 L58 6 L58 25 L36 25 L36 5'], ['pink', 'M6 31 L28 31 L28 49 L6 49 L6 30'], ['green', 'M36 31 L58 31 L58 49 L36 49 L36 30'], ['green', 'M36 31 L58 31 L58 49 L36 49 Z', -35, 6]]],
  };

  const ready = {};
  const linesOf = (name) => (ready[name] ??= DRAWINGS[name][3].flatMap(([pen, d, angle, gap, at], s) => {
    const shading = angle != null;
    return (shading ? [shade(d, angle, gap, s + 3)] : d.split(/(?=M)/)).map((part, i) => {
      let pts = sample(part);
      if (at) { const a = (at[2] * Math.PI) / 180; pts = pts.map(([x, y]) => [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a)]); }
      return ink(shading ? `${pen} ink-shade` : pen, shading ? 3.6 : 2.7, pts, s * 7 + i + name.length, { wobble: DRAWINGS[name][0] < 100 ? 0.4 : 0.8 });
    });
  }));

  const sketch = (holder, name, options) => {
    const [w, h] = DRAWINGS[name];
    const svg = node('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false' });
    holder.replaceChildren(svg);
    return draw(svg, linesOf(name), options);
  };

  /* ── On the pages ─────────────────────────────────────────────── */
  // marks:  words that are circled, or run over with a highlighter: [words, 'circle' or 'marker', pen]
  // beside: a drawing in the margin, level with some words or an element: [where, drawing, side, pen for the brace]
  //         The first one on an essay also shows on a phone, under the title.
  // tour:   the pen goes down a list, circles each row and draws what it is about.

  const PAGES = {
    home: {
      strip: '.social-links', // on a phone the margin drawings stand in a row under this
      marks: [['Rishabh Karnawat', 'circle', 'blue'], ['economics, finance, and capital allocation', 'marker', 'marker'], ['children at Riley Hospital', 'marker', 'marker']],
      beside: [['.intro p:nth-of-type(1)', 'gates', 'left', 'violet'], ['.intro p:nth-of-type(2)', 'chart', 'right', 'green'], ['.intro p:nth-of-type(3)', 'heart', 'left', 'red']],
      tour: ['.wander', '.wander-link', ['pen', 'bubbles', 'crane', 'sapling', 'car', 'gamepad', 'marks']],
    },
    writings: { tour: ['.item-list', '.item', ['tangle', 'bulb', 'lens', 'cake']] },
    portfolio: { tour: ['.item-list', '.item', ['rickshaw', 'torch', 'rocket', 'factory']] },
    x: { marks: [['people behind big ideas', 'marker', 'marker']], beside: [['.page-header', 'bubbles', 'right']] },
    projects: { beside: [['.page-header', 'crane', 'right']] },
    provisioned: { marks: [['someday hope to own', 'marker', 'marker']], beside: [['.page-header', 'car', 'right']] },

    india: { marks: [['power, infra, pharma, and finance', 'marker', 'marker'], ['+21.01%', 'circle', 'green']], beside: [['.page-header', 'rickshaw', 'right']] },
    usa: { below: 'torch' },
    startups: { below: 'rocket' },
    business: { below: 'factory' },

    iub: { marks: [['Play', 'circle', 'red'], ['whole Indiana University Bloomington campus', 'marker', 'marker'], ['four missions', 'circle', 'blue']], beside: [['.project-page-header', 'gates', 'right']] },
    trailmark: { marks: [['all 63 US National Parks', 'marker', 'marker'], ['passport metaphor', 'circle', 'red']], beside: [['.project-page-header', 'mountains', 'right']] },
    whoop: { marks: [['you just ask Claude in plain language', 'marker', 'marker'], ['four tools', 'circle', 'red']], beside: [['.project-page-header', 'band', 'right']] },
    roevela: { marks: [['almost nobody sees it', 'marker', 'marker'], ['eight trips', 'circle', 'blue']], beside: [['.project-page-header', 'suitcase', 'right']] },

    'the-unbearable-anxiety-of-being-just': {
      marks: [['being exceptional no longer appears to be an aspiration', 'marker', 'marker'], ['The word just carries an unintended confession', 'marker', 'marker'], ['not excess, but enough', 'circle', 'red'], ['a life need not be extraordinary to be meaningful', 'marker', 'marker']],
      beside: [['.writing-article-header', 'tangle', 'right'], ['Through screens that never sleep', 'phone', 'left', 'violet']],
    },
    'the-talent-we-waste': {
      marks: [['most of the children who fall short will not fail for want of talent', 'marker', 'marker'], ['He calls it capitalization', 'circle', 'blue'], ['If talent is spread evenly but opportunity is not', 'marker', 'marker'], ['we already know how', 'circle', 'red']],
      beside: [['.writing-article-header', 'bulb', 'right'], ['fishing in the same old ponds', 'fish', 'left', 'blue']],
    },
    'everywhere-except-the-income-statement': {
      marks: [['AI is everywhere except in the incoming macroeconomic data', 'marker', 'marker'], ['about 95 percent saw no measurable impact on profit and loss', 'marker', 'marker'], ['It bent the slope', 'circle', 'red']],
      beside: [['.writing-article-header', 'lens', 'right'], ['Those companies are selling shovels', 'shovel', 'left', 'orange'], ['It bent the slope', 'slope', 'right', 'green']],
    },
    '19-things-that-feel-true-enough-to-keep': {
      marks: [['I turn 19 today', 'circle', 'pink'], ['something to add, not something to prove', 'marker', 'marker'], ['Life has seven slices', 'circle', 'orange'], ['Curiosity is the common thread', 'marker', 'marker'], ['Action creates information', 'circle', 'blue'], ['Ask them out', 'circle', 'red']],
      beside: [['.writing-article-header', 'cake', 'right'], ['Everything runs on its own clock', 'clock', 'left', 'blue'], ['Life has seven slices', 'pie', 'right', 'orange'], ['Ask them out', 'heart', 'left', 'red']],
    },
  };

  let page; let container; let under; let over;

  // The rectangles of some words, or of an element's text, inside the container
  const textRange = (words) => {
    const walk = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const at = walk.currentNode.data.indexOf(words);
      if (at < 0) continue;
      const range = document.createRange(); range.setStart(walk.currentNode, at); range.setEnd(walk.currentNode, at + words.length);
      if (range.getClientRects().length) return range;
    }
    return null;
  };
  const rangeOf = (el) => { const range = document.createRange(); range.selectNodeContents(el); return range; };
  const rects = (range) => {
    const o = container.getBoundingClientRect();
    return [...range.getClientRects()].map((r) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }));
  };
  const around = (list) => {
    const x = Math.min(...list.map((r) => r.x)); const y = Math.min(...list.map((r) => r.y));
    return { x, y, w: Math.max(...list.map((r) => r.x + r.w)) - x, h: Math.max(...list.map((r) => r.y + r.h)) - y };
  };

  const circle = (r, pen, seed = 1) => {
    const rx = r.w / 2 + 10; const ry = r.h / 2 + 5; const e = Math.max(0.5, 0.95 - (rx / ry) * 0.05); // long words get a flatter loop
    const bow = (v) => Math.sign(v) * Math.abs(v) ** e;
    const pts = Array.from({ length: 40 }, (_, i) => {
      const a = -2.3 + (i / 39) * Math.PI * 2.22; const out = 0.97 + i * 0.0036; const c = bow(Math.cos(a));
      return [r.x + r.w / 2 + c * rx * (1 + i * 0.0009), r.y + r.h / 2 + bow(Math.sin(a)) * ry * out - c * Math.min(3, r.w * 0.015)];
    });
    return [ink(pen, 2.2, sample(through(pts)), seed)];
  };
  const marker = (list, pen, seed) => list.map((r, i) => ink(pen, r.h * 0.92, sample(`M${r.x - 3} ${r.y + r.h / 2 + 1} L${r.x + r.w + 3} ${r.y + r.h / 2 - 0.5}`), seed + i, { flat: true, wobble: 1 }));
  const brace = (r, side, pen) => {
    const k = side === 'left' ? -1 : 1; const x = (side === 'left' ? r.x : r.x + r.w) + k * 14; const end = r.y + r.h; const mid = r.y + r.h / 2;
    return [ink(pen, 2.2, sample(`M${x} ${r.y} C${x + k * 9} ${r.y} ${x + k * 2} ${mid - 5} ${x + k * 13} ${mid} C${x + k * 2} ${mid + 5} ${x + k * 9} ${end} ${x} ${end}`), r.h)];
  };

  // Everything that has to be put in place again when the page changes size
  const placed = [];
  let queue = Promise.resolve();
  const onSight = (el, run) => {
    new IntersectionObserver((seen, watcher) => { if (seen.some((s) => s.isIntersecting)) { watcher.disconnect(); run(); } }, { rootMargin: '0px 0px -12% 0px' }).observe(el);
  };

  const addMark = ([words, kind, pen], i) => {
    let range = textRange(words); if (!range) return;
    const g = (kind === 'circle' ? over : under).appendChild(node('g')); let drawn = false;
    const put = (options) => {
      g.replaceChildren();
      if (!range.startContainer.isConnected || range.collapsed) range = textRange(words); // the page has written its text again
      const list = range ? rects(range) : []; if (!list.length) return null;
      if (kind === 'circle' && list.length === 1) return draw(g, circle(around(list), pen, i + 2), options);
      under.append(g); // words that run over two lines are highlighted instead
      return draw(g, marker(list, 'marker', i), options);
    };
    placed.push(() => { if (drawn) put({ now: true }); });
    onSight(range.startContainer.parentElement, () => { queue = queue.then(() => { drawn = true; return put({ pace: 1.3 }); }); });
  };

  const addBeside = ([where, name, side, pen], i) => {
    const el = where[0] === '.' ? container.querySelector(where) : null;
    const range = el ? null : textRange(where);
    if (!el && !range) return;
    const block = el || range.startContainer.parentElement.closest('p, li, h2');
    const [w, h] = DRAWINGS[name];
    const holder = document.createElement('div');
    holder.className = 'sketch'; holder.setAttribute('aria-hidden', 'true');
    container.append(holder);
    const g = under.appendChild(node('g')); let drawn = false;
    const strip = page.strip && container.querySelector('.strip');
    // With no margin to draw in, the first drawing goes under an essay's title, or at the end of any other page
    const moves = strip || (i === 0 && el);

    const put = (now) => {
      const o = container.getBoundingClientRect(); const box = block.getBoundingClientRect();
      const room = (side === 'left' ? box.left : document.documentElement.clientWidth - box.right) - (pen ? 36 : 24) - 28;
      const fits = room >= 120;
      holder.classList.toggle('sketch--below', !fits);
      holder.hidden = !fits && !moves;
      if (fits || !moves) { if (holder.parentNode !== container) container.append(holder); }
      else if (strip) { if (holder.parentNode !== strip) strip.append(holder); }
      else if (where.startsWith('.writing')) { if (holder.previousElementSibling !== block) block.after(holder); }
      const width = fits ? Math.min(w, room) : strip ? 92 : w * 0.8; const height = (width * h) / w;
      holder.style.cssText = `width:${width}px;height:${height}px`;
      g.replaceChildren();
      if (!fits) return;
      const r = el ? { x: box.left - o.left, y: box.top - o.top, w: box.width, h: box.height } : around(rects(range));
      const mid = r.y + r.h / 2; const edge = { x: box.left - o.left, w: box.width, y: el ? r.y + 3 : mid - 34, h: el ? r.h - 6 : 68 };
      holder.style.left = `${side === 'left' ? edge.x - (pen ? 36 : 24) - width : edge.x + edge.w + (pen ? 36 : 24)}px`;
      holder.style.top = `${mid - height / 2}px`;
      if (pen && drawn) draw(g, brace(edge, side, pen), { now });
    };
    put(true);
    placed.push(() => put(true));
    onSight(block, () => setTimeout(() => { drawn = true; put(false); if (!holder.hidden) sketch(holder, name, { pace: 1.15 }); }, still ? 0 : 500 + i * 450));
  };

  const addTour = ([listAt, rowAt, names]) => {
    const list = container.querySelector(listAt); const rows = [...container.querySelectorAll(rowAt)];
    if (!rows.length) return;
    const stage = document.createElement('div');
    stage.className = 'tour'; stage.setAttribute('aria-hidden', 'true');
    list.append(stage);
    let at = -1; let g = null; let turn = 0; let taken = false; let inView = false;

    const ring = (options) => {
      const r = around(rects(rangeOf(rows[at].querySelector('.wander-word, .item-title'))));
      if (rowAt === '.wander-link') { r.x -= 11; r.w += 11; } // the dot goes inside the circle too
      return draw(g, circle(r, DRAWINGS[names[at]][2], at + 2), options);
    };
    const fade = (el) => { el.classList.add('is-going'); setTimeout(() => el.remove(), 300); };

    const show = (i) => {
      if (i === at) return;
      at = i; turn += 1; const mine = turn;
      if (g) fade(g);
      [...stage.children].forEach(fade);
      g = over.appendChild(node('g'));
      const holder = stage.appendChild(document.createElement('div'));
      const [w, h] = DRAWINGS[names[i]];
      holder.style.aspectRatio = `${w} / ${h}`; holder.style.width = `${(w / 240) * 100}%`;
      Promise.all([ring({ pace: 1.3 }), sketch(holder, names[i], { pace: 1.25 })]).then(() => setTimeout(() => next(mine), 2600));
    };
    const next = (mine) => {
      if (taken || still || mine !== turn) return;
      if (document.hidden || !inView) { setTimeout(() => next(mine), 800); return; }
      show((at + 1) % rows.length);
    };

    rows.forEach((row, i) => ['pointerenter', 'focus'].forEach((type) => row.addEventListener(type, (event) => {
      if (event.pointerType === 'touch') return;
      taken = true; show(i);
    })));
    placed.push(() => { if (g && at >= 0) { g.replaceChildren(); ring({ now: true }); } });
    new IntersectionObserver((seen) => { inView = seen[seen.length - 1].isIntersecting; }).observe(list);
    setTimeout(() => { if (at < 0) show(0); }, still ? 0 : 1500);
  };

  // Point at a card and its name is circled
  const PENS = ['blue', 'red', 'green', 'orange', 'violet', 'pink'];
  const addHover = () => {
    let on = null; let g = null; let count = 0;
    const off = () => { if (g) { const old = g; old.classList.add('is-going'); setTimeout(() => old.remove(), 300); } g = null; on = null; };
    container.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      const card = event.target.closest('.project-card, .tweet-card, .provisioned-grid-item');
      if (card === on) return;
      off();
      if (!card) return;
      on = card; count += 1;
      g = over.appendChild(node('g'));
      draw(g, circle(around(rects(rangeOf(card.querySelector('.project-card-title, .tweet-card-title, .provisioned-item-title')))), PENS[count % 6], count), { pace: 1.4 });
    });
    container.addEventListener('pointerleave', off);
  };

  const start = () => {
    page = PAGES[document.body.dataset.pens]; container = document.querySelector('.container');
    if (!page || !container) return;
    [under, over] = ['pen-layer', 'pen-layer pen-layer--over'].map((name) => container.appendChild(node('svg', { class: name, 'aria-hidden': 'true', focusable: 'false' })));
    if (page.strip) { const strip = document.createElement('div'); strip.className = 'strip'; container.querySelector(page.strip).after(strip); }
    (page.marks || []).forEach(addMark);
    (page.beside || []).forEach(addBeside);
    if (page.below) {
      const holder = container.appendChild(document.createElement('div'));
      holder.className = 'sketch sketch--below'; holder.style.cssText = `width:${DRAWINGS[page.below][0]}px;height:${DRAWINGS[page.below][1]}px`;
      sketch(holder, page.below);
    }
    // the list of essays arrives a moment later, so it waits for its rows
    if (page.tour) {
      const list = container.querySelector(page.tour[0]);
      if (list.querySelector(page.tour[1])) addTour(page.tour);
      else new MutationObserver((_, watcher) => { watcher.disconnect(); addTour(page.tour); }).observe(list, { childList: true });
    }
    addHover();
    new ResizeObserver(() => placed.forEach((put) => put())).observe(container);
    window.addEventListener('resize', () => placed.forEach((put) => put()));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // The games and the quotes open over the page and have a drawing of their own
  window.Pens = {
    fill(root) { root.querySelectorAll('[data-sketch]').forEach((el) => sketch(el, el.dataset.sketch)); },
  };
})();

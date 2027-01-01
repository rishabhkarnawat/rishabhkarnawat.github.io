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
      time: (n * 2.5) / (width > 3.5 ? 1500 : 560) + 0.05,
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
  const wave = (x0, x1, y, r, turns) => through(Array.from({ length: turns * 2 + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / (turns * 2), y + (i % 2 ? r : -r)]));
  const turned = (strokes, x, y, angle) => strokes.map((s) => [...s.slice(0, 2), s[2] ?? null, s[3] ?? null, [x, y, angle]]);
  const mirrored = (strokes, width) => strokes.map((s) => [s[0], s[1].replace(/([ML]|C|,| |^)(-?[\d.]+) (-?[\d.]+)/g, (_, c, x, y) => `${c}${width - x} ${y}`), ...s.slice(2)]);

  const TOWER = [
    ['ink', 'M72 172 L71 76 M102 172 L101 76'],
    ['ink', 'M66 76 L66 50 L75 50 L75 59 L82 59 L82 50 L91 50 L91 59 L98 59 L98 50 L107 50 L107 76 L65 76'],
    ['ink', 'M79 172 L79 142 C79 128 94 128 94 142 L94 172'],
    ['ink', 'M82 108 L82 90 L91 90 L91 108 L82 108'],
    ['ink', 'M71 108 L62 108 L62 100 L53 100 L53 108 L44 108 L44 100 L34 100 L34 172'],
    ['ink', 'M44 172 L44 146 C45 130 61 130 62 146 L62 172'],
    ['ink', 'M75 122 L82 122 M90 84 L97 84 M75 96 L79 96 M38 122 L46 122 M58 118 L66 118'],
  ];

  const DRAWINGS = {
    /* Home */
    hoop: [240, 180, 'orange', [
      ['orange', 'M78 60 C78 42 64 28 46 28 C28 28 14 42 14 60 C14 78 28 92 46 92 C64 92 78 78 78 60 Z', -35, 7],
      ['ink', ring(46, 60, 32)], ['ink', 'M46 28 L46 92'], ['ink', 'M14 60 L78 60'], ['ink', 'M23 37 C38 50 38 71 23 83'], ['ink', 'M69 37 C54 50 54 71 69 83'],
      ['ink', 'M6 172 C6 156 8 142 13 128 M18 118 C20 113 23 109 26 105'],
      ['blue', 'M96 12 L226 11 L226 90 L97 91 L96 11'], ['blue', 'M138 42 L184 42 L184 80 L138 80 L138 41'],
      ['red', ring(161, 96, 35, 8, 0)],
      ['ink', 'M127 99 L140 148 M144 103 L150 152 M161 104 L161 153 M178 103 L172 152 M195 99 L182 148'], ['ink', 'M131 116 C146 124 176 124 191 116 M136 133 C150 140 172 140 186 133'],
    ]],
    heli: [244, 160, 'red', [
      ['red', 'M90 86 L214 92 C214 108 204 116 188 116 L118 116 C102 114 92 102 90 86 Z', -35, 7], ['red', 'M20 62 L90 72 L92 90 L24 72 Z', -35, 7],
      ['ink', 'M90 72 C98 50 126 42 154 43 C190 46 214 72 216 96 C216 110 204 117 188 117 L118 117 C98 115 88 98 90 70'],
      ['ink', 'M91 70 L20 59'], ['ink', 'M93 92 L24 72'], ['ink', 'M24 73 L8 32 L24 31 L36 62'], ['ink', ring(15, 48, 13)], ['ink', 'M15 36 L15 60 M4 48 L26 48'],
      ['blue', 'M164 51 C188 56 203 74 205 88 L166 88 L164 50'], ['blue', 'M116 58 L148 57 L150 88 L116 88 L116 57'],
      ['green', 'M133 64 L133 82 M124 73 L142 73'],
      ['ink', 'M140 43 L140 24 M130 43 L150 43'], ['ink', 'M32 22 C90 17 190 18 240 23'], ['ink', 'M34 26 C90 24 190 24 238 27'],
      ['ink', 'M120 117 L112 138 M178 117 L186 138'], ['ink', 'M88 139 L206 138 C214 138 218 134 220 127'],
    ]],
    gates: [240, 186, 'ink', [
      ['orange', 'M8 96 C0 70 22 48 42 58 C48 34 78 34 84 54 L72 104 L30 106 Z', -35, 8],
      ['green', 'M232 96 C240 70 218 48 198 58 C192 34 162 34 156 54 L168 104 L210 106 Z', 35, 8],
      ...TOWER, ...mirrored(TOWER, 240),
      ['ink', 'M108 174 C112 158 116 146 117 132'], ['ink', 'M132 174 C128 158 125 146 124 132'],
      ['ink', 'M12 175 C60 172 90 177 106 175'], ['ink', 'M134 175 C170 173 200 177 230 174'],
    ]],
    chart: [240, 180, 'green', [
      ['blue', 'M16 12 C18 60 15 120 18 166 C80 169 160 164 232 167'],
      ...[[40, 118, 30, 'red'], [68, 104, 34, 'green'], [96, 108, 26, 'red'], [124, 80, 42, 'green'], [152, 62, 40, 'green'], [180, 70, 24, 'red'], [208, 32, 46, 'green']].flatMap(([x, y, h, pen]) => [
        [pen, `M${x} ${y - 13} L${x} ${y}`], [pen, `M${x - 8} ${y} L${x + 8} ${y} L${x + 8} ${y + h} L${x - 8} ${y + h} L${x - 8} ${y - 1}`],
        [pen, `M${x - 8} ${y} L${x + 8} ${y} L${x + 8} ${y + h} L${x - 8} ${y + h} Z`, -35, 7], [pen, `M${x} ${y + h} L${x} ${y + h + 12}`]]),
    ]],

    /* The seven words */
    pen: [240, 180, 'blue', [
      ['blue', through([[12, 150], [22, 124], [28, 151], [39, 133], [44, 151], [55, 122], [62, 151], [72, 137], [77, 150], [92, 143]])],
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
    megaphone: [240, 176, 'red', [
      ['red', 'M70 76 L176 24 L176 148 L70 102 Z', -35, 9],
      ['ink', 'M70 76 L176 24'], ['ink', 'M70 103 L176 149'], ['ink', ring(178, 86, 13, 62)], ['ink', 'M70 75 L70 104'], ['ink', 'M70 76 L42 78 L42 101 L70 103'],
      ['ink', 'M84 109 L95 154 L117 154 L108 120'], ['ink', 'M95 64 L95 114'],
      ['orange', 'M204 62 L226 50 M209 86 L236 86 M204 110 L226 122'],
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
      ['ink', 'M180 148 L222 148 L222 175 L180 175 Z', -38, 7], ['ink', 'M180 175 L180 147 L222 148 L222 175'],
    ]],
    bull: [220, 190, 'ink', [
      ['red', 'M74 64 C92 54 128 54 146 64 L150 90 C146 112 138 128 132 134 L88 134 C80 124 74 110 70 90 Z', -35, 8],
      ['orange', 'M74 62 C50 60 32 46 26 14 C12 40 20 78 68 86 Z', 35, 7], ['orange', 'M146 62 C170 60 188 46 194 14 C208 40 200 78 152 86 Z', -35, 7],
      ['ink', 'M75 62 C50 60 32 46 26 13 C12 40 20 78 69 87'], ['ink', 'M145 62 C170 60 188 46 194 13 C208 40 200 78 151 87'],
      ['ink', 'M74 63 C92 53 128 53 146 63 L151 88 C147 112 139 130 134 152 C130 168 90 168 86 152 C81 130 73 112 69 88 L75 62'],
      ['ink', 'M68 90 C52 90 42 96 35 107 C50 113 64 108 73 100'], ['ink', 'M152 90 C168 90 178 96 185 107 C170 113 156 108 147 100'],
      ['ink', 'M82 90 L102 100 M138 90 L118 100'], ['ink', ring(94, 104, 3)], ['ink', ring(126, 104, 3)],
      ['ink', 'M84 138 C96 130 124 130 136 138'], ['ink', ring(100, 149, 4)], ['ink', ring(120, 149, 4)], ['orange', 'M101 159 C98 180 122 180 119 159'],
      ['ink', 'M92 57 L99 74 L106 58 L113 74 L121 58 L127 72 L130 58'], ['blue', 'M78 156 L58 168 M80 166 L66 180 M142 156 L162 168 M140 166 L154 180'],
    ]],
    car: [244, 130, 'red', [
      ['red', 'M18 60 L74 52 L160 52 L226 62 L228 84 L206 90 C202 64 162 64 158 92 L84 92 C80 64 40 64 34 90 L18 88 Z', -30, 7],
      ['ink', 'M37 95 L18 93 L13 62 L22 54 C46 52 60 48 74 38 C88 27 104 22 124 22 C140 24 148 38 160 50 C188 51 214 55 228 61 L232 84 L224 93 L206 95'],
      ['ink', 'M82 97 L160 97'], ['ink', 'M35 95 C36 66 82 66 83 97'], ['ink', 'M159 97 C160 66 206 66 207 95'],
      ['blue', 'M80 47 C92 34 106 30 122 30 C134 32 142 41 149 49 L80 48'], ['blue', 'M117 30 L115 48'],
      ['ink', 'M112 51 L112 92 M152 52 C155 66 153 80 149 92'], ['ink', 'M119 61 L132 61'], ['ink', 'M172 51 L180 42 L196 44 L199 53'], ['ink', 'M16 57 L10 43 L34 44'],
      ['orange', 'M221 65 L230 65 L231 75 L221 74 L221 64'],
      ['ink', ring(59, 96, 20)], ['ink', ring(59, 96, 11)], ['ink', ring(183, 96, 20)], ['ink', ring(183, 96, 11)],
      ['ink', 'M59 86 L59 106 M50 91 L68 101 M50 101 L68 91 M183 86 L183 106 M174 91 L192 101 M174 101 L192 91'],
      ['ink', 'M2 118 C70 115 160 121 242 117'], ['ink', 'M10 92 L2 90 M8 100 L0 101'],
    ]],
    gamepad: [240, 170, 'green', [
      ['ink', 'M120 58 C118 44 136 40 131 26 C127 14 142 8 156 14'],
      ['blue', 'M66 62 C90 54 150 54 174 62 C200 66 214 96 220 128 C222 152 200 156 186 140 C176 126 168 120 156 120 L84 120 C72 120 64 126 54 140 C40 156 18 152 20 128 C26 96 40 66 66 62 Z', -38, 9],
      ['ink', 'M68 61 C90 54 150 54 172 61 C200 66 214 96 220 128 C224 152 202 158 186 140 C176 126 168 120 156 120 L84 120 C72 120 64 126 54 140 C38 158 16 152 20 128 C26 96 40 66 70 60'],
      ['ink', 'M62 76 L72 76 L72 86 L82 86 L82 96 L72 96 L72 106 L62 106 L62 96 L52 96 L52 86 L62 86 L62 75'],
      ['red', ring(182, 91, 5.5)], ['green', ring(170, 79, 5.5)], ['orange', ring(170, 103, 5.5)], ['yellow', ring(158, 91, 5.5)],
      ['ink', 'M106 84 L114 84 M126 84 L134 84'],
    ]],
    marks: [220, 170, 'orange', [
      ...[0, 78].flatMap((x) => {
        const d = `M${x + 28} 62 L${x + 28} 106 L${x + 76} 106 L${x + 76} 62 L${x + 54} 62 C${x + 54} 46 ${x + 60} 36 ${x + 76} 32 L${x + 72} 12 C${x + 42} 18 ${x + 28} 36 ${x + 28} 62`;
        return [[x ? 'blue' : 'orange', `${d} Z`, x ? 35 : -35, 8], ['ink', d]];
      }),
      ['ink', wave(28, 186, 130, 4, 10)], ['ink', wave(30, 128, 150, 4, 6)],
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
    jersey: [200, 190, 'blue', [
      ['red', 'M48 28 L14 64 L40 88 L52 72 Z', 30, 7], ['red', 'M152 28 L186 64 L160 88 L148 72 Z', -30, 7], ['red', 'M52 160 L148 160 L148 176 L52 176 Z', -35, 7],
      ['ink', 'M70 18 L47 27 L13 63 L40 89 L52 75 L50 177 L150 177 L148 75 L160 89 L187 63 L153 27 L130 18'], ['ink', 'M70 18 C78 40 122 40 130 18'], ['ink', 'M64 21 C74 50 126 50 136 21'],
      ['ink', 'M52 160 L149 160'],
      ...[0, 1.6].flatMap((o) => [['blue', `M${70 + o} 84 L${84 + o} 72 L${84 + o} 142`], ['blue', `M${68 + o} 143 L${100 + o} 143`], ['blue', `M${134 + o} 94 C${134 + o} 68 ${108 + o} 68 ${108 + o} 92 C${108 + o} 114 ${134 + o} 114 ${134 + o} 92 L${134 + o} 122 C${134 + o} 148 ${112 + o} 148 ${108 + o} 132`]]),
    ]],
    phone: [150, 190, 'ink', [
      ['yellow', 'M40 30 L110 30 L110 156 L40 156 Z', -40, 11],
      ['ink', 'M44 12 C34 12 32 18 32 26 L32 166 C32 174 36 179 44 179 L106 179 C115 179 118 174 118 166 L118 26 C118 16 114 12 106 12 L42 12'],
      ['ink', 'M66 21 L84 21'], ['red', ring(75, 84, 25, 15)], ['ink', ring(75, 84, 8)], ['ink', ring(75, 84, 2)],
      ['red', 'M53 72 L47 64 M64 67 L60 58 M76 65 L76 55 M88 67 L92 58 M98 73 L104 65'], ['ink', 'M50 120 L100 120 M50 134 L86 134'],
    ]],
    fish: [230, 130, 'blue', [
      ['orange', 'M52 66 C76 36 128 34 162 64 C130 98 78 96 52 66 Z', -35, 8],
      ['ink', 'M166 64 C132 32 78 34 50 66 C80 98 132 98 166 64'], ['ink', 'M162 64 L204 36 C194 54 194 74 204 92 L160 65'],
      ['ink', 'M84 44 L92 20 L103 37 L113 18 L122 37 L134 22 L142 46'], ['ink', 'M100 91 L106 106 L120 90'],
      ['ink', 'M68 56 L80 60'], ['ink', ring(76, 64, 3)], ['ink', 'M94 48 C102 58 102 74 94 84'], ['ink', 'M114 56 C118 60 118 66 114 70 M130 56 C134 60 134 66 130 70'],
      ['red', 'M30 2 L30 58 C30 76 50 76 51 62 L44 67'], ['blue', wave(20, 216, 118, 4, 8)],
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
      ['ink', 'M78 24 L78 8 L93 8 L93 24 M70 8 L101 8'], ['ink', 'M129 40 L138 30 L146 38 L138 47'],
    ]],
    pie: [170, 170, 'orange', (() => {
      const pens = ['red', 'yellow', 'blue', 'orange', 'green', 'ink', 'orange'];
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
        ['blue', 'M-18 -44 C-6 -40 6 -40 18 -44'], ['blue', ring(0, -16, 10)], ['ink', ring(0, -16, 6)], ['blue', 'M-15 52 L15 52'],
      ], 112, 84, 32),
      ['ink', 'M30 40 L30 54 M23 47 L37 47 M176 124 L176 138 M169 131 L183 131 M58 14 L58 22 M54 18 L62 18'], ['blue', ring(186, 60, 3)],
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
      ['ink', 'M84 50 L136 50 L136 8 L84 8 Z', 35, 9], ['ink', 'M84 128 L136 128 L136 172 L84 172 Z', 35, 9],
      ['blue', 'M82 50 L84 6 M138 50 L136 6 M82 130 L84 174 M138 130 L136 174'],
      ['blue', 'M84 48 L138 48 C148 48 152 54 152 62 L152 118 C152 127 147 132 138 132 L82 132 C72 132 68 127 68 118 L68 62 C68 53 73 48 86 48'],
      ['red', 'M6 92 L74 92 L86 76 L100 112 L114 64 L126 100 L134 92 L214 92'],
    ]],
    suitcase: [220, 180, 'orange', [
      ['orange', 'M30 62 L190 62 L190 158 L30 158 Z', -35, 11],
      ['blue', 'M40 60 L180 60 C188 60 192 64 192 72 L192 150 C192 158 188 161 180 161 L40 161 C32 161 28 158 28 150 L28 72 C28 64 32 60 42 60'],
      ['blue', 'M84 60 L84 44 C84 36 88 34 94 34 L126 34 C132 34 136 36 136 44 L136 60'], ['blue', 'M60 61 L60 160 M160 61 L160 160'],
      ['red', ring(110, 92, 15, 11)], ['green', 'M86 122 L126 116 L130 134 L90 140 L86 121'], ['ink', 'M142 84 L148 96 L134 96 L142 83'],
      ['blue', 'M50 161 L50 170 M170 161 L170 170'],
    ]],

    /* IUB Simulator */
    bike: [224, 138, 'red', [
      ['ink', ring(50, 90, 37)], ['ink', ring(174, 90, 37)], ['ink', ring(50, 90, 5)], ['ink', ring(174, 90, 5)],
      ['ink', 'M50 54 L50 126 M14 90 L86 90 M25 65 L75 115 M25 115 L75 65 M174 54 L174 126 M138 90 L210 90 M149 65 L199 115 M149 115 L199 65'],
      ['red', 'M104 90 L86 38'], ['red', 'M88 47 L148 42'], ['red', 'M152 56 L104 90'], ['red', 'M104 90 L50 90 L87 46'], ['red', 'M146 30 L153 56 L174 90'],
      ['red', 'M105 91 L88 40 M89 49 L149 44 M153 58 L106 92'],
      ['ink', 'M70 36 C80 31 94 32 102 37 L78 40 L70 36'], ['ink', 'M146 31 C154 23 172 25 172 37 C172 46 163 48 158 44'],
      ['blue', ring(104, 90, 9)], ['ink', 'M104 90 L112 106 M106 107 L119 105'],
      ['orange', 'M4 131 C70 128 150 134 220 130'],
    ]],
    jetpack: [190, 200, 'orange', turned([
      ['orange', 'M-38 32 C-46 52 -35 60 -30 82 C-25 60 -14 52 -22 32 Z', 80, 7], ['orange', 'M38 32 C46 52 35 60 30 82 C25 60 14 52 22 32 Z', 80, 7],
      ['red', 'M-38 32 C-46 52 -35 60 -30 84 C-25 60 -14 52 -22 32 M38 32 C46 52 35 60 30 84 C25 60 14 52 22 32'],
      ['blue', 'M-15 26 L-13 74 L-3 74 L0 38 L4 74 L14 74 L15 26 Z', 35, 7], ['red', 'M-18 -28 L18 -28 L16 26 L-16 26 Z', -35, 7],
      ['ink', 'M-16 26 L-13 66 L-17 78 L-2 78 L0 40 L3 78 L18 78 L13 66 L16 26'], ['ink', 'M-18 -29 L18 -29 L16 27 L-16 27 L-19 -30'],
      ['ink', 'M-39 -22 C-39 -34 -21 -34 -21 -22 L-22 23 L-38 23 L-39 -24'], ['ink', 'M39 -22 C39 -34 21 -34 21 -22 L22 23 L38 23 L39 -24'],
      ['ink', 'M-36 23 L-40 32 L-20 32 L-24 23 M36 23 L40 32 L20 32 L24 23 M-38 -8 L-22 -8 M22 -8 L38 -8'],
      ['ink', ring(0, -48, 16)], ['ink', 'M-16 -50 C-16 -70 16 -70 16 -50 C8 -58 -8 -58 -16 -50'], ['ink', 'M-5 -33 L-5 -29 M5 -33 L5 -29'],
      ['ink', 'M-20 -28 C-38 -44 -56 -28 -50 -2 M20 -28 C38 -44 56 -28 50 -2'], ['ink', ring(-49, 3, 5)], ['ink', ring(49, 3, 5)],
      ['ink', 'M-66 -40 L-66 -18 M-60 -58 L-60 -46 M66 -40 L66 -18 M60 -58 L60 -46'],
    ], 98, 92, 17)],
    goal: [200, 184, 'yellow', [
      ['yellow', 'M102 176 L102 122'], ['yellow', 'M44 122 L160 122'], ['yellow', 'M44 123 L43 14'], ['yellow', 'M160 123 L161 14'], ['yellow', 'M104 176 L104 122 M44 125 L160 125 M46 122 L46 16 M158 122 L158 16'],
      ['orange', 'M72 84 C78 54 108 40 138 48 C132 78 102 94 72 84 Z', -35, 7], ['ink', 'M71 85 C77 54 108 39 139 47 C133 78 102 95 71 85'],
      ['ink', 'M94 73 L116 59 M97 65 L102 73 M104 61 L109 69 M111 56 L116 65'], ['ink', 'M80 62 C88 66 90 76 88 86 M122 46 C122 56 126 64 132 68'],
      ['ink', 'M58 104 L50 112 M70 108 L64 118 M52 92 L42 98'],
      ['green', 'M14 178 L20 168 L24 178 L30 166 L36 178 L44 168 L48 178 M150 178 L156 167 L162 178 L168 166 L174 178 L180 168 L186 178'], ['green', 'M8 180 C60 177 140 183 194 179'],
    ]],

    /* Games */
    type: [64, 52, 'blue', [['orange', 'M10 10 L54 10 L54 40 L10 40 Z', -35, 7], ['blue', 'M14 6 L50 6 C56 6 58 9 58 14 L58 38 C58 44 56 46 50 46 L14 46 C8 46 6 44 6 38 L6 14 C6 8 8 6 15 6'], ['blue', 'M18 35 L26 16 L34 35 M21 29 L31 29'], ['blue', 'M50 24 L50 35 M50 29 C50 21 39 22 39 29 C39 37 50 37 50 29']]],
    run: [64, 52, 'red', [['blue', 'M2 45 C20 43 40 47 62 44'], ['red', ring(20, 18, 7), -35, 6], ['red', ring(20, 18, 8)], ['blue', 'M38 44 L38 26 C39 22 46 22 47 26 L47 44'], ['red', 'M4 32 C6 28 8 25 11 23']]],
    snake: [64, 52, 'green', [['green', 'M6 40 C6 28 20 28 22 36 C24 46 38 46 38 34 C38 22 22 24 22 14 C22 4 44 4 46 14'], ['green', 'M6 44 C14 32 16 36 19 42 C26 52 44 48 42 34 C42 20 28 22 27 15 C28 9 40 9 42 15 C43 19 47 19 47 14'], ['red', ring(56, 28, 4)]]],
    compound: [64, 52, 'orange', [['blue', 'M6 6 L28 6 L28 26 L6 26 Z', -35, 6], ['orange', 'M36 6 L58 6 L58 26 L36 26 Z', 35, 6], ['ink', 'M6 6 L28 6 L28 25 L6 25 L6 5'], ['orange', 'M36 6 L58 6 L58 25 L36 25 L36 5'], ['red', 'M6 31 L28 31 L28 49 L6 49 L6 30'], ['green', 'M36 31 L58 31 L58 49 L36 49 L36 30'], ['green', 'M36 31 L58 31 L58 49 L36 49 Z', -35, 6]]],
  };

  const ready = {};
  const linesOf = (name) => (ready[name] ??= DRAWINGS[name][3].flatMap(([pen, d, angle, gap, at], s) => {
    const shading = angle != null;
    return (shading ? [shade(d, angle, gap, s + 3)] : d.split(/(?=M)/)).map((part, i) => {
      let pts = sample(part);
      if (at) { const a = (at[2] * Math.PI) / 180; pts = pts.map(([x, y]) => [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a)]); }
      return ink(shading ? `${pen} ink-shade` : pen, shading ? 4 : 3.1, pts, s * 7 + i + name.length, { wobble: DRAWINGS[name][0] < 100 ? 0.4 : 0.8 });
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
  // frames: small pictures that get a frame drawn round them. phoneFrames: the same, on a phone only.
  // tour:   the pen goes down a list, circles each row and draws what it is about.

  const PAGES = {
    home: {
      strip: '.social-links', // on a phone the margin drawings stand in a row under this
      marks: [['Rishabh Karnawat', 'circle', 'blue'], ['economics, finance, and capital allocation', 'marker', 'marker'], ['children at Riley Hospital', 'marker', 'marker']],
      beside: [['.intro p:nth-of-type(1)', 'hoop', 'left', 'orange'], ['.intro p:nth-of-type(2)', 'chart', 'right', 'green'], ['.intro p:nth-of-type(3)', 'heli', 'left', 'red']],
      tour: ['.wander', '.wander-link', ['pen', 'megaphone', 'crane', 'bull', 'car', 'gamepad', 'marks']],
    },
    writings: { tour: ['.item-list', '.item', ['tangle', 'bulb', 'lens', 'jersey']] },
    portfolio: { tour: ['.item-list', '.item', ['rickshaw', 'torch', 'rocket', 'factory']] },
    x: { marks: [['people behind big ideas', 'marker', 'marker']], beside: [['.page-header', 'megaphone', 'right']] },
    projects: { phoneFrames: '.project-card-image', beside: [['.page-header', 'crane', 'right']] },
    provisioned: { marks: [['someday hope to own', 'marker', 'marker']], beside: [['.page-header', 'car', 'right']] },

    india: { marks: [['power, infra, pharma, and finance', 'marker', 'marker'], ['+21.01%', 'circle', 'green']], beside: [['.page-header', 'rickshaw', 'right']] },
    usa: { below: 'torch' },
    startups: { below: 'rocket' },
    business: { below: 'factory' },

    iub: { frames: '.detail img', marks: [['Play', 'circle', 'red'], ['whole Indiana University Bloomington campus', 'marker', 'marker'], ['four missions', 'circle', 'blue']] },
    trailmark: { marks: [['all 63 US National Parks', 'marker', 'marker'], ['passport metaphor', 'circle', 'red']], beside: [['.project-page-header', 'mountains', 'right']] },
    whoop: { marks: [['you just ask Claude in plain language', 'marker', 'marker'], ['four tools', 'circle', 'red']], beside: [['.project-page-header', 'band', 'right']] },
    roevela: { marks: [['almost nobody sees it', 'marker', 'marker'], ['eight trips', 'circle', 'blue']], beside: [['.project-page-header', 'suitcase', 'right']] },

    'the-unbearable-anxiety-of-being-just': {
      marks: [['being exceptional no longer appears to be an aspiration', 'marker', 'marker'], ['The word just carries an unintended confession', 'marker', 'marker'], ['not excess, but enough', 'circle', 'red'], ['a life need not be extraordinary to be meaningful', 'marker', 'marker']],
      beside: [['.writing-article-header', 'tangle', 'right'], ['Through screens that never sleep', 'phone', 'left', 'ink']],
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
      marks: [['I turn 19 today', 'circle', 'red'], ['something to add, not something to prove', 'marker', 'marker'], ['Life has seven slices', 'circle', 'orange'], ['Curiosity is the common thread', 'marker', 'marker'], ['Action creates information', 'circle', 'blue'], ['Ask them out', 'circle', 'red']],
      beside: [['.writing-article-header', 'jersey', 'right'], ['Everything runs on its own clock', 'clock', 'left', 'blue'], ['Life has seven slices', 'pie', 'right', 'orange'], ['Ask them out', 'hoop', 'left', 'orange']],
    },
  };

  const PENS = ['blue', 'red', 'green', 'orange', 'ink'];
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
    return [ink(pen, 2.5, sample(through(pts)), seed)];
  };
  const marker = (list, pen, seed) => list.map((r, i) => ink(pen, r.h * 0.92, sample(`M${r.x - 3} ${r.y + r.h / 2 + 1} L${r.x + r.w + 3} ${r.y + r.h / 2 - 0.5}`), seed + i, { flat: true, wobble: 1 }));
  const brace = (r, side, pen) => {
    const k = side === 'left' ? -1 : 1; const x = (side === 'left' ? r.x : r.x + r.w) + k * 14; const end = r.y + r.h; const mid = r.y + r.h / 2;
    return [ink(pen, 2.2, sample(`M${x} ${r.y} C${x + k * 9} ${r.y} ${x + k * 2} ${mid - 5} ${x + k * 13} ${mid} C${x + k * 2} ${mid + 5} ${x + k * 9} ${end} ${x} ${end}`), r.h)];
  };

  // A frame drawn round a small picture, and a line down the middle of one that is half and half
  const frame = (r, pen, seed, split) => [
    ink(pen, 2.6, sample(`M${r.x - 9} ${r.y - 5} L${r.x + r.w + 5} ${r.y - 6} L${r.x + r.w + 4} ${r.y + r.h + 5} L${r.x - 5} ${r.y + r.h + 4} L${r.x - 4} ${r.y - 10}`), seed, { wobble: 1.4 }),
    ...(split ? [ink('red', 2.4, sample(`M${r.x + r.w / 2} ${r.y - 12} L${r.x + r.w / 2} ${r.y + r.h + 12}`), seed + 5)] : []),
  ];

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

  const addFrame = (img, i) => {
    const g = over.appendChild(node('g')); let drawn = false;
    const put = (options) => {
      const o = container.getBoundingClientRect(); const r = img.getBoundingClientRect();
      g.replaceChildren();
      return draw(g, frame({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }, PENS[i % PENS.length], i + 20, 'split' in img.dataset), options);
    };
    placed.push(() => { if (drawn) put({ now: true }); });
    onSight(img, () => setTimeout(() => { drawn = true; put({ pace: 1.3 }); }, still ? 0 : 400 + i * 250));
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
  const addHover = () => {
    let on = null; let g = null; let count = 0;
    const off = () => { if (g) { const old = g; old.classList.add('is-going'); setTimeout(() => old.remove(), 300); } g = null; on = null; };
    container.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      const card = event.target.closest('.project-card, .tweet-card, .provisioned-grid-item, .detail');
      if (card === on) return;
      off();
      if (!card) return;
      on = card; count += 1;
      g = over.appendChild(node('g'));
      draw(g, circle(around(rects(rangeOf(card.querySelector('.project-card-title, .tweet-card-title, .provisioned-item-title, .detail > span')))), PENS[count % PENS.length], count), { pace: 1.4 });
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
    const frames = page.frames || (window.matchMedia('(max-width: 640px)').matches && page.phoneFrames);
    if (frames) container.querySelectorAll(frames).forEach(addFrame);
    container.querySelectorAll('[data-sketch]').forEach((el, i) => {
      const [w, h] = DRAWINGS[el.dataset.sketch];
      el.style.aspectRatio = `${w} / ${h}`;
      onSight(el, () => setTimeout(() => sketch(el, el.dataset.sketch, { pace: 1.15 }), still ? 0 : 700 + i * 400));
    });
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
    // a phone changes the height of its window while you scroll, and nothing moves then
    let width = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== width) { width = window.innerWidth; placed.forEach((put) => put()); } });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // The games and the quotes open over the page and have a drawing of their own
  window.Pens = {
    fill(root) { root.querySelectorAll('[data-sketch]').forEach((el) => sketch(el, el.dataset.sketch)); },
  };
})();

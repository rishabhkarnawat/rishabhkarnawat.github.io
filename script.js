const MORNING_LIGHT_KEY = 'morning-light';

function isMorningLightOn() {
  try {
    return localStorage.getItem(MORNING_LIGHT_KEY) === 'on';
  } catch (err) {
    return false;
  }
}

function applyMorningLight(on) {
  document.documentElement.classList.toggle('morning-light', on);
  try {
    localStorage.setItem(MORNING_LIGHT_KEY, on ? 'on' : 'off');
  } catch (err) {
    /* ignore storage errors */
  }
}

// Safety net: the inline <head> script applies this before paint, but ensure
// the class matches the saved preference in case that script didn't run.
if (isMorningLightOn()) {
  document.documentElement.classList.add('morning-light');
}

function initMorningLightToggle() {
  const on = isMorningLightOn();
  document.documentElement.classList.toggle('morning-light', on);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'light-toggle';
  btn.setAttribute('aria-pressed', String(on));

  const sunIcon =
    '<svg class="light-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';

  btn.innerHTML = sunIcon;

  const render = () => {
    const active = document.documentElement.classList.contains('morning-light');
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-label', active ? 'Turn off morning light' : 'Turn on morning light');
  };

  render();

  btn.addEventListener('click', () => {
    applyMorningLight(!document.documentElement.classList.contains('morning-light'));
    render();
  });

  document.body.appendChild(btn);
}

document.addEventListener('DOMContentLoaded', () => {
  initMorningLightToggle();
  initDusk();

  document.querySelectorAll('.project-video-wrap video').forEach((video) => {
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.controls = false;

    const play = () => {
      video.play().catch(() => {});
    };

    play();
    video.addEventListener('ended', play);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        play();
      }
    });
  });

  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('.projects-carousel-track');
    const prevBtn = carousel.querySelector('.carousel-btn-prev');
    const nextBtn = carousel.querySelector('.carousel-btn-next');

    if (!track || !prevBtn || !nextBtn) {
      return;
    }

    const cards = track.querySelectorAll('.project-card');
    if (cards.length === 0) {
      return;
    }

    const getScrollStep = () => {
      const card = cards[0];
      const gap = parseFloat(getComputedStyle(track).gap) || 16;
      return card.offsetWidth + gap;
    };

    const updateButtons = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const hasOverflow = maxScroll > 4;

      prevBtn.hidden = !hasOverflow;
      nextBtn.hidden = !hasOverflow;
      prevBtn.disabled = track.scrollLeft <= 4;
      nextBtn.disabled = track.scrollLeft >= maxScroll - 4;
    };

    prevBtn.addEventListener('click', () => {
      track.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
    });

    nextBtn.addEventListener('click', () => {
      track.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
    });

    track.addEventListener('scroll', updateButtons, { passive: true });
    window.addEventListener('resize', updateButtons);
    updateButtons();
  });

  initPortfolioAccordions();
});

/* ─────────────────────────────────────────────────────────────────
   DUSK
   A sunset drawn entirely in dots. The sky is a fixed halftone
   gradient, the sun sits on the horizon, and the water underneath
   shimmers slowly. Three scenes:
     halftone  coloured dots on the cream page (default)
     night     the whole site at dusk, dark
     band      a cinematic strip across the top of the page
   ───────────────────────────────────────────────────────────────── */
const DUSK_SCENES = ['halftone', 'night', 'band'];

function getDuskScene() {
  let scene = document.documentElement.getAttribute('data-scene') || 'halftone';
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('scene');
    if (fromUrl && DUSK_SCENES.includes(fromUrl)) scene = fromUrl;
  } catch (err) {
    /* ignore */
  }
  document.documentElement.setAttribute('data-scene', scene);
  return scene;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function gradientAt(stops, t) {
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < stops.length; i += 1) {
    if (t <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      return mixRgb(c0, c1, (t - p0) / (p1 - p0 || 1));
    }
  }
  return stops[stops.length - 1][1];
}

const rgbString = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

const DUSK_PALETTES = {
  halftone: {
    sky: [[0, '#4A3F78'], [0.3, '#7B4374'], [0.55, '#C75A5E'], [0.8, '#EC8A48'], [1, '#F4B35A']],
    water: [[0, '#B6584E'], [0.35, '#6A3A5C'], [1, '#3A3150']],
    sun: ['#F0A23E', '#D9642E'],
    alpha: 0.92,
    minSize: 0.06,
  },
  night: {
    sky: [[0, '#1E1A3C'], [0.3, '#40275A'], [0.55, '#8E3A5C'], [0.8, '#E0683E'], [1, '#FFB45C']],
    water: [[0, '#C0583F'], [0.3, '#5A2B52'], [1, '#1C1730']],
    sun: ['#FFE2A0', '#FFA64A'],
    alpha: 1,
    minSize: 0.14,
  },
  band: {
    sky: [[0, '#16132B'], [0.3, '#3A2453'], [0.55, '#8A385A'], [0.8, '#E26A3E'], [1, '#FFB65E']],
    water: [[0, '#C65C40'], [0.3, '#562A50'], [1, '#14111F']],
    sun: ['#FFE6A8', '#FFA448'],
    alpha: 1,
    minSize: 0.14,
  },
};

function initDusk() {
  const scene = getDuskScene();
  const pal = DUSK_PALETTES[scene];
  const sky = pal.sky.map(([p, c]) => [p, hexToRgb(c)]);
  const water = pal.water.map(([p, c]) => [p, hexToRgb(c)]);
  const sunTop = hexToRgb(pal.sun[0]);
  const sunBottom = hexToRgb(pal.sun[1]);

  const canvas = document.createElement('canvas');
  canvas.className = `dusk-field dusk-field--${scene}`;
  canvas.setAttribute('aria-hidden', 'true');
  const grain = document.createElement('div');
  grain.className = 'paper-grain';
  grain.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas, grain);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const skyLayer = document.createElement('canvas');
  const skyCtx = skyLayer.getContext('2d');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SKY_LEVELS = 40;
  const WATER_LEVELS = 24;
  const SUN_LEVELS = 8;
  const skyColors = [];
  const waterColors = [];
  const sunColors = [];
  for (let i = 0; i < SKY_LEVELS; i += 1) skyColors.push(rgbString(gradientAt(sky, i / (SKY_LEVELS - 1)), pal.alpha));
  for (let i = 0; i < WATER_LEVELS; i += 1) waterColors.push(rgbString(gradientAt(water, i / (WATER_LEVELS - 1)), pal.alpha));
  for (let i = 0; i < SUN_LEVELS; i += 1) sunColors.push(rgbString(mixRgb(sunTop, sunBottom, i / (SUN_LEVELS - 1)), 1));

  let W = 0;
  let H = 0;
  let dpr = 1;
  let step = 8;
  let horizon = 0;
  let sun = { x: 0, y: 0, r: 0 };
  let time = 0;
  let last = 0;
  let running = !reduceMotion;

  const hash = (i, j) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    if (scene === 'band') {
      H = Math.round(Math.max(320, Math.min(window.innerHeight * 0.58, 560)));
    } else {
      H = window.innerHeight;
    }
    step = W < 640 ? 7 : 8;
    horizon = Math.round((scene === 'band' ? 0.7 : 0.72) * H / step) * step;

    const narrow = W < 960;
    const sunX = scene === 'band' || narrow ? 0.5 : 0.82;
    sun = {
      x: W * sunX,
      y: horizon,
      r: Math.min(W, H) * (scene === 'band' ? 0.2 : narrow ? 0.2 : 0.13),
    };

    for (const c of [canvas, skyLayer]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    document.documentElement.style.setProperty('--dusk-h', `${H}px`);
    paintSky();
    paintFrame();
  }

  function paintSky() {
    const buckets = new Map();
    const add = (key, color, x, y, r) => {
      let b = buckets.get(key);
      if (!b) {
        b = { color, path: new Path2D() };
        buckets.set(key, b);
      }
      b.path.moveTo(x + r, y);
      b.path.arc(x, y, r, 0, Math.PI * 2);
    };

    const glowR = sun.r * 3.2;
    const cols = Math.ceil(W / step) + 1;
    const rows = Math.round(horizon / step);

    for (let j = 0; j < rows; j += 1) {
      const y = j * step + step / 2;
      const v = y / horizon;
      for (let i = 0; i < cols; i += 1) {
        const x = i * step + step / 2;
        const dx = x - sun.x;
        const dy = y - sun.y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < sun.r) {
          // Sun disk, with the classic cut stripes across its lower half.
          const k = (y - (sun.y - sun.r * 0.55)) / (sun.r * 0.55);
          if (k > 0) {
            const gap = k > 0.6 ? 2 : 1;
            if (j % 4 < gap) continue;
          }
          const level = Math.round(((y - (sun.y - sun.r)) / sun.r) * 0.5 * (SUN_LEVELS - 1));
          add(`s${level}`, sunColors[Math.max(0, Math.min(SUN_LEVELS - 1, level))], x, y, step * 0.46);
          continue;
        }

        const glow = Math.exp(-(d * d) / (2 * glowR * glowR));
        let size = pal.minSize + 0.5 * Math.pow(v, 1.8) + 0.45 * glow;

        if (scene !== 'halftone' && v < 0.5 && hash(i, j) < 0.018) {
          // Early stars.
          add('star', 'rgba(255,240,220,0.9)', x, y, step * 0.16 + hash(j, i) * step * 0.1);
          continue;
        }

        size = Math.min(size, 0.94);
        if (size < 0.08) continue;
        const tone = Math.min(1, v * 0.92 + glow * 0.25);
        const level = Math.round(tone * (SKY_LEVELS - 1));
        add(`k${level}`, skyColors[level], x, y, step * 0.5 * size);
      }
    }

    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    skyCtx.clearRect(0, 0, W, H);
    if (scene === 'band') {
      skyCtx.fillStyle = '#0F0C17';
      skyCtx.fillRect(0, 0, W, H);
    }
    buckets.forEach((b) => {
      skyCtx.fillStyle = b.color;
      skyCtx.fill(b.path);
    });
  }

  function paintFrame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(skyLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const buckets = new Map();
    const add = (key, color, x, y, r) => {
      let b = buckets.get(key);
      if (!b) {
        b = { color, path: new Path2D() };
        buckets.set(key, b);
      }
      b.path.moveTo(x + r, y);
      b.path.arc(x, y, r, 0, Math.PI * 2);
    };

    const cols = Math.ceil(W / step) + 1;
    const startRow = Math.round(horizon / step);
    const rows = Math.ceil(H / step);
    const t = time;

    for (let j = startRow; j < rows; j += 1) {
      const y = j * step + step / 2;
      const w = (y - horizon) / Math.max(1, H - horizon);
      const spread = sun.r * (0.9 + w * 1.6);
      for (let i = 0; i < cols; i += 1) {
        const x = i * step + step / 2;
        const dx = x - sun.x;
        const reflect = Math.exp(-(dx * dx) / (2 * spread * spread));
        const shimmer = 0.5 + 0.5 * Math.sin(x * 0.05 + t * 1.3 + j * 1.9) * Math.cos(x * 0.017 - t * 0.6 + j * 0.7);
        const wave = 0.5 + 0.5 * Math.sin(x * 0.012 + j * 0.55 - t * 0.8);

        if (reflect * shimmer > 0.34) {
          const level = Math.min(SUN_LEVELS - 1, 2 + Math.round(w * 5));
          add(`s${level}`, sunColors[level], x, y, step * 0.5 * Math.min(0.9, 0.3 + reflect * shimmer * 0.7));
          continue;
        }

        const size = (pal.minSize + 0.22 * (1 - w) * wave + reflect * 0.35 * shimmer) * (scene === 'band' ? 1 - w * 0.55 : 1);
        if (size < 0.1) continue;
        const level = Math.min(WATER_LEVELS - 1, Math.round(w * (WATER_LEVELS - 1)));
        add(`w${level}`, waterColors[level], x, y, step * 0.5 * Math.min(size, 0.85));
      }
    }

    buckets.forEach((b) => {
      ctx.fillStyle = b.color;
      ctx.fill(b.path);
    });
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - last < 50) return;
    const delta = Math.min(now - last, 120);
    last = now;
    time += delta * 0.001;
    paintFrame();
  }

  let resizeTimer = 0;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    // Mobile browsers fire resize when the toolbar shows or hides; only
    // re-layout on a real width change to avoid the scene jumping.
    if (scene !== 'band' && window.innerWidth === lastWidth && Math.abs(window.innerHeight - H) < 120) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden && !reduceMotion;
    if (running) requestAnimationFrame(frame);
  });

  layout();
  if (running) requestAnimationFrame(frame);
}

function initMarginDecor() {
  if (window.matchMedia('(max-width: 960px)').matches) {
    return;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const left = document.createElement('div');
  left.className = 'margin-decor margin-decor-left';
  left.setAttribute('aria-hidden', 'true');

  const right = document.createElement('div');
  right.className = 'margin-decor margin-decor-right';
  right.setAttribute('aria-hidden', 'true');

  document.body.append(left, right);

  bindMarginDecor(left);
  bindMarginDecor(right);
}

function getMarginCellPosition(x, y, width, gridSize, isRight) {
  const remainder = width % gridSize;
  let cellX;
  let cellW = gridSize;

  if (isRight) {
    if (remainder > 0 && x < remainder) {
      cellX = 0;
      cellW = remainder;
    } else {
      const gridStart = remainder;
      cellX = gridStart + Math.floor((x - gridStart) / gridSize) * gridSize;
    }
  } else {
    cellX = Math.floor(x / gridSize) * gridSize;
    if (remainder > 0) {
      const partialStart = width - remainder;
      if (x >= partialStart) {
        cellX = partialStart;
        cellW = remainder;
      }
    }
  }

  const cellY = Math.floor(y / gridSize) * gridSize;
  return { cellX, cellY, cellW, cellH: gridSize };
}

function getMarginCellColumns(width, gridSize, isRight) {
  const columns = [];
  const remainder = width % gridSize;

  if (isRight) {
    if (remainder > 0) {
      columns.push({ x: 0, w: remainder });
    }
    for (let x = remainder; x + gridSize <= width; x += gridSize) {
      columns.push({ x, w: gridSize });
    }
    return columns;
  }

  for (let x = 0; x + gridSize <= width - remainder; x += gridSize) {
    columns.push({ x, w: gridSize });
  }
  if (remainder > 0) {
    columns.push({ x: width - remainder, w: remainder });
  }
  return columns;
}

function spawnMarginGridWave(decor, x, y, width, height, gridSize, isRight) {
  const radiusCells = 2.35;
  const radiusPx = gridSize * radiusCells;
  const columns = getMarginCellColumns(width, gridSize, isRight);
  const minRow = Math.max(0, Math.floor((y - radiusPx) / gridSize));
  const maxRow = Math.floor((y + radiusPx) / gridSize);

  const wave = document.createElement('div');
  wave.className = 'margin-grid-wave';

  const ring = document.createElement('span');
  ring.className = 'margin-grid-wave__ring';
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  wave.append(ring);

  for (let row = minRow; row <= maxRow; row += 1) {
    const cellY = row * gridSize;
    if (cellY + gridSize > height) {
      continue;
    }

    columns.forEach((col) => {
      const centerX = col.x + col.w / 2;
      const centerY = cellY + gridSize / 2;
      const distance = Math.hypot(x - centerX, y - centerY);

      if (distance > radiusPx) {
        return;
      }

      const cell = document.createElement('span');
      cell.className = 'margin-grid-wave__cell';
      cell.style.left = `${col.x}px`;
      cell.style.top = `${cellY}px`;
      cell.style.width = `${col.w}px`;
      cell.style.height = `${gridSize}px`;

      const normalized = distance / radiusPx;
      cell.style.setProperty('--wave-delay', `${normalized * 0.14}s`);
      cell.style.setProperty('--wave-opacity', `${0.85 - normalized * 0.45}`);

      const fill = document.createElement('span');
      fill.className = 'margin-grid-wave__cell-fill';
      cell.append(fill);
      wave.append(cell);
    });
  }

  decor.append(wave);
  window.setTimeout(() => wave.remove(), 720);
}

function bindMarginDecor(decor) {
  const gridSize = 22;
  const isRight = decor.classList.contains('margin-decor-right');

  decor.addEventListener('mousemove', (event) => {
    const rect = decor.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const { cellX, cellY, cellW, cellH } = getMarginCellPosition(x, y, rect.width, gridSize, isRight);

    decor.style.setProperty('--cursor-x', `${x}px`);
    decor.style.setProperty('--cursor-y', `${y}px`);
    decor.style.setProperty('--cell-x', `${cellX}px`);
    decor.style.setProperty('--cell-y', `${cellY}px`);
    decor.style.setProperty('--cell-w', `${cellW}px`);
    decor.style.setProperty('--cell-h', `${cellH}px`);
    decor.classList.add('is-active');
  });

  decor.addEventListener('click', (event) => {
    const rect = decor.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    spawnMarginGridWave(decor, x, y, rect.width, rect.height, gridSize, isRight);
  });

  decor.addEventListener('mouseleave', () => {
    decor.classList.remove('is-active');
  });
}

const PI_ACCORDION_DURATION = 450;

function initPortfolioAccordions() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.pi-accordion').forEach((details) => {
    const summary = details.querySelector('summary');
    const panel = details.querySelector('.pi-accordion-panel');
    const content = details.querySelector('.pi-accordion-inner .pi-cell-grid');

    if (!summary || !panel || !content) {
      return;
    }

    summary.addEventListener('click', (event) => {
      if (prefersReducedMotion) {
        return;
      }

      event.preventDefault();
      cancelPortfolioAccordionAnimation(details);

      if (details.classList.contains('is-expanded')) {
        closePortfolioAccordion(details, panel, content);
      } else {
        openPortfolioAccordion(details, content);
      }

      summary.blur();
    });
  });
}

function resetPortfolioAccordionPanel(panel) {
  panel.style.height = '';
  panel.style.transition = '';
  panel.style.overflow = '';
}

function cancelPortfolioAccordionAnimation(details) {
  if (details._accordionFinish?.cancel) {
    details._accordionFinish.cancel();
    details._accordionFinish = null;
  }

  const panel = details.querySelector('.pi-accordion-panel');
  if (panel) {
    resetPortfolioAccordionPanel(panel);
  }

  details.classList.remove('is-hiding');
}

function waitForPortfolioAccordionFade(content, onComplete) {
  let finished = false;
  const details = content.closest('.pi-accordion');

  const cleanup = () => {
    content.removeEventListener('transitionend', onTransitionEnd);
    clearTimeout(fallbackTimer);
    if (details?._accordionFinish?.finish === finish) {
      details._accordionFinish = null;
    }
  };

  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    cleanup();
    onComplete();
  };

  details._accordionFinish = { finish, cancel: cleanup };

  const onTransitionEnd = (event) => {
    if (event.target === content && event.propertyName === 'opacity') {
      finish();
    }
  };

  const fallbackTimer = window.setTimeout(finish, PI_ACCORDION_DURATION + 50);
  content.addEventListener('transitionend', onTransitionEnd);
}

function waitForPortfolioAccordionCollapse(panel, onComplete) {
  let finished = false;
  const details = panel.closest('.pi-accordion');

  const cleanup = () => {
    panel.removeEventListener('transitionend', onTransitionEnd);
    clearTimeout(fallbackTimer);
    if (details?._accordionFinish?.finish === finish) {
      details._accordionFinish = null;
    }
  };

  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    cleanup();
    onComplete();
  };

  details._accordionFinish = { finish, cancel: cleanup };

  const onTransitionEnd = (event) => {
    if (event.target === panel && event.propertyName === 'height') {
      finish();
    }
  };

  const fallbackTimer = window.setTimeout(finish, PI_ACCORDION_DURATION + 50);
  panel.addEventListener('transitionend', onTransitionEnd);
}

function openPortfolioAccordion(details, content) {
  details.open = true;
  details.classList.remove('is-hiding');
  details.classList.remove('is-expanded');
  content.offsetHeight;

  requestAnimationFrame(() => {
    details.classList.add('is-expanded');
  });
}

function closePortfolioAccordion(details, panel, content) {
  details.classList.add('is-hiding');

  waitForPortfolioAccordionFade(content, () => {
    details.classList.remove('is-hiding');
    details.classList.remove('is-expanded');

    const startHeight = panel.scrollHeight;
    panel.style.overflow = 'hidden';
    panel.style.height = `${startHeight}px`;
    panel.style.transition = `height ${PI_ACCORDION_DURATION}ms ease-in-out`;
    panel.offsetHeight;
    panel.style.height = '0px';

    waitForPortfolioAccordionCollapse(panel, () => {
      details.open = false;
      resetPortfolioAccordionPanel(panel);
    });
  });
}

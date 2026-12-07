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
  initContours();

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
   CONTOUR FIELD
   A slow topographic map drawn behind the page. A 3D noise field is
   sampled on a coarse grid and traced with marching squares. The
   cursor presses a soft hill into the field, and a click sends a ring
   outward through the lines.
   ───────────────────────────────────────────────────────────────── */
const ContourNoise = (() => {
  const p = new Uint8Array(512);
  const base = [];
  for (let i = 0; i < 256; i += 1) base.push(i);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i += 1) p[i] = base[i & 255];

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + t * (b - a);
  const grad = (h, x, y, z) => {
    const g = h & 15;
    const u = g < 8 ? x : y;
    const v = g < 4 ? y : g === 12 || g === 14 ? x : z;
    return ((g & 1) ? -u : u) + ((g & 2) ? -v : v);
  };

  return function noise3(x, y, z) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = fade(x);
    const v = fade(y);
    const w = fade(z);
    const A = p[X] + Y;
    const AA = p[A] + Z;
    const AB = p[A + 1] + Z;
    const B = p[X + 1] + Y;
    const BA = p[B] + Z;
    const BB = p[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u),
        lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u),
        lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v),
      w
    );
  };
})();

function initContours() {
  const canvas = document.createElement('canvas');
  canvas.className = 'contour-field';
  canvas.setAttribute('aria-hidden', 'true');
  const grain = document.createElement('div');
  grain.className = 'paper-grain';
  grain.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas, grain);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LEVEL_STEP = 0.075;
  const NOISE_SCALE = 1 / 340;
  let step = 12;
  let cols = 0;
  let rows = 0;
  let field = new Float32Array(0);
  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = Math.random() * 100;
  let lastFrame = 0;
  let running = true;
  let colors = readColors();
  let colorCheck = 0;

  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, strength: 0, target: 0 };
  const ripples = [];

  function readColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      line: styles.getPropertyValue('--contour-line').trim() || 'rgba(26,26,24,0.08)',
      index: styles.getPropertyValue('--contour-index').trim() || 'rgba(26,26,24,0.16)',
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    step = width < 640 ? 14 : 12;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    cols = Math.ceil(width / step) + 1;
    rows = Math.ceil(height / step) + 1;
    field = new Float32Array(cols * rows);
    draw();
  }

  function sample() {
    const now = performance.now();
    pointer.x += (pointer.tx - pointer.x) * 0.12;
    pointer.y += (pointer.ty - pointer.y) * 0.12;
    pointer.strength += (pointer.target - pointer.strength) * 0.06;

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      if (now - ripples[i].t0 > 2600) ripples.splice(i, 1);
    }

    for (let j = 0; j < rows; j += 1) {
      const y = j * step;
      for (let i = 0; i < cols; i += 1) {
        const x = i * step;
        let v = ContourNoise(x * NOISE_SCALE, y * NOISE_SCALE, time)
          + 0.45 * ContourNoise(x * NOISE_SCALE * 2.1, y * NOISE_SCALE * 2.1, time * 1.3 + 40);

        if (pointer.strength > 0.01) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          v += 0.32 * pointer.strength * Math.exp(-(dx * dx + dy * dy) / 14000);
        }

        for (let r = 0; r < ripples.length; r += 1) {
          const rp = ripples[r];
          const age = (now - rp.t0) / 1000;
          const radius = age * 260;
          const dx = x - rp.x;
          const dy = y - rp.y;
          const d = Math.sqrt(dx * dx + dy * dy) - radius;
          v += 0.22 * Math.exp(-age * 1.6) * Math.exp(-(d * d) / 1800);
        }

        field[j * cols + i] = v;
      }
    }
  }

  function draw() {
    if (!cols) return;
    sample();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';

    const minLevel = -1.2;
    const levelCount = Math.ceil(2.4 / LEVEL_STEP);
    const normal = new Path2D();
    const index = new Path2D();

    for (let j = 0; j < rows - 1; j += 1) {
      for (let i = 0; i < cols - 1; i += 1) {
        const a = field[j * cols + i];
        const b = field[j * cols + i + 1];
        const c = field[(j + 1) * cols + i + 1];
        const d = field[(j + 1) * cols + i];
        const lo = Math.min(a, b, c, d);
        const hi = Math.max(a, b, c, d);
        const first = Math.ceil((lo - minLevel) / LEVEL_STEP);
        const last = Math.floor((hi - minLevel) / LEVEL_STEP);
        if (last < first) continue;
        const x0 = i * step;
        const y0 = j * step;

        for (let k = Math.max(first, 0); k <= Math.min(last, levelCount); k += 1) {
          const t = minLevel + k * LEVEL_STEP;
          const path = k % 5 === 0 ? index : normal;
          const pts = [];
          if ((a < t) !== (b < t)) pts.push(x0 + step * (t - a) / (b - a), y0);
          if ((b < t) !== (c < t)) pts.push(x0 + step, y0 + step * (t - b) / (c - b));
          if ((d < t) !== (c < t)) pts.push(x0 + step * (t - d) / (c - d), y0 + step);
          if ((a < t) !== (d < t)) pts.push(x0, y0 + step * (t - a) / (d - a));
          if (pts.length >= 4) {
            path.moveTo(pts[0], pts[1]);
            path.lineTo(pts[2], pts[3]);
          }
          if (pts.length === 8) {
            path.moveTo(pts[4], pts[5]);
            path.lineTo(pts[6], pts[7]);
          }
        }
      }
    }

    ctx.strokeStyle = colors.line;
    ctx.stroke(normal);
    ctx.strokeStyle = colors.index;
    ctx.lineWidth = 1.15;
    ctx.stroke(index);
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - lastFrame < 40) return;
    const delta = Math.min(now - lastFrame, 100);
    lastFrame = now;
    time += delta * 0.000035;
    colorCheck += 1;
    if (colorCheck % 20 === 0) colors = readColors();
    draw();
  }

  const isInteractive = (target) =>
    target instanceof Element && target.closest('a, button, input, textarea, select, [role="dialog"], .quotes-modal, .game-modal');

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    if (pointer.tx < -9000) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }
    pointer.tx = event.clientX;
    pointer.ty = event.clientY;
    pointer.target = 1;
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointer.target = 0;
  });

  window.addEventListener('pointerdown', (event) => {
    if (isInteractive(event.target)) return;
    ripples.push({ x: event.clientX, y: event.clientY, t0: performance.now() });
    if (ripples.length > 4) ripples.shift();
    if (reduceMotion) draw();
  }, { passive: true });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden && !reduceMotion;
    if (running) requestAnimationFrame(frame);
  });

  // Morning light changes the line colour; redraw promptly when it toggles.
  new MutationObserver(() => {
    colors = readColors();
    draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  resize();
  if (reduceMotion) {
    running = false;
  } else {
    requestAnimationFrame(frame);
  }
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

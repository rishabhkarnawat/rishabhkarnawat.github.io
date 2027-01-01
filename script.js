// The page is white, or black. The inline script in <head> sets it before the first paint.
function initThemeButton() {
  const root = document.documentElement;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'light-toggle';
  btn.innerHTML = '<svg class="light-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';
  const label = () => btn.setAttribute('aria-label', root.classList.contains('dark') ? 'Make the page white' : 'Make the page black');
  label();
  btn.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    label();
    try { localStorage.setItem('theme', dark ? 'dark' : 'white'); } catch (err) { /* storage can be blocked */ }
  });
  document.body.appendChild(btn);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeButton();
  initMarginDecor();

  document.querySelectorAll('.project-video-wrap video').forEach((video) => {
    const play = () => {
      video.play().catch(() => {});
    };

    play();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        play();
      }
    });
  });

  document.querySelectorAll('.sound-button').forEach((btn) => {
    const video = btn.parentElement.querySelector('video');
    btn.addEventListener('click', () => {
      video.muted = !video.muted;
      btn.setAttribute('aria-pressed', String(!video.muted));
      video.play();
    });
  });

  initPortfolioAccordions();
});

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
  const gridSize = 14;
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
  details._accordionFinish?.cancel();
  resetPortfolioAccordionPanel(details.querySelector('.pi-accordion-panel'));
  details.classList.remove('is-hiding');
}

function waitForPortfolioAccordion(el, property, onComplete) {
  const details = el.closest('.pi-accordion');

  const cleanup = () => {
    el.removeEventListener('transitionend', onTransitionEnd);
    clearTimeout(fallbackTimer);
    details._accordionFinish = null;
  };

  const finish = () => {
    cleanup();
    onComplete();
  };

  const onTransitionEnd = (event) => {
    if (event.target === el && event.propertyName === property) {
      finish();
    }
  };

  details._accordionFinish = { cancel: cleanup };
  const fallbackTimer = window.setTimeout(finish, PI_ACCORDION_DURATION + 50);
  el.addEventListener('transitionend', onTransitionEnd);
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

  waitForPortfolioAccordion(content, 'opacity', () => {
    details.classList.remove('is-hiding');
    details.classList.remove('is-expanded');

    const startHeight = panel.scrollHeight;
    panel.style.overflow = 'hidden';
    panel.style.height = `${startHeight}px`;
    panel.style.transition = `height ${PI_ACCORDION_DURATION}ms ease-in-out`;
    panel.offsetHeight;
    panel.style.height = '0px';

    waitForPortfolioAccordion(panel, 'height', () => {
      details.open = false;
      resetPortfolioAccordionPanel(panel);
    });
  });
}

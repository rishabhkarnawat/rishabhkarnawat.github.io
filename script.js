// The page is dark, or white. The inline script in <head> sets it before the first paint.
function initThemeButton() {
  const root = document.documentElement;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'light-toggle';
  btn.innerHTML = '<svg class="light-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';
  const label = () => btn.setAttribute('aria-label', root.classList.contains('white') ? 'Make the page dark' : 'Make the page white');
  label();
  btn.addEventListener('click', () => {
    const white = root.classList.toggle('white');
    label();
    try { localStorage.setItem('theme', white ? 'white' : 'dark'); } catch (err) { /* storage can be blocked */ }
  });
  (document.querySelector('.corner-tr') || document.body).appendChild(btn);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeButton();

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

/* Background scene: a blue-ink etching of Monument Valley fixed to the
   bottom of the window, behind the content. The ink is drawn on a
   transparent layer, so it sits on the off-white page and on the
   morning sky alike. */
function initSceneBackground() {
  if (document.querySelector('.scene-bg')) return;
  const scene = document.createElement('div');
  scene.className = 'scene-bg';
  scene.setAttribute('aria-hidden', 'true');
  scene.innerHTML = '<img src="/assets/footer/monument-valley.webp" alt="" decoding="async">';
  document.body.prepend(scene);

  // On phones the valley is wider than the screen, so it plays like a
  // tracking shot: as you read down the page the camera glides from the
  // mesas on the left to the rider on the right, with a little push-in,
  // and the ink deepens as you reach the end. The motion is eased toward
  // the scroll position every frame, so it glides instead of jumping.
  const phone = window.matchMedia('(max-width: 640px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const img = scene.querySelector('img');
  let target = 0;
  let current = 0;
  let frame = 0;

  const readProgress = () => {
    const body = document.body;
    const top = Math.max(window.scrollY, body.scrollTop, document.documentElement.scrollTop);
    const max = Math.max(1, body.scrollHeight - body.clientHeight, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, top / max));
  };

  const smooth = (t) => t * t * (3 - 2 * t);

  const render = () => {
    const travel = Math.max(0, img.offsetWidth - window.innerWidth);
    const p = smooth(current);
    const push = 1.08 - 0.08 * p;
    img.style.transform = `translate3d(${(-travel * p).toFixed(1)}px, 0, 0) scale(${push.toFixed(4)})`;
    const arrive = Math.max(0, (current - 0.72) / 0.28);
    scene.style.opacity = (0.13 + 0.62 * smooth(Math.min(1, arrive))).toFixed(3);
  };

  const loop = () => {
    frame = 0;
    if (!phone.matches) return;
    current += (target - current) * 0.09;
    if (Math.abs(target - current) < 0.0005) current = target;
    render();
    if (current !== target) frame = requestAnimationFrame(loop);
  };

  const onScroll = () => {
    if (!phone.matches) return;
    target = still.matches ? 1 : readProgress();
    if (still.matches) {
      current = target;
      render();
      return;
    }
    if (!frame) frame = requestAnimationFrame(loop);
  };

  const onMode = () => {
    if (!phone.matches) {
      scene.style.removeProperty('opacity');
      img.style.removeProperty('transform');
      return;
    }
    target = current = still.matches ? 1 : readProgress();
    render();
  };

  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  window.addEventListener('resize', onMode);
  if (phone.addEventListener) phone.addEventListener('change', onMode);
  if (img.complete) onMode();
  else img.addEventListener('load', onMode);
}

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

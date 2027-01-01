const PROVISIONED_ITEMS_URL = '/provisioned/items.json?v=20260815b';
const CAROUSEL_SPIN_SPEED = 18;
const CAROUSEL_DRAG_SENSITIVITY = 0.62;
const CAROUSEL_TOUCH_DRAG_SENSITIVITY = 1;
const CAROUSEL_TAP_THRESHOLD_PX = 10;
const CAROUSEL_DRAG_THRESHOLD_PX = 6;
const CAROUSEL_MOMENTUM_FRICTION = 0.94;
const CAROUSEL_MOMENTUM_MULTIPLIER = 1.45;
const CAROUSEL_MOMENTUM_MIN_VELOCITY = 0.018;
const FLASHCARD_TRANSITION_MS = 240;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveProvisionedAssetUrl(path) {
  return `/${path}`;
}

async function fetchProvisionedItems() {
  const response = await fetch(PROVISIONED_ITEMS_URL);
  if (!response.ok) {
    throw new Error('Could not load provisioned items.');
  }

  return response.json();
}

// In the order of the categories; inside one, as they are in the file
function sortItemsByCategory({ items, categories }) {
  const rank = (item) => categories.findIndex((category) => category.id === item.category);
  return [...items].sort((a, b) => rank(a) - rank(b));
}

function renderProvisionedCarousel(container, items) {
  const cardsMarkup = items
    .map((item) => `
        <div class="coverflow-card" aria-hidden="true">
          <div class="coverflow-card-inner">
            <div class="coverflow-card-image">
              <img src="${escapeHtml(resolveProvisionedAssetUrl(item.image))}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async">
            </div>
          </div>
        </div>
      `)
    .join('');

  container.innerHTML = `
    <div class="coverflow" data-coverflow tabindex="0" aria-roledescription="carousel" aria-label="Provisioned wishlist">
      <button type="button" class="carousel-btn coverflow-btn coverflow-btn-prev" aria-label="Previous">previous</button>
      <div class="coverflow-viewport" data-carousel-viewport tabindex="0" aria-label="Open the card in front">
        <div class="coverflow-stage">
          <div class="coverflow-ring" data-carousel-ring>
            ${cardsMarkup}
          </div>
        </div>
      </div>
      <button type="button" class="carousel-btn coverflow-btn coverflow-btn-next" aria-label="Next">next</button>
    </div>
  `;

  initCarousel3D(container.querySelector('[data-coverflow]'), items);
}

function renderProvisionedGridItem(item) {
  return `
    <article class="provisioned-grid-item">
      <button type="button" class="provisioned-grid-image-btn" data-provisioned-id="${escapeHtml(item.id)}" aria-label="View details for ${escapeHtml(item.title)}">
        <div class="provisioned-grid-image">
          <img src="${escapeHtml(resolveProvisionedAssetUrl(item.image))}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async">
        </div>
      </button>
      <span class="provisioned-item-title">${escapeHtml(item.title)}</span>
    </article>
  `;
}

function renderProvisionedGrid(container, items) {
  const gridMarkup = items.map((item) => renderProvisionedGridItem(item)).join('');

  container.innerHTML = `
    <div class="provisioned-catalog" data-provisioned-catalog>
      <div class="provisioned-grid">${gridMarkup}</div>
    </div>
  `;
  initProvisionedFlashcards(container, items);
}

let provisionedFlashcardRoot = null;

function ensureProvisionedFlashcardRoot() {
  if (provisionedFlashcardRoot) {
    return provisionedFlashcardRoot;
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'provisioned-flashcard-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <div class="provisioned-flashcard" role="dialog" aria-modal="true" aria-labelledby="provisioned-flashcard-title" tabindex="-1">
      <button type="button" class="provisioned-flashcard-close" aria-label="Close">&times;</button>
      <h2 class="provisioned-flashcard-title" id="provisioned-flashcard-title"></h2>
      <p class="provisioned-flashcard-body"></p>
    </div>
  `;

  document.body.append(backdrop);
  provisionedFlashcardRoot = backdrop;
  return backdrop;
}

function closeProvisionedFlashcard() {
  if (!provisionedFlashcardRoot || provisionedFlashcardRoot.hidden) {
    return;
  }

  if (provisionedFlashcardRoot.classList.contains('is-closing')) {
    return;
  }

  const backdrop = provisionedFlashcardRoot;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const finishClose = () => {
    backdrop.classList.remove('is-open', 'is-closing');
    backdrop.hidden = true;
    document.body.classList.remove('provisioned-flashcard-open');
    backdrop.querySelector('.provisioned-flashcard-close')?.blur();
  };

  if (prefersReducedMotion) {
    finishClose();
    return;
  }

  backdrop.classList.remove('is-open');
  backdrop.classList.add('is-closing');

  let finished = false;
  const complete = () => {
    if (finished) {
      return;
    }
    finished = true;
    backdrop.removeEventListener('transitionend', onTransitionEnd);
    clearTimeout(fallbackTimer);
    finishClose();
  };

  const onTransitionEnd = (event) => {
    if (event.target === backdrop && event.propertyName === 'opacity') {
      complete();
    }
  };

  backdrop.addEventListener('transitionend', onTransitionEnd);
  const fallbackTimer = window.setTimeout(complete, FLASHCARD_TRANSITION_MS + 60);
}

function openProvisionedFlashcard(item) {
  const backdrop = ensureProvisionedFlashcardRoot();
  const dialog = backdrop.querySelector('.provisioned-flashcard');
  const titleEl = backdrop.querySelector('.provisioned-flashcard-title');
  const bodyEl = backdrop.querySelector('.provisioned-flashcard-body');

  titleEl.textContent = item.title;
  bodyEl.textContent = item.info;

  backdrop.classList.remove('is-closing');
  backdrop.hidden = false;
  document.body.classList.add('provisioned-flashcard-open');

  requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    dialog.focus();
  });
}

function initProvisionedFlashcards(container, items) {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const backdrop = ensureProvisionedFlashcardRoot();
  const closeBtn = backdrop.querySelector('.provisioned-flashcard-close');

  container.querySelectorAll('[data-provisioned-id]').forEach((button) => {
    button.addEventListener('click', () => {
      openProvisionedFlashcard(itemsById.get(button.dataset.provisionedId));
    });
  });

  closeBtn.addEventListener('click', closeProvisionedFlashcard);

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      closeProvisionedFlashcard();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeProvisionedFlashcard();
    }
  });
}

function getCarouselLayout(root, count) {
  const cardSize = parseFloat(getComputedStyle(root).getPropertyValue('--coverflow-card-size')) || 112;
  const slotFactor = parseFloat(getComputedStyle(root).getPropertyValue('--coverflow-slot-factor')) || 0.98;
  const rotateFactor = parseFloat(getComputedStyle(root).getPropertyValue('--coverflow-rotate-factor')) || 58;
  const viewport = root.querySelector('.coverflow-viewport');
  const viewportWidth = viewport?.clientWidth || root.clientWidth || 640;
  const isCompact = viewportWidth < 640;
  const visibleSlots = 2.15;
  const preferredSpacing = cardSize * slotFactor;
  const maxSpacing = (viewportWidth - cardSize * 0.5) / (visibleSlots * 2 + 0.35);
  const slotSpacing = Math.max(cardSize * 0.9, Math.min(preferredSpacing, maxSpacing));

  return {
    cardSize,
    angleStep: 360 / count,
    visibleSlots,
    slotSpacing,
    rotateFactor,
    count,
    isCompact,
  };
}

function getItemSlotOffset(index, rotationDeg, angleStep, count) {
  const frontIndex = rotationDeg / angleStep;
  let slotOffset = index - frontIndex;
  slotOffset = ((slotOffset % count) + count) % count;
  if (slotOffset > count / 2) {
    slotOffset -= count;
  }
  return slotOffset;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function layoutCarouselCard(card, slotOffset, layout, isActive, { animate = true } = {}) {
  const abs = Math.abs(slotOffset);
  const visible = abs <= layout.visibleSlots + 0.2;

  card.style.transition = animate ? '' : 'none';

  if (!visible) {
    card.classList.remove('is-active', 'is-visible');
    card.style.opacity = '0';
    card.style.visibility = 'hidden';
    card.style.zIndex = '0';
    card.style.transform = 'translateX(0px) translateZ(-120px) rotateY(0deg) scale(0.72)';
    card.setAttribute('aria-hidden', 'true');
    return;
  }

  const x = slotOffset * layout.slotSpacing;
  const rotateY = clamp(-slotOffset * layout.rotateFactor, -72, 72);
  const depth = -(abs * 34 + abs * abs * 14);
  const scale = clamp(1 - abs * 0.13, 0.72, 1);
  const opacity = clamp(1 - Math.max(0, abs - 0.12) * 0.24, 0.55, 1);

  card.classList.toggle('is-active', isActive);
  card.classList.toggle('is-visible', opacity > 0.04);
  card.style.opacity = String(opacity);
  card.style.visibility = opacity > 0.04 ? 'visible' : 'hidden';
  card.style.zIndex = String(Math.round(1000 - abs * 100));
  card.style.transform = `translateX(${x.toFixed(2)}px) translateZ(${depth.toFixed(2)}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
  card.setAttribute('aria-hidden', isActive ? 'false' : 'true');
}

function initCarousel3D(root, items) {
  const ring = root.querySelector('[data-carousel-ring]');
  const viewport = root.querySelector('[data-carousel-viewport]');
  const prevBtn = root.querySelector('.coverflow-btn-prev');
  const nextBtn = root.querySelector('.coverflow-btn-next');
  const cards = Array.from(ring.querySelectorAll('.coverflow-card'));
  const count = cards.length;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rotation = 0;
  let spinDirection = 0;
  let animationId = null;
  let inertiaId = null;
  let lastTimestamp = null;
  let dragState = null;
  let isTouchCarousel = false;

  root.dataset.carouselCount = String(count);
  root.classList.add('coverflow--navigable');

  const getDragSensitivity = (layout) => (
    isTouchCarousel || layout.isCompact ? CAROUSEL_TOUCH_DRAG_SENSITIVITY : CAROUSEL_DRAG_SENSITIVITY
  );

  const cancelInertia = () => {
    if (inertiaId !== null) {
      cancelAnimationFrame(inertiaId);
      inertiaId = null;
    }
  };

  const applyRotation = ({ animate = true } = {}) => {
    const layout = getCarouselLayout(root, count);
    const activeIndex = ((Math.round(rotation / layout.angleStep) % count) + count) % count;
    const shouldAnimate = animate && !dragState && spinDirection === 0 && inertiaId === null && !isTouchCarousel;

    cards.forEach((card, index) => {
      const slotOffset = getItemSlotOffset(index, rotation, layout.angleStep, count);
      layoutCarouselCard(card, slotOffset, layout, index === activeIndex, { animate: shouldAnimate });
    });

    root.setAttribute('aria-label', `Provisioned wishlist, item ${activeIndex + 1} of ${count}`);
    root.dataset.activeIndex = String(activeIndex);
  };

  const startInertia = (velocityDegPerMs) => {
    cancelInertia();

    if (prefersReducedMotion || Math.abs(velocityDegPerMs) < CAROUSEL_MOMENTUM_MIN_VELOCITY) {
      return;
    }

    let velocity = velocityDegPerMs * CAROUSEL_MOMENTUM_MULTIPLIER;
    let lastTime = performance.now();

    const inertiaTick = (now) => {
      const deltaMs = now - lastTime;
      lastTime = now;
      rotation += velocity * deltaMs;
      velocity *= CAROUSEL_MOMENTUM_FRICTION ** (deltaMs / 16.67);
      applyRotation({ animate: false });

      if (Math.abs(velocity) >= CAROUSEL_MOMENTUM_MIN_VELOCITY) {
        inertiaId = requestAnimationFrame(inertiaTick);
      } else {
        inertiaId = null;
      }
    };

    inertiaId = requestAnimationFrame(inertiaTick);
  };

  const tick = (timestamp) => {
    if (spinDirection === 0) {
      animationId = null;
      lastTimestamp = null;
      prevBtn.classList.remove('is-spinning');
      nextBtn.classList.remove('is-spinning');
      return;
    }

    if (lastTimestamp !== null) {
      const delta = (timestamp - lastTimestamp) / 1000;
      rotation += spinDirection * CAROUSEL_SPIN_SPEED * delta;
      applyRotation({ animate: false });
    }

    lastTimestamp = timestamp;
    animationId = requestAnimationFrame(tick);
  };

  const startSpin = (direction, button) => {
    if (prefersReducedMotion) {
      return;
    }

    spinDirection = direction;
    prevBtn.classList.toggle('is-spinning', button === prevBtn);
    nextBtn.classList.toggle('is-spinning', button === nextBtn);

    if (animationId === null) {
      lastTimestamp = null;
      animationId = requestAnimationFrame(tick);
    }
  };

  const stopSpin = () => {
    spinDirection = 0;
  };

  const openFrontCard = () => openProvisionedFlashcard(items[Number(root.dataset.activeIndex)]);

  const bindSpinControl = (button, direction) => {
    button.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });

    button.addEventListener('mouseenter', () => startSpin(direction, button));
    button.addEventListener('mouseleave', stopSpin);
    button.addEventListener('focus', () => startSpin(direction, button));
    button.addEventListener('blur', stopSpin);
    button.addEventListener('touchstart', (event) => {
      event.stopPropagation();
      event.preventDefault();
      startSpin(direction, button);
    }, { passive: false });
    button.addEventListener('touchend', stopSpin);
    button.addEventListener('touchcancel', stopSpin);
  };

  bindSpinControl(prevBtn, -1);
  bindSpinControl(nextBtn, 1);

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    stopSpin();
    cancelInertia();
    isTouchCarousel = event.pointerType === 'touch';

    const now = performance.now();
    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      startRotation: rotation,
      lastTime: now,
      velocity: 0,
      moved: false,
      totalMove: 0,
    };

    viewport.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) {
      return;
    }

    const deltaX = event.clientX - dragState.startX;
    const incrementalX = event.clientX - dragState.lastX;
    dragState.totalMove = Math.max(dragState.totalMove, Math.abs(deltaX));

    if (Math.abs(deltaX) <= CAROUSEL_DRAG_THRESHOLD_PX) {
      return;
    }

    dragState.moved = true;
    const layout = getCarouselLayout(root, count);
    const sensitivity = getDragSensitivity(layout);
    const now = performance.now();
    const deltaMs = Math.max(now - dragState.lastTime, 1);
    const rotationDelta = -(incrementalX / layout.slotSpacing) * layout.angleStep * sensitivity;

    rotation += rotationDelta;
    dragState.velocity = dragState.velocity * 0.55 + (rotationDelta / deltaMs) * 0.45;
    dragState.lastX = event.clientX;
    dragState.lastTime = now;
    applyRotation({ animate: false });
  };

  const onPointerUp = (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) {
      return;
    }

    const shouldNavigate = !dragState.moved && dragState.totalMove < CAROUSEL_TAP_THRESHOLD_PX;
    const wasDragged = dragState.moved;
    const releaseVelocity = dragState.velocity;
    const usedTouch = isTouchCarousel;
    dragState = null;

    if (viewport.hasPointerCapture(event.pointerId)) {
      viewport.releasePointerCapture(event.pointerId);
    }

    if (shouldNavigate) {
      isTouchCarousel = false;
      openFrontCard();
      return;
    }

    if (wasDragged && usedTouch) {
      startInertia(releaseVelocity);
      isTouchCarousel = false;
      return;
    }

    if (wasDragged) {
      applyRotation({ animate: true });
    }

    isTouchCarousel = false;
  };

  const onPointerCancel = (event) => {
    if (dragState?.pointerId === event.pointerId) {
      dragState = null;
      isTouchCarousel = false;
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openFrontCard();
    }
  };

  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('pointercancel', onPointerCancel);
  viewport.addEventListener('keydown', onKeyDown);

  const handleResize = () => {
    applyRotation();
  };

  applyRotation();
  requestAnimationFrame(applyRotation);

  window.addEventListener('resize', handleResize);

  new ResizeObserver(handleResize).observe(viewport);

}

async function initProvisionedSection() {
  const carouselRoot = document.querySelector('[data-provisioned-coverflow]');

  try {
    const items = sortItemsByCategory(await fetchProvisionedItems());
    renderProvisionedCarousel(carouselRoot, items);
    renderProvisionedGrid(document.querySelector('[data-provisioned-grid]'), items);
  } catch {
    carouselRoot.innerHTML = '<p class="provisioned-empty">Could not load provisioned items.</p>';
  }
}

document.addEventListener('DOMContentLoaded', initProvisionedSection);

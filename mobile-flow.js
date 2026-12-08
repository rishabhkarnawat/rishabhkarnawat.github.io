/* Phone-only carousels.
   On small screens the tweet grid becomes a vertical coverflow and the
   project strip becomes a horizontal one, in the same spirit as the
   Provisioned carousel. Desktop layouts are left untouched: these are
   separate copies shown only under 640px. */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // One chevron for both buttons; the lower one is flipped in CSS so the pair is identical.
  const CHEVRON = '<svg class="mflow-chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function wrapOffset(offset, count) {
    let o = ((offset % count) + count) % count;
    if (o > count / 2) o -= count;
    return o;
  }

  function makeFlow({ source, cardSelector, axis, label, className }) {
    const originals = Array.from(source.querySelectorAll(cardSelector));
    const count = originals.length;
    if (count < 2) return;

    const root = document.createElement('div');
    root.className = `mflow mflow--${axis} ${className}`;
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', label);
    root.innerHTML = `
      <button type="button" class="mflow-btn mflow-btn-prev" aria-label="Previous">${axis === 'y' ? CHEVRON : '&lsaquo;'}</button>
      <div class="mflow-viewport"><div class="mflow-stage"></div></div>
      <button type="button" class="mflow-btn mflow-btn-next" aria-label="Next">${axis === 'y' ? CHEVRON : '&rsaquo;'}</button>`;
    const stage = root.querySelector('.mflow-stage');
    const viewport = root.querySelector('.mflow-viewport');
    const cards = originals.map((card) => {
      const clone = card.cloneNode(true);
      clone.classList.add('mflow-card');
      clone.querySelectorAll('img[loading]').forEach((img) => img.removeAttribute('loading'));
      stage.appendChild(clone);
      return clone;
    });
    source.after(root);

    let pos = 0;
    let drag = null;
    let autoTimer = 0;
    let resumeTimer = 0;

    const spacing = () => {
      const r = viewport.getBoundingClientRect();
      return axis === 'y' ? Math.max(70, r.height * 0.3) : Math.max(110, r.width * 0.42);
    };

    function layout(animate) {
      const s = spacing();
      const active = ((Math.round(pos) % count) + count) % count;
      cards.forEach((card, i) => {
        const o = wrapOffset(i - pos, count);
        const a = Math.abs(o);
        const visible = a <= (axis === 'y' ? 1.4 : 1.6);
        card.style.transition = animate ? '' : 'none';
        if (!visible) {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          return;
        }
        const depth = -(a * 46 + a * a * 18);
        const scale = Math.max(0.7, 1 - a * (axis === 'y' ? 0.1 : 0.16));
        const opacity = Math.max(0.25, 1 - a * (axis === 'y' ? 0.34 : 0.3));
        const tilt = Math.max(-60, Math.min(60, o * (axis === 'y' ? -32 : -48)));
        card.style.transform = axis === 'y'
          ? `translateY(${(o * s).toFixed(1)}px) translateZ(${depth.toFixed(1)}px) rotateX(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`
          : `translateX(${(o * s).toFixed(1)}px) translateZ(${depth.toFixed(1)}px) rotateY(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.visibility = 'visible';
        card.style.pointerEvents = 'auto';
        card.style.zIndex = String(Math.round(100 - a * 10));
        card.classList.toggle('is-active', i === active);
        card.setAttribute('aria-hidden', i === active ? 'false' : 'true');
        card.tabIndex = i === active ? 0 : -1;
      });
    }

    function goTo(target) {
      pos = target;
      layout(true);
    }

    function pauseAuto() {
      clearInterval(autoTimer);
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(startAuto, 9000);
    }

    function startAuto() {
      clearInterval(autoTimer);
      if (reduceMotion) return;
      autoTimer = setInterval(() => {
        if (document.hidden || !root.offsetParent) return;
        goTo(Math.round(pos) + 1);
      }, axis === 'y' ? 3600 : 4200);
    }

    root.querySelector('.mflow-btn-prev').addEventListener('click', () => { pauseAuto(); goTo(Math.round(pos) - 1); });
    root.querySelector('.mflow-btn-next').addEventListener('click', () => { pauseAuto(); goTo(Math.round(pos) + 1); });

    viewport.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pauseAuto();
      drag = { id: e.pointerId, start: axis === 'y' ? e.clientY : e.clientX, startPos: pos, last: 0, t: performance.now(), v: 0, moved: false };
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = axis === 'y' ? e.clientY : e.clientX;
      const delta = now - drag.start;
      if (!drag.moved && Math.abs(delta) < 8) return;
      if (!drag.moved) {
        drag.moved = true;
        viewport.setPointerCapture(e.pointerId);
      }
      const t = performance.now();
      const next = drag.startPos - delta / spacing();
      drag.v = 0.6 * drag.v + 0.4 * ((next - pos) / Math.max(1, t - drag.t));
      drag.t = t;
      pos = next;
      layout(false);
    });

    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      const fling = drag.v * 90;
      drag = null;
      if (moved) {
        goTo(Math.round(pos + Math.max(-1, Math.min(1, fling))));
        viewport.dataset.justDragged = '1';
        setTimeout(() => { delete viewport.dataset.justDragged; }, 60);
      }
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    // A tap on a side card brings it forward; a tap on the front card opens it.
    viewport.addEventListener('click', (e) => {
      const card = e.target.closest('.mflow-card');
      if (!card) return;
      if (viewport.dataset.justDragged) {
        e.preventDefault();
        return;
      }
      if (!card.classList.contains('is-active')) {
        e.preventDefault();
        pauseAuto();
        const i = cards.indexOf(card);
        goTo(Math.round(pos) + wrapOffset(i - Math.round(pos), count));
      }
    });

    window.addEventListener('resize', () => layout(false));
    layout(false);
    requestAnimationFrame(() => layout(false));
    startAuto();
  }

  /* Projects use the exact Provisioned carousel: same arrows, hold or
     hover an arrow to spin, drag with momentum. A tap opens the project
     in front. */
  function makeProjectCoverflow(source) {
    if (typeof initCarousel3D !== 'function') return;
    const items = Array.from(source.querySelectorAll('.project-card')).map((a) => ({
      href: a.getAttribute('href'),
      img: a.querySelector('img')?.getAttribute('src') || '',
      title: a.querySelector('.project-card-title')?.textContent || '',
      label: a.querySelector('.project-card-label')?.textContent || '',
    }));
    if (items.length < 2) return;
    const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const wrap = document.createElement('div');
    wrap.className = 'mflow-projects';
    wrap.innerHTML = `
      <div class="coverflow coverflow--projects" data-coverflow tabindex="0" aria-roledescription="carousel" aria-label="Projects">
        <button type="button" class="carousel-btn coverflow-btn coverflow-btn-prev" aria-label="Rotate projects">&lsaquo;</button>
        <div class="coverflow-viewport" data-carousel-viewport tabindex="0" aria-label="Open the project in front">
          <div class="coverflow-stage">
            <div class="coverflow-ring" data-carousel-ring>
              ${items.map((it, i) => `
                <div class="coverflow-card" data-index="${i}" aria-hidden="true">
                  <div class="coverflow-card-inner">
                    <div class="coverflow-card-image"><img src="${esc(it.img)}" alt="${esc(it.title)}" draggable="false"></div>
                    <span class="coverflow-card-title">${esc(it.title)}</span>
                    <span class="coverflow-card-label">${esc(it.label)}</span>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>
        <button type="button" class="carousel-btn coverflow-btn coverflow-btn-next" aria-label="Rotate projects">&rsaquo;</button>
      </div>`;
    source.after(wrap);
    initCarousel3D(wrap.querySelector('[data-coverflow]'), items, {
      label: 'Projects',
      spinSpeed: 120,
      snap: true,
      onTap: (i) => {
        const href = items[i] && items[i].href;
        if (href) window.open(href, '_blank', 'noopener');
      },
    });
  }

  function init() {
    const tweets = document.querySelector('.tweet-grid');
    if (tweets) makeFlow({ source: tweets, cardSelector: '.tweet-card', axis: 'y', label: 'Tweets', className: 'mflow-tweets' });
    const projects = document.querySelector('.projects-carousel, .projects-grid');
    if (projects) {
      makeProjectCoverflow(projects);
      if (projects.nextElementSibling?.classList.contains('mflow-projects')) projects.classList.add('has-mflow');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Phone-only carousel.
   On small screens the tweet grid becomes a vertical coverflow, in the same
   spirit as the Provisioned carousel. The desktop layout is left untouched:
   this is a separate copy shown only under 640px. */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wrapOffset(offset, count) {
    let o = ((offset % count) + count) % count;
    if (o > count / 2) o -= count;
    return o;
  }

  function makeFlow(source) {
    const originals = Array.from(source.querySelectorAll('.tweet-card'));
    const count = originals.length;

    const root = document.createElement('div');
    root.className = 'mflow mflow--y mflow-tweets';
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', 'Tweets');
    root.innerHTML = `
      <button type="button" class="mflow-btn mflow-btn-prev" aria-label="Previous">previous</button>
      <div class="mflow-viewport"><div class="mflow-stage"></div></div>
      <button type="button" class="mflow-btn mflow-btn-next" aria-label="Next">next</button>`;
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

    const spacing = () => Math.max(70, viewport.getBoundingClientRect().height * 0.3);

    function layout(animate) {
      const s = spacing();
      const active = ((Math.round(pos) % count) + count) % count;
      cards.forEach((card, i) => {
        const o = wrapOffset(i - pos, count);
        const a = Math.abs(o);
        const visible = a <= 1.4;
        card.style.transition = animate ? '' : 'none';
        if (!visible) {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          return;
        }
        const depth = -(a * 46 + a * a * 18);
        const scale = Math.max(0.7, 1 - a * 0.1);
        const opacity = Math.max(0.25, 1 - a * 0.34);
        const tilt = Math.max(-60, Math.min(60, o * -32));
        card.style.transform = `translateY(${(o * s).toFixed(1)}px) translateZ(${depth.toFixed(1)}px) rotateX(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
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
      }, 3600);
    }

    root.querySelector('.mflow-btn-prev').addEventListener('click', () => { pauseAuto(); goTo(Math.round(pos) - 1); });
    root.querySelector('.mflow-btn-next').addEventListener('click', () => { pauseAuto(); goTo(Math.round(pos) + 1); });

    viewport.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pauseAuto();
      drag = { id: e.pointerId, start: e.clientY, startPos: pos, t: performance.now(), v: 0, moved: false };
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = e.clientY;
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

  document.addEventListener('DOMContentLoaded', () => makeFlow(document.querySelector('.tweet-grid')));
})();

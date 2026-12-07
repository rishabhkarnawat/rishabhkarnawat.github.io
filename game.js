/* Type the quote: a small typing game built on the quote bank.
   Timer starts on the first key. Best speed is kept in this browser. */
(function () {
  const BEST_KEY = 'quote-typing-best';
  let modal = null;
  let textEl = null;
  let authorEl = null;
  let input = null;
  let hudLeft = null;
  let hudRight = null;
  let result = null;
  let hint = null;
  let quote = null;
  let lastIndex = -1;
  let startedAt = 0;
  let typedTotal = 0;
  let mistakes = 0;
  let finished = false;
  let tick = 0;
  let previouslyFocused = null;

  function pool() {
    const all = Array.isArray(window.SITE_QUOTES) ? window.SITE_QUOTES : [];
    const fits = all.filter((q) => q.text.length >= 30 && q.text.length <= 150);
    return fits.length ? fits : [{ text: 'The obstacle is the way.', author: 'Marcus Aurelius' }];
  }

  function readBest() {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    } catch (err) {
      return 0;
    }
  }

  function writeBest(value) {
    try {
      localStorage.setItem(BEST_KEY, String(value));
    } catch (err) {
      /* storage can be blocked; the game still works */
    }
  }

  function normalise(s) {
    return s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-');
  }

  function pick() {
    const list = pool();
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === lastIndex) i = (i + 1) % list.length;
    lastIndex = i;
    return { text: normalise(list[i].text), author: list[i].author };
  }

  function build() {
    modal = document.createElement('div');
    modal.className = 'game-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Type the quote');
    modal.innerHTML = `
      <button type="button" class="game-close" aria-label="Close">&times;</button>
      <div class="game-board">
        <div class="game-hud"><span data-hud-left>Type the quote</span><span data-hud-right></span></div>
        <div class="game-text" aria-hidden="true"></div>
        <div class="game-author"></div>
        <div class="game-result" hidden></div>
        <div class="game-hint">Start typing. Esc to leave.</div>
        <textarea class="game-input" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Type the quote shown"></textarea>
      </div>`;
    document.body.appendChild(modal);

    textEl = modal.querySelector('.game-text');
    authorEl = modal.querySelector('.game-author');
    input = modal.querySelector('.game-input');
    hudLeft = modal.querySelector('[data-hud-left]');
    hudRight = modal.querySelector('[data-hud-right]');
    result = modal.querySelector('.game-result');
    hint = modal.querySelector('.game-hint');

    modal.querySelector('.game-close').addEventListener('click', close);
    modal.querySelector('.game-board').addEventListener('click', () => input.focus());
    input.addEventListener('input', onInput);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (finished) newRound();
      }
    });
    input.addEventListener('paste', (event) => event.preventDefault());
    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });
  }

  function paint(typed) {
    const target = quote.text;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < target.length; i += 1) {
      const span = document.createElement('span');
      span.textContent = target[i];
      if (i < typed.length) span.className = typed[i] === target[i] ? 'ok' : 'bad';
      if (i === typed.length && !finished) span.classList.add('caret');
      frag.appendChild(span);
    }
    textEl.replaceChildren(frag);
  }

  function wpm(chars, ms) {
    if (ms <= 0) return 0;
    return Math.round((chars / 5) / (ms / 60000));
  }

  function updateHud() {
    const typed = input.value;
    const elapsed = startedAt ? performance.now() - startedAt : 0;
    const best = readBest();
    hudLeft.innerHTML = startedAt
      ? `<strong>${wpm(typed.length, elapsed)}</strong> wpm`
      : 'Type the quote';
    hudRight.innerHTML = best ? `Best <strong>${best}</strong> wpm` : '';
  }

  function onInput() {
    if (finished) return;
    let typed = normalise(input.value);
    if (typed.length > quote.text.length) typed = typed.slice(0, quote.text.length);
    input.value = typed;

    if (!startedAt && typed.length) {
      startedAt = performance.now();
      hint.textContent = '';
      tick = window.setInterval(updateHud, 250);
    }

    if (typed.length > typedTotal) {
      const i = typed.length - 1;
      if (typed[i] !== quote.text[i]) mistakes += 1;
    }
    typedTotal = Math.max(typedTotal, typed.length);

    paint(typed);
    updateHud();

    if (typed === quote.text) finish();
  }

  function finish() {
    finished = true;
    window.clearInterval(tick);
    const elapsed = performance.now() - startedAt;
    const speed = wpm(quote.text.length, elapsed);
    const keystrokes = quote.text.length + mistakes;
    const accuracy = Math.max(0, Math.round((quote.text.length / keystrokes) * 100));
    const best = readBest();
    const isBest = speed > best;
    if (isBest) writeBest(speed);

    paint(input.value);
    hudLeft.innerHTML = isBest ? '<strong>New best</strong>' : 'Done';
    hudRight.innerHTML = `Best <strong>${Math.max(best, speed)}</strong> wpm`;
    result.innerHTML = `
      <div class="game-result-figure"><span>${speed}</span>words per minute</div>
      <div class="game-result-figure"><span>${accuracy}%</span>accuracy</div>
      <div class="game-result-figure"><span>${(elapsed / 1000).toFixed(1)}s</span>time</div>
      <button type="button" class="game-again">Another one</button>`;
    result.hidden = false;
    result.querySelector('.game-again').addEventListener('click', newRound);
    hint.textContent = 'Enter for another quote.';
  }

  function newRound() {
    window.clearInterval(tick);
    quote = pick();
    startedAt = 0;
    typedTotal = 0;
    mistakes = 0;
    finished = false;
    input.value = '';
    result.hidden = true;
    result.innerHTML = '';
    hint.textContent = 'Start typing. Esc to leave.';
    authorEl.textContent = `— ${quote.author}`;
    paint('');
    updateHud();
    input.focus();
  }

  function open() {
    if (!modal) build();
    previouslyFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('game-open');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    newRound();
  }

  function close() {
    window.clearInterval(tick);
    modal.classList.remove('is-open');
    document.body.classList.remove('game-open');
    window.setTimeout(() => {
      modal.hidden = true;
    }, 260);
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus();
  }

  function init() {
    document.querySelectorAll('[data-game-open]').forEach((btn) => btn.addEventListener('click', open));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

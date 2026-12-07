/* Play: a small arcade. Four games share one window.
   Type (quotes, my writing, things worth knowing), Sunset Run,
   Dots (snake) and Compound (2048). Best scores stay in this browser. */
(function () {
  const store = {
    get(key) {
      try {
        return parseInt(localStorage.getItem(`play-best-${key}`) || '0', 10) || 0;
      } catch (err) {
        return 0;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(`play-best-${key}`, String(value));
      } catch (err) {
        /* storage can be blocked; games still work */
      }
    },
  };

  const ORANGE = '#FF6A0D';
  const ORANGE_SOFT = '#FFB27A';
  const INK = '#1A1A18';

  /* ── Passages for the typing game ─────────────────────────────── */

  const WRITING = [
    { text: 'Most people are too shy or too scared to make the first move, which means the move is usually sitting there for the taking.', source: '19 Things That Feel True Enough to Keep' },
    { text: 'The person who shows up to prove they belong is exhausting to be around. The person who shows up to add something is the one people actually want in the room.', source: '19 Things That Feel True Enough to Keep' },
    { text: 'Some people find their thing at 18. Others find it at 45. Both lives can be just as full, and the one who got there later did not lose.', source: '19 Things That Feel True Enough to Keep' },
    { text: 'Nobody is watching you as closely as you fear they are. Once you really feel that, life gets a lot lighter.', source: '19 Things That Feel True Enough to Keep' },
    { text: 'Most of the children who fall short will not fail for want of talent. They will fail because the world never came looking for it.', source: 'The Talent We Waste' },
    { text: 'There is dignity in competence. There is grace in consistency. There is honour in responsibilities fulfilled without fanfare.', source: 'The unbearable anxiety of being just an ordinary human' },
    { text: 'Most human happiness has never resided in fame, followers, or fortune. It has lived on dinner tables, in neighbourhoods, friendships, shared memories, and lives that rarely make history books.', source: 'The unbearable anxiety of being just an ordinary human' },
    { text: 'Sometimes, enough is not a compromise. Sometimes, enough is civilisation\'s greatest achievement.', source: 'The unbearable anxiety of being just an ordinary human' },
    { text: 'In each one the headline sounds like replacement, and the financials describe something quieter.', source: 'Everywhere Except the Income Statement' },
    { text: 'Guys, I beg you to start being the person you wish to be. Picture who you want to be, then go act like them today.', source: 'Post on X' },
    { text: 'I\'ve watched so many people delete it, swear they\'re done, and download it again a week later, me included. I always assumed it was a willpower problem.', source: 'Post on X, on Instagram' },
    { text: 'I don\'t invest often, maybe a handful of times a year, but almost every good decision I\'ve made traces back to a few people.', source: 'Post on X, on Stan Druckenmiller' },
  ];

  const LEARN = [
    { topic: 'What does E = mc² mean?', text: 'Mass and energy are the same thing in different forms. A tiny amount of mass, multiplied by the speed of light squared, holds an enormous amount of energy. It is why the Sun shines.' },
    { topic: 'What is a black hole?', text: 'A black hole is a place where so much mass is packed into so little space that nothing, not even light, can escape its gravity. Its boundary is called the event horizon.' },
    { topic: 'Why is the sky blue?', text: 'Sunlight holds every colour. Air scatters short blue wavelengths far more than long red ones, so blue light reaches your eyes from every part of the sky.' },
    { topic: 'Why are sunsets orange?', text: 'At sunset, light crosses much more air to reach you. Most of the blue is scattered away on the journey, and the reds and oranges are what make it through.' },
    { topic: 'How fast is light?', text: 'Light travels about 300,000 kilometres every second. Sunlight takes roughly eight minutes to reach Earth, so you always see the Sun as it was eight minutes ago.' },
    { topic: 'Does time really slow down?', text: 'Time runs slower for clocks moving fast or sitting deep in gravity. GPS satellites correct for this every day, or the positions on your phone would drift by kilometres.' },
    { topic: 'What is entropy?', text: 'Entropy counts how many ways a system can be arranged. Left alone, things drift toward the more likely, more disordered states, which is why ice melts in a warm room and never refreezes by itself.' },
    { topic: 'Why does compounding matter?', text: 'Compounding means earning returns on your past returns. At ten percent a year, money roughly doubles every seven years. Divide 72 by the rate and you get the doubling time.' },
    { topic: 'What is opportunity cost?', text: 'Opportunity cost is the value of the best thing you gave up to do what you did. Every hour and every dollar carries one, even when nobody sends you the bill.' },
    { topic: 'How long is your DNA?', text: 'DNA is a code written in four letters: A, T, C and G. Stretched out end to end, the DNA inside just one of your cells would be about two metres long.' },
    { topic: 'What is Newton\'s third law?', text: 'For every action there is an equal and opposite reaction. A rocket throws gas out of the back, and the gas pushes the rocket forward. That is why rockets work in space, with nothing to push against.' },
  ];

  function quotePool() {
    const all = Array.isArray(window.SITE_QUOTES) ? window.SITE_QUOTES : [];
    const fits = all.filter((q) => q.text.length >= 30 && q.text.length <= 150);
    return (fits.length ? fits : [{ text: 'The obstacle is the way.', author: 'Marcus Aurelius' }])
      .map((q) => ({ text: q.text, source: q.author }));
  }

  const normalise = (s) => s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-');

  /* ── Game 1: Type ─────────────────────────────────────────────── */

  const TypeGame = {
    id: 'type',
    title: 'Type',
    blurb: 'Type my quotes, my writing, or something worth knowing.',
    mount(root) {
      const modes = {
        quotes: { label: 'Quotes', pool: quotePool },
        writing: { label: 'My writing', pool: () => WRITING },
        learn: { label: 'Learn', pool: () => LEARN },
      };
      let mode = 'quotes';
      let item = null;
      let lastIndex = -1;
      let startedAt = 0;
      let typedTotal = 0;
      let mistakes = 0;
      let finished = false;
      let tick = 0;

      root.innerHTML = `
        <div class="play-tabs" role="tablist">
          ${Object.entries(modes).map(([key, m]) => `<button type="button" class="play-tab" data-mode="${key}" aria-pressed="${key === mode}">${m.label}</button>`).join('')}
        </div>
        <div class="type-hud"><span data-hud-left></span><span data-hud-right></span></div>
        <div class="type-topic" hidden></div>
        <div class="type-text" aria-hidden="true"></div>
        <div class="type-source"></div>
        <div class="type-result" hidden></div>
        <div class="play-hint" data-hint></div>
        <textarea class="type-input" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Type the passage shown"></textarea>`;

      const $ = (sel) => root.querySelector(sel);
      const textEl = $('.type-text');
      const topicEl = $('.type-topic');
      const sourceEl = $('.type-source');
      const input = $('.type-input');
      const hudLeft = $('[data-hud-left]');
      const hudRight = $('[data-hud-right]');
      const result = $('.type-result');
      const hint = $('[data-hint]');
      const bestKey = () => `type-${mode}`;

      function pick() {
        const list = modes[mode].pool();
        let i = Math.floor(Math.random() * list.length);
        if (list.length > 1 && i === lastIndex) i = (i + 1) % list.length;
        lastIndex = i;
        return { ...list[i], text: normalise(list[i].text) };
      }

      function paint(typed) {
        const frag = document.createDocumentFragment();
        for (let i = 0; i < item.text.length; i += 1) {
          const span = document.createElement('span');
          span.textContent = item.text[i];
          if (i < typed.length) span.className = typed[i] === item.text[i] ? 'ok' : 'bad';
          if (i === typed.length && !finished) span.classList.add('caret');
          frag.appendChild(span);
        }
        textEl.replaceChildren(frag);
      }

      const wpm = (chars, ms) => (ms > 0 ? Math.round((chars / 5) / (ms / 60000)) : 0);

      function hud() {
        const best = store.get(bestKey());
        hudLeft.innerHTML = startedAt ? `<strong>${wpm(input.value.length, performance.now() - startedAt)}</strong> wpm` : modes[mode].label;
        hudRight.innerHTML = best ? `Best <strong>${best}</strong> wpm` : '';
      }

      function round() {
        clearInterval(tick);
        item = pick();
        startedAt = 0;
        typedTotal = 0;
        mistakes = 0;
        finished = false;
        input.value = '';
        result.hidden = true;
        result.innerHTML = '';
        topicEl.hidden = !item.topic;
        topicEl.textContent = item.topic || '';
        sourceEl.textContent = item.topic ? '' : `— ${item.source}`;
        hint.textContent = 'Start typing. Esc to go back.';
        paint('');
        hud();
        input.focus();
      }

      function finish() {
        finished = true;
        clearInterval(tick);
        const elapsed = performance.now() - startedAt;
        const speed = wpm(item.text.length, elapsed);
        const accuracy = Math.round((item.text.length / (item.text.length + mistakes)) * 100);
        const best = store.get(bestKey());
        if (speed > best) store.set(bestKey(), speed);
        paint(input.value);
        hudLeft.innerHTML = speed > best ? '<strong>New best</strong>' : 'Done';
        hudRight.innerHTML = `Best <strong>${Math.max(best, speed)}</strong> wpm`;
        result.innerHTML = `
          <div class="play-figure"><span>${speed}</span>words per minute</div>
          <div class="play-figure"><span>${accuracy}%</span>accuracy</div>
          <div class="play-figure"><span>${(elapsed / 1000).toFixed(1)}s</span>time</div>
          <button type="button" class="play-btn">Another one</button>`;
        result.hidden = false;
        result.querySelector('.play-btn').addEventListener('click', round);
        hint.textContent = 'Enter for another.';
      }

      input.addEventListener('input', () => {
        if (finished) return;
        let typed = normalise(input.value).slice(0, item.text.length);
        input.value = typed;
        if (!startedAt && typed.length) {
          startedAt = performance.now();
          hint.textContent = '';
          tick = setInterval(hud, 250);
        }
        if (typed.length > typedTotal && typed[typed.length - 1] !== item.text[typed.length - 1]) mistakes += 1;
        typedTotal = Math.max(typedTotal, typed.length);
        paint(typed);
        hud();
        if (typed === item.text) finish();
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          if (finished) round();
        }
      });
      input.addEventListener('paste', (event) => event.preventDefault());
      root.addEventListener('click', (event) => {
        if (!event.target.closest('button')) input.focus();
      });
      root.querySelectorAll('.play-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          mode = tab.dataset.mode;
          lastIndex = -1;
          root.querySelectorAll('.play-tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
          round();
        });
      });

      round();
      return () => clearInterval(tick);
    },
  };

  /* ── Shared canvas helpers ────────────────────────────────────── */

  function makeCanvas(root, width, height) {
    const canvas = document.createElement('canvas');
    canvas.className = 'play-canvas';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.appendChild(canvas);
    return { canvas, ctx };
  }

  function boardWidth(root, max) {
    return Math.max(260, Math.min(max, root.clientWidth || max));
  }

  function onSwipe(el, handler) {
    let sx = 0;
    let sy = 0;
    el.addEventListener('touchstart', (e) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
        handler('tap');
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) handler(dx > 0 ? 'right' : 'left');
      else handler(dy > 0 ? 'down' : 'up');
    }, { passive: true });
  }

  /* ── Game 2: Sunset Run ───────────────────────────────────────── */

  const RunGame = {
    id: 'run',
    title: 'Sunset Run',
    blurb: 'Jump the posts. It gets faster.',
    mount(root, api) {
      root.innerHTML = '<div class="play-hud"><span data-score>0</span><span data-best></span></div>';
      const W = boardWidth(root, 680);
      const H = 230;
      const { canvas, ctx } = makeCanvas(root, W, H);
      const hint = document.createElement('div');
      hint.className = 'play-hint';
      hint.textContent = 'Space, up arrow or tap to jump.';
      root.appendChild(hint);
      const scoreEl = root.querySelector('[data-score]');
      const bestEl = root.querySelector('[data-best]');

      const GROUND = H - 40;
      const R = 11;
      let state;
      let raf = 0;
      let last = 0;

      function reset() {
        state = { y: GROUND - R, vy: 0, speed: 330, dist: 0, obstacles: [], next: 500, over: false, started: false };
        draw();
        renderHud();
      }

      function renderHud() {
        const best = store.get('run');
        scoreEl.innerHTML = `<strong>${Math.floor(state.dist / 10)}</strong>`;
        bestEl.innerHTML = best ? `Best <strong>${best}</strong>` : '';
      }

      function jump() {
        if (state.over) {
          reset();
          start();
          return;
        }
        if (!state.started) start();
        if (state.y >= GROUND - R - 0.5) state.vy = -640;
      }

      function start() {
        state.started = true;
        hint.textContent = '';
        last = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      }

      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.035);
        last = now;
        update(dt);
        draw();
        if (!state.over) raf = requestAnimationFrame(loop);
      }

      function update(dt) {
        state.speed += dt * 9;
        state.dist += state.speed * dt;
        state.vy += 1900 * dt;
        state.y = Math.min(GROUND - R, state.y + state.vy * dt);
        if (state.y >= GROUND - R) state.vy = 0;

        state.next -= state.speed * dt;
        if (state.next <= 0) {
          const h = 22 + Math.random() * 26;
          const w = 12 + Math.random() * 10;
          state.obstacles.push({ x: W + 20, w, h });
          if (Math.random() < 0.25) state.obstacles.push({ x: W + 20 + w + 8, w: 12, h: 20 + Math.random() * 12 });
          state.next = 260 + Math.random() * 320 + state.speed * 0.25;
        }
        state.obstacles.forEach((o) => { o.x -= state.speed * dt; });
        state.obstacles = state.obstacles.filter((o) => o.x + o.w > -10);

        const px = 70;
        for (const o of state.obstacles) {
          const cx = Math.max(o.x, Math.min(px, o.x + o.w));
          const cy = Math.max(GROUND - o.h, Math.min(state.y, GROUND));
          if ((px - cx) ** 2 + (state.y - cy) ** 2 < (R - 2) ** 2) {
            state.over = true;
            const score = Math.floor(state.dist / 10);
            if (score > store.get('run')) store.set('run', score);
            hint.textContent = 'Space or tap to run again.';
            break;
          }
        }
        renderHud();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        // Sun on the horizon, half set.
        const sunX = W * 0.72;
        const grad = ctx.createRadialGradient(sunX, GROUND, 10, sunX, GROUND, 140);
        grad.addColorStop(0, 'rgba(255,122,26,0.28)');
        grad.addColorStop(1, 'rgba(255,122,26,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, GROUND);
        ctx.fillStyle = ORANGE_SOFT;
        ctx.beginPath();
        ctx.arc(sunX, GROUND, 46, Math.PI, 0);
        ctx.fill();

        // Dotted ground that scrolls.
        ctx.fillStyle = 'rgba(26,26,24,0.35)';
        const offset = state.dist % 14;
        for (let x = -offset; x < W; x += 14) {
          ctx.beginPath();
          ctx.arc(x, GROUND + 6, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(26,26,24,0.15)';
        for (let x = -((state.dist * 0.5) % 22); x < W; x += 22) {
          ctx.beginPath();
          ctx.arc(x, GROUND + 18, 1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Posts.
        ctx.fillStyle = INK;
        state.obstacles.forEach((o) => {
          ctx.beginPath();
          ctx.roundRect(o.x, GROUND - o.h, o.w, o.h + 1, [4, 4, 0, 0]);
          ctx.fill();
        });

        // Runner: an orange dot with a little shadow.
        const lift = (GROUND - R - state.y) / 120;
        ctx.fillStyle = `rgba(26,26,24,${0.18 - Math.min(0.12, lift * 0.12)})`;
        ctx.beginPath();
        ctx.ellipse(70, GROUND + 1, R * (1 - Math.min(0.4, lift * 0.4)), 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ORANGE;
        ctx.beginPath();
        ctx.arc(70, state.y, R, 0, Math.PI * 2);
        ctx.fill();

        if (state.over) {
          ctx.fillStyle = INK;
          ctx.font = '500 15px "Geist Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Game over', W / 2, 60);
        }
      }

      api.onKey((event) => {
        if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
          event.preventDefault();
          jump();
        }
      });
      canvas.addEventListener('pointerdown', jump);

      reset();
      return () => cancelAnimationFrame(raf);
    },
  };

  /* ── Game 3: Dots (snake) ─────────────────────────────────────── */

  const SnakeGame = {
    id: 'snake',
    title: 'Dots',
    blurb: 'Snake on the dot grid. Eat, grow, don\'t bite yourself.',
    mount(root, api) {
      root.innerHTML = '<div class="play-hud"><span data-score>0</span><span data-best></span></div>';
      const N = 20;
      const size = Math.floor(boardWidth(root, 420) / N);
      const S = size * N;
      const { canvas, ctx } = makeCanvas(root, S, S);
      canvas.classList.add('play-canvas--square');
      const hint = document.createElement('div');
      hint.className = 'play-hint';
      hint.textContent = 'Arrow keys or swipe to start.';
      root.appendChild(hint);
      const scoreEl = root.querySelector('[data-score]');
      const bestEl = root.querySelector('[data-best]');

      let snake;
      let dir;
      let queued;
      let food;
      let timer = 0;
      let over = false;
      let started = false;
      let score = 0;

      function placeFood() {
        do {
          food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
        } while (snake.some((p) => p.x === food.x && p.y === food.y));
      }

      function reset() {
        clearTimeout(timer);
        snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
        dir = { x: 1, y: 0 };
        queued = [];
        over = false;
        started = false;
        score = 0;
        placeFood();
        draw();
        hud();
      }

      function hud() {
        const best = store.get('snake');
        scoreEl.innerHTML = `<strong>${score}</strong>`;
        bestEl.innerHTML = best ? `Best <strong>${best}</strong>` : '';
      }

      function step() {
        if (queued.length) dir = queued.shift();
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        const hitWall = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N;
        const hitSelf = snake.some((p, i) => i < snake.length - 1 && p.x === head.x && p.y === head.y);
        if (hitWall || hitSelf) {
          over = true;
          if (score > store.get('snake')) store.set('snake', score);
          hint.textContent = 'Space or tap to play again.';
          draw();
          hud();
          return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score += 1;
          placeFood();
        } else {
          snake.pop();
        }
        draw();
        hud();
        timer = setTimeout(step, Math.max(60, 130 - score * 3));
      }

      function turn(name) {
        if (over) {
          if (name === 'tap' || name === 'space') {
            reset();
          }
          return;
        }
        const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
        const next = map[name];
        if (!next) return;
        const lastDir = queued.length ? queued[queued.length - 1] : dir;
        if (next.x === -lastDir.x && next.y === -lastDir.y) return;
        if (queued.length < 3) queued.push(next);
        if (!started) {
          started = true;
          hint.textContent = '';
          step();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, S, S);
        ctx.fillStyle = 'rgba(26,26,24,0.16)';
        for (let y = 0; y < N; y += 1) {
          for (let x = 0; x < N; x += 1) {
            ctx.beginPath();
            ctx.arc(x * size + size / 2, y * size + size / 2, 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(food.x * size + size / 2, food.y * size + size / 2, size * 0.32, 0, Math.PI * 2);
        ctx.fill();
        snake.forEach((p, i) => {
          ctx.fillStyle = i === 0 ? '#E8540A' : ORANGE;
          ctx.globalAlpha = Math.max(0.45, 1 - i * 0.025);
          ctx.beginPath();
          ctx.arc(p.x * size + size / 2, p.y * size + size / 2, size * 0.44, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        if (over) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fillRect(0, S / 2 - 26, S, 52);
          ctx.fillStyle = INK;
          ctx.font = '500 15px "Geist Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Game over · ${score}`, S / 2, S / 2 + 5);
        }
      }

      api.onKey((event) => {
        const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right', ' ': 'space' };
        if (keys[event.key]) {
          event.preventDefault();
          turn(keys[event.key]);
        }
      });
      onSwipe(canvas, turn);

      reset();
      return () => clearTimeout(timer);
    },
  };

  /* ── Game 4: Compound (2048) ──────────────────────────────────── */

  const CompoundGame = {
    id: 'compound',
    title: 'Compound',
    blurb: '2048. Merge equal tiles and let them double.',
    mount(root, api) {
      root.innerHTML = `
        <div class="play-hud"><span data-score>0</span><span data-best></span></div>
        <div class="c2048" aria-label="Compound board"></div>
        <div class="play-hint">Arrow keys or swipe. Two equal tiles merge into one.</div>
        <button type="button" class="play-btn play-btn--ghost" data-new>New game</button>`;
      const grid = root.querySelector('.c2048');
      const scoreEl = root.querySelector('[data-score]');
      const bestEl = root.querySelector('[data-best]');
      const hint = root.querySelector('.play-hint');
      let cells;
      let score;
      let over;

      function empty() {
        const out = [];
        cells.forEach((row, y) => row.forEach((v, x) => { if (!v) out.push([y, x]); }));
        return out;
      }

      function spawn() {
        const spots = empty();
        if (!spots.length) return;
        const [y, x] = spots[Math.floor(Math.random() * spots.length)];
        cells[y][x] = Math.random() < 0.9 ? 2 : 4;
        return `${y}-${x}`;
      }

      function reset() {
        cells = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
        score = 0;
        over = false;
        spawn();
        spawn();
        hint.textContent = 'Arrow keys or swipe. Two equal tiles merge into one.';
        render();
      }

      function slide(row) {
        const vals = row.filter(Boolean);
        const out = [];
        for (let i = 0; i < vals.length; i += 1) {
          if (vals[i] === vals[i + 1]) {
            out.push(vals[i] * 2);
            score += vals[i] * 2;
            i += 1;
          } else {
            out.push(vals[i]);
          }
        }
        while (out.length < 4) out.push(0);
        return out;
      }

      function move(name) {
        if (over) return;
        const before = JSON.stringify(cells);
        const get = (y, x) => cells[y][x];
        const lines = [];
        for (let i = 0; i < 4; i += 1) {
          if (name === 'left') lines.push([0, 1, 2, 3].map((x) => [i, x]));
          if (name === 'right') lines.push([3, 2, 1, 0].map((x) => [i, x]));
          if (name === 'up') lines.push([0, 1, 2, 3].map((y) => [y, i]));
          if (name === 'down') lines.push([3, 2, 1, 0].map((y) => [y, i]));
        }
        if (!lines.length) return;
        lines.forEach((line) => {
          const merged = slide(line.map(([y, x]) => get(y, x)));
          line.forEach(([y, x], k) => { cells[y][x] = merged[k]; });
        });
        if (JSON.stringify(cells) === before) return;
        const fresh = spawn();
        if (!canMove()) {
          over = true;
          hint.textContent = 'No moves left. Start a new game.';
        }
        if (cells.flat().includes(2048)) hint.textContent = 'You reached 2048. Keep compounding.';
        render(fresh);
      }

      function canMove() {
        if (empty().length) return true;
        for (let y = 0; y < 4; y += 1) {
          for (let x = 0; x < 4; x += 1) {
            if (x < 3 && cells[y][x] === cells[y][x + 1]) return true;
            if (y < 3 && cells[y][x] === cells[y + 1][x]) return true;
          }
        }
        return false;
      }

      function render(fresh) {
        if (score > store.get('compound')) store.set('compound', score);
        scoreEl.innerHTML = `<strong>${score}</strong>`;
        const best = store.get('compound');
        bestEl.innerHTML = best ? `Best <strong>${best}</strong>` : '';
        grid.innerHTML = '';
        cells.forEach((row, y) => row.forEach((v, x) => {
          const cell = document.createElement('div');
          cell.className = 'c2048-cell';
          if (v) {
            const level = Math.min(11, Math.log2(v));
            cell.classList.add('c2048-tile', `c2048-l${level}`);
            if (fresh === `${y}-${x}`) cell.classList.add('is-new');
            cell.textContent = v;
          }
          grid.appendChild(cell);
        }));
      }

      api.onKey((event) => {
        const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
        if (keys[event.key]) {
          event.preventDefault();
          move(keys[event.key]);
        }
      });
      onSwipe(grid, move);
      root.querySelector('[data-new]').addEventListener('click', reset);
      reset();
      return () => {};
    },
  };

  const GAMES = [TypeGame, RunGame, SnakeGame, CompoundGame];
  const ICONS = {
    type: '<span class="play-icon-glyph">Aa</span>',
    run: '<span class="play-icon-run"></span>',
    snake: '<span class="play-icon-snake"><i></i><i></i><i></i><i></i></span>',
    compound: '<span class="play-icon-glyph play-icon-glyph--mono">2048</span>',
  };

  /* ── Arcade shell ─────────────────────────────────────────────── */

  let modal = null;
  let board = null;
  let titleEl = null;
  let backBtn = null;
  let cleanup = null;
  let keyHandler = null;
  let previouslyFocused = null;

  function build() {
    modal = document.createElement('div');
    modal.className = 'game-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Play');
    modal.innerHTML = `
      <div class="play-bar">
        <button type="button" class="play-back" hidden>&larr; Games</button>
        <span class="play-title">Play</span>
        <button type="button" class="game-close" aria-label="Close">&times;</button>
      </div>
      <div class="play-board"></div>`;
    document.body.appendChild(modal);
    board = modal.querySelector('.play-board');
    titleEl = modal.querySelector('.play-title');
    backBtn = modal.querySelector('.play-back');
    modal.querySelector('.game-close').addEventListener('click', close);
    backBtn.addEventListener('click', menu);
    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (cleanup) menu();
        else close();
        return;
      }
      if (keyHandler && event.target.tagName !== 'TEXTAREA') keyHandler(event);
    });
  }

  function teardown() {
    if (cleanup) cleanup();
    cleanup = null;
    keyHandler = null;
  }

  function menu() {
    teardown();
    backBtn.hidden = true;
    titleEl.textContent = 'Play';
    board.className = 'play-board';
    board.innerHTML = `<div class="play-menu">${GAMES.map((g) => `
      <button type="button" class="play-card" data-game="${g.id}">
        <span class="play-icon play-icon--${g.id}" aria-hidden="true">${ICONS[g.id]}</span>
        <span class="play-card-body">
          <span class="play-card-title">${g.title}</span>
          <span class="play-card-desc">${g.blurb}</span>
        </span>
      </button>`).join('')}</div>`;
    board.querySelectorAll('.play-card').forEach((card) => {
      card.addEventListener('click', () => launch(card.dataset.game));
    });
    const first = board.querySelector('.play-card');
    if (first) first.focus();
  }

  function launch(id) {
    teardown();
    const game = GAMES.find((g) => g.id === id);
    backBtn.hidden = false;
    titleEl.textContent = game.title;
    board.className = `play-board play-board--${id}`;
    board.innerHTML = '';
    const api = { onKey: (fn) => { keyHandler = fn; } };
    cleanup = game.mount(board, api) || (() => {});
    if (id !== 'type') {
      modal.setAttribute('tabindex', '-1');
      modal.focus();
    }
  }

  function open(gameId) {
    if (!modal) build();
    previouslyFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('game-open');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    if (gameId) launch(gameId);
    else menu();
  }

  function close() {
    teardown();
    modal.classList.remove('is-open');
    document.body.classList.remove('game-open');
    setTimeout(() => { modal.hidden = true; }, 260);
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus();
  }

  function init() {
    document.querySelectorAll('[data-game-open]').forEach((btn) => btn.addEventListener('click', () => open(btn.dataset.gameOpen || '')));
  }

  window.SitePlay = { open };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

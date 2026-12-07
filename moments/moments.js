/* Moments: posts on X that travelled furthest, and the ones people kept.
   Numbers are a snapshot from x.com (profile, sorted by Popular).
   To add one: copy a row, paste the post id from its URL, update the counts. */
(function () {
  const SNAPSHOT = 'December 6, 2026';
  const HANDLE = 'rishabhkio';

  const MOMENTS = [
    { id: '2114481043726041529', date: '2026-10-25', views: 3344241, likes: 53315, saves: 14119, text: 'i read this at least once a month.', featured: true },
    { id: '2123804433985200190', date: '2026-11-20', views: 2988670, likes: 29622, saves: 11869, text: 'The Riemann Hypothesis may have just been solved.', featured: true },
    { id: '2114892366586823133', date: '2026-10-27', views: 1550848, likes: 17065, saves: 7757, text: 'In computer science there is a famous kind of puzzle called 3-SAT.', featured: true },
    { id: '2126432214699196927', date: '2026-11-27', views: 1077030, likes: 7290, saves: 6907, text: 'I finally understand why nobody can quit Instagram.', featured: true },
    { id: '2124718046262554950', date: '2026-11-23', views: 767201, likes: 3283, saves: 2478, text: 'I wish God had gifted me with this kind of writing ability.' },
    { id: '2115141391756259631', date: '2026-10-27', views: 568717, likes: 14740, saves: 8622, text: 'Guys, I beg you to start being the person you wish to be.', featured: true },
    { id: '2127570696226091161', date: '2026-12-01', views: 434535, likes: 6145, saves: 2198, text: 'to everyone who doesn’t believe in angels and god.' },
    { id: '2115245120849158442', date: '2026-10-28', views: 327884, likes: 2814, saves: 1624, text: 'A kid who was bad at maths, rejected by 25 universities and turned down by DeepMind.' },
    { id: '2116673069255381207', date: '2026-10-31', views: 282035, likes: 3764, saves: 5555, text: 'Do me a favour: take some time this weekend and read this.' },
    { id: '2124925764550181142', date: '2026-11-23', views: 267194, likes: 3708, saves: 1317, text: 'Anthropic mathematician Levent Alpöge made history not once but 8 times in about 4 months.' },
    { id: '2128317546101129505', date: '2026-12-03', views: 214226, likes: 3598, saves: 3672, text: 'a remarkable essay written by sam altman called “the days are long but the decades are short”.' },
    { id: '2118881624246939767', date: '2026-11-07', views: 181717, likes: 3127, saves: 935, text: 'Peter Thiel’s bets are just too unique.' },
    { id: '2121981550765985977', date: '2026-11-15', views: 180522, likes: 762, saves: 479, text: 'Was curious about Mira Murati’s life journey, so I used Autumn to find out.' },
    { id: '2122707168746938806', date: '2026-11-17', views: 144483, likes: 1423, saves: 2290, text: 'I don’t invest often, maybe a handful of times a year, but almost every good decision I’ve made traces back to a few people.' },
    { id: '2128014626591756499', date: '2026-12-02', views: 140553, likes: 2527, saves: 3034, text: 'an essay by sam altman i read often to take better decisions in life.' },
    { id: '2121281474301493375', date: '2026-11-13', views: 105469, likes: 1516, saves: 1773, text: 'patrick collison’s timeless advice for people in their teens and 20s.' },
    { id: '2114494249613799511', date: '2026-10-25', views: 40367, likes: 653, saves: 324, text: 'This summer, I had dinner in San Francisco with a founder who runs a $13 billion company.' },
  ];

  function compact(n) {
    if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M`;
    if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
    return String(n);
  }

  function formatDate(iso) {
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function row(m, mode) {
    const a = document.createElement('a');
    a.className = 'moment';
    a.href = `https://x.com/${HANDLE}/status/${m.id}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const lead = mode === 'saves' ? m.saves : m.views;
    const leadLabel = mode === 'saves' ? 'saves' : 'views';

    a.innerHTML = `
      <span class="moment-stat">
        <span class="moment-stat-num">${compact(lead)}</span>
        <span class="moment-stat-label">${leadLabel}</span>
      </span>
      <span class="moment-body">
        <span class="moment-text"></span>
        <span class="moment-meta">${formatDate(m.date)} · ${compact(m.likes)} likes · ${mode === 'saves' ? `${compact(m.views)} views` : `${compact(m.saves)} saves`}</span>
      </span>
      <span class="moment-arrow" aria-hidden="true">↗</span>`;
    a.querySelector('.moment-text').textContent = m.text;
    return a;
  }

  function render(list, mode, limit) {
    const sorted = MOMENTS
      .filter((m) => (limit ? m.featured : true))
      .slice()
      .sort((x, y) => (mode === 'saves' ? y.saves - x.saves : y.views - x.views));
    const items = limit ? sorted.slice(0, limit) : sorted;
    list.replaceChildren(...items.map((m) => row(m, mode)));
  }

  function init() {
    document.querySelectorAll('[data-moments-list]').forEach((list) => {
      const limit = parseInt(list.getAttribute('data-moments-limit') || '0', 10);
      let mode = 'views';
      render(list, mode, limit);

      const tabs = document.querySelectorAll('[data-moments-sort]');
      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          mode = tab.getAttribute('data-moments-sort');
          tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
          list.classList.add('is-sorting');
          setTimeout(() => {
            render(list, mode, limit);
            list.classList.remove('is-sorting');
          }, 180);
        });
      });
    });

    document.querySelectorAll('[data-moments-summary]').forEach((el) => {
      const total = MOMENTS.reduce((s, m) => s + m.views, 0);
      const saves = MOMENTS.reduce((s, m) => s + m.saves, 0);
      const million = MOMENTS.filter((m) => m.views >= 1e6).length;
      el.innerHTML = `
        <div class="moments-figure"><span>${compact(total)}</span>views across these posts</div>
        <div class="moments-figure"><span>${million}</span>posts past a million</div>
        <div class="moments-figure"><span>${compact(saves)}</span>times saved</div>`;
    });

    document.querySelectorAll('[data-moments-snapshot]').forEach((el) => {
      el.textContent = SNAPSHOT;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

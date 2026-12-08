/* A quiet trail at the bottom of each section page, so a visitor
   can keep wandering without going back to the start. */
(function () {
  const sections = [
    { key: 'writings', href: '/writings/', label: 'writing' },
    { key: 'x', href: '/x/', label: 'on x' },
    { key: 'projects', href: '/projects/', label: 'projects' },
    { key: 'portfolio', href: '/portfolio/', label: 'portfolio' },
    { key: 'provisioned', href: '/provisioned/', label: 'provisioned' },
  ];

  function init() {
    if (!document.body.classList.contains('page-section')) return;
    const container = document.querySelector('.container');
    if (!container) return;

    const first = location.pathname.split('/').filter(Boolean)[0] || '';
    const at = sections.findIndex((s) => s.key === first);
    if (at < 0) return;

    const next = sections[(at + 1) % sections.length];
    const rest = sections.filter((s, i) => i !== at && s !== next);

    const nav = document.createElement('nav');
    nav.className = 'section-trail';
    nav.setAttribute('aria-label', 'Keep exploring');
    nav.innerHTML = `
      <a class="trail-next" href="${next.href}"><span class="trail-label">next</span><span class="trail-word">${next.label}</span><span class="trail-arrow" aria-hidden="true">&rarr;</span></a>
      <p class="trail-rest">or ${rest.map((s) => `<a href="${s.href}">${s.label}</a>`).join(', ')}, or <a href="/">back to the start</a></p>`;
    container.appendChild(nav);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

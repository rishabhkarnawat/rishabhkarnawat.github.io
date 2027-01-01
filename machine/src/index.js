import { dress } from './kit.js';
import { mount } from './stage.js';
import turbine from './turbine.js';
import engine from './engine.js';
import watch from './watch.js';
import { spool, bearing, gearbox, gears, wheel } from './parts.js';

const ALL = { turbine, spool, bearing, gearbox, engine, watch, gears, wheel };
// the ring on the home page: which option each machine stands for
const RING = [['turbine', turbine], ['writing', spool], ['portfolio', engine], ['x', bearing], ['provisioned', watch], ['play', gears], ['projects', gearbox], ['quotes', wheel]];

// <div class="machine" data-machine="ring"> holds all of them, and data-machine="gearbox" only that one.
// Links with data-part="..." on the same page, or in the same dialog, light up that part.
function all(root = document) {
  const el = root.querySelector('[data-machine]');
  if (!el || el.stage) return;
  const ring = el.dataset.machine === 'ring', layer = (x) => x.closest('[role="dialog"]');
  // every machine in the ring stands for one link on the page: an option, or the donate link for the turbine
  const link = (name) => root.querySelector(`[data-part="${name}"]`), title = (a) => a.dataset.name || a.textContent;
  const caption = el.querySelector('.caption');

  const opened = (name, over) => {
    RING.forEach(([n]) => link(n).classList.toggle('is-lit', n === (over || name)));
    caption.classList.toggle('is-shown', Boolean(name));
    el.parentElement.classList.toggle('is-open', Boolean(name));
    if (!name) return;
    caption.querySelector('strong').textContent = title(link(name));
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // on a small phone
  };
  const list = ring ? RING : RING.filter(([, make]) => make === ALL[el.dataset.machine]);
  const stage = mount(el, list.map(([name, make]) => [name, () => { dress(name); return make(); }]), ring ? { opened, enter: (name) => link(name).click() } : {});
  if (!stage) return;
  el.stage = stage;
  caption?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.matches('.enter')) stage.enter(); else if (b) stage.choose(-1); });
  const point = (on) => (e) => { const a = e.target.closest('[data-part]'); if (a && layer(a) === layer(el)) stage.pick(on ? a.dataset.part : null); };
  root.addEventListener('pointerover', point(true)); root.addEventListener('pointerout', point(false));
  root.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) point(true)(e); }); root.addEventListener('focusout', point(false));
}

window.Machine = { all };
// words first, machines after the first paint
requestAnimationFrame(() => setTimeout(all));

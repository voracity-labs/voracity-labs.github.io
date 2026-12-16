// Entry point. Everything here is an enhancement: without it the page is still complete text.

import { initCitations } from './citations.js';
import { initBallots } from './ballots.js';
import { initMark } from './mark.js';
import { initMission } from './mission.js?v=5';
import { initGraph } from './graph.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

// Each part is isolated: one failing must not take the others with it.
const safely = (label, fn) => {
  try {
    fn();
    return true;
  } catch (err) {
    console.error(`[voracity] ${label} failed:`, err);
    return false;
  }
};

safely('year', () => { $('[data-year]').textContent = new Date().getFullYear(); });
safely('ballots', () => initBallots(document));
safely('citations', () => initCitations(document));
safely('mission', () => {
  initMission($('#mission canvas'), $$('.idea'));
  $('#mission').classList.add('is-drawn');
});
safely('graph', () => initGraph($('#sources'), $('#sources canvas')));
if (!safely('mark', () => initMark($('#mark'), $('#stage'), $('.hero-words')))) {
  $('#stage').append(Object.assign(new Image(), { src: 'assets/logo-mark.webp', alt: 'The Voracity Labs mark' }));
}

// The header names the section being read, and turns black over the black ones.
safely('header', () => {
  const links = new Map($$('.site-header nav a').map((a) => [a.hash.slice(1), a]));
  const reading = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) links.get(e.target.id).setAttribute('aria-current', 'true');
      else links.get(e.target.id).removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((_, id) => reading.observe(document.getElementById(id)));

  const header = $('.site-header');
  const black = $$('#mission, #contact');
  const tone = () => {
    const line = header.offsetHeight + 2;
    header.classList.toggle('is-dark', black.some((el) => {
      const r = el.getBoundingClientRect();
      return r.top < line && r.bottom > line;
    }));
  };
  addEventListener('scroll', tone, { passive: true });
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--header', `${header.offsetHeight}px`);
    tone();
  }).observe(header);
});

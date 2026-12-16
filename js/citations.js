// Hover cards for citations. The #sources list in the page is the only place a source is
// described, and every card is read from it.

export function initCitations(doc) {
  const win = doc.defaultView;
  const card = doc.getElementById('card');
  const sources = new Map([...doc.querySelectorAll('#sources li')].map((li) => [
    li.querySelector('a').href,
    { title: li.dataset.title || li.querySelector('a').textContent.trim(), note: li.querySelector('span').textContent.trim() },
  ]));
  const hide = () => { card.hidden = true; };

  function show(link) {
    // Where the sources are a plain list, their notes are already on the page.
    if (link.closest('#sources') && !link.closest('.is-graph')) return;
    const s = sources.get(link.href);
    const make = (tag, text) => Object.assign(doc.createElement(tag), { textContent: text });
    card.replaceChildren(make('b', s.title), make('span', s.note), make('small', new URL(link.href).hostname.replace(/^www\./, '')));
    card.hidden = false;
    const gap = 10;
    const r = link.getClientRects()[0];
    const below = r.bottom + gap;
    const top = below + card.offsetHeight < win.innerHeight ? below : r.top - card.offsetHeight - gap;
    card.style.left = `${Math.max(16, Math.min(r.left, doc.documentElement.clientWidth - card.offsetWidth - 16))}px`;
    card.style.top = `${Math.max(8, top)}px`;
  }

  for (const link of doc.querySelectorAll('a.src, #sources li a')) {
    if (!sources.has(link.href)) {
      console.warn('[voracity] citation missing from #sources:', link.href);
      continue;
    }
    link.addEventListener('mouseenter', () => show(link));
    link.addEventListener('mouseleave', hide);
    link.addEventListener('focus', () => show(link));
    link.addEventListener('blur', hide);
  }
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  win.addEventListener('scroll', hide, { passive: true });
}

// Page furniture shared by every page, mostly for phones: the site nav folds
// into a menu button, and the two side panels become sheets opened by a pair
// of buttons under the title, so the picture stays visible until you ask for
// the text. On wide screens none of this shows; the styles are in style.css.

const phone = matchMedia('(max-width: 860px)');

function initNav() {
  const nav = document.querySelector('.pages');
  if (!nav) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'navToggle';
  btn.setAttribute('aria-label', 'Menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><path d="M1,1H17M1,7H17M1,13H17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  nav.prepend(btn);
  const open = (on) => {
    nav.classList.toggle('open', on);
    btn.setAttribute('aria-expanded', String(on));
  };
  btn.addEventListener('click', () => open(!nav.classList.contains('open')));
  // A group's menu opens on hover, keyboard focus or a tap.
  const groups = [...nav.querySelectorAll('.group')];
  const shut = (except) => { for (const g of groups) if (g !== except) { g.classList.remove('open'); g.firstElementChild.setAttribute('aria-expanded', 'false'); } };
  const hover = matchMedia('(hover: hover)');
  const show = (g, on) => { g.classList.toggle('open', on); g.firstElementChild.setAttribute('aria-expanded', String(on)); };
  for (const g of groups) {
    // With a mouse: open while the pointer is over the group, and close when it leaves.
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !phone.matches) { shut(g); show(g, true); } });
    g.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || phone.matches) return;
      show(g, false);
      if (g.contains(document.activeElement)) document.activeElement.blur();
    });
    // By touch: a tap opens it and a second tap closes it. With a mouse a click just keeps it open.
    g.firstElementChild.addEventListener('click', () => { shut(g); show(g, hover.matches ? true : !g.classList.contains('open')); });
    // By keyboard: open while focus is inside.
    g.addEventListener('focusin', () => { if (g.firstElementChild.matches(':focus-visible') || g.querySelector('a:focus-visible')) show(g, true); });
    g.addEventListener('focusout', (e) => { if (!g.contains(e.relatedTarget)) show(g, false); });
  }
  addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) { open(false); shut(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); shut(); document.activeElement?.blur?.(); } });
}

function initSheets() {
  const ident = document.querySelector('.ident');
  const about = ident?.querySelector('.about');
  const panel = document.querySelector('.panel');
  const dock = document.querySelector('.dock');
  if (!about || !panel) return;

  const tabs = document.createElement('div');
  tabs.className = 'sheetTabs';
  tabs.innerHTML = `
    <button type="button" data-sheet="facts" aria-pressed="false">${about.dataset.tab || 'Facts'}</button>
    <button type="button" data-sheet="panel" aria-pressed="false">${panel.dataset.tab || 'More'}</button>`;
  about.after(tabs);

  let open = null;
  // Sheets fill the gap between the title and the dock, whatever height those are.
  function place() {
    const floor = (dock ? dock.getBoundingClientRect().top : innerHeight) - 10;
    const top = open === 'facts' ? ident.getBoundingClientRect().top : tabs.getBoundingClientRect().bottom + 8;
    const root = document.documentElement.style;
    root.setProperty('--sheetTop', `${top}px`);
    root.setProperty('--sheetMax', `${Math.max(160, floor - top)}px`);
  }
  function set(which) {
    open = which;
    ident.classList.toggle('facts', open === 'facts');
    document.body.classList.toggle('sheetPanel', open === 'panel');
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.sheet === open));
    if (open !== 'facts') ident.scrollTop = 0;
    place();
  }
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) set(open === b.dataset.sheet ? null : b.dataset.sheet);
  });
  addEventListener('resize', place);
  // A page can ask for a sheet, e.g. when a layer of the star is tapped.
  addEventListener('opensheet', (e) => { if (phone.matches && open !== e.detail) set(e.detail); });
}

initNav();
initSheets();

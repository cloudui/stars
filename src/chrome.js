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
  // The nav's own z-index counts only inside its container (.ident is fixed, so it is a stacking context of its
  // own), and things a page sets above it, such as the Sun page's ladder, drew over an open menu. While a menu
  // is open the container is lifted above everything else.
  const lift = () => { nav.parentElement.style.zIndex = nav.classList.contains('open') || nav.classList.contains('menuOpen') ? '50' : ''; };
  const open = (on) => {
    nav.classList.toggle('open', on);
    btn.setAttribute('aria-expanded', String(on));
    lift();
  };
  btn.addEventListener('click', () => open(!nav.classList.contains('open')));
  // The wide panel opens on hover, keyboard focus or a tap, lit at the group pointed at.
  const buttons = [...nav.querySelectorAll(':scope > .group')];
  const cols = [...nav.querySelectorAll('.navCol')];
  const hover = matchMedia('(hover: hover)');
  let lit = null;
  const light = (i) => {
    lit = i;
    nav.classList.add('menuOpen');
    for (const b of buttons) b.setAttribute('aria-expanded', String(b.dataset.i === i));
    for (const c of cols) c.classList.toggle('on', c.dataset.i === i);
    lift();
  };
  const shut = () => {
    lit = null;
    nav.classList.remove('menuOpen');
    for (const b of buttons) b.setAttribute('aria-expanded', 'false');
    lift();
  };
  const folded = () => nav.classList.contains('fold');
  for (const b of buttons) {
    // With a mouse: open while the pointer is over the nav or the panel, lit at the group under it.
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !folded()) light(b.dataset.i); });
    // By touch: a tap opens it, a tap on another group moves the light, a second tap closes it. With a mouse a click just keeps it open.
    b.addEventListener('click', () => { if (!hover.matches && lit === b.dataset.i) shut(); else light(b.dataset.i); });
    // By keyboard: open while focus is on a group or inside the panel.
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) light(b.dataset.i); });
  }
  for (const c of cols) {
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !folded()) light(c.dataset.i); });
    c.addEventListener('focusin', () => { if (!folded()) light(c.dataset.i); });
  }
  nav.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse' || folded()) return;
    shut();
    if (nav.contains(document.activeElement)) document.activeElement.blur();
  });
  nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) shut(); });
  addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) { open(false); shut(); } });

  // Folded into the menu button on phones, and on any window where the full nav would run
  // into the panel at the top right. Measured, not a fixed width, since the nav grows with the site.
  const blockers = [...document.querySelectorAll('.panel')];
  function fold() {
    let on = phone.matches;
    if (!on) {
      nav.classList.remove('fold');
      document.body.classList.remove('navFold');
      const r = nav.getBoundingClientRect();
      on = blockers.some((el) => {
        const b = el.getBoundingClientRect();
        return b.width > 0 && b.top < r.bottom + 8 && b.bottom > r.top && b.left - 12 < r.right;
      });
    }
    if (!on) open(false);
    if (on) shut();
    nav.classList.toggle('fold', on);
    document.body.classList.toggle('navFold', on && !phone.matches);
  }
  fold();
  addEventListener('resize', fold);
  phone.addEventListener('change', fold);
  document.fonts?.ready.then(fold);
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

  // On a phone the title stays where it is and everything else on the left
  // moves into a sheet of its own, which opens under the two buttons just as
  // the panel does. The sheet scrolls; the buttons never do, so they can
  // always close it. The elements are moved, not copied, so their ids and
  // listeners still work; on a wide screen they go back where they were.
  const sheet = document.createElement('div');
  sheet.className = 'factsSheet';
  document.body.append(sheet);
  const order = [...about.children];
  const extra = [...ident.querySelectorAll(':scope > .hr, :scope > .toSheet')];
  const moved = [...order.filter((el) => !el.matches('h1, .titleRow, .phase, .kicker')), ...extra];
  function fold() {
    if (phone.matches) sheet.append(...moved);
    else { about.append(...order); ident.append(...extra); }
  }

  let open = null;
  // Sheets fill the gap between the buttons and the dock, whatever height those are.
  function place() {
    const floor = (dock ? dock.getBoundingClientRect().top : innerHeight) - 10;
    const top = tabs.getBoundingClientRect().bottom + 8;
    const root = document.documentElement.style;
    root.setProperty('--sheetTop', `${top}px`);
    root.setProperty('--sheetMax', `${Math.max(160, floor - top)}px`);
  }
  function set(which) {
    open = which;
    document.body.classList.toggle('sheetFacts', open === 'facts');
    document.body.classList.toggle('sheetPanel', open === 'panel');
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.sheet === open));
    sheet.scrollTop = 0;
    place();
  }
  fold();
  phone.addEventListener('change', () => { fold(); if (!phone.matches) set(null); });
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

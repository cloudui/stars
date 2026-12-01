// Fades the bottom edge of a scrolling column only while there is more below,
// so the last line is fully readable once you reach it.
export function fadeWhenMore(el) {
  const update = () => el.classList.toggle('more', el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  el.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(el);
  new MutationObserver(update).observe(el, { subtree: true, childList: true, characterData: true });
  update();
}

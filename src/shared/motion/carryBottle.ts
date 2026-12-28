/** Carries a bottle between its card and the open sheet using the browser's view
 *  transitions. Where those are missing, or motion is reduced, the change just
 *  happens. The sheet's picture owns the name "bottle" in CSS; the card borrows
 *  it for the side of the transition the sheet is not on. */
export function carryBottle(id: string, opening: boolean, change: () => void) {
  const card = document.querySelector<HTMLElement>(`[data-bottle="${CSS.escape(id)}"]`);
  const box = card?.getBoundingClientRect();
  const visible = box && box.bottom > 64 && box.top < window.innerHeight;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!card || !visible || still || !document.startViewTransition) return change();

  if (opening) card.style.viewTransitionName = 'bottle';
  const transition = document.startViewTransition(async () => {
    card.style.viewTransitionName = opening ? '' : 'bottle';
    change();
    // the router commits a moment later; frames are paused here, so poll on a timer
    const giveUp = performance.now() + 400;
    while (Boolean(document.querySelector('.sheet-bottle')) !== opening && performance.now() < giveUp)
      await new Promise((r) => setTimeout(r, 8));
  });
  void transition.finished.finally(() => {
    card.style.viewTransitionName = '';
  });
}

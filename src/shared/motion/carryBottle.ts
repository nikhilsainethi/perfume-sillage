/** Carries a bottle between its card and the open sheet using the browser's view
 *  transitions. Where those are missing, or motion is reduced, the change just
 *  happens. The sheet's picture owns the name "bottle" in CSS; the card borrows
 *  it for the side of the transition the sheet is not on. */
export function carryBottle(id: string, opening: boolean, change: () => void) {
  const card = document.querySelector<HTMLElement>(`[data-bottle="${CSS.escape(id)}"]`);
  const visible = (el: Element | null) => {
    const box = el?.getBoundingClientRect();
    return box && box.bottom > 64 && box.top < window.innerHeight;
  };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!card || !visible(card) || still || !document.startViewTransition) return change();
  // A reader who scrolled past the mobile photo shouldn't see it fly in from
  // several screens above when they dismiss the journal.
  if (!opening && !visible(document.querySelector('.sheet-bottle'))) return change();

  if (opening) card.style.viewTransitionName = 'bottle';
  const transition = document.startViewTransition(async () => {
    card.style.viewTransitionName = opening ? '' : 'bottle';
    change();
    // the router commits a moment later; frames are paused here, so poll on a timer
    const giveUp = performance.now() + 400;
    while (Boolean(document.querySelector('.sheet-bottle')) !== opening && performance.now() < giveUp)
      await new Promise((r) => setTimeout(r, 8));
  });
  // Release the name as soon as snapshots are complete. A quick reopen must
  // not inherit the previous card's name while its animation is still running.
  const release = () => { card.style.viewTransitionName = ''; };
  void transition.ready.then(release, release);
}

/** Leave page scrolling, pinch-to-zoom and browser shortcuts untouched.
 * Shift-wheel gives a vertical mouse wheel the same control as a trackpad. */
export function horizontalWheel(event: WheelEvent, page: number) {
  if (event.ctrlKey || event.metaKey || event.altKey) return 0;
  const x = event.deltaX || (event.shiftKey ? event.deltaY : 0);
  if (!x || (!event.shiftKey && Math.abs(x) <= Math.abs(event.deltaY))) return 0;
  if (event.cancelable) event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page : 1;
  return x * unit;
}

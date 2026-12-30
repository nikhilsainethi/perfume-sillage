/** A single light tick for a deliberate selection. Never buzz on hover,
 * page scroll or the inertial tail of a trackpad gesture. */
export function selectionTick(pointer: string | undefined) {
  if (pointer !== 'touch' || !navigator.vibrate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { navigator.vibrate(10); } catch { /* An embedded browser can deny vibration. */ }
}

// Marks the next view transition as a "fan" one (index.css): the new page opens like a fan from a
// pivot at the bottom of the screen. Used when a main menu item opens another area.
let timer: number | undefined;

export function markFanSweep() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.vt = 'fan';
  window.clearTimeout(timer);
  // Long enough for the router to start the transition and the sweep to finish.
  timer = window.setTimeout(() => delete root.dataset.vt, 1200);
}

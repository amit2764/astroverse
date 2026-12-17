// The method strip's edges.
//
// The row of method pills scrolls sideways, and a scrolling row of pills is normally
// allowed to show half a pill at each edge. On this screen that reads as a bug: a
// sliced word at the edge of a list of methods looks like a layout that broke rather
// than an invitation to scroll. So the row is held to two rules, both measured here:
//
//   1. The left edge always starts on a pill's own left edge. Anything the row was
//      scrolled to is pulled back to the boundary of the pill it lands inside, once
//      the scroll has settled rather than during the drag.
//   2. The right edge keeps running to the screen edge and dissolves over its last
//      28px, so the row reads as continuing rather than as ending in a hole, and no
//      pill is cut by a hard line.
//
// Both are geometry, not styling: the numbers come from the rendered pills, so a
// longer label or a narrower phone moves the edges with them.

const PILL = "[data-method-pill]";

function geometry(track: HTMLElement) {
  const style = getComputedStyle(track);
  const box = track.getBoundingClientRect();
  const left = box.left + (parseFloat(style.paddingLeft) || 0);
  const right = box.right - (parseFloat(style.paddingRight) || 0);
  return { left, right };
}

/** Where the row's own visible area begins, in scroll coordinates. */
export function stripContentLeft(track: HTMLElement): number {
  return parseFloat(getComputedStyle(track).paddingLeft) || 0;
}

/**
 * Pull the row back to the pill boundary it is sitting inside, so the left edge shows a
 * whole pill. Called after the scroll settles and after any scroll the screen itself
 * makes, never during a drag.
 */
export function snapMethodStrip(track: HTMLElement): void {
  if (track.scrollLeft <= 1) return;
  const pills = Array.from(track.querySelectorAll<HTMLElement>(PILL));
  if (!pills.length) return;
  const { left } = geometry(track);
  const first = pills.find((pill) => pill.getBoundingClientRect().left >= left - 0.5) ?? pills[pills.length - 1];
  const delta = first.getBoundingClientRect().left - left;
  if (Math.abs(delta) > 0.5) track.scrollLeft = Math.max(0, track.scrollLeft + delta);
}

/**
 * Bring the chosen method to the left edge of the row, and check again once the reading
 * it loaded has laid out. The first pass can measure a row that is still the previous
 * screen's: the correction pass is what keeps the chosen pill from landing a pill short
 * of the edge.
 */
export function alignSelectedPill(track: HTMLElement): void {
  const run = () => {
    const pill = track.querySelector<HTMLElement>('[data-on="true"]');
    if (!pill) return;
    const { left, right } = geometry(track);
    const box = pill.getBoundingClientRect();
    if (box.left >= left - 0.5 && box.right <= right + 0.5) return;
    track.scrollLeft = offsetForPill(track, pill);
  };
  run();
  requestAnimationFrame(run);
  window.setTimeout(run, 260);
}

/**
 * How wide the right-hand dissolve has to be. It is measured from the pill that would be
 * cut, not fixed: the fade then covers that whole pill, so a word is never left half
 * legible at the edge, and the row still paints to the edge instead of ending in a gap.
 */
export function fadeMethodStrip(track: HTMLElement): void {
  const pills = Array.from(track.querySelectorAll<HTMLElement>(PILL));
  const { left, right } = geometry(track);
  // The left edge snaps to a pill boundary when a scroll settles, but a scroll in flight
  // can leave a sliver there, so the pill it cuts is ghosted the same way as the right one.
  const leftCut = pills.find((pill) => {
    const box = pill.getBoundingClientRect();
    return box.left < left - 1 && box.right > left + 1;
  });
  for (const pill of pills) pill.removeAttribute("data-edge-left");
  if (leftCut) leftCut.setAttribute("data-edge-left", "true");
  const sliced = pills.find((pill) => {
    const box = pill.getBoundingClientRect();
    return box.left < right - 1 && box.right > right + 1;
  });
  // A gradient over text still leaves the letters legible, so the pill that would be cut
  // is also ghosted: it reads as "there is more to the right", which is what it is, rather
  // than as a tab that broke. Every other pill is left at full strength.
  for (const pill of pills) pill.removeAttribute("data-edge");
  if (!sliced) {
    track.style.setProperty("--strip-fade", "20px");
    return;
  }
  sliced.setAttribute("data-edge", "true");
  const width = Math.round(right - sliced.getBoundingClientRect().left) + 8;
  track.style.setProperty("--strip-fade", `${Math.min(160, Math.max(20, width))}px`);
}

/** The scroll offset that puts one pill's left edge at the row's left edge. */
export function offsetForPill(track: HTMLElement, pill: HTMLElement): number {
  const { left } = geometry(track);
  const delta = pill.getBoundingClientRect().left - left;
  return Math.max(0, track.scrollLeft + delta);
}

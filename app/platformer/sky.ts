/**
 * The top of what can be seen, in page coordinates. Above the page is open sky: while the window
 * is scrolled to the top, anything up there counts as in view, however high it goes.
 */
export function skyTop(): number {
  return scrollY <= 1 ? -Infinity : scrollY;
}

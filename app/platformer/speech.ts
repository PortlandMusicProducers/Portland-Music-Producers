/**
 * A speech bubble over a character's name tag, up for a while and then gone. It stays within the
 * window sideways, with its tail still pointing at the character.
 */
export class Speech {
  readonly element = document.createElement("p");
  private wait = 0;
  private left = 0;
  private width = 0;

  constructor() {
    this.element.className = "platformer-speech";
    this.element.hidden = true;
  }

  /** Says this for so many seconds, starting after a delay. */
  say(text: string, seconds: number, delay = 0) {
    this.element.textContent = text;
    this.wait = delay;
    this.left = delay + seconds;
    this.element.hidden = true;
    this.width = 0;
  }

  clear() {
    this.left = 0;
    this.element.hidden = true;
  }

  /** Counts down, and places the bubble over a character whose feet are at x and head top at y. */
  frame(dt: number, x: number, y: number, visible: boolean) {
    if (this.left <= 0) return;
    this.left -= dt;
    this.wait -= dt;
    const showing = visible && this.wait <= 0 && this.left > 0;
    if (showing === this.element.hidden) this.element.hidden = !showing;
    if (!showing) return;
    if (!this.width) this.width = this.element.offsetWidth;
    const margin = 8;
    const low = scrollX + margin;
    const high = scrollX + document.documentElement.clientWidth - margin - this.width;
    const left = Math.max(low, Math.min(high, x - this.width / 2));
    this.element.style.transform = `translate(${left}px, ${y}px)`;
    this.element.style.setProperty("--tail", `${Math.max(14, Math.min(this.width - 14, x - left))}px`);
  }
}

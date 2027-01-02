/**
 * Layout-relative positions, so a point on the page means the same thing to every visitor
 * whatever their screen size or zoom. A point is given relative to an element, named by its place
 * in the document (the same for everyone, since everyone gets the same page), plus as a fraction of
 * the whole page as a fallback for elements hidden at some sizes.
 */
export type Anchored = { k: string; u: number; v: number; pu: number; pv: number };

export class Anchors {
  private keys = new WeakMap<Element, string>();
  private elements = new Map<string, Element | null>();

  /** Forgets what it has looked up, after the page changes. */
  reset() {
    this.keys = new WeakMap();
    this.elements.clear();
  }

  /** The point (x, y) in page coordinates, relative to el if given, else to the page. */
  toShared(x: number, y: number, el: Element | null | undefined): Anchored {
    const { width, height } = page();
    const shared = { k: "", u: x / width, v: y / height, pu: x / width, pv: y / height };
    const box = el?.isConnected ? rectOf(el) : null;
    if (!el || !box) return shared;
    return { ...shared, k: this.keyOf(el), u: (x - box.left) / box.width, v: (y - box.top) / box.height };
  }

  /** The shared point in this visitor's page coordinates, and the element it is relative to. */
  fromShared(shared: Anchored): { x: number; y: number; el: Element | null } {
    const el = shared.k ? this.find(shared.k) : null;
    const box = el ? rectOf(el) : null;
    if (el && box) return { x: box.left + shared.u * box.width, y: box.top + shared.v * box.height, el };
    const { width, height } = page();
    return { x: shared.pu * width, y: shared.pv * height, el: null };
  }

  private keyOf(el: Element): string {
    let key = this.keys.get(el);
    if (key === undefined) {
      const path: number[] = [];
      for (let node: Element | null = el; node && node !== document.body; node = node.parentElement) {
        const parent: Element | null = node.parentElement;
        if (!parent) return "";
        path.unshift(Array.prototype.indexOf.call(parent.children, node));
      }
      key = path.join(".");
      this.keys.set(el, key);
    }
    return key;
  }

  private find(key: string): Element | null {
    let el = this.elements.get(key);
    if (el === undefined || (el && !el.isConnected)) {
      el = document.body;
      for (const index of key.split(".")) el = el?.children[Number(index)] ?? null;
      this.elements.set(key, el);
    }
    return el;
  }
}

function page() {
  const root = document.documentElement;
  return { width: Math.max(1, root.scrollWidth), height: Math.max(1, root.scrollHeight) };
}

/** An element's box in page coordinates, or null if it isn't laid out. */
function rectOf(el: Element) {
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  return { left: rect.left + scrollX, top: rect.top + scrollY, width: rect.width, height: rect.height };
}

import { markerSvg } from "./categoryStyles";

/** The same marker the map uses. Always shown next to text, so it is hidden from screen readers. */
export function CategoryIcon({ id }: { id: string }) {
  return <span className="category-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markerSvg(id) }} />;
}

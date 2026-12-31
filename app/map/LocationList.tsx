import { useEffect, useRef } from "react";
import type { MapLocation } from "../domain/types";
import { CategoryIcon } from "./CategoryIcon";

type Props = { locations: MapLocation[]; selectedId?: string; onSelect: (id: string) => void };

export function LocationList({ locations, selectedId, onSelect }: Props) {
  const list = useRef<HTMLUListElement>(null);

  // Bring a place chosen on the map into view by scrolling the list only, never the page.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!list.current || !row) return;
    const area = list.current.getBoundingClientRect();
    const { top, bottom } = row.getBoundingClientRect();
    if (top < area.top || bottom > area.bottom) list.current.scrollTop += top - area.top - area.height / 3;
  }, [selectedId, locations]);

  return (
    <ul className="location-list" ref={list}>
      {locations.map((location) => (
        <li key={location.id}>
          <button type="button" aria-pressed={location.id === selectedId} onClick={() => onSelect(location.id)}>
            <span className="location-icons">{location.categories.map((id) => <CategoryIcon key={id} id={id} />)}</span>
            <span>
              <strong>{location.name}</strong>
              {location.address && <small>{location.address}</small>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

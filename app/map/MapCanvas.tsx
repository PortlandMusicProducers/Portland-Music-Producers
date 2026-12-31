import { useEffect, useRef, useState } from "react";
import type { MapCategory, MapLocation } from "../domain/types";
import type { MapView } from "./engine";

type Props = {
  allCategories: MapCategory[];
  locations: MapLocation[];
  categories: ReadonlySet<string>;
  selected?: MapLocation;
  /** Whether to travel to the chosen place. Not needed when it was chosen on the map itself. */
  moveToSelected: boolean;
  onSelect: (id: string | undefined) => void;
  mapPage: string;
};

/** Connects React to the map engine, which it downloads once the page has loaded. */
export function MapCanvas({ allCategories, locations, categories, selected, moveToSelected, onSelect, mapPage }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<MapView>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let created: MapView | undefined;
    import("./engine")
      .then(({ createMap }) => (cancelled ? undefined : createMap(container.current!, allCategories, onSelect)))
      .then((map) => {
        created = map;
        if (cancelled) map?.destroy();
        else setView(map);
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      created?.destroy();
    };
  }, [allCategories, onSelect]);

  useEffect(() => view?.show(locations, categories), [view, locations, categories]);
  useEffect(() => view?.highlight(selected), [view, locations, categories, selected]);
  useEffect(() => {
    if (selected && moveToSelected) view?.travelTo(selected);
  }, [view, selected, moveToSelected]);

  return (
    <>
      <div ref={container} className="map-canvas" role="region" aria-label="Map" hidden={failed} />
      {!view && (
        <p className="map-status" role="status">
          {failed ? <span>The map can’t load in this browser. Use the list, or <a href={mapPage}>open it in Google Maps</a>.</span> : "Loading map…"}
        </p>
      )}
    </>
  );
}

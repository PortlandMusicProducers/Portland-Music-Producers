import { useCallback, useMemo, useRef, useState } from "react";
import { useSiteLinks } from "../components/useSiteLinks";
import { filterLocations, usedCategories } from "../domain/locations";
import type { MapCategory, MapLocation } from "../domain/types";
import { LocationDetails } from "./LocationDetails";
import { LocationList } from "./LocationList";
import { MapCanvas } from "./MapCanvas";
import { MapFilters } from "./MapFilters";
import "../styles/map.css";

type Props = { categories: MapCategory[]; locations: MapLocation[] };

/** Holds what is searched, filtered and chosen, so the map and the list always agree. */
export function MusicMap({ categories, locations }: Props) {
  const { mapPage, mapSuggest } = useSiteLinks();
  const used = useMemo(() => usedCategories(categories, locations), [categories, locations]);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(used.map(({ id }) => id)));
  const [selection, setSelection] = useState<{ id: string; from: "map" | "list" }>();
  const stage = useRef<HTMLDivElement>(null);

  const visible = useMemo(() => filterLocations(locations, { query, categories: chosen }), [locations, query, chosen]);
  // A chosen place that gets filtered out is no longer shown as chosen.
  const selected = visible.find(({ id }) => id === selection?.id);

  const selectOnMap = useCallback((id: string | undefined) => setSelection(id ? { id, from: "map" } : undefined), []);
  function selectInList(id: string) {
    setSelection({ id, from: "list" });
    // On phones the list is below the map, so bring the map back into view.
    stage.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="music-map" onKeyDown={(event) => event.key === "Escape" && setSelection(undefined)}>
      <MapFilters categories={used} chosen={chosen} onChange={setChosen} />
      <div className="map-layout">
        <div className="map-stage" ref={stage}>
          <MapCanvas
            allCategories={categories} locations={visible} categories={chosen} selected={selected}
            moveToSelected={selection?.from === "list"} onSelect={selectOnMap} mapPage={mapPage}
          />
          <div aria-live="polite">
            {selected && <LocationDetails location={selected} categories={categories} onClose={() => setSelection(undefined)} />}
          </div>
        </div>
        <div className="map-sidebar">
          <label className="map-search">
            <span>Search by name</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
          </label>
          <p className="map-count" role="status">
            {visible.length > 0 ? `${visible.length} ${visible.length === 1 ? "place" : "places"}`
              : chosen.size === 0 ? "Choose a category to see places." : "No places match. Try another name or category."}
          </p>
          <LocationList locations={visible} selectedId={selected?.id} onSelect={selectInList} />
        </div>
      </div>
      <p className="map-links">
        <a href={mapSuggest}>Suggest a place</a>
        <a href={mapPage}>View on Google My Maps</a>
      </p>
    </div>
  );
}

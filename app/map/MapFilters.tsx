import { CategoryIcon } from "./CategoryIcon";

type Props = {
  categories: { id: string; name: string; count: number }[];
  chosen: ReadonlySet<string>;
  onChange: (chosen: ReadonlySet<string>) => void;
};

export function MapFilters({ categories, chosen, onChange }: Props) {
  function toggle(id: string) {
    const next = new Set(chosen);
    if (!next.delete(id)) next.add(id);
    onChange(next);
  }

  return (
    <div className="map-filters" role="group" aria-label="Categories">
      {categories.map(({ id, name, count }) => (
        <button key={id} type="button" className="map-filter" aria-pressed={chosen.has(id)} onClick={() => toggle(id)}>
          <CategoryIcon id={id} /> {name} <small>{count}</small>
        </button>
      ))}
      <span className="map-filter-all">
        <button type="button" onClick={() => onChange(new Set(categories.map(({ id }) => id)))}>Select all</button>
        <button type="button" onClick={() => onChange(new Set())}>Clear all</button>
      </span>
    </div>
  );
}

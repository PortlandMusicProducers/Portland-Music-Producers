import type { MapCategory, MapLocation } from "../domain/types";
import { CategoryIcon } from "./CategoryIcon";

type Props = { location: MapLocation; categories: MapCategory[]; onClose: () => void };

/** Searches by name as well as place, so Google opens the business and not just a point. */
function directionsUrl({ name, address, position: [longitude, latitude] }: MapLocation) {
  const destination = address ? `${name}, ${address}` : `${latitude},${longitude}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function LocationDetails({ location, categories, onClose }: Props) {
  const { name, address, description, website, approximate } = location;
  return (
    <article className="location-details">
      <button type="button" className="location-close" aria-label="Close details" onClick={onClose}>×</button>
      <h2>{name}</h2>
      <ul>
        {categories.filter(({ id }) => location.categories.includes(id)).map((category) => (
          <li key={category.id}><CategoryIcon id={category.id} /> {category.name}</li>
        ))}
      </ul>
      {address && <p>{address}</p>}
      {approximate && <p>The marker shows the general area. Contact them for the exact address.</p>}
      {description && <p>{description}</p>}
      <p className="location-links">
        {website && <a href={website}>Website</a>}
        {!approximate && <a href={directionsUrl(location)}>Directions</a>}
      </p>
    </article>
  );
}

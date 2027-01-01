# Music map

The map at `/map/` shows places from our own file, on streets drawn in our own style.

## Adding a place

Add a feature to `content/map/locations.geojson`:

```json
{
  "type": "Feature",
  "id": "example-hall",
  "geometry": {"type": "Point", "coordinates": [-122.6519, 45.5192]},
  "properties": {
    "name": "Example Hall",
    "categories": ["live-music-venues", "open-mics"],
    "address": "123 SE Example St, Portland, OR 97214",
    "description": "All-ages shows and a Monday open mic.",
    "website": "https://example.com/",
    "sources": {"position": "openstreetmap", "address": "pmp", "website": "pmp"}
  }
}
```

1. **id:** lowercase words and hyphens. Never change or reuse it, even if the place is renamed.
2. **coordinates:** longitude first. Find the place on [openstreetmap.org](https://www.openstreetmap.org), right-click it and choose "Show address". That page shows latitude first, so swap them. Don't copy coordinates from Google Maps.
3. **categories:** one or more ids from `content/map/categories.yml`. The first is the main one. When only some of a place's categories are switched on, its marker uses one of those.
4. **sources:** where each detail came from: `pmp`, `openstreetmap`, `us-census` or `google-my-maps`.
5. Leave out `address`, `description` or `website` if you don't know them. Add `"approximate": true` if only the area is known.

Run `npm run check`. It names the place if an id repeats, a category is unknown or the coordinates are outside Oregon and Washington.

To update a place, edit its entry. To remove one, delete the whole feature.

**New category:** add it to `categories.yml`, then give it a color and icon in `app/map/categoryStyles.ts`. A category appears on the site once a place uses it.

## Where the data came from

Places were imported in December 2026 from our Google My Maps map, which stays online as a fallback. The two are now separate: a change to one does not reach the other.

| Detail | Source |
| --- | --- |
| Which places, their names and categories | PMP |
| Studio addresses | PMP |
| Other addresses, and websites | OpenStreetMap |
| Positions | OpenStreetMap, or the US Census geocoder from the address. The rest are from the Google export |

The export has no Google place ids, ratings, hours or photos. Its coordinates were probably filled in by Google's search when places were added, so we replaced them wherever we found another source. Those still marked `google-my-maps` should be replaced when someone can check them. To list them:

```sh
grep -B8 '"position": "google-my-maps"' content/map/locations.geojson | grep '"name"'
```

`osm` records the matching OpenStreetMap entry, to help with later updates.

OpenStreetMap data is under the [Open Database License](https://www.openstreetmap.org/copyright). We must credit it, and anyone may ask to reuse the parts of our file built from it under the same license. Keep the credits on the map visible.

## How it works

| File | Job |
| --- | --- |
| `content/map/` | Places and categories. No colors or code |
| `app/domain/locations.ts` | Search, filtering, counting and sorting |
| `app/map/MusicMap.tsx` | Remembers what is searched, filtered and chosen, for both the map and list |
| `app/map/MapFilters.tsx`, `LocationList.tsx`, `LocationDetails.tsx` | The interface around the map |
| `app/map/MapCanvas.tsx` | Loads the engine and passes it changes |
| `app/map/engine.ts` | The only file that runs MapLibre: movement, clicks and markers |
| `app/map/markers.ts` | How places are drawn, with the settings for marker size and outline |
| `app/map/categoryStyles.ts` | Color and icon for each category, shared by the map, filters and list |
| `app/map/basemap.ts` | How the city is drawn: water, parks, roads, buildings and labels |

### Changing the look

Start with the `look` colors at the top of `basemap.ts`. Below them, each layer can change its width, pattern, zoom range or order. Labels can use only fonts that [OpenFreeMap](https://openfreemap.org) serves. Check that labels and markers stay readable zoomed out, zoomed in, and over water.

### Updating the homepage picture

The homepage shows a picture of the map, so visitors don't download the map itself until they open it. After changing places, markers or the basemap, take a new one:

```sh
npm run export-map-preview
```

It needs Google Chrome and an internet connection, and takes about 15 seconds. It draws the map from the same code as `/map/`, and saves a wide picture and a closer one for phones in `public/images/map/`. Look at both, then commit them with your change. The area and zoom shown are at the top of `scripts/export-map-preview.mjs`. Keep the map credits beside the picture, because its data requires them.

### Icons

Icons are drawn in `app/map/categoryStyles.ts`, and the map, filters, list and details all use them from there. `npm run export-map-icons` saves each one as a 128 by 128 SVG and transparent PNG in `design/map-icons/`. Run it again after changing an icon, its color or the outline.

| Icon | Source |
| --- | --- |
| Instrument Stores | "store" from [Material Symbols](https://github.com/google/material-design-icons) by Google, [Apache License 2.0](../design/map-icons/LICENSE-material-symbols.txt), shape unchanged |
| Open Mics | "karaoke" from [Maki](https://github.com/mapbox/maki) by Mapbox, CC0. We removed the switch and added a cable |
| Live Music Venues | Drawn for this site from a reference image whose origin we have not confirmed |
| All others | Drawn for this site |

The icons built into Google My Maps have no open license that we could find, so don't copy them.

### Changing the markers

`markerSettings` at the top of `markers.ts` controls marker diameter, outline thickness, the size of the chosen marker, spacing for places in the same building, and when names appear. Markers stay the same size at every zoom.

Nearby markers overlap, and none are grouped or hidden. Clicking an overlap picks the front one. The list always has every matching place, and choosing one there zooms in and draws it above the others.

## Moving to Supabase

Each feature becomes a row in a `locations` table, keeping its `id`. Categories get their own table, and a `location_categories` table joins the two, with an order column because the first category is the main one. Then replace `getMusicMap` in `app/data/index.server.ts`, returning the same shape. Nothing in `app/map/` needs to change.

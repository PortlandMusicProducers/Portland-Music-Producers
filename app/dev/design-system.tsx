import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useLoaderData } from "react-router";
import { Channels } from "../components/Channels";
import { CurrentChallenge } from "../components/CurrentChallenge";
import { EventList } from "../components/EventList";
import { EventPoster } from "../components/EventPoster";
import { JoinLink } from "../components/JoinLink";
import { Picture } from "../components/Picture";
import { RandomChallenge } from "../components/RandomChallenge";
import { SiteLink } from "../components/SiteLink";
import { useSiteLinks } from "../components/useSiteLinks";
import { Shape } from "../composition/Shape";
import { ToneBars } from "../composition/ToneBars";
import type { Color, ShapeName } from "../composition/types";
import { getChallenges, getEvents, getMusicMap, getPhotos } from "../data/index.server";
import { usedCategories } from "../domain/locations";
import { basemap } from "../map/basemap";
import { CategoryIcon } from "../map/CategoryIcon";
import { categoryStyle, markerSvg } from "../map/categoryStyles";
import { LocationDetails } from "../map/LocationDetails";
import { LocationList } from "../map/LocationList";
import { MapCanvas } from "../map/MapCanvas";
import { MapFilters } from "../map/MapFilters";
import { markerSettings } from "../map/markers";
import { palette } from "../map/palette";
import { auditSource, type Use } from "./audit.server";
import { contrast, difference } from "./color";
import "../composition/composition.css";
import "../styles/home.css";
import "../styles/map.css";
import "./design-system.css";

// Development only: app/routes.ts leaves this page out of the finished site.

export const meta = () => [{ title: "Design system (development only)" }, { name: "robots", content: "noindex" }];

export async function loader() {
  const [audit, events, challenges, photos, map] = await Promise.all([auditSource(), getEvents(), getChallenges(), getPhotos(), getMusicMap()]);
  return { audit, events, challenges, photo: photos[0], map };
}

const colors: Color[] = ["ink", "paper", "yellow", "red", "blue", "pink", "mint"];
const roles: Record<Color, string> = {
  ink: "Text, buttons, borders, footer, focus ring, map outlines and labels, some marker symbols, Record Stores marker",
  paper: "Page background, text on ink and blue, button text, map land, some marker symbols, Other marker",
  yellow: "Header, opening section, Photos page, buttons and dates on blue, selected place, highways, Recording Studios marker",
  red: "Join section and page, opening disc, challenges arc, map teaser button on hover",
  blue: "Events section and pages, Calendar, steps and disc shapes, map water",
  pink: "Challenges section and pages, opening arc, past challenge names on hover",
  mint: "Map section and page, events half circle, list rows on hover, main streets, Coffee Shop marker",
};

/** Colors MapLibre's own stylesheet adds to the map controls, checked in the browser on the finished map page. */
const mapLibre = [
  { value: "#ffffff", where: "Zoom button background" },
  { value: "#dddddd", where: "Line between the zoom buttons" },
  { value: "#333333", where: "Plus and minus symbols" },
  { value: "#0096ff", where: "Focus glow on the zoom buttons" },
  { value: "rgb(255 255 255 / 0.5)", where: "Map credits background. map.css asks for paper, but MapLibre’s rule wins" },
  { value: "rgb(0 0 0 / 0.1)", where: "Ring around the zoom buttons. map.css asks for no shadow, but MapLibre’s rule wins" },
];

/** Text and background pairs the site uses. */
const pairs: { text: string; on: string; where: string; large?: boolean }[] = [
  { text: palette.ink, on: palette.paper, where: "Body text, hovered buttons" },
  { text: palette.paper, on: palette.ink, where: "Buttons, footer" },
  { text: palette.ink, on: palette.yellow, where: "Header, opening, Photos, place details" },
  { text: palette.ink, on: palette.pink, where: "Challenges" },
  { text: palette.ink, on: palette.mint, where: "Map page" },
  { text: palette.ink, on: palette.red, where: "Join" },
  { text: palette.paper, on: palette.blue, where: "Events, Calendar, river names" },
  { text: palette.yellow, on: palette.blue, where: "Poster date", large: true },
  { text: palette.pink, on: palette.ink, where: "Past challenge names on hover", large: true },
  { text: palette.yellow, on: palette.ink, where: "Close button on hover", large: true },
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="ds-section" aria-labelledby={`${id}-title`}>
      <p className="ds-heading" role="heading" aria-level={2} id={`${id}-title`}>{title}</p>
      {intro && <p className="ds-intro">{intro}</p>}
      {children}
    </section>
  );
}
const Sub = ({ children }: { children: ReactNode }) => <p className="ds-subheading" role="heading" aria-level={3}>{children}</p>;
const Swatch = ({ value }: { value: string }) => <span className="ds-swatch" style={{ background: value }} />;

function Uses({ uses }: { uses: Use[] }) {
  return (
    <details className="ds-uses">
      <summary>{uses.length} {uses.length === 1 ? "use" : "uses"} in code</summary>
      <ul>{uses.map(({ file, line, where }, i) => <li key={i}><code>{file}:{line}</code> {where}</li>)}</ul>
    </details>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="ds-scroll">
      <table>
        <thead><tr>{head.map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody>{rows.map((cells, i) => <tr key={i}>{cells.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Real site markup, with the type settings the browser is actually using for `target`. */
function TypeSample({ name, target, children }: { name: string; target: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [facts, setFacts] = useState("");
  useEffect(() => {
    const measure = () => {
      const element = box.current?.querySelector(target);
      if (!element) return;
      const style = getComputedStyle(element);
      const size = parseFloat(style.fontSize);
      const round = (value: number) => Math.round(value * 1000) / 1000;
      setFacts([
        `${round(size)}px`, `weight ${style.fontWeight}`, `width ${style.fontStretch}`,
        `line ${round(parseFloat(style.lineHeight) / size)}`,
        `spacing ${style.letterSpacing === "normal" ? 0 : `${round(parseFloat(style.letterSpacing) / size)}em`}`,
      ].join(", "));
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [target]);
  return (
    <div className="ds-type">
      <p className="ds-label"><strong>{name}</strong><span>{facts}</span></p>
      <div ref={box} className="ds-type-sample">{children}</div>
    </div>
  );
}

export default function DesignSystem() {
  const { audit, events, challenges, photo, map } = useLoaderData<typeof loader>();
  const { mapPage } = useSiteLinks();

  const categories = useMemo(() => usedCategories(map.categories, map.locations), [map]);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(categories.slice(1).map(({ id }) => id)));
  const allIds = useMemo(() => new Set(categories.map(({ id }) => id)), [categories]);
  const [selectedId, setSelectedId] = useState<string | undefined>(map.locations[1]?.id);
  const selected = map.locations.find(({ id }) => id === selectedId);

  // Each map layer's colors, straight from the style the map uses.
  const mapColors = basemap.layers.flatMap((layer) =>
    Object.entries(layer.paint ?? {}).filter(([property]) => property.endsWith("color"))
      .map(([property, value]) => ({ value: String(value), where: `${layer.id} (${property.replace(/-color$/, "")})` })));
  const markers = map.categories.map(({ id, name }) => ({ id, name, count: map.locations.filter((place) => place.categories.includes(id)).length, ...categoryStyle(id) }));

  const tokenName = (value: string) => colors.find((name) => audit.tokens.some((token) => token.name === `--${name}` && token.value === value));
  // Hand-copied colors in the map palette are listed as a copy, not as stray colors.
  const strays = audit.literals.filter(({ file }) => file !== "app/map/palette.ts");
  const outOfStep = colors.filter((name) => tokenName(palette[name]) !== name);

  const everywhere = new Map<string, string[]>();
  const add = (value: string, where: string) => everywhere.set(value, [...new Set([...(everywhere.get(value) ?? []), where])]);
  for (const name of colors) add(palette[name], roles[name]);
  for (const { id, name, color, count } of markers) if (!tokenName(color)) add(color, `${name} marker${count ? "" : " (category has no places, so never shown)"}`);
  for (const { name, iconColor } of markers) if (!tokenName(iconColor)) add(iconColor, `${name} symbol`);
  for (const { value, where } of mapColors) if (!tokenName(value)) add(value, `Map: ${where}`);
  for (const { value, where, file } of strays) if (!everywhere.has(value)) add(value, file.endsWith(".svg") ? "Browser tab icon" : where);
  for (const { value, where } of mapLibre) add(value, `MapLibre: ${where}`);
  const unique = [...everywhere].map(([value, where]) => ({ value, where, token: tokenName(value) }));

  const solid = unique.filter(({ value, where }) => value.startsWith("#") && !where.every((place) => place.startsWith("MapLibre"))).map(({ value }) => value);
  const alike = solid.flatMap((a, i) => solid.slice(i + 1).map((b) => ({ a, b, distance: difference(a, b) })))
    .filter(({ distance }) => distance < 8.1).sort((one, two) => one.distance - two.distance);
  const shortName = (value: string) => tokenName(value) ?? everywhere.get(value)![0]!;

  const event = events.find(({ flyer }) => flyer) ?? events[0];

  return (
    <div className="ds">
      <h1 className="ds-title">Design system</h1>
      <p className="ds-intro">
        Development only. This page shows the site as it is now, reading colors and components from the site’s own code.
        It is not part of the finished site.
      </p>
      <nav aria-label="On this page" className="ds-nav">
        {[["palette", "Palette"], ["all-colors", "All colors"], ["tokens", "Tokens"], ["hardcoded", "Hardcoded"], ["map-colors", "Map"], ["alike", "Near-duplicates"],
          ["contrast", "Contrast"], ["type", "Typography"], ["icons", "Icons"], ["buttons", "Buttons and links"], ["forms", "Filters and forms"], ["shapes", "Shapes"], ["components", "Components"],
          ["lines", "Lines and layout"]].map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
      </nav>

      <Section id="palette" title="Palette" intro="The seven brand colors in app/styles/base.css.">
        <ul className="ds-palette">
          {colors.map((name) => {
            const value = audit.tokens.find((token) => token.name === `--${name}`)?.value ?? "";
            return (
              <li key={name}>
                <span className="ds-big-swatch" style={{ background: `var(--${name})` }} />
                <p><strong>--{name}</strong> <code>{value}</code></p>
                <p>{roles[name]}</p>
                <Uses uses={audit.tokenUses[`--${name}`] ?? []} />
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="all-colors" title={`All ${unique.length} colors`} intro="Every color the site’s code or its map controls can draw, apart from photos and flyers.">
        <Table head={["", "Value", "Token", "Where"]} rows={unique.map(({ value, where, token }) => [
          <Swatch value={value} />, <code>{value}</code>, token ? <code>--{token}</code> : "None", where.join("; "),
        ])} />
      </Section>

      <Section id="tokens" title="Tokens" intro="Every global custom property. Type sizes, weights, borders and spacing have no tokens.">
        <Table head={["", "Name", "Value", "Uses"]} rows={audit.tokens.map(({ name, value }) => [
          value.startsWith("#") ? <Swatch value={value} /> : "", <code>{name}</code>, <code>{value}</code>, <Uses uses={audit.tokenUses[name] ?? []} />,
        ])} />
        <p>
          Homepage artwork also sets <code>--left</code>, <code>--right</code>, <code>--top</code>, <code>--bottom</code>, <code>--width</code> and <code>--rotate</code> on
          each object, with <code>--s-</code> versions for small screens. They hold positions, not design choices.
        </p>
      </Section>

      <Section id="hardcoded" title="Hardcoded colors" intro="Written directly into a file instead of using a token.">
        <Table head={["", "Value", "File", "Where"]} rows={strays.map(({ value, file, line, where }) => [
          <Swatch value={value} />, <code>{value}</code>, <code>{file}:{line}</code>, where || "Browser tab icon",
        ])} />
        <p>
          <code>app/map/palette.ts</code> also repeats all seven brand colors, because the map can’t read CSS variables.{" "}
          <strong>{outOfStep.length === 0 ? "The two lists match right now, but nothing enforces it." : `Out of step: ${outOfStep.join(", ")}.`}</strong>
        </p>
      </Section>

      <Section id="map-colors" title="Map colors">
        <Sub>Basemap</Sub>
        <Table head={["", "Value", "Token", "Map layers"]} rows={[...new Set(mapColors.map(({ value }) => value))].map((value) => [
          <Swatch value={value} />, <code>{value}</code>, tokenName(value) ? <code>--{tokenName(value)}</code> : "None",
          mapColors.filter((color) => color.value === value).map(({ where }) => where).join(", "),
        ])} />
        <Sub>Category markers</Sub>
        <Table head={["Marker", "Category", "Background", "Symbol", "Contrast", "Places"]} rows={markers.map(({ id, name, color, iconColor, count }) => [
          <CategoryIcon id={id} />, name,
          <span className="ds-inline"><Swatch value={color} /> <code>{color}</code> {tokenName(color) && <code>--{tokenName(color)}</code>}</span>,
          <span className="ds-inline"><Swatch value={iconColor} /> <code>{tokenName(iconColor) ? `--${tokenName(iconColor)}` : iconColor}</code></span>,
          contrast(color, iconColor).toFixed(1), count || "None, so not shown",
        ])} />
        <Sub>Together</Sub>
        <div className="ds-map map-stage">
          <MapCanvas allCategories={map.categories} locations={map.locations} categories={allIds} selected={selected} moveToSelected={false} onSelect={setSelectedId} mapPage={mapPage} />
          {selected && <LocationDetails location={selected} categories={map.categories} onClose={() => setSelectedId(undefined)} />}
        </div>
      </Section>

      <Section id="alike" title="Near-duplicates" intro="Pairs of colors that look alike. A difference of about 2 is just noticeable side by side.">
        <Table head={["Side by side", "Difference", "First", "Second"]} rows={alike.map(({ a, b, distance }) => [
          <span className="ds-pair"><span style={{ background: a }} /><span style={{ background: b }} /></span>, distance.toFixed(1),
          <><code>{a}</code> {shortName(a)}</>, <><code>{b}</code> {shortName(b)}</>,
        ])} />
      </Section>

      <Section id="contrast" title="Contrast" intro="Text and background pairs in use. Body text needs 4.5. Large text and symbols need 3.">
        <Table head={["Sample", "Ratio", "Result", "Where"]} rows={pairs.map(({ text, on, where, large }) => {
          const ratio = contrast(text, on);
          return [
            <span className="ds-sample-text" style={{ color: text, background: on }}>Portland</span>, ratio.toFixed(1),
            ratio >= (large ? 3 : 4.5) ? "Passes" : "Too low", where,
          ];
        })} />
      </Section>

      <Section id="type" title="Typography" intro="Archivo, a variable font: weight 100 to 900, width 62% to 125%. Measurements are live, so resize the window to see them change. The map’s own labels use Noto Sans.">
        <TypeSample name="Homepage title" target="h1 span"><div className="hero ds-bare"><h1><span>Make</span> <span>music</span> <span>together.</span></h1></div></TypeSample>
        <TypeSample name="Page title, h1" target="h1"><h1>Music challenges</h1></TypeSample>
        <TypeSample name="Map page title" target="h1"><div className="map-page ds-bare"><h1>Portland Music Map</h1></div></TypeSample>
        <TypeSample name="Join title" target="h2"><div className="join ds-bare"><h2>There’s room for you.</h2></div></TypeSample>
        <TypeSample name="Section title, h2" target="h2"><h2>Upcoming events</h2></TypeSample>
        <TypeSample name="Small title, h3" target="h3"><h3>Past challenges</h3></TypeSample>
        <TypeSample name="Challenge wall" target="li"><ul className="wall">{challenges.slice(0, 4).map(({ slug, title }) => <li key={slug}><a href="#type">{title}</a></li>)}</ul></TypeSample>
        <TypeSample name="Challenge prompt" target=".prompt"><p className="prompt">{challenges[0]?.prompt}</p></TypeSample>
        <TypeSample name="Lead paragraph" target=".lead"><p className="lead">Finish songs. Grow as artists. Lift each other up.</p></TypeSample>
        <TypeSample name="Body" target="p"><p>We meet in studios and parks around Portland, check in on a weekly video call, and swap songs, feedback and strange ideas on Discord.</p></TypeSample>
        <TypeSample name="Closing link" target=".more"><p className="more"><a href="#type">All events on Meetup</a></p></TypeSample>
        <TypeSample name="Fact" target="dd"><dl className="facts"><div><dt>Length</dt><dd>Two weeks</dd></div></dl></TypeSample>
        <TypeSample name="Wordmark" target=".wordmark"><SiteLink to="/" className="wordmark">Portland <br />Music <br />Producers</SiteLink></TypeSample>
        <Sub>Every type setting in the styles</Sub>
        {(["font-size", "font-weight", "font-stretch"] as const).map((property) => (
          <Table key={property} head={[`${property}: ${audit.type[property].length} values`, "Used by"]} rows={[...audit.type[property]]
            .sort((a, b) => b.uses.length - a.uses.length || parseFloat(a.value) - parseFloat(b.value))
            .map(({ value, uses }) => [<code>{value}</code>, uses.map(({ where }) => where).join(", ")])} />
        ))}
      </Section>

      <Section id="icons" title="Icons" intro={`The map draws icons ${markerSettings.diameter}px wide, or ${markerSettings.selectedDiameter}px when selected, with a ${markerSettings.outline}px outline that grows in proportion. Filters and lists use a thinner outline.`}>
        <Table head={["Category", "On the map", "Selected", "Filters and lists", "Large"]} rows={markers.map(({ id, name, count }) => [
          count ? name : `${name} (not shown yet)`,
          ...[markerSettings.diameter, markerSettings.selectedDiameter].map((size) => <Marker id={id} size={size} outline={markerSettings.outline} />),
          <CategoryIcon id={id} />, <Marker id={id} size={96} outline={markerSettings.outline} />,
        ])} />
        <Sub>Browser tab icon</Sub>
        <p className="ds-row"><img src="/favicon.png" alt="" width="16" height="16" /><img src="/favicon.png" alt="" width="32" height="32" /><img src="/favicon.png" alt="" width="96" height="96" /></p>
      </Section>

      <Section id="buttons" title="Buttons and links" intro="Hover over each one, or press Tab to see its focus ring.">
        <div className="ds-grounds">
          {(["", "yellow", "pink", "mint", "red", "blue"] as const).map((ground) => (
            <div key={ground} className={ground}>
              <p className="ds-label"><strong>On {ground || "paper"}</strong></p>
              <p className="ds-row"><JoinLink /><JoinLink className="button small" /></p>
              <p><a href="#buttons">Text link</a></p>
            </div>
          ))}
        </div>
        <Sub>Map teaser</Sub>
        <SiteLink to="/map/" className="map-poster"><span className="button">Explore the map</span></SiteLink>
      </Section>

      <Section id="forms" title="Filters and forms">
        <div className="mint ds-panel">
          <MapFilters categories={categories} chosen={chosen} onChange={setChosen} />
          <div className="ds-sidebar">
            <label className="map-search"><span>Search by name</span><input type="search" autoComplete="off" /></label>
            <p className="map-count">{map.locations.length} places</p>
            <LocationList locations={map.locations.slice(0, 5)} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
        </div>
      </Section>

      <Section id="shapes" title="Shapes" intro="Homepage artwork. Any shape can take any palette color. The bars play notes.">
        <ul className="ds-shapes">
          {(["disc", "half", "arc", "steps", "stripes"] satisfies ShapeName[]).map((name, i) => (
            <li key={name}><Shape name={name} color={(["red", "mint", "pink", "blue", "ink"] as const)[i]!} /><code>{name}</code></li>
          ))}
          <li><ToneBars /><code>tone-bars</code></li>
        </ul>
        <Sub>Photo cuts</Sub>
        {photo && (
          <div className="ds-cuts">
            <figure><Picture image={photo.image} alt={photo.alt} sizes="40vw" /><figcaption>Plain</figcaption></figure>
            <figure className="hero-photo"><Picture image={photo.image} alt="" sizes="40vw" /><figcaption>Opening photo</figcaption></figure>
            <figure className="about"><span className="object"><Picture image={photo.image} alt="" sizes="40vw" className="cut-arch" /></span><figcaption>Arch</figcaption></figure>
          </div>
        )}
      </Section>

      <Section id="components" title="Components" intro="The real components with the site’s real content, on the colors they appear on.">
        <div className="blue ds-panel">
          <p className="ds-label"><strong>EventPoster and EventList</strong></p>
          {event && <EventPoster event={event} />}
          <EventList events={events.slice(-3)} />
        </div>
        <div className="pink ds-panel">
          <p className="ds-label"><strong>CurrentChallenge, RandomChallenge and the challenge archive</strong></p>
          <CurrentChallenge challenges={challenges} />
          <RandomChallenge challenges={challenges} />
          <ul className="archive">{challenges.slice(0, 3).map(({ slug, title, prompt }) => <li key={slug}><h2><SiteLink to={`/challenges/${slug}/`}>{title}</SiteLink></h2><p>{prompt}</p></li>)}</ul>
        </div>
        <div className="red ds-panel">
          <p className="ds-label"><strong>Channels</strong></p>
          <Channels />
        </div>
        <p>The header and footer around this page are the real ones too.</p>
      </Section>

      <Section id="lines" title="Lines and layout">
        <Table head={["Border width", "Sample", "Used by"]} rows={audit.type["border width"].map(({ value, uses }) => [
          <code>{value}</code>, <span className="ds-line" style={{ borderTopWidth: value }} />, uses.map(({ where }) => where).join(", "),
        ])} />
        <Table head={["Breakpoint", "Used in"]} rows={audit.breakpoints.map(({ value, uses }) => [<code>{value}</code>, uses.map(({ file }) => file).join(", ")])} />
      </Section>
    </div>
  );
}

function Marker({ id, size, outline }: { id: string; size: number; outline: number }) {
  return <span className="ds-marker" dangerouslySetInnerHTML={{ __html: markerSvg(id, size, outline) }} />;
}

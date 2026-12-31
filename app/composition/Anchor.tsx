import { createContext, use, type CSSProperties, type ReactNode } from "react";
import { Picture } from "../components/Picture";
import type { Photo } from "../domain/types";
import { bespoke } from "./bespoke";
import { Shape } from "./Shape";
import type { Composition, CompositionObject, Placement } from "./types";
import "./composition.css";

type Scene = { composition: Composition; photos: Photo[] };
const SceneContext = createContext<Scene | null>(null);

/** Makes a composition's objects available to the anchors inside it. */
export function Scene({ composition, photos, children }: Scene & { children: ReactNode }) {
  return <SceneContext value={{ composition, photos }}>{children}</SceneContext>;
}

type AnchorProps = { id: string; as?: "div" | "section"; className?: string; labelledBy?: string; children: ReactNode };

/**
 * Ordinary page content that artwork can be placed around. The content flows normally and
 * decides the size; objects are laid over or under it without affecting the layout.
 */
export function Anchor({ id, as: Tag = "div", className, labelledBy, children }: AnchorProps) {
  return (
    <Tag className={`anchor ${className ?? ""}`} data-anchor={id} aria-labelledby={labelledBy}>
      <ObjectsOn anchor={id} layer="behind" />
      <div className="anchor-content">{children}</div>
      <ObjectsOn anchor={id} layer="front" />
    </Tag>
  );
}

function ObjectsOn({ anchor, layer }: { anchor: string; layer: Placement["layer"] }) {
  const scene = use(SceneContext);
  return scene?.composition.objects
    .filter((object) => object.anchor === anchor && (object.place.layer ?? "behind") === layer)
    .map((object) => <PlacedObject key={object.id} object={object} photos={scene.photos} />);
}

function PlacedObject({ object, photos }: { object: CompositionObject; photos: Photo[] }) {
  const small = object.small === "hidden" ? undefined : object.small;
  const style = { ...placementVars(object.place), ...(small && placementVars({ ...withoutReplaced(object.place, small), ...small }, "s-")) };
  return (
    <div
      className="object"
      data-object={object.id}
      data-small={object.small === "hidden" ? "hidden" : small && "changed"}
      data-behavior={object.behavior}
      style={style as CSSProperties}
    >
      <ObjectsOn anchor={object.id} layer="behind" />
      <ObjectBody object={object} photos={photos} />
      <ObjectsOn anchor={object.id} layer="front" />
    </div>
  );
}

function ObjectBody({ object, photos }: { object: CompositionObject; photos: Photo[] }) {
  if (object.kind === "shape") return <Shape name={object.shape} color={object.color} />;
  if (object.kind === "photo") {
    const photo = photos.find(({ id }) => id === object.photo);
    return photo && <Picture image={photo.image} alt={photo.alt} sizes={`(max-width: 45rem) 80vw, ${object.place.width}vw`} className={`cut-${object.cut ?? "none"}`} />;
  }
  const Component = bespoke[object.component];
  return Component && <Component />;
}

/** Setting "left" for small screens should replace "right", and likewise for top and bottom. */
function withoutReplaced(place: Placement, small: Partial<Placement>): Placement {
  const base = { ...place };
  if (small.left !== undefined || small.right !== undefined) delete base.left, delete base.right;
  if (small.top !== undefined || small.bottom !== undefined) delete base.top, delete base.bottom;
  return base;
}

function placementVars(place: Placement, prefix = ""): Record<string, string> {
  const percent = (value?: number) => (value === undefined ? "auto" : `${value}%`);
  return {
    [`--${prefix}left`]: percent(place.left),
    [`--${prefix}right`]: percent(place.right),
    [`--${prefix}top`]: percent(place.top),
    [`--${prefix}bottom`]: percent(place.bottom),
    [`--${prefix}width`]: `clamp(${place.minWidth ?? 0}px, ${place.width}%, ${place.maxWidth ?? 9999}px)`,
    [`--${prefix}rotate`]: `${place.rotate ?? 0}deg`,
  };
}

import type { Composition } from "./types";

type Known = { anchors: readonly string[]; photos: readonly string[]; bespoke: readonly string[] };

/** Finds mistakes that types can't: repeated ids, missing anchors, loops and unknown references. */
export function compositionProblems({ objects }: Composition, known: Known): string[] {
  const problems: string[] = [];
  const byId = new Map(objects.map((object) => [object.id, object]));

  if (byId.size !== objects.length) problems.push("Object ids must be unique");
  for (const object of objects) {
    const { left, right, top, bottom } = object.place;
    if ((left === undefined) === (right === undefined)) problems.push(`${object.id}: set either left or right`);
    if ((top === undefined) === (bottom === undefined)) problems.push(`${object.id}: set either top or bottom`);
    if (known.anchors.includes(object.id)) problems.push(`${object.id}: id is already used by an anchor`);
    if (object.kind === "photo" && !known.photos.includes(object.photo)) problems.push(`${object.id}: no photo "${object.photo}"`);
    if (object.kind === "bespoke" && !known.bespoke.includes(object.component)) {
      problems.push(`${object.id}: no component "${object.component}"`);
    }

    const visited = new Set([object.id]);
    let anchor = object.anchor;
    while (!known.anchors.includes(anchor)) {
      const parent = byId.get(anchor);
      if (!parent || visited.has(anchor)) {
        problems.push(`${object.id}: "${anchor}" ${parent ? "forms a loop" : "is not an anchor or object"}`);
        break;
      }
      visited.add(anchor);
      anchor = parent.anchor;
    }
  }
  return problems;
}

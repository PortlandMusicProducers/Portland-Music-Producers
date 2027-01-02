# Homepage artwork

The homepage has two layers:

- **Content** is ordinary HTML in `app/routes/home.tsx`. It sets the layout, adapts to any screen, and works without the artwork.
- **Artwork** is a list of objects in `app/compositions/home.ts`. Objects sit over or under the content and never move it.

The artwork is plain, typed data, so a person, an AI assistant or a future visual editor can change it the same way.

## An object

```ts
{
  id: "hero.sun", kind: "shape", shape: "disc", color: "red",
  anchor: "hero.photo",
  place: { left: -9, top: -7, width: 27 },
  small: { left: 66, top: -14, width: 30 },
  behavior: "drift-down",
}
```

| Property | Meaning |
| --- | --- |
| `id` | Permanent and unique. Other objects can attach to it |
| `kind` | `shape`, `photo` or `bespoke` |
| `anchor` | What it is placed against: an `<Anchor id>` on the page, or another object |
| `place` | Position and width as percentages of the anchor. Negative values hang outside it. `layer: "front"` puts it over the content |
| `small` | Changes for screens up to 45rem (720px) wide, or `"hidden"` |
| `behavior` | Optional scroll motion |

All options are in `app/composition/types.ts`. `npm test` catches repeated ids, missing anchors and unknown photos.

## Common changes

- **Move or recolor something:** edit its entry in `home.ts`, then look at phone, tablet and desktop widths. Tests can't tell when artwork covers text.
- **Add a shape:** draw it in `Shape.tsx` and add its name to `ShapeName`.
- **Add something custom,** such as an instrument, animation or 3D scene: write a React component and register it in `bespoke.tsx`. Load heavy ones only when needed. `ToneBars.tsx` is an example.
- **Use artwork on another page:** wrap it in `<Scene>`, mark places with `<Anchor>`, and add a file to `app/compositions/`. Include it in `check.test.ts`.

## Clicks

Artwork never takes clicks unless it asks to, as the tone bars do. The box holding an anchor's content lets clicks through to artwork behind it, and the content inside still takes them.

## Limits

This is not a page builder. It has no saving, dragging or live editing. A visual editor could later read and write the same objects, and they could be stored in a database, because they contain no code.

# Performance principles

Speed and fluidity are product requirements.

1. Load only what people need, when they need it.
2. Preload the places they are likely to go next.
3. Keep 3D libraries out of ordinary pages.
4. Respond to actions immediately, then sync with the backend.
5. Keep short-lived realtime state apart from the lasting state of the world.
6. Reuse and cache modular world assets.
7. Avoid full page reloads and rebuilding whole environments.
8. Design for phones, older computers and slow connections.
9. Set budgets we can measure, and add to them as the project grows.

## In place today

- Every page arrives as finished HTML and is readable before JavaScript loads.
- Each page has its own code bundle. Moving between pages doesn't reload the site.
- Links start loading the next page on hover, focus or touch.
- Typeform's script loads only on the Join page.

## Budgets

| What | Budget | Now | Checked by |
| --- | --- | --- | --- |
| Our JavaScript on any page, compressed | 130 KB | 115 KB | `npm run check` |

Most of that is React and React Router. Raise the budget only as a deliberate decision. Immersive pages will need their own budgets for download size, memory and frame rate, tested on a mid-range phone and the 2015-era iMac.

## Next

- The homepage banner is a 390 KB PNG. Replace it with smaller, responsive images once the visual direction is settled.
- Resize photos before adding them. Automate this if the gallery grows.

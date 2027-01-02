# Architecture

## Decisions

| Decision | Why |
| --- | --- |
| React, TypeScript and Vite | One codebase for both public pages and interactive experiences |
| React Router in framework mode | Runs on Vite. Pre-renders pages, splits code by page, preloads links, and can add a server later without a rewrite |
| Public pages pre-rendered to HTML | Fast first load, readable by search engines, and works on static hosting |
| Content in files, for now | Easy to edit and review, with no backend to run |
| Supabase later | Planned for database, sign-in, storage and realtime |
| MapLibre with OpenFreeMap | Open source, no key or account, and we control how the map looks. Loaded only on the map page |
| Three.js and React Three Fiber later | Planned for immersive experiences, loaded only on the pages that use them |
| GitHub Pages at first | Free and already set up. The build is plain files, so it can move to another host |

## How the code is organised

| Folder | Holds |
| --- | --- |
| `content/` | Events, challenges, map locations, photos and links |
| `app/domain/` | Data types and rules, such as whether a challenge is current. No React and no file access |
| `app/data/` | The only code that fetches data. Reads and validates `content/` |
| `app/components/` | Reusable pieces of interface |
| `app/composition/` | Draws freeform artwork from plain data. See [Homepage artwork](composition.md) |
| `app/compositions/` | The artwork itself: what goes where on each page |
| `app/challenge-calendar/` | The year of challenges. `layout.ts` places blocks from their dates, `looks.ts` picks their colors and shapes |
| `app/map/` | The music map: filters, list, map engine and cartography. See [Music map](map.md) |
| `app/platformer/` | Visitor characters on the homepage, an experiment. See [Visitor characters](platformer.md) |
| `app/styles/` | Shared palette and type, inner pages, and the homepage |
| `app/routes/` | One file per page. Each asks `app/data/` for what it needs and displays it |
| `public/` | Images and other files served as they are |

Files ending in `.server.ts` run only during the build and are never sent to visitors.

## Three ways to render

| Kind of page | Approach |
| --- | --- |
| Public content | Pre-rendered at build time. This is every page today |
| Signed-in tools and immersive experiences | Rendered in the browser. Use a `clientLoader` and leave the route out of `prerender` |
| Public pages that must always be fresh | Server rendering, by changing `ssr` in `react-router.config.ts`. Needs a different host |

### Direct links on GitHub Pages

Each pre-rendered page is a real file, so its address works directly. For any other address, GitHub Pages serves `404.html`. Ours is the app itself, which opens the right page if a browser-rendered route matches.

Those routes still return a "404" status. People won't notice, but search engines won't index them and some link previews may fail. Pre-render anything that should be found or shared, such as public artist profiles.

## Moving to Supabase

1. Replace the functions in `app/data/index.server.ts` one at a time, keeping their return types.
2. Pre-rendered pages only change when the site is rebuilt. Trigger a rebuild when public data changes, or load the fresh part in the browser.
3. Everything in the browser is public. Use only Supabase's publishable key there and protect every table with row-level security. Secret keys, Discord bots and awarding XP belong in server-side functions.
4. `Html` displays content as is because only repository editors write it today. Sanitise anything members submit.

For the shared world, keep two kinds of state apart:

- **Short-lived:** positions, cursors and who is online. Broadcast it and never save each update.
- **Lasting:** objects placed, submissions and XP. Save it to the database after checking permissions, with a history so changes can be undone.

## Known risks

- **GitHub Pages limits.** [Published sites can be 1 GB, with a soft limit of 100 GB of traffic a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). It is not meant for running a business or handling sensitive transactions. It also tells browsers to cache files for only 10 minutes, which we can't change, so large world assets should live elsewhere.
- **Supabase free plan.** [Projects pause after a week without activity, and data transfer is limited](https://supabase.com/pricing). Check current limits before relying on it for a public launch.
- **OpenFreeMap.** It is free and has no uptime guarantee. If it goes down, our markers, list and search still work, without streets behind them. Changing provider means editing the addresses in `app/map/basemap.ts`.
- **Realtime.** Supabase suits presence, chat and light shared interaction. Fast movement or physics with many people may need a dedicated realtime server. Test this with a small prototype first.
- **Node versions.** Node 22 support [ends on April 30, 2027](https://github.com/nodejs/Release/blob/main/schedule.json), and [official Node 24 builds need macOS 13.5](https://nodejs.org/en/blog/migrations/v22-to-v24). Development on Monterey will need a plan by then, such as cloud development or a newer computer.
- **Moderation.** Shared world-building needs reporting, undo and limits from its first version.

## Publishing

Pushing to `main` publishes the site. [The workflow](../.github/workflows/website.yml) runs `npm run check` and sends `build/client/` to GitHub Pages. If a check fails, nothing is published and the current site stays up. Pushes to other branches are checked but not published.

In the repository settings, under Pages, the source is "GitHub Actions" and the custom domain is `www.portlandmusicproducers.com`. Keep the `CNAME` file in the repository root too. The build copies it into the finished site, and the rollback below needs it.

### Undoing a change

- **A recent change broke something:** run `git revert <commit>` on `main` and push. For a merge, use `git revert -m 1 <commit>`.
- **Faster:** in the Actions tab, open the last good "Website" run on `main` and choose "Re-run all jobs". This works for 30 days after the run. Then revert the change, or the next push will bring it back.

### Going back to the site from before the redesign

The old one-page site is kept on the `previous-site` branch.

1. In the repository settings, under Pages, change the source to "Deploy from a branch".
2. Choose `previous-site` and `/ (root)`, then save.
3. Check that the custom domain is still `www.portlandmusicproducers.com` and "Enforce HTTPS" is still on.

To return to the new site, change the source to "GitHub Actions", then run the "Website" workflow on `main` from the Actions tab.

The earlier Jekyll version is saved under the Git tag `jekyll-prototype`.

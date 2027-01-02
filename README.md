# Portland Music Producers website

The site for [Portland Music Producers](https://www.portlandmusicproducers.com), an inclusive community of music producers uplifting one another. Built with React, TypeScript, Vite and React Router.

- [Product vision and roadmap](docs/vision.md)
- [Architecture and hosting](docs/architecture.md)
- [Homepage artwork](docs/composition.md)
- [Music map](docs/map.md)
- [Visitor characters](docs/platformer.md), an experiment
- [Performance principles](docs/performance.md)

> **Pushing to `main` publishes the live site**, once the checks pass. See [Publishing](docs/architecture.md#publishing) for how it works and how to undo a change.

## Run it on your computer

You need Node 22.22 or later. Stay on Node 22 on macOS Monterey, because the official Node 24 downloads need macOS 13.5. With [nvm](https://github.com/nvm-sh/nvm), run `nvm install` in this folder to get the right version.

```sh
npm install      # first time, and after dependencies change
npm run dev      # http://localhost:5173, updates as you edit code
```

Refresh the browser to see changes to files in `content/`.

While that runs, http://localhost:5173/design-system/ shows every color, text style, icon, button and component on one page. It exists only in development, and `npm run check` fails if any of it reaches the finished site.

| Command | What it does |
| --- | --- |
| `npm run check` | Runs the typecheck, tests and build, then checks the finished pages. Use before sharing changes. |
| `npm run typecheck` | Checks the TypeScript |
| `npm test` | Runs unit tests |
| `npm run build` | Writes the finished site to `build/client/` |
| `npm run import-image` | Prepares a photo or flyer for the site. See [Photos and flyers](#photos-and-flyers) |
| `npm run export-map-icons` | Saves the map icons as SVG and PNG in `design/map-icons/` |
| `npm run preview` | Serves the finished build the way GitHub Pages would, at http://localhost:4173 |

If the project folder is in Dropbox, stop Dropbox syncing `node_modules`, which holds thousands of files. Run this again if you ever delete the folder:

```sh
mkdir -p node_modules && xattr -w com.dropbox.ignored 1 node_modules
```

## Updating content

| To change | Edit |
| --- | --- |
| Events | One file per event in `content/events/` |
| Challenges | One file per challenge in `content/challenges/` |
| Photos | `content/photos.yml`, after importing the image |
| Music map places | `content/map/locations.geojson`. See [Adding a place](docs/map.md#adding-a-place), then run `npm run export-map-preview` to update the homepage picture |
| Join form, Discord, Meetup, YouTube, Linktree and Google map | `content/links.yml` |
| Menu | `content/navigation.yml` |

To add an event or challenge, copy an existing file in the folder and change it. Use lowercase words and hyphens in the file name, such as `january-listening-session.md`.

- The file name becomes the page address. Don't rename a file once it is published.
- Write dates as `2027-01-20`. For events, `end_date` is only needed when something lasts more than one day.
- If a title contains a colon, put quotes around it.
- Entries move between upcoming, current and past by themselves, based on their dates in Portland.

The build stops and names the file if something is wrong, such as a bad date or an unknown field.

### Events

Meetup is where people RSVP. Copy each event's details and its own Meetup address (`rsvp`) by hand, because nothing syncs automatically. This includes each Weekly Touchbase. Add `featured: true` to put an event in the large spot.

### Challenges

For a current or upcoming challenge, set `start_date` and `end_date`:

```yaml
---
title: "Challenge name"
prompt: "What to make."
start_date: 2027-01-20
end_date: 2027-02-03
---
```

It appears on the challenge calendar at the right place and length, and moves to the archive after its last day. `status: completed` is for older challenges with no recorded dates. When nothing is running, the site points people to Discord.

The calendar also shows made-up challenges from `content/example-challenges.yml`, labelled as examples. They only fill it out while we design it. Replace the list with `[]` to remove them all.

The calendar has three styles to choose between, switched at its top. To link to one, add `?view=calendar` (month on top) or `?view=calendar-side` (month on side). The timeline is the default.

To see the site on another day while developing, add a date to the address: http://localhost:5173/challenges/?today=2027-05-18

### Photos and flyers

Save the original in `source-material/`, then:

```sh
npm run import-image -- source-material/photos/IMG_1.jpg photos/park-jam
```

This makes web-sized copies without location or camera details. List photos in `content/photos.yml`, and use flyers in an event with `flyer: flyers/name`. Only publish photos when the people shown are happy to be on the website.

## Keep private material out

This repository and the website are public.

- `source-material/` holds originals, planning sheets and references. Git ignores it and the build never reads it.
- Don't add unannounced challenges, internal notes or possible XP values to `content/`, even as drafts. Unknown fields stop the build to help catch this.

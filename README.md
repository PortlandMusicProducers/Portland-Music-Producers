# Portland Music Producers website

The site for [Portland Music Producers](https://www.portlandmusicproducers.com), an inclusive community of music producers uplifting one another. Built with React, TypeScript, Vite and React Router.

- [Product vision](docs/vision.md)
- [Architecture and hosting](docs/architecture.md)
- [Performance principles](docs/performance.md)

> **Do not merge this branch into `main` yet.** The live site needs a new publishing setup first. See [Going live](docs/architecture.md#going-live).

## Run it on your computer

You need Node 22.22 or later. Stay on Node 22 on macOS Monterey, because the official Node 24 downloads need macOS 13.5. With [nvm](https://github.com/nvm-sh/nvm), run `nvm install` in this folder to get the right version.

```sh
npm install      # first time, and after dependencies change
npm run dev      # http://localhost:5173, updates as you edit code
```

Refresh the browser to see changes to files in `content/`.

| Command | What it does |
| --- | --- |
| `npm run check` | Runs everything below except preview. Use before sharing changes. |
| `npm run typecheck` | Checks the TypeScript |
| `npm test` | Runs unit tests |
| `npm run build` | Writes the finished site to `build/client/` |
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
| Artists | One file per artist in `content/artists/` |
| Music catalogue | `content/tracks.yml` |
| Photos | Add the image to `public/images/photos/`, then list it in `content/photos.yml` |
| Discord, newsletter, map and sign-up form | `content/links.yml` |
| Menu | `content/navigation.yml` |

To add an event, challenge or artist, copy an existing file in the folder and change it. Use lowercase words and hyphens in the file name, such as `january-listening-session.md`.

- The file name becomes the page address, and tracks and photos use it to refer to the entry. Don't rename a file once it is published.
- Write dates as `2027-01-20`. `end_date` is only needed when something lasts more than one day.
- If a title contains a colon, put quotes around it.
- Entries move between upcoming, current and past by themselves, based on their dates in Portland.
- Use the same spelling for a genre or skill each time, so we can add filters later.
- Get permission before listing an artist or posting photos of people.

The build stops and names the file if something is wrong, such as a bad date or a track by an artist who isn't listed.

## Placeholders

Sample entries have `placeholder: true` and are labelled on the site. Remove that line when you add real details, and delete leftover samples before launch. To find them all, search `content/` for `placeholder`.

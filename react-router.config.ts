import type { Config } from "@react-router/dev/config";
import { copyFile, writeFile } from "node:fs/promises";
import { getArtists, getChallenges, getEvents } from "./app/data/index.server";

export default {
  // No server at runtime: every public page is written to static HTML at build time.
  ssr: false,

  async prerender({ getStaticPaths }) {
    const [events, challenges, artists] = await Promise.all([getEvents(), getChallenges(), getArtists()]);
    return [
      // Trailing slashes match the URLs GitHub Pages serves, which avoids redirects.
      ...getStaticPaths().map((path) => (path.endsWith("/") ? path : `${path}/`)),
      ...events.map((event) => `/events/${event.slug}/`),
      ...challenges.map((challenge) => `/challenges/${challenge.slug}/`),
      ...artists.map((artist) => `/artists/${artist.slug}/`),
    ];
  },

  // GitHub Pages serves 404.html for any address without a file. Using the app shell
  // lets future client-only routes open directly, and shows our own "not found" page.
  async buildEnd() {
    await copyFile("build/client/__spa-fallback.html", "build/client/404.html");
    await copyFile("CNAME", "build/client/CNAME");
    await writeFile("build/client/.nojekyll", "");
  },
} satisfies Config;

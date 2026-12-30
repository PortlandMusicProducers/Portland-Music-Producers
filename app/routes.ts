import { index, route, type RouteConfig } from "@react-router/dev/routes";

// Each route is its own bundle, so future 3D pages will not slow down these ones.
export default [
  index("routes/home.tsx"),
  route("events", "routes/events.tsx"),
  route("events/:slug", "routes/event.tsx"),
  route("challenges", "routes/challenges.tsx"),
  route("challenges/archive", "routes/challenge-archive.tsx"),
  route("challenges/:slug", "routes/challenge.tsx"),
  route("calendar", "routes/calendar.tsx"),
  route("artists", "routes/artists.tsx"),
  route("artists/:slug", "routes/artist.tsx"),
  route("music", "routes/music.tsx"),
  route("map", "routes/map.tsx"),
  route("photos", "routes/photos.tsx"),
  route("join", "routes/join.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;

import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  // The React Router plugin needs its own dev server, so leave it out of unit tests.
  plugins: process.env.VITEST ? [] : [reactRouter()],
});

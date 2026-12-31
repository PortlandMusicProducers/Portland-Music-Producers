import { useRouteLoaderData } from "react-router";
import type { loader } from "../root";

/** Community links, loaded once by the root route. */
export function useSiteLinks() {
  const data = useRouteLoaderData<typeof loader>("root");
  if (!data) throw new Error("Site links are not loaded");
  return data.siteLinks;
}

import type { ReactNode } from "react";
import { isRouteErrorResponse, Links, Meta, NavLink, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import { CommunityLinks } from "./components/CommunityLinks";
import { SiteLink } from "./components/SiteLink";
import { TodayProvider } from "./components/Today";
import { getLinks, getNavigation } from "./data/index.server";
import { portlandToday } from "./domain/schedule";
import { site } from "./site";
import stylesheet from "./style.css?url";

export const links: Route.LinksFunction = () => [{ rel: "stylesheet", href: stylesheet }];

export async function loader() {
  const [siteLinks, navigation] = await Promise.all([getLinks(), getNavigation()]);
  return { siteLinks, navigation, buildDate: portlandToday() };
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

function Shell({ loaderData, children }: { loaderData: Route.ComponentProps["loaderData"]; children: ReactNode }) {
  const { navigation, siteLinks, buildDate } = loaderData;
  return (
    <TodayProvider buildDate={buildDate}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <SiteLink to="/">{site.title}</SiteLink>
        <nav aria-label="Main">
          <ul>
            {navigation.map((item) => (
              <li key={item.url}><NavLink to={item.url} end prefetch="intent">{item.title}</NavLink></li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <CommunityLinks links={siteLinks} />
        <p>&copy; {buildDate.slice(0, 4)} {site.title}</p>
      </footer>
    </TodayProvider>
  );
}

export default function Root({ loaderData }: Route.ComponentProps) {
  return <Shell loaderData={loaderData}><Outlet /></Shell>;
}

// Shown in 404.html until the browser works out which page was asked for.
export function HydrateFallback({ loaderData }: Route.HydrateFallbackProps) {
  return loaderData ? <Shell loaderData={loaderData}><p>Loading…</p></Shell> : <p>Loading…</p>;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main">
      <h1>{notFound ? "Page not found" : "Something went wrong"}</h1>
      {import.meta.env.DEV && error instanceof Error && <pre>{error.message}</pre>}
      <p><a href="/">Go to the homepage</a></p>
    </main>
  );
}

import type { ReactNode } from "react";
import { isRouteErrorResponse, Links, Meta, NavLink, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import { JoinLink } from "./components/JoinLink";
import { LogoSwitch } from "./components/LogoSwitch";
import { SiteLink } from "./components/SiteLink";
import { TodayProvider } from "./components/Today";
import { getLinks, getNavigation } from "./data/index.server";
import { portlandToday } from "./domain/schedule";
import { site } from "./site";
import font from "@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url";
import "./styles/base.css";
import "./styles/pages.css";

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: font, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "96x96" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
];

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
        <LogoSwitch />
        <SiteLink to="/" className="wordmark">Portland <br />Music <br />Producers</SiteLink>
        <nav aria-label="Main">
          <ul>
            {navigation.map((item) => (
              <li key={item.url}><NavLink to={item.url} end prefetch="intent">{item.title}</NavLink></li>
            ))}
          </ul>
        </nav>
        <JoinLink className="button small" />
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <SiteLink to="/" className="wordmark">Portland <br />Music <br />Producers</SiteLink>
        <ul>
          {navigation.map((item) => <li key={item.url}><SiteLink to={item.url}>{item.title}</SiteLink></li>)}
          <li><SiteLink to="/calendar/">Calendar</SiteLink></li>
          <li><SiteLink to="/join/">Join</SiteLink></li>
        </ul>
        <ul>
          <li><a href={siteLinks.discord}>Discord</a></li>
          <li><a href={siteLinks.meetup}>Meetup</a></li>
          <li><a href={siteLinks.youtube}>YouTube</a></li>
          <li><a href={siteLinks.linktree}>Linktree</a></li>
        </ul>
        <a className="partner" href={siteLinks.musicportland}>
          <img src="/images/musicportland.webp" alt="MusicPortland Amplify Network" width="480" height="461" loading="lazy" />
          <span>Proud partner of MusicPortland</span>
        </a>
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
  return loaderData ? <Shell loaderData={loaderData}><div className="page yellow"><p className="lead">Loading…</p></div></Shell> : <p>Loading…</p>;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main" className="page yellow">
      <h1>{notFound ? "Page not found" : "Something went wrong"}</h1>
      {import.meta.env.DEV && error instanceof Error && <pre>{error.message}</pre>}
      <p><a href="/">Go to the homepage</a></p>
    </main>
  );
}

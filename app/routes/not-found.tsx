import { SiteLink } from "../components/SiteLink";
import { site } from "../site";

export const meta = () => [{ title: `Page not found | ${site.title}` }, { name: "robots", content: "noindex" }];

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p><SiteLink to="/">Go to the homepage</SiteLink></p>
    </>
  );
}

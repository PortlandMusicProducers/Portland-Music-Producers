import { SiteLink } from "../components/SiteLink";
import { site } from "../site";

export const meta = () => [{ title: `Page not found | ${site.title}` }, { name: "robots", content: "noindex" }];

export default function NotFound() {
  return (
    <div className="page yellow">
      <h1>Page not found</h1>
      <p className="lead">This address doesn’t lead anywhere. <SiteLink to="/">Go to the homepage</SiteLink></p>
    </div>
  );
}

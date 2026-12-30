import type { SiteLinks } from "../domain/types";
import { Placeholder } from "./Placeholder";

export function CommunityLinks({ links }: { links: SiteLinks }) {
  return (
    <ul className="community-links">
      <li>{links.discord ? <a href={links.discord}>Join us on Discord</a> : <>Discord <Placeholder needs="link" /></>}</li>
      <li>{links.newsletter ? <a href={links.newsletter}>Get the newsletter</a> : <>Newsletter <Placeholder needs="link" /></>}</li>
    </ul>
  );
}

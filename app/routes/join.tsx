import { CommunityLinks } from "../components/CommunityLinks";
import { TypeformEmbed } from "../components/TypeformEmbed";
import { getLinks } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/join";

export const meta: Route.MetaFunction = () => pageMeta("/join/", "Join our community");

export async function loader() {
  return { links: await getLinks() };
}

export default function Join({ loaderData: { links } }: Route.ComponentProps) {
  return (
    <>
      <h1>Join our community</h1>
      <p>Are you a music producer, artist, or engineer? Do you want to grow together? We’d love for you to join us!</p>
      <CommunityLinks links={links} />
      {links.typeformId && <TypeformEmbed id={links.typeformId} />}
    </>
  );
}

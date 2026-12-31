import { useSiteLinks } from "./useSiteLinks";

/** Where the community lives online, and what each place is for. */
export function Channels() {
  const links = useSiteLinks();
  const channels = [
    { name: "Discord", url: links.discord, about: "Daily conversation, challenges and feedback" },
    { name: "Meetup", url: links.meetup, about: "Event details and RSVPs" },
    { name: "YouTube", url: links.youtube, about: "Our videos" },
    { name: "Linktree", url: links.linktree, about: "All our links in one place" },
  ];
  return (
    <ul className="channels">
      {channels.map(({ name, url, about }) => (
        <li key={name}><a href={url}><strong>{name}</strong> <span>{about}</span></a></li>
      ))}
    </ul>
  );
}

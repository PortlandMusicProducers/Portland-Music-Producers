import { ScheduleList } from "../components/ScheduleList";
import { SiteLink } from "../components/SiteLink";
import { getChallenges, getEvents } from "../data/index.server";
import { pageMeta, site } from "../site";
import type { Route } from "./+types/home";

export const meta: Route.MetaFunction = () => pageMeta("/");

export async function loader() {
  const [events, challenges] = await Promise.all([getEvents(), getChallenges()]);
  return { events, challenges };
}

export default function Home({ loaderData: { events, challenges } }: Route.ComponentProps) {
  return (
    <>
      <img
        src="/images/portland-music-producers-banner-image-compressed.png"
        alt={site.title}
        width={1456}
        height={816}
        fetchPriority="high"
      />
      <h1>{site.title}</h1>
      <p>A community of music makers committed to finishing songs, growing as artists, and lifting each other up.</p>
      <p><SiteLink to="/join/">Join the community</SiteLink></p>

      <section>
        <h2>Current challenge</h2>
        <ScheduleList entries={challenges} show={["current"]} empty="No challenge is running right now." />
        <p><SiteLink to="/challenges/">All challenges</SiteLink></p>
      </section>

      <section>
        <h2>Upcoming events</h2>
        <ScheduleList entries={events} show={["current", "upcoming"]} empty="No events are scheduled right now." />
        <p><SiteLink to="/calendar/">Full calendar</SiteLink></p>
      </section>

      <section>
        <h2>Explore the community</h2>
        <ul>
          <li><SiteLink to="/artists/">Find artists and collaborators</SiteLink></li>
          <li><SiteLink to="/music/">Hear music from the community</SiteLink></li>
          <li><SiteLink to="/map/">Explore the Portland music map</SiteLink></li>
          <li><SiteLink to="/photos/">See community photos</SiteLink></li>
        </ul>
      </section>
    </>
  );
}

import { Channels } from "../components/Channels";
import { CurrentChallenge } from "../components/CurrentChallenge";
import { EventList } from "../components/EventList";
import { EventPoster } from "../components/EventPoster";
import { JoinLink } from "../components/JoinLink";
import { MapPreview } from "../components/MapPreview";
import { Picture } from "../components/Picture";
import { SiteLink } from "../components/SiteLink";
import { useToday } from "../components/Today";
import { useSiteLinks } from "../components/useSiteLinks";
import { Anchor, Scene } from "../composition/Anchor";
import { homeComposition } from "../compositions/home";
import { usePlatformer } from "../platformer/usePlatformer";
import { homeWorld } from "../platformer/worlds/home";
import { getChallenges, getEvents, getMapPreview, getPhotos } from "../data/index.server";
import { challengeState, formatDate, headlineEvent, upcomingEvents } from "../domain/schedule";
import { pageMeta } from "../site";
import "../styles/home.css";
import type { Route } from "./+types/home";

export const meta: Route.MetaFunction = () => pageMeta("/");

export async function loader() {
  const [events, challenges, photos, mapPreview] = await Promise.all([getEvents(), getChallenges(), getPhotos(), getMapPreview()]);
  return { events, challenges, photos, mapPreview };
}

export default function Home({ loaderData: { events, challenges, photos, mapPreview } }: Route.ComponentProps) {
  const today = useToday();
  const { meetup } = useSiteLinks();
  usePlatformer(homeWorld);
  const headline = headlineEvent(events, today);
  const others = upcomingEvents(events, today).filter((event) => event !== headline);
  const past = challenges.filter((challenge) => challengeState(challenge, today) === "past");
  const photo = (id: string) => photos.find((candidate) => candidate.id === id);
  const [studio, park, hallway] = [photo("studio-meetup-october"), photo("park-hang"), photo("hallway-group")];

  return (
    <Scene composition={homeComposition} photos={photos}>
      <Anchor id="hero" as="section" className="hero">
        <div className="hero-words">
          <h1><span>Make</span> <span>music</span> <span>together.</span></h1>
          <p className="lead">Finish songs. Grow as artists. Lift each other up.</p>
          <p className="actions"><JoinLink /></p>
          {headline && (
            <p className="hero-next">
              <SiteLink to={`/events/${headline.slug}/`}>
                {headline.title}, {formatDate(headline.startDate, { weekday: "short", month: "short", day: "numeric" })}
              </SiteLink>
            </p>
          )}
        </div>
        <Anchor id="hero.photo" className="hero-photo">
          {studio && <Picture image={studio.image} alt={studio.alt} sizes="(max-width: 45rem) 100vw, 56vw" priority />}
        </Anchor>
      </Anchor>

      <Anchor id="events" as="section" className="band events" labelledBy="events-title">
        <h2 id="events-title">Upcoming events</h2>
        {headline ? <EventPoster event={headline} /> : <p className="lead">New dates go up on Meetup first.</p>}
        {others.length > 0 && <EventList events={others} />}
        <p className="more"><a href={meetup}>All events on Meetup</a></p>
      </Anchor>

      <Anchor id="about" as="section" className="band about" labelledBy="about-title">
        <Anchor id="about.photos" className="about-photos">
          {park && <Picture image={park.image} alt={park.alt} sizes="(max-width: 45rem) 92vw, 60vw" />}
        </Anchor>
        <div className="about-words">
          <h2 id="about-title">Making music alone is hard. So don’t.</h2>
          <p className="lead">
            We’re recording artists, producers and engineers at every skill level. We meet in studios and parks around
            Portland, check in on a weekly video call, and swap songs, feedback and strange ideas on Discord.
          </p>
          <p><SiteLink to="/photos/">See more photos</SiteLink></p>
        </div>
      </Anchor>

      <Anchor id="challenges" as="section" className="band challenges" labelledBy="challenges-title">
        <h2 id="challenges-title">Current challenge</h2>
        <CurrentChallenge challenges={challenges} />
        <h3 className="wall-title">Past challenges</h3>
        <ul className="wall">
          {past.map((challenge) => (
            <li key={challenge.slug}><SiteLink to={`/challenges/${challenge.slug}/`}>{challenge.title}</SiteLink></li>
          ))}
        </ul>
        <p className="more"><SiteLink to="/challenges/archive/">Read every past prompt</SiteLink></p>
      </Anchor>

      <Anchor id="map" as="section" className="band map" labelledBy="map-title">
        <h2 id="map-title">Portland Music Map</h2>
        <p className="lead">Venues, open mics, recording studios, instrument shops and record stores, all in one place.</p>
        <MapPreview {...mapPreview} />
      </Anchor>

      <Anchor id="join" as="section" className="join" labelledBy="join-title">
        {hallway && <Picture image={hallway.image} alt={hallway.alt} sizes="100vw" className="join-photo" />}
        <div className="join-words">
          <h2 id="join-title">There’s room for you.</h2>
          <p className="actions"><JoinLink /></p>
          <Channels />
        </div>
      </Anchor>
    </Scene>
  );
}

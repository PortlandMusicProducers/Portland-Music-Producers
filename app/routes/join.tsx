import { Channels } from "../components/Channels";
import { JoinLink } from "../components/JoinLink";
import { pageMeta } from "../site";
import type { Route } from "./+types/join";

export const meta: Route.MetaFunction = () =>
  pageMeta("/join/", "Join your community", "All skill levels welcome. Tell us about yourself, then come say hello.");

export default function Join() {
  return (
    <div className="page red">
      <h1>Join your community</h1>
      <p className="lead">All skill levels are welcome. Tell us a bit about yourself in the form, then come say hello.</p>
      <p className="actions"><JoinLink /></p>
      <h2>Find us online</h2>
      <Channels />
    </div>
  );
}

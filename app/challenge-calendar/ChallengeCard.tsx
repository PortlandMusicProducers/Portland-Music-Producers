import { useEffect, useRef, type CSSProperties } from "react";
import { SiteLink } from "../components/SiteLink";
import { useSiteLinks } from "../components/useSiteLinks";
import { Shape } from "../composition/Shape";
import { formatDate, type ScheduleState } from "../domain/schedule";
import type { CalendarChallenge } from "../domain/types";
import { duration } from "./layout";
import type { Look } from "./looks";

const states: Record<ScheduleState, string> = { current: "On now", upcoming: "Coming up", past: "Finished" };

function lengthOf(days: number): string {
  if (days % 7 === 0) return days === 7 ? "1 week" : `${days / 7} weeks`;
  return days === 1 ? "1 day" : `${days} days`;
}

/** The details of one challenge, opened over the calendar. */
export function ChallengeCard({ challenge, look, state, previous, next, onOpen, onClose }: {
  challenge: CalendarChallenge;
  look: Look;
  state: ScheduleState;
  previous?: CalendarChallenge;
  next?: CalendarChallenge;
  onOpen: (slug: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { discord } = useSiteLinks();
  const { title, prompt, startDate, endDate, example, slug } = challenge;
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="challenge-card"
      aria-labelledby="challenge-card-title"
      data-example={example || undefined}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      style={{
        "--color": `var(--${look.color})`,
        "--on-color": look.color === "blue" ? "var(--paper)" : "var(--ink)",
        "--stretch": `${look.stretch}%`,
      } as CSSProperties}
    >
      <div className="card-body">
        <div className="card-top">
          <p>{states[state]}</p>
          <button type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <div className="card-shapes">{[0, 1, 2, 3, 4, 5].map((i) => <Shape key={i} name={look.shape} color={look.accent} />)}</div>
        <div className="card-text" aria-live="polite">
          <h2 id="challenge-card-title">{title}</h2>
          <p className="lead">{prompt}</p>
          <dl className="facts">
            <div><dt>{startDate === endDate ? "Date" : "Starts"}</dt><dd>{formatDate(startDate)}</dd></div>
            {startDate !== endDate && <div><dt>Ends</dt><dd>{formatDate(endDate)}</dd></div>}
            <div><dt>Length</dt><dd>{lengthOf(duration(challenge))}</dd></div>
          </dl>
          {example
            ? <p><strong>This is an example.</strong> We made it up to try out the calendar, and it isn’t scheduled.</p>
            : (
              <p className="card-links">
                <a className="button" href={discord}>{state === "past" ? "Share what you make on Discord" : "Take part on Discord"}</a>
                <SiteLink to={`/challenges/${slug}/`}>Full details</SiteLink>
              </p>
            )}
        </div>
        <div className="card-nav">
          <button type="button" disabled={!previous} onClick={() => previous && onOpen(previous.slug)}>Previous</button>
          <button type="button" disabled={!next} onClick={() => next && onOpen(next.slug)}>Next</button>
        </div>
      </div>
    </dialog>
  );
}

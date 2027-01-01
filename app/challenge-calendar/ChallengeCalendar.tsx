import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useToday } from "../components/Today";
import { formatDate, scheduleState } from "../domain/schedule";
import type { CalendarChallenge } from "../domain/types";
import { ChallengeCard } from "./ChallengeCard";
import { daysBetween, monthStrips, monthWeeks } from "./layout";
import { chooseLooks } from "./looks";
import { MonthGrid } from "./MonthGrid";
import { TimeStrip } from "./TimeStrip";
import "../styles/challenge-calendar.css";

const months = Array.from({ length: 12 }, (_, i) => i + 1);

/** The layouts we're choosing between. The names are also used in the address and the styles. */
const views = [
  { id: "timeline", label: "Timeline" },
  { id: "calendar", label: "Month on top" },
  { id: "calendar-side", label: "Month on side" },
] as const;
type View = (typeof views)[number]["id"];

/** A year of challenges, one month after another, as a timeline or as calendar pages. */
export function ChallengeCalendar({ year, challenges }: { year: number; challenges: CalendarChallenge[] }) {
  const today = useToday();
  const [openSlug, setOpenSlug] = useState<string>();
  const [view, setView] = useState<View>("timeline");
  const bar = useRef<HTMLDivElement>(null);
  const fromLink = useRef(false);
  // The view is kept in the address, so any of them can be shared as a link.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("view");
    const found = views.find(({ id }) => id === asked);
    if (!found) return;
    fromLink.current = true;
    setView(found.id);
  }, []);
  // The months have just changed height, so find the linked one again.
  useEffect(() => {
    if (!fromLink.current || view === "timeline") return;
    fromLink.current = false;
    const month = window.location.hash.slice(1);
    if (month) document.getElementById(month)?.scrollIntoView();
  }, [view]);
  function show(choice: View) {
    // Months change height between views, so stay on the month being looked at.
    const scrolledIn = bar.current!.getBoundingClientRect().top <= 0;
    const month = scrolledIn
      ? [...bar.current!.parentElement!.querySelectorAll(".month")]
          .filter((section) => section.getBoundingClientRect().top < window.innerHeight / 2)
          .at(-1)
      : undefined;

    const url = new URL(window.location.href);
    if (choice === "timeline") url.searchParams.delete("view");
    else url.searchParams.set("view", choice);
    if (month) url.hash = month.id;
    window.history.replaceState(window.history.state, "", url);

    flushSync(() => setView(choice));
    month?.scrollIntoView();
  }

  const looks = chooseLooks(challenges.map(({ slug }) => slug));
  const thisMonth = today.startsWith(`${year}-`) ? Number(today.slice(5, 7)) : undefined;
  const name = (month: number) => formatDate(`${year}-${String(month).padStart(2, "0")}-01`, { month: "long" });
  const id = (month: number) => name(month).toLowerCase();

  const onNow = challenges.filter((challenge) => scheduleState(challenge, today) === "current");
  const next = challenges.find((challenge) => challenge.startDate > today);
  const wait = next ? daysBetween(today, next.startDate) : 0;
  const open = challenges.findIndex(({ slug }) => slug === openSlug);
  const openButton = (challenge: CalendarChallenge) => (
    <span key={challenge.slug}>
      <button type="button" onClick={() => setOpenSlug(challenge.slug)}>{challenge.title}</button>
      {challenge.example && " (example)"}{" "}
    </span>
  );

  return (
    <section className="challenge-calendar" data-view={view} aria-labelledby="challenge-calendar-title">
      <div className="calendar-intro">
        <h2 id="challenge-calendar-title">{year}, start to finish</h2>
        <div>
          {onNow.length > 0 && <p className="calendar-now">On now: {onNow.map(openButton)}</p>}
          {next && (
            <p className="calendar-now">
              {wait === 1 ? "Starts tomorrow" : `Starts in ${wait} days`}: {openButton(next)}
            </p>
          )}
          {challenges.some(({ example }) => example) && (
            <p className="calendar-key"><i aria-hidden="true" /> A dashed edge means it’s only an example. We made it up to try out this calendar, and it isn’t scheduled.</p>
          )}
        </div>
      </div>

      <div className="calendar-bar" ref={bar}>
        <div className="view-switch" role="group" aria-label="Calendar style">
          {views.map(({ id, label }) => (
            <button type="button" key={id} aria-pressed={view === id} onClick={() => show(id)}>{label}</button>
          ))}
        </div>
        <nav className="month-jump" aria-label={`Months of ${year}`}>
          {months.map((month) => (
            <a key={month} href={`#${id(month)}`} aria-label={name(month)} aria-current={month === thisMonth ? "date" : undefined}>
              {name(month).slice(0, 1)}<span>{name(month).slice(1, 3)}</span>
            </a>
          ))}
          {thisMonth && <a className="jump-today" href={`#${id(thisMonth)}`}>Today</a>}
        </nav>
      </div>

      {months.map((month) => {
        const { whole, halves } = monthStrips(year, month);
        const shared = { challenges, looks, today, onOpen: setOpenSlug };
        return (
          <section key={month} id={id(month)} className="month" data-now={month === thisMonth || undefined} aria-labelledby={`${id(month)}-name`}>
            <div className="month-head">
              <h3 id={`${id(month)}-name`} style={{ "--stretch": `${[100, 122, 68][month % 3]}%`, "--fit": `${name(month).length > 7 ? 68 : name(month).length > 5 ? 100 : 122}%` } as CSSProperties}>{name(month)}</h3>
              {month === thisMonth && <p>Today is {formatDate(today)}</p>}
            </div>
            {/* Wide and narrow are both in the page and CSS shows one, so nothing jumps when the page starts up. */}
            {view === "timeline" ? (
              <>
                <div className="whole-month"><TimeStrip strip={whole} typeSize={0.5} {...shared} /></div>
                <div className="half-months">
                  {halves.map((half) => <TimeStrip key={half.from} strip={half} typeSize={0.62} {...shared} />)}
                </div>
              </>
            ) : (
              <>
                <div className="grid-wide"><MonthGrid weeks={monthWeeks(year, month)} typeSize={0.14} rowsFor={(days) => (days === 1 ? 4 : 3)} {...shared} /></div>
                <div className="grid-narrow"><MonthGrid weeks={monthWeeks(year, month)} typeSize={0.28} rowsFor={(days) => (days <= 2 ? 2 : 3)} {...shared} /></div>
              </>
            )}
          </section>
        );
      })}

      {challenges[open] && (
        <ChallengeCard
          challenge={challenges[open]}
          look={looks.get(challenges[open].slug)!}
          state={scheduleState(challenges[open], today)}
          previous={challenges[open - 1]}
          next={challenges[open + 1]}
          onOpen={setOpenSlug}
          onClose={() => setOpenSlug(undefined)}
        />
      )}
    </section>
  );
}

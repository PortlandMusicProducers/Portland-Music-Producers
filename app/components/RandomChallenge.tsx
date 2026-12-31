import { useState } from "react";
import type { Challenge } from "../domain/types";

/** Picks a past prompt for someone who wants to start making something now. */
export function RandomChallenge({ challenges }: { challenges: Challenge[] }) {
  const [pick, setPick] = useState<Challenge>();

  function draw() {
    const others = challenges.filter((challenge) => challenge.slug !== pick?.slug);
    setPick(others[Math.floor(Math.random() * others.length)]);
  }

  return (
    <div className="random-challenge">
      <button type="button" className="button" onClick={draw}>{pick ? "Pick another" : "Pick one for me"}</button>
      <div aria-live="polite">
        {pick && <p className="lead"><strong>{pick.title}.</strong> {pick.prompt}</p>}
      </div>
    </div>
  );
}

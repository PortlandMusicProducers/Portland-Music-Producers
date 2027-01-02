import { useEffect, useRef, useState } from "react";

type Try = "knock" | "handle" | "shove";

/**
 * A little arched door into the guildhall. It's locked. Characters on the page try it by pressing
 * up in front of it (see data-portal), and clicking it counts as a try too; the platformer says
 * how that goes and tells the door with a `portal:try` event, so it can rattle.
 */
export function GuildDoor() {
  const button = useRef<HTMLButtonElement>(null);
  const [tried, setTried] = useState<{ kind: Try; n: number } | null>(null);

  useEffect(() => {
    const el = button.current;
    if (!el) return;
    let timer: number | undefined;
    const onTry = (event: Event) => {
      const kind = (event as CustomEvent<{ kind?: Try }>).detail?.kind ?? "knock";
      // A new key each time restarts the animation, even for the same kind of try.
      setTried((last) => ({ kind, n: (last?.n ?? 0) + 1 }));
      clearTimeout(timer);
      timer = window.setTimeout(() => setTried(null), 1000);
    };
    el.addEventListener("portal:try", onTry);
    return () => {
      el.removeEventListener("portal:try", onTry);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="guild-door" data-tried={tried?.kind}>
      {/* Decorative and out of the tab order: there's nowhere to go through it. */}
      <button ref={button} type="button" tabIndex={-1} aria-hidden="true" data-portal="guildhall">
        <svg viewBox="0 0 60 96" key={tried?.n ?? 0}>
          {/* An arched doorway, dark inside, with a red door that rattles but stays shut. */}
          <path className="guild-door-way" d="M0 96V30a30 30 0 0 1 60 0v66z" />
          <g className="guild-door-panel">
            <path d="M0 96V30a30 30 0 0 1 60 0v66z" />
            <circle className="guild-door-handle" cx="46" cy="60" r="4" />
          </g>
        </svg>
      </button>
    </div>
  );
}
